/**
 * [INPUT]: 依赖 obsidian App/Vault/Adapter 的文件读写能力，依赖 storage/types 的 sidecar JSON 合约
 * [OUTPUT]: 对外提供 AnnotationStore，负责 Markdown/PDF/EPUB 的 .obsidian-annotations sidecar 文件、索引、标签索引与标签字典、
 *           标签批量重命名/删除（含影响范围统计、同名合并、失败汇总）、缓存、导出（单文件/全库/按标签 MOC 页，正文按批注块增量合并）、
 *           孤立批注清理与文件哈希校验迁移
 * [POS]: storage 模块的唯一持久化入口，隔离原始 Markdown 与注释数据
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */

import { App, normalizePath, Notice, TFile } from "obsidian";

import { relocateDocumentAnchors } from "../anchor/textAnchor";
import {
  AnnotationIndex,
  AnnotationIndexEntry,
  AnnotationColor,
  AnnotationExportFormat,
  AnnotationNoteType,
  AnnotationRelation,
  CommentAnnotation,
  EMPTY_INDEX,
  FileAnnotationDocument,
  HighlightAnnotation,
  PdfCommentAnnotation,
  PdfHighlightAnnotation,
  PdfReadingProgress,
  EpubHighlightAnnotation,
  EpubCommentAnnotation,
  EpubReadingProgress,
  ReadingBookmark,
} from "./types";
import { normalizeTag, normalizeTags, sortTagKeys, tagKey, toObsidianTag, toObsidianTags } from "./tags";
import { buildSourceLinkUrl } from "./sourceLink";
import { diagLogStack } from "../utils/diagLog";

const STORE_DIR = ".obsidian-annotations";
const INDEX_PATH = normalizePath(`${STORE_DIR}/index.json`);
const MAX_LEGACY_SIDECAR_NAME_LENGTH = 180;
const MAX_COMPACT_SIDECAR_PREFIX_LENGTH = 96;

/** 导出笔记 frontmatter 的受控替换边界（YAML 注释形式，不破坏 frontmatter 结构） */
const TAG_BLOCK_START = "  # inklight:tags:start";
const TAG_BLOCK_END = "  # inklight:tags:end";

/** 按标签导出 MOC 页的落点：vault 根目录的 MOC 文件夹 */
const MOC_DIR = "MOC";

/**
 * 导出笔记里每条批注块的受控边界。用 HTML 注释而非 Obsidian 的 %%：
 * 阅读视图同样不可见，且不参与 Markdown 解析，不会把 callout 吞进注释。
 */
function blockStartMarker(blockId: string): string {
  return `<!-- inklight:block:${blockId}:start -->`;
}

function blockEndMarker(blockId: string): string {
  return `<!-- inklight:block:${blockId}:end -->`;
}

/** 老格式（升级前导出）没有注释标记，只能靠 callout 头与行尾 block-id 推断块边界 */
const EXPORT_CALLOUT_HEAD = /^> \[!inklight-(?:md|pdf|epub)\|/;
const EXPORT_SECTION_HEAD = /^#{1,6}\s/;
const EXPORT_BLOCK_ID = /\^((?:md|pdf|epub)-[A-Za-z0-9_-]+)\s*$/;

interface ExportDocumentSource {
  filePath: string;
  document: FileAnnotationDocument;
}

interface ExportEntry {
  id: string;
  kind: "highlight" | "note";
  mode: "md" | "pdf" | "epub";
  sourcePath: string;
  color: AnnotationColor;
  text: string;
  content: string;
  createdAt: string;
  pageNumber: number | null;
  chapter?: string;
  cfiRange?: string;
  startOffset: number;
  /** 该条批注的插件标签，仅在 OB 标签互通开启时写入导出笔记 */
  tags: string[];
  /** 想法类型（insight/question/reminder），导出为 noteType:: 字段 */
  noteType?: AnnotationNoteType;
  /** 有向关系，导出为 supports:: / refutes:: / example:: / extends:: 字段 */
  relations?: AnnotationRelation[];
}

/** 一条待改标签的批注定位（跨文档批量操作用） */
export interface TagRef {
  filePath: string;
  annotationId: string;
}

/** 标签影响范围：删除/重命名前给用户看的确认数据 */
export interface TagUsage {
  fileCount: number;
  annotationCount: number;
}

/** 批量改标签的结果。失败文件单独列出，调用方必须提示用户，不能静默当成全部成功 */
export interface TagMutationResult {
  changedFiles: number;
  changedAnnotations: number;
  failed: Array<{ filePath: string; message: string }>;
  /** 重命名后的比较键；删除时为 undefined */
  newKey?: string;
}

/** 提炼原子卡的输入：全部来自侧栏卡片，store 不需要再回查 sidecar */
export interface AtomCardInput {
  annotationId: string;
  mode: "md" | "pdf" | "epub";
  quote: string;
  content: string;
  noteType?: AnnotationNoteType;
  tags: string[];
}

/** 提炼原子卡的结果：empty 表示没有可写进正文的内容，拒绝生成空卡 */
export type AtomCardResult =
  | { status: "created"; path: string }
  | { status: "exists"; path: string }
  | { status: "empty" };

/** 标签字典项：key 用于比较，name 用于展示 */
export interface TagDictionaryEntry {
  key: string;
  name: string;
  /** 含该标签的文件数（来自索引，O(文件数) 即可得出） */
  fileCount: number;
}

/** 某个标签命中的文件 */
export interface TaggedFileEntry {
  filePath: string;
  /** 该文件内的批注总数，用于排序与展示 */
  totalAnnotations: number;
}

/** 按标签导出 MOC 页的结果：written=已写入，skipped-foreign=目标已存在且非墨光生成（拒绝覆盖），empty=该标签无批注 */
export type ExportTagMocResult =
  | { status: "written"; file: TFile }
  | { status: "skipped-foreign"; path: string }
  | { status: "empty" };

export class AnnotationStoreReadError extends Error {
  constructor(readonly path: string, readonly originalError: unknown) {
    super(`Failed to read annotation sidecar JSON: ${path}`);
    this.name = "AnnotationStoreReadError";
  }
}

export class AnnotationStoreWriteError extends Error {
  constructor(readonly path: string, readonly originalError: unknown) {
    super(`Failed to write annotation sidecar JSON: ${path}`);
    this.name = "AnnotationStoreWriteError";
  }
}

export class AnnotationStore {
  private readonly documents = new Map<string, FileAnnotationDocument>();
  private index: AnnotationIndex = EMPTY_INDEX;
  private changeVersion = 0;
  /** 索引文件损坏/读不出来；下次自愈时整体从 sidecar 重建 */
  private needsIndexRebuild = false;
  /** 卡片目录扫描缓存（目录 → inklightId → 路径）。卡片被改名/搬走时靠「路径还在不在」自校验重扫 */
  private atomCardScan: { dir: string; paths: Map<string, string> } | null = null;

  constructor(private readonly app: App) {}

  get version(): number {
    return this.changeVersion;
  }

  async initialize(): Promise<void> {
    await this.ensureStoreDir();
    this.index = await this.loadIndexWithRecovery();
  }

  /** 索引读坏/结构不对时为 true，调用方据此触发「从 sidecar 重建」 */
  get indexNeedsRebuild(): boolean {
    return this.needsIndexRebuild;
  }

  /**
   * 读索引：损坏时先把原文备份，再退回空索引并置位重建标记。
   * 不能像以前那样静默 fallback 空索引——那会让「全库」看起来批注全丢
   * （移动几百个文件时进程被杀，index.json 可能只写了一半），而 sidecar 其实完好。
   */
  private async loadIndexWithRecovery(): Promise<AnnotationIndex> {
    const indexPath = normalizePath(INDEX_PATH);
    if (!(await this.app.vault.adapter.exists(indexPath))) {
      return EMPTY_INDEX;
    }

    let raw = "";
    try {
      raw = await this.app.vault.adapter.read(indexPath);
    } catch (error) {
      this.needsIndexRebuild = true;
      console.warn("yh-inklight: 索引读取失败，准备从 sidecar 重建", error);
      return EMPTY_INDEX;
    }

    try {
      const parsed = JSON.parse(raw) as AnnotationIndex;
      if (!parsed || typeof parsed !== "object" || typeof parsed.files !== "object" || parsed.files === null) {
        throw new Error("index shape invalid");
      }
      return parsed;
    } catch (error) {
      this.needsIndexRebuild = true;
      const backupPath = normalizePath(`${STORE_DIR}/index.corrupt-${Date.now()}.json`);
      try {
        await this.app.vault.adapter.write(backupPath, raw);
      } catch {
        // 备份失败也要继续重建：sidecar 才是权威数据，索引可以从它整体重算
      }
      console.warn(`yh-inklight: 索引损坏（已备份到 ${backupPath}），准备从 sidecar 重建`, error);
      return EMPTY_INDEX;
    }
  }

  getCachedDocument(filePath: string): FileAnnotationDocument | null {
    return this.documents.get(this.toCacheKey(filePath)) ?? null;
  }

  async getIndexedDocuments(): Promise<FileAnnotationDocument[]> {
    const documents: FileAnnotationDocument[] = [];
    const filePaths = Object.keys(this.index.files).sort((left, right) => left.localeCompare(right));

    for (const filePath of filePaths) {
      const file = this.app.vault.getAbstractFileByPath(filePath);
      if (!(file instanceof TFile)) {
        continue;
      }

      documents.push(await this.getDocument(file));
    }

    return documents;
  }

  /** 统计「源文件已删除、批注 sidecar 仍残留」的条目数（只读，不修改数据） */
  countOrphanedDocuments(): number {
    let count = 0;
    for (const filePath of Object.keys(this.index.files)) {
      if (!(this.app.vault.getAbstractFileByPath(filePath) instanceof TFile)) {
        count += 1;
      }
    }
    return count;
  }

  /**
   * 清理源文件已删除的批注条目：删除对应 sidecar JSON 与 index 条目，返回清理数量。
   * 只处理索引中存在、但库中已不存在的文件；现存文件的批注一个都不动。
   * 由设置页手动触发（不做自动删除，避免误删文件后回收站恢复时批注已被清掉）。
   */
  async cleanupOrphanedDocuments(): Promise<number> {
    const nextFiles: AnnotationIndex["files"] = { ...this.index.files };
    let removed = 0;

    for (const [filePath, entry] of Object.entries(this.index.files)) {
      if (this.app.vault.getAbstractFileByPath(filePath) instanceof TFile) {
        continue;
      }

      try {
        // 索引记录的路径 + 当前命名规则算出的两套路径都尝试删除，
        // 覆盖历史 legacy/compact 命名差异导致的残留。
        const candidates = new Set<string>([
          entry?.sidecarPath,
          this.toSidecarPath(filePath),
          this.toLegacySidecarPath(filePath),
        ]);
        for (const candidate of candidates) {
          if (candidate) {
            await this.deleteIfExists(candidate);
          }
        }
      } catch (error) {
        console.warn("yh-inklight: 删除孤儿批注 sidecar 失败", filePath, error);
      }

      delete nextFiles[filePath];
      this.documents.delete(this.toCacheKey(filePath));
      removed += 1;
    }

    if (removed > 0) {
      this.index = { ...this.index, files: nextFiles };
      await this.writeIndex();
      this.changeVersion += 1;
    }

    return removed;
  }

  async getDocument(file: TFile): Promise<FileAnnotationDocument> {
    const filePath = this.normalizeVaultPath(file.path);
    const cacheKey = this.toCacheKey(filePath);
    const cached = this.documents.get(cacheKey);
    if (cached) {
      return cached;
    }

    const sidecarPath = this.toSidecarPath(filePath);
    const fallback = await this.createEmptyDocument(file);
    const document = await this.readJson<FileAnnotationDocument>(sidecarPath, fallback);
    const normalized = await this.reconcileDocumentHash(file, this.normalizeDocument(document, filePath));
    this.documents.set(cacheKey, normalized);
    return normalized;
  }

  /**
   * 校验 sidecar 记录的文件哈希：源文件被外部修改、同步覆盖，或删除后在同路径
   * 新建同名文件（旧批注"复活"到无关内容上）时，哈希会与 sidecar 不一致。
   * 此时按当前正文重新迁移锚点——仍能定位的保留，定位不到的标记 orphaned
   * （阅读视图不渲染、侧栏置灰仍可见，数据不删），并写入新哈希避免重复计算。
   * 仅当存在批注且文件 mtime 晚于 sidecar 保存时间时才读全文算哈希，避免每次加载都开销。
   */
  private async reconcileDocumentHash(
    file: TFile,
    document: FileAnnotationDocument,
  ): Promise<FileAnnotationDocument> {
    if (file.extension.toLowerCase() !== "md" || !document.fileHash) {
      return document;
    }

    const hasAnnotations = document.highlights.length > 0 || document.comments.length > 0;
    if (!hasAnnotations) {
      return document;
    }

    const savedAt = Date.parse(document.lastModified);
    // 插件运行期间的正常编辑由 vault modify 监听即时迁移并刷新 lastModified，
    // mtime 通常早于它；只有文件在插件未运行时被改动（同步/外部编辑/删除重建）
    // 才会出现 mtime 明显晚于 sidecar 保存时间。留 2s 余量防时钟误差。
    const fileChanged = Number.isFinite(savedAt) ? file.stat.mtime > savedAt + 2000 : true;
    if (!fileChanged) {
      return document;
    }

    const fileHash = await this.hashFile(file);
    if (fileHash === document.fileHash) {
      return document;
    }

    const source = await this.app.vault.cachedRead(file);
    const relocated: FileAnnotationDocument = {
      ...relocateDocumentAnchors(source, document),
      fileHash,
      lastModified: new Date().toISOString(),
    };

    const orphanedCount = [...relocated.highlights, ...relocated.comments].filter((item) => item.orphaned).length;
    if (orphanedCount > 0) {
      console.warn(`yh-inklight: ${file.path} 内容已变化，${orphanedCount} 条批注无法定位（已标记失效，数据保留）`);
    }

    try {
      await this.saveDocument(relocated);
    } catch (error) {
      console.warn("yh-inklight: 保存迁移后的批注失败", error);
    }

    return relocated;
  }

  async saveDocument(
    document: FileAnnotationDocument,
    options: { writeIndex?: boolean; carryExportFrom?: string; bumpVersion?: boolean } = {},
  ): Promise<void> {
    const filePath = this.normalizeVaultPath(document.filePath);
    const sidecarPath = this.toSidecarPath(filePath);
    const normalized = this.normalizeDocument(document, filePath);
    // 改名迁移时新路径还没有索引条目，反查指针要从旧路径条目带过来，否则「导出笔记 → 批注」回跳会断链
    const exportSource = this.index.files[normalized.filePath]
      ?? (options.carryExportFrom ? this.index.files[options.carryExportFrom] : undefined);
    const entry: AnnotationIndexEntry = {
      ...this.toIndexEntry(normalized, sidecarPath),
      // 反查指针不在 sidecar 里，只活在索引：保存批注时必须原样带过去，否则每改一次就丢一次
      ...pickExportFields(exportSource),
    };
    const nextIndex: AnnotationIndex = {
      version: 3,
      files: {
        ...this.index.files,
        [normalized.filePath]: entry,
      },
      tagNames: this.mergeTagNames(normalized, entry),
    };

    try {
      await this.ensureStoreDir();
      await this.app.vault.adapter.write(sidecarPath, JSON.stringify(normalized, null, 2));
      const persisted = await this.readExistingJson<FileAnnotationDocument>(sidecarPath);
      this.verifyPersistedDocument(normalized, persisted, sidecarPath);
      if (options.writeIndex !== false) {
        await this.writeIndex(nextIndex);
      }
    } catch (error) {
      new Notice(`墨光批注未保存，请检查写入权限或同步状态：${sidecarPath}`);
      throw new AnnotationStoreWriteError(sidecarPath, error);
    }

    this.documents.set(this.toCacheKey(normalized.filePath), normalized);
    this.index = nextIndex;
    // bumpVersion=false 供阅读进度写盘使用：进度变化不改变批注列表内容，
    // 若也 ++version，总览的内容指纹会误判「内容变了」而整表重建（滚动位置随之丢失）。
    if (options.bumpVersion !== false) {
      // [inklight/ver] 诊断：总览指纹含 store.version，任何计划外的 +1 都会让守卫失效。
      // 带 stack 是为了直接看到调用方；定位完成后可降为纯文本。
      diagLogStack(`[inklight/ver] +1 ${normalized.filePath}`);
      this.changeVersion += 1;
    }
  }

  async addHighlight(file: TFile, highlight: HighlightAnnotation): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const nextDocument: FileAnnotationDocument = {
      ...document,
      highlights: [...document.highlights, highlight].sort((a, b) => a.anchor.startOffset - b.anchor.startOffset),
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  async addComment(file: TFile, comment: CommentAnnotation): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const nextDocument: FileAnnotationDocument = {
      ...document,
      comments: [...document.comments, comment].sort((a, b) => a.anchor.startOffset - b.anchor.startOffset),
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  async addPdfHighlight(file: TFile, highlight: PdfHighlightAnnotation): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const nextDocument: FileAnnotationDocument = {
      ...document,
      pdfHighlights: [...document.pdfHighlights, highlight].sort((a, b) => a.anchor.pageNumber - b.anchor.pageNumber),
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  async addPdfComment(file: TFile, comment: PdfCommentAnnotation): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const nextDocument: FileAnnotationDocument = {
      ...document,
      pdfComments: [...document.pdfComments, comment].sort((a, b) => a.anchor.pageNumber - b.anchor.pageNumber),
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  async updatePdfComment(file: TFile, comment: PdfCommentAnnotation): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const nextDocument: FileAnnotationDocument = {
      ...document,
      pdfComments: document.pdfComments.map((item) => (item.id === comment.id ? comment : item)),
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  async updateComment(file: TFile, comment: CommentAnnotation): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const nextDocument: FileAnnotationDocument = {
      ...document,
      comments: document.comments.map((item) => (item.id === comment.id ? comment : item)),
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  async updateCommentContent(
    file: TFile,
    commentId: string,
    content: string,
    title?: string,
  ): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const now = new Date().toISOString();
    const nextDocument: FileAnnotationDocument = {
      ...document,
      comments: document.comments.map((item) => {
        if (item.id !== commentId) {
          return item;
        }

        return {
          ...item,
          title,
          content,
          updatedAt: now,
        };
      }),
      lastModified: now,
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  async updatePdfCommentContent(
    file: TFile,
    commentId: string,
    content: string,
    title?: string,
  ): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const now = new Date().toISOString();
    const nextDocument: FileAnnotationDocument = {
      ...document,
      pdfComments: document.pdfComments.map((item) => {
        if (item.id !== commentId) {
          return item;
        }

        return {
          ...item,
          title,
          content,
          updatedAt: now,
        };
      }),
      lastModified: now,
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  async removeAnnotation(file: TFile, annotationId: string): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const nextDocument: FileAnnotationDocument = {
      ...document,
      highlights: document.highlights.filter((item) => item.id !== annotationId),
      comments: document.comments.filter((item) => item.id !== annotationId),
      pdfHighlights: document.pdfHighlights.filter((item) => item.id !== annotationId),
      pdfComments: document.pdfComments.filter((item) => item.id !== annotationId),
      epubHighlights: document.epubHighlights.filter((item) => item.id !== annotationId),
      epubComments: document.epubComments.filter((item) => item.id !== annotationId),
      bookmarks: document.bookmarks.filter((item) => item.id !== annotationId),
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  /**
   * 写入某条批注的关系（空数组即清除）。id 可能落在任一数组里，故按数组类型统一 patch。
   * 关系只存「指向」不存对方内容：对方被删后这条数据仍然可读，不会级联失效。
   */
  async setRelations(
    file: TFile,
    annotationId: string,
    relations: AnnotationRelation[],
  ): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const next = relations.length > 0 ? relations : undefined;
    const patch = <T extends { id: string; relations?: AnnotationRelation[] }>(item: T): T =>
      item.id === annotationId ? { ...item, relations: next } : item;

    const nextDocument: FileAnnotationDocument = {
      ...document,
      highlights: document.highlights.map(patch),
      comments: document.comments.map(patch),
      pdfHighlights: document.pdfHighlights.map(patch),
      pdfComments: document.pdfComments.map(patch),
      epubHighlights: document.epubHighlights.map(patch),
      epubComments: document.epubComments.map(patch),
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  /** 追加一条有向关系；同一目标同一类型重复确认不会产生重复行 */
  async addRelation(
    file: TFile,
    annotationId: string,
    relation: AnnotationRelation,
  ): Promise<FileAnnotationDocument> {
    return this.patchRelations(file, annotationId, (existing) => [
      ...existing.filter(
        (item) => !(item.targetPath === relation.targetPath && item.targetId === relation.targetId && item.type === relation.type),
      ),
      relation,
    ]);
  }

  /** 移除指向某条批注的全部关系；断开关联时与标签一起清理，避免导出后残留死链接 */
  async removeRelation(
    file: TFile,
    annotationId: string,
    targetPath: string,
    targetId: string,
  ): Promise<FileAnnotationDocument> {
    return this.patchRelations(file, annotationId, (existing) =>
      existing.filter((item) => !(item.targetPath === targetPath && item.targetId === targetId)),
    );
  }

  private async patchRelations(
    file: TFile,
    annotationId: string,
    update: (existing: AnnotationRelation[]) => AnnotationRelation[],
  ): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const patchRelationsOf = <T extends { id: string; relations?: AnnotationRelation[] }>(item: T): T => {
      if (item.id !== annotationId) {
        return item;
      }
      const next = update(item.relations ?? []);
      return { ...item, relations: next.length > 0 ? next : undefined };
    };

    const nextDocument: FileAnnotationDocument = {
      ...document,
      highlights: document.highlights.map(patchRelationsOf),
      comments: document.comments.map(patchRelationsOf),
      pdfHighlights: document.pdfHighlights.map(patchRelationsOf),
      pdfComments: document.pdfComments.map(patchRelationsOf),
      epubHighlights: document.epubHighlights.map(patchRelationsOf),
      epubComments: document.epubComments.map(patchRelationsOf),
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  /**
   * 给一组批注写入同一份标签（覆盖式）。
   * 按 filePath 分组，每个文件只 saveDocument 一次，避免重复落盘。
   * tags 为空数组时删除字段，使数据回到「无标签」状态。
   */
  async setTags(refs: readonly TagRef[], tags: readonly string[]): Promise<void> {
    if (refs.length === 0) {
      return;
    }

    const nextTags = normalizeTags(tags);
    const grouped = new Map<string, Set<string>>();
    for (const ref of refs) {
      const path = this.normalizeVaultPath(ref.filePath);
      const ids = grouped.get(path) ?? new Set<string>();
      ids.add(ref.annotationId);
      grouped.set(path, ids);
    }

    for (const [path, ids] of grouped) {
      const file = this.app.vault.getAbstractFileByPath(path);
      if (!(file instanceof TFile)) {
        continue;
      }

      const document = await this.getDocument(file);
      const applyTags = <T extends { id: string; tags?: string[] }>(item: T): T => {
        if (!ids.has(item.id)) {
          return item;
        }
        const clone: T = { ...item };
        if (nextTags.length > 0) {
          clone.tags = [...nextTags];
        } else {
          delete clone.tags;
        }
        return clone;
      };

      const nextDocument: FileAnnotationDocument = {
        ...document,
        highlights: document.highlights.map(applyTags),
        comments: document.comments.map(applyTags),
        pdfHighlights: document.pdfHighlights.map(applyTags),
        pdfComments: document.pdfComments.map(applyTags),
        epubHighlights: document.epubHighlights.map(applyTags),
        epubComments: document.epubComments.map(applyTags),
        lastModified: new Date().toISOString(),
      };
      await this.saveDocument(nextDocument);
    }
  }

  /**
   * 统计某个标签实际影响的范围。索引给出候选文件，最终以 sidecar 里的批注为准：
   * 索引可能比 sidecar 旧（历史版本、手工改动），确认框不能拿过期数字吓用户。
   */
  async getTagUsage(key: string): Promise<TagUsage> {
    const target = tagKey(key);
    let fileCount = 0;
    let annotationCount = 0;

    for (const [filePath, entry] of Object.entries(this.index.files)) {
      if (!(entry.tags ?? []).includes(target)) {
        continue;
      }
      const file = this.app.vault.getAbstractFileByPath(filePath);
      if (!(file instanceof TFile)) {
        continue;
      }
      const document = await this.getDocument(file);
      const count = this.countTagInDocument(document, target);
      if (count > 0) {
        fileCount += 1;
        annotationCount += count;
      }
    }

    return { fileCount, annotationCount };
  }

  /**
   * 全局重命名标签：逐个文件改批注里的标签，再重建 tagNames。
   * 目标标签已存在时按 tagKey 合并（同一条批注只保留目标写法），不会把 12 个标签的上限撑爆。
   * 某个文件失败不会中断其余文件：失败的保留原标签并在结果里列出，避免「改一半还报成功」。
   */
  async renameTag(oldKeyRaw: string, newNameRaw: string): Promise<TagMutationResult> {
    const oldKey = tagKey(oldKeyRaw);
    const display = normalizeTag(newNameRaw);
    if (!oldKey || !display) {
      throw new Error("标签名为空或无效");
    }
    const newKey = tagKey(display);
    const result: TagMutationResult = {
      changedFiles: 0,
      changedAnnotations: 0,
      failed: [],
      newKey,
    };

    if (newKey === oldKey && display === this.getTagDisplayName(oldKey)) {
      return result;
    }

    const paths = Object.keys(this.index.files).filter((filePath) =>
      (this.index.files[filePath].tags ?? []).includes(oldKey),
    );

    // 先把新展示名写进 tagNames，后续 saveDocument 的 mergeTagNames 会保留它；
    // 旧 key 先留着，失败文件仍需保留旧展示名，最后统一按索引里实际存在的 key 重建。
    this.index = {
      ...this.index,
      tagNames: { ...(this.index.tagNames ?? {}), [newKey]: display },
    };

    for (const filePath of paths) {
      const file = this.app.vault.getAbstractFileByPath(filePath);
      if (!(file instanceof TFile)) {
        result.failed.push({ filePath, message: "源文件不存在" });
        continue;
      }

      try {
        const document = await this.getDocument(file);
        const { document: nextDocument, changed } = this.rewriteDocumentTags(document, (tags) => {
          const next: string[] = [];
          let replaced = false;
          for (const tag of tags) {
            if (tagKey(tag) === oldKey) {
              if (!replaced) {
                next.push(display);
                replaced = true;
              }
            } else {
              next.push(tag);
            }
          }
          return next;
        });

        if (changed > 0) {
          await this.saveDocument(nextDocument);
          result.changedFiles += 1;
          result.changedAnnotations += changed;
        }
      } catch (error) {
        result.failed.push({
          filePath,
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }

    await this.persistTagNames();
    return result;
  }

  /**
   * 全局删除标签：从所有批注上摘掉该标签，不删除任何批注或原文。
   * 与重命名同一套逐文件保存 + 失败汇总策略；单个文件失败时该文件的标签保留。
   */
  async deleteTag(keyRaw: string): Promise<TagMutationResult> {
    const target = tagKey(keyRaw);
    const result: TagMutationResult = {
      changedFiles: 0,
      changedAnnotations: 0,
      failed: [],
    };
    if (!target) {
      return result;
    }

    const paths = Object.keys(this.index.files).filter((filePath) =>
      (this.index.files[filePath].tags ?? []).includes(target),
    );

    for (const filePath of paths) {
      const file = this.app.vault.getAbstractFileByPath(filePath);
      if (!(file instanceof TFile)) {
        result.failed.push({ filePath, message: "源文件不存在" });
        continue;
      }

      try {
        const document = await this.getDocument(file);
        const { document: nextDocument, changed } = this.rewriteDocumentTags(
          document,
          (tags) => tags.filter((tag) => tagKey(tag) !== target),
        );

        if (changed > 0) {
          await this.saveDocument(nextDocument);
          result.changedFiles += 1;
          result.changedAnnotations += changed;
        }
      } catch (error) {
        result.failed.push({
          filePath,
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }

    await this.persistTagNames();
    return result;
  }

  /** 只改写有标签的批注；返回新文档与被改动的批注条数 */
  private rewriteDocumentTags(
    document: FileAnnotationDocument,
    rewrite: (tags: readonly string[]) => string[],
  ): { document: FileAnnotationDocument; changed: number } {
    let changed = 0;
    const apply = <T extends { tags?: string[] }>(item: T): T => {
      if (!item.tags || item.tags.length === 0) {
        return item;
      }
      const before = normalizeTags(item.tags);
      const after = normalizeTags(rewrite(before));
      if (before.length === after.length && before.every((tag, index) => tag === after[index])) {
        return item;
      }
      changed += 1;
      const clone = { ...item };
      if (after.length > 0) {
        clone.tags = after;
      } else {
        delete clone.tags;
      }
      return clone;
    };

    return {
      document: {
        ...document,
        highlights: document.highlights.map(apply),
        comments: document.comments.map(apply),
        pdfHighlights: document.pdfHighlights.map(apply),
        pdfComments: document.pdfComments.map(apply),
        epubHighlights: document.epubHighlights.map(apply),
        epubComments: document.epubComments.map(apply),
      },
      changed,
    };
  }

  /** 批注里出现某标签的次数（高亮与其笔记各算一条） */
  private countTagInDocument(document: FileAnnotationDocument, target: string): number {
    const items = [
      ...document.highlights,
      ...document.comments,
      ...document.pdfHighlights,
      ...document.pdfComments,
      ...document.epubHighlights,
      ...document.epubComments,
    ];
    return items.reduce(
      (count, item) => count + ((item.tags ?? []).some((tag) => tagKey(tag) === target) ? 1 : 0),
      0,
    );
  }

  /**
   * 按索引里实际存在的标签重建 tagNames。
   * saveDocument 的 mergeTagNames 只增不删，重命名/删除后必须走这一道，否则旧 key 会永远留在字典里。
   */
  private async persistTagNames(): Promise<void> {
    const previous = this.index.tagNames ?? {};
    const next: Record<string, string> = {};
    for (const entry of Object.values(this.index.files)) {
      for (const key of entry.tags ?? []) {
        if (!next[key]) {
          next[key] = previous[key] ?? key;
        }
      }
    }

    const same = Object.keys(next).length === Object.keys(previous).length
      && Object.entries(next).every(([key, value]) => previous[key] === value);
    if (same) {
      return;
    }

    this.index = { ...this.index, tagNames: next };
    await this.writeIndex(this.index);
    this.changeVersion += 1;
  }

  /**
   * 标签字典（含文件数），按文件数降序；数据来自内存索引，不读磁盘。
   * 会过滤掉源文件已删除的条目，保证「字典里的数字」与「点进去看到的文件」一致
   * （否则删除文件后左栏仍显示该标签，点进去却是空的）。
   */
  getTagDictionary(): TagDictionaryEntry[] {
    const counts = new Map<string, number>();
    for (const [filePath, entry] of Object.entries(this.index.files)) {
      if (!(this.app.vault.getAbstractFileByPath(filePath) instanceof TFile)) {
        continue;
      }
      for (const key of entry.tags ?? []) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }

    const names = this.index.tagNames ?? {};
    return Array.from(counts.entries())
      .map(([key, fileCount]) => ({ key, name: names[key] ?? key, fileCount }))
      .sort((left, right) => right.fileCount - left.fileCount || left.name.localeCompare(right.name));
  }

  /** 某标签命中的文件（已过滤掉源文件已删除的条目），按批注总数降序 */
  getFilesForTag(key: string): TaggedFileEntry[] {
    const result: TaggedFileEntry[] = [];
    for (const [filePath, entry] of Object.entries(this.index.files)) {
      if (!(entry.tags ?? []).includes(key)) {
        continue;
      }
      if (!(this.app.vault.getAbstractFileByPath(filePath) instanceof TFile)) {
        continue;
      }
      result.push({
        filePath,
        totalAnnotations:
          entry.highlightCount + entry.commentCount + entry.epubHighlightCount + entry.epubCommentCount,
      });
    }

    return result.sort(
      (left, right) =>
        right.totalAnnotations - left.totalAnnotations || left.filePath.localeCompare(right.filePath),
    );
  }

  /** 标签比较键 → 展示名，未登记时回退到 key 本身 */
  getTagDisplayName(key: string): string {
    return this.index.tagNames?.[key] ?? key;
  }

  /**
   * v1 → v2 索引升级。
   * 标签是 v2 新增字段，v1 数据不可能含标签，因此无需扫描 sidecar，
   * 只推进版本号并落盘即可，实测零耗时。
   */
  async ensureTagIndex(): Promise<boolean> {
    if (this.index.version >= 2) {
      return false;
    }

    this.index = {
      version: 2,
      files: this.index.files,
      tagNames: this.index.tagNames ?? {},
    };
    await this.writeIndex(this.index);
    return true;
  }

  /** 索引里有批注的文件路径快照。文件夹改名时用它按旧前缀反查整棵子树，不依赖逐文件 rename 事件。 */
  listIndexedPaths(): string[] {
    return Object.keys(this.index.files);
  }

  /**
   * 找出「索引记录的路径在库中已不存在、但能按唯一同名文件找到新位置」的条目。
   * 用于修复 Obsidian 没发 rename 事件（外部移动、同步盘整体替换、目录被外部搬运）导致的索引失联。
   * 只返回唯一匹配：零候选（真删除）或多候选（别处有同名文件）一律不碰，
   * 避免把批注挂到不相干的文件上。
   */
  findRelocatablePaths(): Array<{ oldPath: string; newPath: string; file: TFile }> {
    const byName = new Map<string, TFile[]>();
    for (const file of this.app.vault.getFiles()) {
      const name = file.path.split("/").pop();
      if (!name) {
        continue;
      }
      const bucket = byName.get(name);
      if (bucket) {
        bucket.push(file);
      } else {
        byName.set(name, [file]);
      }
    }

    const result: Array<{ oldPath: string; newPath: string; file: TFile }> = [];
    for (const oldPath of Object.keys(this.index.files)) {
      if (this.app.vault.getAbstractFileByPath(oldPath) instanceof TFile) {
        continue;
      }
      const name = oldPath.split("/").pop();
      if (!name) {
        continue;
      }
      const candidates = byName.get(name);
      if (!candidates || candidates.length !== 1) {
        continue;
      }
      const file = candidates[0];
      if (file.path === oldPath) {
        continue;
      }
      result.push({ oldPath, newPath: file.path, file });
    }
    return result;
  }

  /**
   * 从 sidecar 反向重建索引。sidecar 是批注的权威数据，索引只是查找表：
   * 索引损坏、移动后索引没落地、被同步盘旧快照覆盖，都能靠这一步整体自愈。
   *
   * 只读「没有被现存有效索引条目引用」的 sidecar，所以正常库等于零开销；
   * 产物只补/改索引，不删除任何 sidecar（真删除的文件由设置页手动清理）。
   */
  async rebuildIndexFromSidecars(): Promise<{ added: number; moved: number }> {
    let listing: { files: string[]; folders: string[] };
    try {
      listing = await this.app.vault.adapter.list(STORE_DIR);
    } catch (error) {
      console.warn("yh-inklight: 无法列出批注目录，跳过索引重建", error);
      return { added: 0, moved: 0 };
    }

    const fileExists = (path: string): boolean => this.app.vault.getAbstractFileByPath(path) instanceof TFile;

    // 已经被「有效索引条目」引用的 sidecar 不用再读
    const referenced = new Set<string>();
    // sidecar 文件名 → 指向它的失联索引 key（同一份文档在旧路径下的残留条目）
    const orphanBySidecar = new Map<string, string>();
    for (const [filePath, entry] of Object.entries(this.index.files)) {
      const sidecar = entry?.sidecarPath;
      if (!sidecar) {
        continue;
      }
      if (fileExists(filePath)) {
        referenced.add(sidecar);
      } else if (!orphanBySidecar.has(sidecar)) {
        orphanBySidecar.set(sidecar, filePath);
      }
    }

    const nextFiles: AnnotationIndex["files"] = { ...this.index.files };
    const relocatable: Array<{ oldPath: string; newPath: string; file: TFile }> = [];
    let added = 0;
    let changed = false;

    for (const sidecarPath of listing.files) {
      const lower = sidecarPath.toLowerCase();
      if (!lower.endsWith(".json") || referenced.has(sidecarPath)) {
        continue;
      }
      // index.json 本身 / 损坏备份 index.corrupt-*.json 不是批注
      const baseName = sidecarPath.split("/").pop() ?? "";
      if (/^index(\..*)?\.json$/i.test(baseName)) {
        continue;
      }

      let document: FileAnnotationDocument | null = null;
      try {
        document = await this.readJson<FileAnnotationDocument | null>(sidecarPath, null);
      } catch {
        continue;
      }
      if (!document || typeof document.filePath !== "string" || !document.filePath) {
        continue;
      }

      const documentPath = this.normalizeVaultPath(document.filePath);
      const staleKey = orphanBySidecar.get(sidecarPath);
      const exportSource = (staleKey ? this.index.files[staleKey] : undefined) ?? this.index.files[documentPath];

      if (fileExists(documentPath)) {
        nextFiles[documentPath] = {
          ...this.toIndexEntry(document, sidecarPath),
          ...pickExportFields(exportSource),
        };
        if (staleKey && staleKey !== documentPath) {
          delete nextFiles[staleKey];
          this.documents.delete(this.toCacheKey(staleKey));
        }
        added += 1;
        changed = true;
        continue;
      }

      // sidecar 里的路径已失效、但全库只有一个同名文件：交给 migrateFilePaths 物理搬迁
      const name = documentPath.split("/").pop();
      const candidates = name
        ? this.app.vault.getFiles().filter((file) => file.path.split("/").pop() === name)
        : [];
      if (candidates.length === 1) {
        relocatable.push({ oldPath: documentPath, newPath: candidates[0].path, file: candidates[0] });
      }
    }

    if (changed) {
      this.index = { ...this.index, files: nextFiles };
      await this.writeIndex();
      this.changeVersion += 1;
    }
    if (relocatable.length > 0) {
      await this.migrateFilePaths(relocatable);
    }

    this.needsIndexRebuild = false;
    return { added, moved: relocatable.length };
  }

  /**
   * 批量迁移改名/移动后的文件侧数据：sidecar、索引条目、摘录文件。
   * 逐条处理，但只在全部结束后写一次索引——移动整个文件夹可能是几百个文件，
   * 逐条 writeIndex 会把索引重写几百遍。
   * 单条失败不中断整批：否则前面的 sidecar 已经搬走、索引却一条都没落地，
   * 「全库」会整片空白（只能靠逐个打开文件把条目补回来）。
   */
  async migrateFilePaths(entries: Array<{ oldPath: string; newPath: string; file?: TFile }>): Promise<void> {
    let changed = false;
    let failed = 0;
    for (const { oldPath, newPath, file } of entries) {
      try {
        if (await this.migrateOne(oldPath, newPath, file)) {
          changed = true;
        }
      } catch (error) {
        failed += 1;
        console.error("[inklight/rename] 单条迁移失败", oldPath, "->", newPath, error);
      }
    }
    if (changed) {
      await this.writeIndex();
      this.changeVersion += 1;
    }
    if (failed > 0) {
      console.warn(`yh-inklight: ${failed} 个文件的批注路径迁移失败，其余已迁移`);
    }
  }

  /** 单文件改名的便捷入口（等价于一条批量迁移）。 */
  async migrateFilePath(oldPath: string, file: TFile): Promise<void> {
    await this.migrateFilePaths([{ oldPath, newPath: file.path, file }]);
  }

  /** 单条迁移；返回索引/侧数据是否真的发生变化。没加过批注的文件（无 sidecar）直接跳过。 */
  private async migrateOne(oldPath: string, newPath: string, _file?: TFile): Promise<boolean> {
    const normalizedOldPath = this.normalizeVaultPath(oldPath);
    const normalizedNewPath = this.normalizeVaultPath(newPath);
    if (normalizedOldPath === normalizedNewPath) {
      return false;
    }
    const oldSidecar = this.toSidecarPath(normalizedOldPath);
    const oldDocument = await this.readJson<FileAnnotationDocument | null>(oldSidecar, null);
    if (!oldDocument) {
      // 旧 sidecar 不在，但新路径下已经有 sidecar：说明 sidecar 早就搬完，
      // 只是索引没跟上（索引写盘丢失、被旧快照覆盖、进程中途被杀）。
      // 这时按新 sidecar 补索引条目，让迁移幂等、也让「全库」能重新看到它。
      return this.adoptMigratedSidecar(normalizedOldPath, normalizedNewPath);
    }

    const nextDocument: FileAnnotationDocument = {
      ...oldDocument,
      filePath: normalizedNewPath,
      // 改名/移动不改变内容，沿用旧哈希：批量移动整个文件夹时逐个重算会把每本书整读一遍
      fileHash: oldDocument.fileHash,
      lastModified: new Date().toISOString(),
    };

    await this.saveDocument(nextDocument, { writeIndex: false, carryExportFrom: normalizedOldPath });
    await this.deleteIfExists(oldSidecar);
    delete this.index.files[normalizedOldPath];
    this.documents.delete(this.toCacheKey(normalizedOldPath));

    // 同步迁移摘录导出文件（*-notes.md / 《名》摘录.md）：更新内部 source 路径引用 + 重命名文件。
    await this.migrateExcerptFile(normalizedOldPath, normalizedNewPath);
    return true;
  }

  /**
   * 旧路径 sidecar 已不存在时，尝试认领新路径上的 sidecar：
   * 文件内容不动（已经是对的），只把索引条目从旧路径搬过来，并带上反查指针。
   */
  private async adoptMigratedSidecar(oldPath: string, newPath: string): Promise<boolean> {
    const newSidecar = this.toSidecarPath(newPath);
    if (newSidecar === this.toSidecarPath(oldPath)) {
      return false;
    }
    const existing = await this.readJson<FileAnnotationDocument | null>(newSidecar, null);
    if (!existing) {
      return false;
    }
    if (existing.filePath !== newPath) {
      await this.saveDocument(
        { ...existing, filePath: newPath },
        { writeIndex: false, carryExportFrom: oldPath },
      );
    } else {
      this.index = {
        ...this.index,
        files: {
          ...this.index.files,
          [newPath]: {
            ...this.toIndexEntry(existing, newSidecar),
            ...pickExportFields(this.index.files[oldPath] ?? this.index.files[newPath]),
          },
        },
      };
    }
    delete this.index.files[oldPath];
    this.documents.delete(this.toCacheKey(oldPath));
    return true;
  }

  /**
   * 重命名/移动源文件后，把对应的摘录导出文件一并迁移：
   * 1. 文件名从旧 basename 派生改为新 basename 派生（兼容 {-notes.md} 与 《名》摘录.md 两种历史格式）；
   * 2. 文件内容里所有指向旧路径的 source 引用（标题、[[wikilink]]、data-yh-source-path）替换为新路径。
   * 摘录文件不存在时静默跳过。
   */
  private async migrateExcerptFile(oldPath: string, newPath: string): Promise<void> {
    if (oldPath === newPath) {
      return;
    }
    const oldBase = oldPath.replace(/\.[^.]+$/, "");
    const newBase = newPath.replace(/\.[^.]+$/, "");
    const parent = newPath.split(/[\\/]/).slice(0, -1).join("/") || "/";
    // 候选文件名：v0.16.3 起统一 {basename}-notes.md；早期为 《basename》摘录.md
    const candidates = [
      `${oldBase.split(/[\\/]/).pop()}-notes.md`,
      `《${oldBase.split(/[\\/]/).pop()}》摘录.md`,
    ];
    for (const candidate of candidates) {
      const candidatePath = normalizePath(`${parent}/${candidate}`);
      const excerptFile = this.app.vault.getAbstractFileByPath(candidatePath);
      if (!(excerptFile instanceof TFile)) {
        continue;
      }
      try {
        const content = await this.app.vault.read(excerptFile);
        // 替换内容中所有旧路径引用（标题、wikilink、hidden anchor）
        const updated = content.split(oldPath).join(newPath);
        const newName = candidate.replace(oldBase.split(/[\\/]/).pop()!, newBase.split(/[\\/]/).pop()!);
        const targetPath = normalizePath(`${parent}/${newName}`);
        if (updated !== content) {
          await this.app.vault.modify(excerptFile, updated);
        }
        if (targetPath !== candidatePath && !this.app.vault.getAbstractFileByPath(targetPath)) {
          await this.app.vault.rename(excerptFile, targetPath);
        }
      } catch (error) {
        console.warn("yh-inklight: migrate excerpt file failed", candidatePath, error);
      }
    }
  }

  // ===== EPUB 标注 CRUD =====

  async addEpubHighlight(file: TFile, highlight: EpubHighlightAnnotation): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const nextDocument: FileAnnotationDocument = {
      ...document,
      epubHighlights: [...document.epubHighlights, highlight],
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  async addEpubComment(file: TFile, comment: EpubCommentAnnotation): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const nextDocument: FileAnnotationDocument = {
      ...document,
      epubComments: [...document.epubComments, comment],
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  async updateEpubComment(file: TFile, comment: EpubCommentAnnotation): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const nextDocument: FileAnnotationDocument = {
      ...document,
      epubComments: document.epubComments.map((item) => (item.id === comment.id ? comment : item)),
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  /**
   * 原位更新一条 epub 划线（颜色/样式/标签）。
   * 给「只打标签、不写笔记」的场景用：高亮不必被迫转成 comment。
   */
  async updateEpubHighlight(file: TFile, highlight: EpubHighlightAnnotation): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const nextDocument: FileAnnotationDocument = {
      ...document,
      epubHighlights: document.epubHighlights.map((item) => (item.id === highlight.id ? highlight : item)),
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  // ===== EPUB 进度 =====

  async getEpubProgress(file: TFile): Promise<EpubReadingProgress | null> {
    const cacheKey = this.toCacheKey(file.path);
    const cached = this.documents.get(cacheKey);
    if (cached) {
      return cached.epubProgress ?? null;
    }
    const sidecarPath = this.toSidecarPath(file.path);
    const sidecar = await this.readJson<FileAnnotationDocument | null>(sidecarPath, null);
    if (!sidecar) {
      return null;
    }
    const normalized = this.normalizeDocument(sidecar, this.normalizeVaultPath(file.path));
    this.documents.set(cacheKey, normalized);
    return normalized.epubProgress ?? null;
  }

  async saveEpubProgress(file: TFile, progress: EpubReadingProgress): Promise<void> {
    const document = await this.getDocument(file);
    await this.saveDocument(
      {
        ...document,
        epubProgress: progress,
        lastModified: new Date().toISOString(),
      },
      // 阅读进度不改变批注列表内容，不 bump version：否则总览指纹守卫失效，
      // 跳进书里看一会儿再回来就被整表重建（浏览位置丢失）
      { bumpVersion: false },
    );
  }
  // ===== PDF 进度 =====

  async getPdfProgress(file: TFile): Promise<PdfReadingProgress | null> {
    const document = await this.getDocument(file);
    return document.pdfProgress ?? null;
  }

  async savePdfProgress(file: TFile, progress: PdfReadingProgress): Promise<void> {
    const document = await this.getDocument(file);
    await this.saveDocument(
      {
        ...document,
        pdfProgress: progress,
        lastModified: new Date().toISOString(),
      },
      { bumpVersion: false },
    );
  }

  // ===== 书签（EPUB/PDF 通用）=====

  async addBookmark(file: TFile, bookmark: ReadingBookmark): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const nextDocument: FileAnnotationDocument = {
      ...document,
      bookmarks: [...document.bookmarks, bookmark],
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  async removeBookmark(file: TFile, bookmarkId: string): Promise<FileAnnotationDocument> {
    const document = await this.getDocument(file);
    const nextDocument: FileAnnotationDocument = {
      ...document,
      bookmarks: document.bookmarks.filter((item) => item.id !== bookmarkId),
      lastModified: new Date().toISOString(),
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }

  /**
   * 找出导出笔记里已无对应批注的块：删批注后导出块不会自动消失（故意的，防止误删手写内容），
   * 这里只报告、不删除，交给用户决定。同一篇导出笔记可能聚合多个源文件，按 notePath 归并统计。
   */
  async findOrphanBlocks(): Promise<Array<{ notePath: string; blockIds: string[] }>> {
    const report: Array<{ notePath: string; blockIds: string[] }> = [];
    const handled = new Set<string>();

    for (const entry of Object.values(this.index.files)) {
      const notePath = entry.derivedNotePath;
      if (!notePath || handled.has(notePath)) {
        continue;
      }
      handled.add(notePath);
      const note = this.app.vault.getAbstractFileByPath(notePath);
      if (!(note instanceof TFile)) {
        continue;
      }

      const content = await this.app.vault.cachedRead(note);
      const present = new Set(
        [...content.matchAll(/<!--\s*inklight:block:([^:\s]+):start\s*-->/g)].map((match) => match[1]),
      );
      const expected = new Set<string>();
      for (const [otherPath, other] of Object.entries(this.index.files)) {
        if (other.derivedNotePath !== notePath) {
          continue;
        }
        // 必须以「当前批注」为准，不能读索引里的 blockIds：删批注时索引指针会保留旧值，
        // 拿它比对等于永远看不到孤儿块。
        const otherFile = this.app.vault.getAbstractFileByPath(otherPath);
        if (!(otherFile instanceof TFile)) {
          continue;
        }
        for (const blockId of Object.values(blockIdMap(await this.getDocument(otherFile)))) {
          expected.add(blockId);
        }
      }

      const blockIds = [...present].filter((blockId) => !expected.has(blockId));
      if (blockIds.length > 0) {
        report.push({ notePath, blockIds });
      }
    }

    return report;
  }

  /** 已生成的原子卡路径（null 表示还没提炼过） */
  getAtomCard(filePath: string, annotationId: string): string | null {
    return this.index.files[this.normalizeVaultPath(filePath)]?.atomCards?.[annotationId] ?? null;
  }

  /**
   * 把一条批注提炼成原子卡：一个想法一个文件，正文是用户自己写的那句。
   * 只新建文件、不碰 sidecar；靠索引里的 atomCards 去重，重复点只会打开已有卡片。
   *
   * 卡片是独立资产，不是批注的缓存：抽卡是一次性分叉，之后与批注互不同步——
   * 批注改了不会回流到卡片，卡片里的内容也不会被再次提炼覆盖。因此这里只新建、
   * 绝不修改或删除已存在的卡片；索引指针失效时靠 frontmatter 的 inklightId 认回同一张卡。
   * 卡片被用户删掉后指针仍在，下次点会重新生成——这是找回入口，不是「卡片可丢弃」的许可。
   *
   * 正文为空（content 只有空白）时直接返回 empty、不落盘：卡片正文只放用户自己的话，
   * 划线原文在 source 链接里，空正文的卡片没有任何信息量。
   * 视图层已按 canExtractAtomCard 拦住按钮，这里是最后一道兜底，防止任何新入口漏过。
   */
  async createAtomCard(
    file: TFile,
    input: AtomCardInput,
    folder: string,
  ): Promise<AtomCardResult> {
    if (!input.content.trim()) {
      return { status: "empty" };
    }

    const normalizedPath = this.normalizeVaultPath(file.path);
    const dir = normalizePath(folder.trim() || DEFAULT_ATOM_CARD_FOLDER);

    // 一级：索引快路径
    const indexed = this.getAtomCard(normalizedPath, input.annotationId);
    if (indexed && this.app.vault.getAbstractFileByPath(indexed) instanceof TFile) {
      return { status: "exists", path: indexed };
    }

    // 二级：扫目录兜底。改名、搬目录、索引丢失、同步冲突后指针都会失效，
    // 但卡片 frontmatter 里的 inklightId 不会变——认出它就等于认出同一张卡，顺手修回指针。
    const key = atomCardId(input);
    const scanned = await this.findAtomCardByScan(dir, key);
    if (scanned) {
      await this.rememberAtomCard(normalizedPath, input.annotationId, scanned);
      return { status: "exists", path: scanned };
    }

    // 三级：新建。只新建、绝不覆盖已有文件
    if (!(await this.app.vault.adapter.exists(dir))) {
      await this.app.vault.createFolder(dir);
    }

    const path = await this.uniqueAtomCardPath(dir, atomCardBaseName(input));
    await this.app.vault.create(path, renderAtomCard(this.index.files[normalizedPath], input, normalizedPath));
    if (this.atomCardScan?.dir === dir) {
      this.atomCardScan.paths.set(key, path);
    }
    await this.rememberAtomCard(normalizedPath, input.annotationId, path);

    return { status: "created", path };
  }

  /**
   * 把「批注 → 卡片」指针写回索引。索引只是缓存、不是真相：
   * 指针没变就不写盘，避免每次点提炼都产生一次无意义的 IO。
   */
  private async rememberAtomCard(filePath: string, annotationId: string, cardPath: string): Promise<void> {
    const entry = this.index.files[filePath];
    if (!entry || entry.atomCards?.[annotationId] === cardPath) {
      return;
    }
    this.index = {
      ...this.index,
      version: 3,
      files: {
        ...this.index.files,
        [filePath]: {
          ...entry,
          atomCards: { ...(entry.atomCards ?? {}), [annotationId]: cardPath },
        },
      },
    };
    await this.writeIndex();
  }

  /**
   * 在卡片目录里按 inklightId 找卡片。只在索引失效时走这条慢路径。
   * 命中结果缓存；缓存复用前先确认文件还在——卡片改名后旧路径必然失效，
   * 一次自校验就能发现并重扫，不必监听 rename 事件。只缓存命中，空结果不缓存：
   * 「现在没有」随时会变成「刚被人放进来一张」。
   */
  private async findAtomCardByScan(dir: string, key: string): Promise<string | null> {
    const cached = this.atomCardScan?.dir === dir ? this.atomCardScan.paths.get(key) : undefined;
    if (cached) {
      if (this.app.vault.getAbstractFileByPath(cached) instanceof TFile) {
        return cached;
      }
      this.atomCardScan = null;
    }

    const paths = new Map<string, string>();
    const prefix = `${dir}/`;
    for (const file of this.app.vault.getMarkdownFiles()) {
      if (!file.path.startsWith(prefix)) {
        continue;
      }
      try {
        const id = readAtomCardId(await this.app.vault.cachedRead(file));
        if (id && !paths.has(id)) {
          paths.set(id, file.path);
        }
      } catch {
        // 单张卡读不出来不该挡住抽卡：扫描只是兜底，跳过继续
      }
    }
    this.atomCardScan = paths.size > 0 ? { dir, paths } : null;
    return paths.get(key) ?? null;
  }

  private async uniqueAtomCardPath(dir: string, baseName: string): Promise<string> {
    for (let index = 1; index <= 50; index += 1) {
      const path = normalizePath(`${dir}/${index === 1 ? baseName : `${baseName} ${index}`}.md`);
      if (!(await this.app.vault.adapter.exists(path))) {
        return path;
      }
    }
    throw new AnnotationStoreWriteError(
      normalizePath(`${dir}/${baseName}.md`),
      new Error("同一标题的卡片过多，请换一个想法内容后重试"),
    );
  }

  /** 反查指针：这批批注落在哪篇导出笔记（notePath 为 null 表示还没导出过） */
  getExportRecord(filePath: string): {
    notePath: string | null;
    blockIds: Record<string, string>;
    mocPaths: string[];
    exportedAt: string | null;
  } {
    const entry = this.index.files[this.normalizeVaultPath(filePath)];
    return {
      notePath: entry?.derivedNotePath ?? null,
      blockIds: entry?.blockIds ?? {},
      mocPaths: entry?.mocPaths ?? [],
      exportedAt: entry?.exportedAt ?? null,
    };
  }

  /**
   * 导出完成后回写反查指针。只写索引、不碰 sidecar：
   * sidecar 是批注真相源，导出落点是派生信息，索引丢了重新导一次就能恢复。
   */
  private async recordExportTargets(
    targets: Map<string, { notePath: string; blockIds: Record<string, string> }>,
    options?: { moc?: boolean },
  ): Promise<void> {
    if (targets.size === 0) {
      return;
    }
    const files = { ...this.index.files };
    const exportedAt = new Date().toISOString();
    let changed = false;

    for (const [filePath, target] of targets) {
      const entry = files[filePath];
      if (!entry) {
        continue;
      }
      if (options?.moc) {
        const previous = entry.mocPaths ?? [];
        if (previous.includes(target.notePath)) {
          continue;
        }
        files[filePath] = { ...entry, mocPaths: [...previous, target.notePath], exportedAt };
      } else {
        files[filePath] = { ...entry, derivedNotePath: target.notePath, blockIds: target.blockIds, exportedAt };
      }
      changed = true;
    }

    if (!changed) {
      return;
    }
    this.index = { ...this.index, version: 3, files };
    await this.writeIndex();
  }

  /** 关系渲染用：目标源文件 → 它的导出笔记路径；没有导出过就返回 null（走协议链接兜底） */
  private resolveTargetNote = (sourcePath: string): string | null =>
    this.index.files[this.normalizeVaultPath(sourcePath)]?.derivedNotePath ?? null;

  async exportNotes(file: TFile, format: AnnotationExportFormat = "summary", obTagBridge = false): Promise<TFile> {
    const document = await this.getDocument(file);
    const baseName = file.basename || file.name.replace(/\.md$/i, "");
    const suffix = format === "summary" ? "" : `-${format}`;
    const targetPath = normalizePath(`${file.parent?.path ?? ""}/${baseName}-notes${suffix}.md`);
    const lines = buildExportLines(
      `Notes for ${file.path}`,
      [{ filePath: file.path, document }],
      format,
      obTagBridge,
      "full",
      this.resolveTargetNote,
    );

    const existing = this.app.vault.getAbstractFileByPath(targetPath);
    const target = existing instanceof TFile
      ? (await this.app.vault.modify(existing, mergeExportDocument(await this.app.vault.cachedRead(existing), lines.join("\n"), obTagBridge)), existing)
      : await this.app.vault.create(targetPath, lines.join("\n"));

    await this.recordExportTargets(
      new Map([[document.filePath, { notePath: target.path, blockIds: blockIdMap(document) }]]),
    );
    return target;
  }

  async exportAllNotes(format: AnnotationExportFormat = "summary", obTagBridge = false): Promise<TFile> {
    const documents = await this.getIndexedDocuments();
    const suffix = format === "summary" ? "" : `-${format}`;
    const targetPath = normalizePath(`inklight-all-notes${suffix}.md`);
    const sources = documents.map((document) => ({ filePath: document.filePath, document }));
    const lines = buildExportLines("墨光批注全库汇总", sources, format, obTagBridge, "marker-only", this.resolveTargetNote);

    const existing = this.app.vault.getAbstractFileByPath(targetPath);
    const target = existing instanceof TFile
      ? (await this.app.vault.modify(existing, mergeExportDocument(await this.app.vault.cachedRead(existing), lines.join("\n"), obTagBridge)), existing)
      : await this.app.vault.create(targetPath, lines.join("\n"));

    const targets = new Map<string, { notePath: string; blockIds: Record<string, string> }>();
    for (const document of documents) {
      const blockIds = blockIdMap(document);
      if (Object.keys(blockIds).length > 0) {
        targets.set(document.filePath, { notePath: target.path, blockIds });
      }
    }
    await this.recordExportTargets(targets);
    return target;
  }

  /**
   * 按标签导出 MOC 页：把带该标签的全部批注写成 vault 根 MOC/<标签>.md。
   * 目标已存在且非墨光生成时拒绝覆盖（skipped-foreign）；是墨光生成页则按 exportAllNotes 同款规则刷新。
   */
  async exportTagMoc(tagKeyFilter: string, format: AnnotationExportFormat = "summary", obTagBridge = false): Promise<ExportTagMocResult> {
    const documents = await this.getIndexedDocuments();
    const sources = documents.map((document) => ({ filePath: document.filePath, document }));
    const filterKey = tagKey(tagKeyFilter);
    const matched = sources
      .flatMap((source) => collectExportEntries(source))
      .filter((entry) => entry.tags.some((item) => tagKey(item) === filterKey));
    if (!matched.length) {
      return { status: "empty" };
    }

    const displayName = this.getTagDictionary().find((item) => item.key === filterKey)?.name ?? filterKey;
    const entries = obTagBridge ? matched : matched.map((entry) => ({ ...entry, tags: [] }));
    const frontmatter = obTagBridge ? renderTagFrontmatter(entries, "marker-only", toObsidianTag(tagKeyFilter) ?? undefined) : [];
    const rendered =
      format === "by-color"
        ? renderByColor(entries, this.resolveTargetNote)
        : format === "notes-only"
          ? renderNotesOnly(entries, this.resolveTargetNote)
          : format === "reading-notes"
            ? renderReadingNotes(entries, this.resolveTargetNote)
            : renderSummary(entries, this.resolveTargetNote);
    const lines = [
      ...frontmatter,
      `# ${displayName}`,
      "",
      `Exported: ${new Date().toISOString()} · 共 ${matched.length} 条批注`,
      "",
      ...rendered,
    ];

    const targetPath = normalizePath(`${MOC_DIR}/${toTagFileName(filterKey)}.md`);
    const existing = this.app.vault.getAbstractFileByPath(targetPath);
    if (existing instanceof TFile) {
      if (!isGeneratedMocPage(await this.app.vault.cachedRead(existing), displayName)) {
        return { status: "skipped-foreign", path: targetPath };
      }
      const generated = lines.join("\n");
      const content = mergeExportDocument(await this.app.vault.cachedRead(existing), generated, obTagBridge);
      await this.app.vault.modify(existing, content);
      await this.recordMocTargets(matched.map((entry) => entry.sourcePath), existing.path);
      return { status: "written", file: existing };
    }

    await this.ensureMocDir();
    const file = await this.app.vault.create(targetPath, lines.join("\n"));
    await this.recordMocTargets(matched.map((entry) => entry.sourcePath), file.path);
    return { status: "written", file };
  }

  private async recordMocTargets(sources: string[], notePath: string): Promise<void> {
    const targets = new Map<string, { notePath: string; blockIds: Record<string, string> }>();
    for (const sourcePath of sources) {
      targets.set(sourcePath, { notePath, blockIds: {} });
    }
    await this.recordExportTargets(targets, { moc: true });
  }

  private async ensureMocDir(): Promise<void> {
    const existing = this.app.vault.getAbstractFileByPath(MOC_DIR);
    if (existing) {
      if (existing instanceof TFile) {
        new Notice(`无法创建文件夹：vault 根目录已存在同名文件 ${MOC_DIR}`);
        throw new AnnotationStoreWriteError(MOC_DIR, new Error("A file with the same name already exists"));
      }
      return;
    }
    await this.app.vault.createFolder(MOC_DIR);
  }

  async testWriteAccess(): Promise<string> {
    await this.ensureStoreDir();
    const testPath = normalizePath(`${STORE_DIR}/.write-test.json`);
    const payload = JSON.stringify({ ok: true, timestamp: new Date().toISOString() }, null, 2);

    try {
      await this.app.vault.adapter.write(testPath, payload);
      const persisted = await this.app.vault.adapter.read(testPath);
      if (persisted !== payload) {
        throw new Error("Write test content mismatch");
      }
      await this.deleteIfExists(testPath);
      return testPath;
    } catch (error) {
      new Notice(`墨光批注存储测试失败：${testPath}`);
      throw new AnnotationStoreWriteError(testPath, error);
    }
  }


  async hashFile(file: TFile): Promise<string> {
    if (file.extension === "md") {
      return this.hashString(await this.app.vault.cachedRead(file));
    }

    const bytes = await this.app.vault.readBinary(file);
    return this.hashBytes(bytes);
  }

  toSidecarPath(filePath: string): string {
    const legacyPath = this.toLegacySidecarPath(filePath);
    const legacyName = legacyPath.split("/").pop() ?? "";
    if (legacyName.length <= MAX_LEGACY_SIDECAR_NAME_LENGTH) {
      return legacyPath;
    }

    return this.toCompactSidecarPath(filePath);
  }

  private toLegacySidecarPath(filePath: string): string {
    const safeName = this.normalizeVaultPath(filePath)
      .toLowerCase()
      .split(/[\\/]/)
      .map((part) => encodeURIComponent(part))
      .join("__");
    return normalizePath(`${STORE_DIR}/${safeName}.json`);
  }

  private toCompactSidecarPath(filePath: string): string {
    const normalizedPath = this.normalizeVaultPath(filePath).toLowerCase();
    const fileName = normalizedPath.split(/[\\/]/).pop() ?? "annotation";
    const encodedName = encodeURIComponent(fileName).replace(/%/g, "_").replace(/[^a-z0-9._-]/g, "_");
    const prefix = encodedName.slice(0, MAX_COMPACT_SIDECAR_PREFIX_LENGTH).replace(/[._-]+$/g, "") || "annotation";
    return normalizePath(`${STORE_DIR}/${prefix}--${hashPath(normalizedPath)}.json`);
  }

  private async createEmptyDocument(file: TFile): Promise<FileAnnotationDocument> {
    return {
      filePath: this.normalizeVaultPath(file.path),
      fileHash: "",
      lastModified: new Date().toISOString(),
      highlights: [],
      comments: [],
      pdfHighlights: [],
      pdfComments: [],
      epubHighlights: [],
      epubComments: [],
      bookmarks: [],
      canvasNodes: [],
    };
  }

  private normalizeDocument(document: FileAnnotationDocument, filePath: string): FileAnnotationDocument {
    return {
      filePath,
      fileHash: document.fileHash ?? "",
      lastModified: document.lastModified ?? new Date().toISOString(),
      highlights: (document.highlights ?? []).map((item) => this.sanitizeTags(item)),
      comments: (document.comments ?? []).map((item) => this.sanitizeTags(item)),
      pdfHighlights: (document.pdfHighlights ?? []).map((item) => this.sanitizeTags(item)),
      pdfComments: (document.pdfComments ?? []).map((item) => this.sanitizeTags(item)),
      epubHighlights: (document.epubHighlights ?? []).map((item) => this.sanitizeTags(item)),
      epubComments: (document.epubComments ?? []).map((item) => this.sanitizeTags(item)),
      epubProgress: document.epubProgress,
      pdfProgress: document.pdfProgress,
      bookmarks: document.bookmarks ?? [],
      canvasBinding: document.canvasBinding,
      canvasNodes: document.canvasNodes ?? [],
    };
  }

  /**
   * 标签清洗：归一化 + 去重 + 截断；结果为空时删掉字段，
   * 使「无标签」与「老数据」在 JSON 层面完全一致（无需迁移脚本）。
   */
  private sanitizeTags<T extends { tags?: string[] }>(item: T): T {
    if (!item || item.tags === undefined) {
      return item;
    }

    const tags = normalizeTags(item.tags);
    if (tags.length > 0) {
      return { ...item, tags };
    }

    const clone = { ...item };
    delete clone.tags;
    return clone;
  }

  /** 汇总一份文档里出现过的标签：比较键 → 用户最初写法的展示名 */
  private collectTagDisplayNames(document: FileAnnotationDocument): Map<string, string> {
    const names = new Map<string, string>();
    const push = (tags?: string[]) => {
      for (const tag of tags ?? []) {
        const key = tagKey(tag);
        if (key && !names.has(key)) {
          names.set(key, tag);
        }
      }
    };

    for (const item of document.highlights) push(item.tags);
    for (const item of document.comments) push(item.tags);
    for (const item of document.pdfHighlights) push(item.tags);
    for (const item of document.pdfComments) push(item.tags);
    for (const item of document.epubHighlights) push(item.tags);
    for (const item of document.epubComments) push(item.tags);

    return names;
  }

  /** 把本文档的标签并入全局标签字典，保留最早出现的展示名 */
  private mergeTagNames(document: FileAnnotationDocument, entry: AnnotationIndexEntry): Record<string, string> {
    const names: Record<string, string> = { ...(this.index.tagNames ?? {}) };
    const keys = entry.tags ?? [];
    if (keys.length === 0) {
      return names;
    }

    const displayNames = this.collectTagDisplayNames(document);
    for (const key of keys) {
      if (!names[key]) {
        names[key] = displayNames.get(key) ?? key;
      }
    }
    return names;
  }

  private toIndexEntry(document: FileAnnotationDocument, sidecarPath: string): AnnotationIndexEntry {
    const tagKeys = sortTagKeys(Array.from(this.collectTagDisplayNames(document).keys()));
    return {
      filePath: document.filePath,
      sidecarPath,
      fileHash: document.fileHash,
      highlightCount: document.highlights.length + document.pdfHighlights.length,
      commentCount: document.comments.length + document.pdfComments.length,
      epubHighlightCount: document.epubHighlights.length,
      epubCommentCount: document.epubComments.length,
      bookmarkCount: document.bookmarks.length,
      updatedAt: document.lastModified,
      ...(tagKeys.length > 0 ? { tags: tagKeys } : {}),
    };
  }

  private async ensureStoreDir(): Promise<void> {
    await this.ensureDir(STORE_DIR);
  }

  private async ensureDir(path: string): Promise<void> {
    const normalizedPath = normalizePath(path);
    if (!(await this.app.vault.adapter.exists(normalizedPath))) {
      await this.app.vault.adapter.mkdir(normalizedPath);
    }
  }

  private async writeIndex(nextIndex: AnnotationIndex = this.index): Promise<void> {
    await this.ensureStoreDir();
    await this.app.vault.adapter.write(INDEX_PATH, JSON.stringify(nextIndex, null, 2));
  }

  private verifyPersistedDocument(expected: FileAnnotationDocument, persisted: FileAnnotationDocument, sidecarPath: string): void {
    const normalizedPersisted = this.normalizeDocument(persisted, expected.filePath);
    const countsMatch =
      normalizedPersisted.highlights.length === expected.highlights.length &&
      normalizedPersisted.comments.length === expected.comments.length &&
      normalizedPersisted.pdfHighlights.length === expected.pdfHighlights.length &&
      normalizedPersisted.pdfComments.length === expected.pdfComments.length &&
      normalizedPersisted.epubHighlights.length === expected.epubHighlights.length &&
      normalizedPersisted.epubComments.length === expected.epubComments.length &&
      normalizedPersisted.bookmarks.length === expected.bookmarks.length;

    if (
      normalizedPersisted.filePath !== expected.filePath ||
      normalizedPersisted.lastModified !== expected.lastModified ||
      !countsMatch
    ) {
      throw new Error(`Persisted sidecar verification failed: ${sidecarPath}`);
    }
  }

  private async readJson<T>(
    path: string,
    fallback: T,
    options: { allowCorruptFallback?: boolean } = {},
  ): Promise<T> {
    const normalizedPath = normalizePath(path);
    if (!(await this.app.vault.adapter.exists(normalizedPath))) {
      return fallback;
    }

    try {
      return JSON.parse(await this.app.vault.adapter.read(normalizedPath)) as T;
    } catch (error) {
      if (options.allowCorruptFallback) {
        return fallback;
      }
      new Notice(`墨光批注无法读取 ${normalizedPath}，已停止写入以保护批注数据。`);
      throw new AnnotationStoreReadError(normalizedPath, error);
    }
  }

  private async readExistingJson<T>(path: string): Promise<T> {
    const normalizedPath = normalizePath(path);
    if (!(await this.app.vault.adapter.exists(normalizedPath))) {
      throw new Error(`Expected JSON file does not exist: ${normalizedPath}`);
    }

    return JSON.parse(await this.app.vault.adapter.read(normalizedPath)) as T;
  }

  private async deleteIfExists(path: string): Promise<void> {
    const normalizedPath = normalizePath(path);
    if (await this.app.vault.adapter.exists(normalizedPath)) {
      await this.app.vault.adapter.remove(normalizedPath);
    }
  }

  private normalizeVaultPath(filePath: string): string {
    return normalizePath(filePath);
  }

  private toCacheKey(filePath: string): string {
    return this.normalizeVaultPath(filePath).toLowerCase();
  }

  private async hashString(content: string): Promise<string> {
    return this.hashBytes(new TextEncoder().encode(content));
  }

  private async hashBytes(bytes: BufferSource): Promise<string> {
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }
}

function hashPath(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/** 关系渲染时的目标导出笔记解析器：拿得到就写成块链接（Graph 有边），拿不到退回协议链接 */
type ResolveTargetNote = (sourcePath: string) => string | null;

function buildExportLines(
  title: string,
  sources: ExportDocumentSource[],
  format: AnnotationExportFormat,
  obTagBridge: boolean,
  frontmatterMode: "full" | "marker-only",
  resolveTargetNote?: ResolveTargetNote,
): string[] {
  const rawEntries = sources.flatMap((source) => collectExportEntries(source));
  // 开关关闭时清空 tags，保证所有 render 分支的输出与改造前逐字一致
  const entries = obTagBridge ? rawEntries : rawEntries.map((entry) => ({ ...entry, tags: [] }));
  const frontmatter = obTagBridge ? renderTagFrontmatter(entries, frontmatterMode) : [];
  const lines = [...frontmatter, `# ${title}`, "", `Exported: ${new Date().toISOString()}`, ""];

  if (!entries.length) {
    return [...lines, "No annotations found.", ""];
  }

  if (format === "by-color") {
    return [...lines, ...renderByColor(entries, resolveTargetNote)];
  }

  if (format === "notes-only") {
    return [...lines, ...renderNotesOnly(entries, resolveTargetNote)];
  }

  if (format === "reading-notes") {
    return [...lines, ...renderReadingNotes(entries, resolveTargetNote)];
  }

  return [...lines, ...renderSummary(entries, resolveTargetNote)];
}

/** 原子卡默认落点；settings.atomCardFolder 留空时用它（v0.19.15 前叫「卡片」，改名不影响已生成的卡） */
const DEFAULT_ATOM_CARD_FOLDER = "原子笔记";

/** 卡片文件名：取想法第一句，去掉文件名非法字符；正文为空时退回被划原文 */
function atomCardBaseName(input: AtomCardInput): string {
  const firstLine = input.content.split(/\r?\n/).find((line) => line.trim()) ?? "";
  const raw = (firstLine || input.quote).trim();
  const cleaned = raw.replace(/[\\/:*?"<>|#^[\]]/g, "").replace(/\s+/g, " ").trim();
  return cleaned.slice(0, 24).trim() || "想法";
}

/**
 * 卡片的永久身份：与导出块 id 同一套编号（`${mode}-${annotationId}`）。
 * 批注 id 是 crypto.randomUUID()，全局唯一，所以不需要再拼源文件路径。
 * 它写在 frontmatter 里而不是文件名上——文件名是标题，想法变了就该改，
 * 而 inklightId 一旦写下就永不变化，改名/搬家/索引丢失都不影响认卡。
 */
function atomCardId(input: Pick<AtomCardInput, "mode" | "annotationId">): string {
  return `${input.mode}-${input.annotationId}`;
}

/** 从卡片 frontmatter 读回 inklightId；老卡片没有这一行，返回 null */
function readAtomCardId(text: string): string | null {
  const split = splitFrontmatter(text);
  if (!split) {
    return null;
  }
  for (const line of split.lines) {
    const match = /^inklightId:\s*(.+?)\s*$/.exec(line.trim());
    if (match) {
      return match[1].replace(/^["']|["']$/g, "");
    }
  }
  return null;
}

/**
 * 卡片正文只有用户自己的话；原文与出处放 frontmatter。
 * source 优先指向「导出笔记里这一块」（反查指针已知时），否则退回源文件。
 */
function renderAtomCard(
  entry: AnnotationIndexEntry | undefined,
  input: AtomCardInput,
  sourcePath: string,
): string {
  const blockId = entry?.blockIds?.[input.annotationId];
  const notePath = entry?.derivedNotePath?.replace(/\.md$/i, "");
  const source = notePath && blockId
    ? `"[[${notePath}#^${blockId}]]"`
    : `"[[${sourcePath}]]"`;
  const tags = input.tags.map((tag) => toObsidianTag(tag) ?? tag).filter(Boolean);

  return [
    "---",
    `inklightId: ${atomCardId(input)}`,
    ...(input.noteType ? [`noteType: ${input.noteType}`] : []),
    `source: ${source}`,
    `tags: [${tags.join(", ")}]`,
    `created: ${new Date().toISOString()}`,
    "---",
    "",
    input.content.trim(),
    "",
  ].join("\n");
}

/** 保留索引条目上的反查指针（保存批注时不能被 toIndexEntry 冲掉） */
function pickExportFields(
  entry: AnnotationIndexEntry | undefined,
): Pick<AnnotationIndexEntry, "derivedNotePath" | "blockIds" | "mocPaths" | "exportedAt" | "atomCards"> {
  if (!entry) {
    return {};
  }
  return {
    ...(entry.derivedNotePath ? { derivedNotePath: entry.derivedNotePath } : {}),
    ...(entry.blockIds ? { blockIds: entry.blockIds } : {}),
    ...(entry.mocPaths?.length ? { mocPaths: entry.mocPaths } : {}),
    ...(entry.exportedAt ? { exportedAt: entry.exportedAt } : {}),
    ...(entry.atomCards ? { atomCards: entry.atomCards } : {}),
  };
}

/** 批注 id → 导出笔记里的块 id；块 id 是 `${mode}-${id}`，反查与孤儿检测都靠它 */
function blockIdMap(document: FileAnnotationDocument): Record<string, string> {
  const map: Record<string, string> = {};
  const collect = (mode: "md" | "pdf" | "epub", items: Array<{ id: string }>): void => {
    for (const item of items) {
      map[item.id] = `${mode}-${item.id}`;
    }
  };
  collect("md", document.highlights);
  collect("md", document.comments);
  collect("pdf", document.pdfHighlights);
  collect("pdf", document.pdfComments);
  collect("epub", document.epubHighlights);
  collect("epub", document.epubComments);
  return map;
}

/** 把 noteType / relations 补到对应条目上；没有就原样返回，老数据导出结果保持不变 */
function attachExportMetadata(
  entry: ExportEntry,
  metadata: Map<string, Pick<ExportEntry, "noteType" | "relations">>,
): ExportEntry {
  const extra = metadata.get(entry.id);
  return extra ? { ...entry, ...extra } : entry;
}

function collectExportEntries(source: ExportDocumentSource): ExportEntry[] {
  // noteType / relations 只挂在部分批注上（历史上只有 EPUB 笔记有 noteType），
  // 统一在末尾补齐，避免 6 个 map 分支各写一遍、漏一个就静默丢失。
  const metadata = new Map<string, Pick<ExportEntry, "noteType" | "relations">>();
  const collect = (item: {
    id: string;
    noteType?: AnnotationNoteType;
    relations?: AnnotationRelation[];
  }): void => {
    if (item.noteType || item.relations?.length) {
      metadata.set(item.id, { noteType: item.noteType, relations: item.relations });
    }
  };
  const document = source.document;
  document.highlights.forEach(collect);
  document.comments.forEach(collect);
  document.pdfHighlights.forEach(collect);
  document.pdfComments.forEach(collect);
  document.epubHighlights.forEach(collect);
  document.epubComments.forEach(collect);

  const entries: ExportEntry[] = [
    ...source.document.highlights.map((highlight): ExportEntry => ({
      id: highlight.id,
      kind: "highlight",
      mode: "md",
      sourcePath: source.filePath,
      color: highlight.color,
      text: highlight.anchor.selectedText,
      content: "",
      createdAt: highlight.createdAt,
      pageNumber: null,
      startOffset: highlight.anchor.startOffset,
      tags: normalizeTags(highlight.tags),
    })),
    ...source.document.comments.map((comment): ExportEntry => ({
      id: comment.id,
      kind: "note",
      mode: "md",
      sourcePath: source.filePath,
      color: comment.color,
      text: comment.anchor.selectedText,
      content: comment.content,
      createdAt: comment.updatedAt || comment.createdAt,
      pageNumber: null,
      startOffset: comment.anchor.startOffset,
      tags: normalizeTags(comment.tags),
    })),
    ...source.document.pdfHighlights.map((highlight): ExportEntry => ({
      id: highlight.id,
      kind: "highlight",
      mode: "pdf",
      sourcePath: source.filePath,
      color: highlight.color,
      text: highlight.anchor.selectedText,
      content: "",
      createdAt: highlight.createdAt,
      pageNumber: highlight.anchor.pageNumber,
      startOffset: Number.MAX_SAFE_INTEGER,
      tags: normalizeTags(highlight.tags),
    })),
    ...source.document.pdfComments.map((comment): ExportEntry => ({
      id: comment.id,
      kind: "note",
      mode: "pdf",
      sourcePath: source.filePath,
      color: comment.color,
      text: comment.anchor.selectedText,
      content: comment.content,
      createdAt: comment.updatedAt || comment.createdAt,
      pageNumber: comment.anchor.pageNumber,
      startOffset: Number.MAX_SAFE_INTEGER,
      tags: normalizeTags(comment.tags),
    })),
    ...source.document.epubHighlights.map((highlight): ExportEntry => ({
      id: highlight.id,
      kind: "highlight",
      mode: "epub",
      sourcePath: source.filePath,
      color: highlight.color,
      text: highlight.anchor.selectedText,
      content: "",
      createdAt: highlight.createdAt,
      pageNumber: null,
      chapter: highlight.anchor.chapter,
      cfiRange: highlight.anchor.cfiRange,
      startOffset: Number.MAX_SAFE_INTEGER,
      tags: normalizeTags(highlight.tags),
    })),
    ...source.document.epubComments.map((comment): ExportEntry => ({
      id: comment.id,
      kind: "note",
      mode: "epub",
      sourcePath: source.filePath,
      color: comment.color,
      text: comment.anchor.selectedText,
      content: comment.note,
      createdAt: comment.createdAt,
      pageNumber: null,
      chapter: comment.anchor.chapter,
      cfiRange: comment.anchor.cfiRange,
      startOffset: Number.MAX_SAFE_INTEGER,
      tags: normalizeTags(comment.tags),
    })),
  ].sort((left, right) => {
    return left.sourcePath.localeCompare(right.sourcePath) || left.startOffset - right.startOffset;
  });

  return entries.map((entry) => attachExportMetadata(entry, metadata));
}

function renderSummary(entries: ExportEntry[], resolveTargetNote?: ResolveTargetNote): string[] {
  const highlights = entries.filter((entry) => entry.kind === "highlight");
  const notes = entries.filter((entry) => entry.kind === "note");
  return [
    "## Highlights",
    "",
    ...highlights.flatMap((entry) => renderAnnotationBlock(entry, resolveTargetNote)),
    "",
    "## Sticky Notes",
    "",
    ...notes.flatMap((entry) => renderAnnotationBlock(entry, resolveTargetNote)),
  ];
}

function renderByColor(entries: ExportEntry[], resolveTargetNote?: ResolveTargetNote): string[] {
  const colors: AnnotationColor[] = ["yellow", "green", "blue", "pink", "orange", "purple"];
  return colors.flatMap((color) => {
    const colorEntries = entries.filter((entry) => entry.color === color);
    if (!colorEntries.length) {
      return [];
    }
    return [
      `## ${color}`,
      "",
      ...colorEntries.flatMap((entry) => {
        return renderAnnotationBlock(entry, resolveTargetNote);
      }),
    ];
  });
}

function renderNotesOnly(entries: ExportEntry[], resolveTargetNote?: ResolveTargetNote): string[] {
  const notes = entries.filter((entry) => entry.kind === "note" && entry.content.trim());
  if (!notes.length) {
    return ["No sticky notes found.", ""];
  }
  return ["## Sticky Notes", "", ...notes.flatMap((entry) => renderAnnotationBlock(entry, resolveTargetNote))];
}

function renderReadingNotes(entries: ExportEntry[], resolveTargetNote?: ResolveTargetNote): string[] {
  return [
    "## Reading Notes",
    "",
    ...entries.flatMap((entry) => {
      return [`### ${entrySource(entry)}`, "", ...renderAnnotationBlock(entry, resolveTargetNote)];
    }),
  ];
}

/**
 * 生成导出笔记的 frontmatter。标记用 YAML 注释行，既不破坏结构又能在覆盖时定位替换区间。
 * 全库导出只写固定 inklight 标记：把 N 篇文档的标签塞进一篇的 frontmatter 会丢粒度，
 * 逐条标签一律写在各自 callout 正文里。
 * fixedTag：按标签导出 MOC 页时固定 tags 为 [inklight, 该标签]（覆盖 mode 的常规逻辑）。
 */
function renderTagFrontmatter(entries: ExportEntry[], mode: "full" | "marker-only", fixedTag?: string): string[] {
  const tags = fixedTag ? [fixedTag] : mode === "full" ? toObsidianTags(entries.flatMap((entry) => entry.tags)) : [];
  const merged = ["inklight", ...tags.filter((tag) => tag !== "inklight")];
  return [
    "---",
    "tags:",
    TAG_BLOCK_START,
    ...merged.map((tag) => `  - ${tag}`),
    TAG_BLOCK_END,
    "---",
    "",
  ];
}

/** 标签名转安全文件名：路径分隔符与 Windows 非法字符剔除，空值回退 untagged */
function toTagFileName(raw: string): string {
  const sanitized = raw
    .split(/[\\/]/)
    .join("-")
    .replace(/[<>:"|?*\u0000-\u001F]/g, "")
    .replace(/[. ]+$/, "")
    .trim();
  return sanitized || "untagged";
}

/**
 * 判断一份 MOC 页文本是否为墨光生成：正文存在与标题完全一致的 `# <displayName>` 行。
 * MOC 页标题固定为标签名（不带批注数），保证跨导出签名稳定；批注数写在 Exported 行。
 */
function isGeneratedMocPage(text: string, displayName: string): boolean {
  const heading = `# ${displayName}`;
  return text.split(/\r?\n/).some((line) => line.trim() === heading);
}

/** 把 md 文本拆成 frontmatter 行数组与正文；无 frontmatter 时返回 null */
function splitFrontmatter(text: string): { lines: string[]; body: string } | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) {
    return null;
  }
  return {
    lines: match[1].split(/\r?\n/),
    body: text.slice(match[0].length),
  };
}

/**
 * 覆盖导出笔记时的合并策略：frontmatter 保留用户字段，正文按批注块增量替换。
 * - frontmatter：仅开启互通且存在受控标记时替换 tags 行，其余字段一律保留
 * - 正文：按 `<!-- inklight:block:<mode>-<id>:start/end -->` 定位，同 id 块整块替换
 * - 块外内容（用户手写段落、双链、新标题）原样保留
 * - 导出里新出现的批注追加到文末；导出已不含的块不删除（避免误删用户写在块内的内容）
 * - 文件里完全没有可识别块时，保留原正文并把新块追加进去，绝不覆盖用户文件
 */
function mergeExportDocument(existingText: string, generatedText: string, obTagBridge: boolean): string {
  const existingFrontmatter = splitFrontmatter(existingText);
  const generatedFrontmatter = splitFrontmatter(generatedText);
  const existingBody = existingFrontmatter ? existingFrontmatter.body : existingText;
  const generatedBody = generatedFrontmatter ? generatedFrontmatter.body : generatedText;
  const mergedBody = mergeExportBody(existingBody, generatedBody);

  if (!existingFrontmatter) {
    return generatedFrontmatter
      ? `---\n${generatedFrontmatter.lines.join("\n")}\n---\n${mergedBody}`
      : mergedBody;
  }

  const mergedFrontmatter = mergeFrontmatterLines(existingFrontmatter.lines, generatedFrontmatter?.lines ?? [], obTagBridge);
  return `---\n${mergedFrontmatter.join("\n")}\n---\n${mergedBody}`;
}

/** frontmatter 合并：互通关闭或没有受控标记时，整块保留用户写的字段 */
function mergeFrontmatterLines(existing: string[], generated: string[], obTagBridge: boolean): string[] {
  if (!obTagBridge) {
    return existing;
  }
  const startIdx = existing.indexOf(TAG_BLOCK_START);
  const endIdx = existing.indexOf(TAG_BLOCK_END);
  if (startIdx < 0 || endIdx <= startIdx) {
    return existing;
  }
  const newStart = generated.indexOf(TAG_BLOCK_START);
  const newEnd = generated.indexOf(TAG_BLOCK_END);
  const tags = newStart >= 0 && newEnd > newStart ? generated.slice(newStart + 1, newEnd) : [];
  return [...existing.slice(0, startIdx + 1), ...tags, ...existing.slice(endIdx)];
}

/**
 * 正文块合并：只替换同 id 的批注块，块外内容不动。
 * 找不到任何块时按「保留原正文 + 追加新块」处理，避免把用户文件当插件产物覆盖。
 */
function mergeExportBody(existingBody: string, generatedBody: string): string {
  const generatedLines = splitExportLines(generatedBody);
  const generatedBlocks = extractExportBlocks(generatedLines);
  if (generatedBlocks.size === 0) {
    // 没有批注可导出：不动用户已有内容
    return existingBody;
  }

  const existingLines = splitExportLines(existingBody);
  const existingBlocks = extractExportBlocks(existingLines);

  const replacements: Array<{ start: number; end: number; block: string[] }> = [];
  const missing: string[][] = [];
  for (const [id, generated] of generatedBlocks) {
    const block = generatedLines.slice(generated.start, generated.end + 1);
    const existing = existingBlocks.get(id);
    if (existing) {
      replacements.push({ start: existing.start, end: existing.end, block });
    } else {
      missing.push(block);
    }
  }

  // 从后往前替换，避免前面的改动让后面的索引失效
  replacements.sort((left, right) => right.start - left.start);
  const merged = [...existingLines];
  for (const item of replacements) {
    merged.splice(item.start, item.end - item.start + 1, ...item.block);
  }

  if (missing.length > 0) {
    while (merged.length > 0 && merged[merged.length - 1].trim() === "") {
      merged.pop();
    }
    if (merged.length > 0) {
      merged.push("");
    }
    for (const block of missing) {
      merged.push(...block, "");
    }
  }

  return `${merged.join("\n").replace(/\s+$/, "")}\n`;
}

/**
 * 找出正文里所有批注块的位置。新格式靠 HTML 注释标记；老格式（升级前导出）
 * 回退到「callout 头 + 行尾 ^<mode>-<id>」推断，保证第一次升级也不会覆盖用户内容。
 */
function extractExportBlocks(lines: string[]): Map<string, { start: number; end: number }> {
  const blocks = new Map<string, { start: number; end: number }>();

  for (let index = 0; index < lines.length; index += 1) {
    const startMatch = /^<!-- inklight:block:([^:\s]+):start -->$/.exec(lines[index].trim());
    if (!startMatch) {
      continue;
    }
    const id = startMatch[1];
    const endMarker = blockEndMarker(id);
    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      if (lines[cursor].trim() === endMarker) {
        blocks.set(id, { start: index, end: cursor });
        index = cursor;
        break;
      }
    }
  }

  for (let index = 0; index < lines.length; index += 1) {
    if (!EXPORT_CALLOUT_HEAD.test(lines[index])) {
      continue;
    }
    let end = lines.length - 1;
    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      if (EXPORT_CALLOUT_HEAD.test(lines[cursor]) || EXPORT_SECTION_HEAD.test(lines[cursor])) {
        end = cursor - 1;
        break;
      }
    }
    while (end > index && lines[end].trim() === "") {
      end -= 1;
    }
    for (let cursor = index; cursor <= end; cursor += 1) {
      const idMatch = EXPORT_BLOCK_ID.exec(lines[cursor]);
      if (idMatch) {
        if (!blocks.has(idMatch[1])) {
          blocks.set(idMatch[1], { start: index, end });
        }
        break;
      }
    }
    index = end;
  }

  return blocks;
}

function splitExportLines(text: string): string[] {
  return text.split(/\r?\n/);
}

function renderAnnotationBlock(entry: ExportEntry, resolveTargetNote?: ResolveTargetNote): string[] {
  const blockId = `${entry.mode}-${entry.id}`;
  const calloutType = entry.mode === "epub" ? "inklight-epub" : entry.mode === "pdf" ? "inklight-pdf" : "inklight-md";
  const header = `> [!${calloutType}|${entry.color}] ${entrySource(entry)} - ${entry.createdAt} ^${blockId}`;
  const lines = [blockStartMarker(blockId), header];

  for (const line of entry.text.split(/\r?\n/)) {
    lines.push(`> ${line}`);
  }

  if (entry.content.trim()) {
    lines.push(">");
    for (const line of entry.content.split(/\r?\n/)) {
      lines.push(`> Note: ${line}`);
    }
  }

  const tagLine = toObsidianTags(entry.tags);
  if (tagLine.length > 0) {
    lines.push(">");
    lines.push(`> Tags: ${tagLine.map((tag) => `#${tag}`).join(" ")}`);
  }

  const backLink = entryBackLink(entry);
  if (backLink) {
    lines.push(">");
    lines.push(`> ${backLink}`);
  }

  const anchor = hiddenAnchor(entry);
  if (anchor) {
    lines.push(anchor);
  }

  const metadata = renderMetadataLines(entry, resolveTargetNote);
  if (metadata.length > 0) {
    lines.push("");
    lines.push(...metadata);
  }

  lines.push(blockEndMarker(blockId));
  lines.push("");
  return lines;
}

/**
 * 结构化字段：写在 callout 之外的块内区域——Dataview 能直接读成 inline field，
 * 又不影响 callout 的渲染。这些行同样在受控块内，重复导出会被刷新，块外手写内容不受影响。
 * 只写「机器要用、人看着不碍事」的字段：chapter 已经在 callout 标题里出现过，不要再抄一行。
 * relations 在同文件时写成块链接（真边）；跨文件先写纯文本，导出笔记路径要等反查指针落库后才能确定。
 */
function renderMetadataLines(entry: ExportEntry, resolveTargetNote?: ResolveTargetNote): string[] {
  const lines: string[] = [];
  if (entry.noteType) {
    lines.push(`noteType:: ${entry.noteType}`);
  }
  for (const relation of entry.relations ?? []) {
    lines.push(`${relation.type}:: ${renderRelationTarget(relation, entry.sourcePath, resolveTargetNote)}`);
  }
  return lines;
}

/** 关系类型的中文名，用于协议链接的可读文字 */
const RELATION_TYPE_LABEL: Record<AnnotationRelation["type"], string> = {
  supports: "支持",
  refutes: "反驳",
  example: "举例",
  extends: "延伸",
  related: "相关",
};

/**
 * 关系目标的三级落点：
 * 1. 同文件 → `[[#^md-id]]`，块链接，能点、Graph 内部跳转；
 * 2. 跨文件且目标已导出 → `[[目标导出笔记#^mode-id]]`，能点、Graph 里连边；
 * 3. 其余（没导出过 / epub 与 pdf 目标）→ `obsidian://inklight` 协议链接，靠关系自带锚点定位。
 * 老关系没有锚点快照，退回纯文本 `"路径#id"`——宁可只读，也不生成点不动的假链接。
 */
function renderRelationTarget(
  relation: AnnotationRelation,
  selfPath: string,
  resolveTargetNote?: ResolveTargetNote,
): string {
  const blockId = `${relation.targetMode}-${relation.targetId}`;
  if (relation.targetPath === selfPath) {
    return `[[#^${blockId}]]`;
  }

  const targetNote = resolveTargetNote?.(relation.targetPath) ?? null;
  if (targetNote) {
    return `[[${targetNote.replace(/\.md$/i, "")}#^${blockId}]]`;
  }

  const hasOffset = typeof relation.targetOffset === "number" && relation.targetOffset >= 0;
  const hasPage = typeof relation.targetPage === "number" && relation.targetPage > 0;
  const hasCfi = !!relation.targetCfi;
  if (!hasOffset && !hasPage && !hasCfi) {
    return `"${relation.targetPath}#${relation.targetId}"`;
  }

  const url = buildSourceLinkUrl({
    sourcePath: relation.targetPath,
    mode: relation.targetMode,
    offset: relation.targetMode === "md" ? relation.targetOffset : undefined,
    pageNumber: relation.targetMode === "pdf" ? relation.targetPage : undefined,
    cfiRange: relation.targetMode === "epub" ? relation.targetCfi : undefined,
    quote: relation.targetQuote,
  });
  const fileName = (relation.targetPath.split("/").pop() ?? relation.targetPath).replace(/\.[^.]+$/, "");
  return `[${RELATION_TYPE_LABEL[relation.type]}：${fileName}](${url})`;
}

/**
 * 回链统一走 `obsidian://inklight` 协议：链接本身自带目标（源文件 + 锚点 + 原文片段），
 * 不依赖导出页的路径，也不依赖任何 post processor 劫持。
 *
 * 历史实现分三套：md 用 `[[源文件]]`（只能落到文件头）、pdf 用 `[[源文件#page=N]]`
 * （赌 Obsidian 私有锚点语法）、epub 用 `#^<blockId>` 自引用锚点（指向导出笔记自己，
 * 只有被 EpubGotoHandler 劫持才有跳转能力，MOC 页不在白名单里就点了没反应）。
 * 现在三端同一套：md 带 offset + 原文片段（偏移漂移可就近校正），pdf 带 page，epub 带 CFI。
 */
function entryBackLink(entry: ExportEntry): string {
  const url = buildSourceLinkUrl({
    sourcePath: entry.sourcePath,
    mode: entry.mode,
    offset: entry.mode === "md" ? entry.startOffset : undefined,
    pageNumber: entry.pageNumber,
    cfiRange: entry.mode === "epub" ? entry.cfiRange : undefined,
    quote: entry.text,
  });
  return `[Back to source](${url})`;
}

/**
 * 隐藏锚点保留给 EpubGotoHandler：老导出页的回链是 `#^<blockId>` 自引用锚点，
 * 只能靠它从页内 CFI / 页码反推目标。新导出页已改用协议链接，锚点仅作兜底与兼容。
 */
function hiddenAnchor(entry: ExportEntry): string {
  if (entry.mode === "epub" && entry.cfiRange) {
    return `> <span style="display:none" data-yh-cfi="${escapeHtmlAttribute(entry.cfiRange)}" data-yh-source-path="${escapeHtmlAttribute(entry.sourcePath)}"></span>`;
  }
  if (entry.mode === "pdf" && entry.pageNumber) {
    return `> <span style="display:none" data-yh-pdf-page="${entry.pageNumber}" data-yh-source-path="${escapeHtmlAttribute(entry.sourcePath)}" data-yh-pdf-id="${escapeHtmlAttribute(entry.id)}"></span>`;
  }
  return "";
}

function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function entrySource(entry: ExportEntry): string {
  if (entry.pageNumber) {
    return `${entry.sourcePath} p.${entry.pageNumber}`;
  }
  if (entry.mode === "epub" && entry.chapter?.trim()) {
    return `${entry.sourcePath} · ${entry.chapter.trim()}`;
  }
  return entry.sourcePath;
}
