/**
 * [INPUT]: 宿主给的锚点元素、views/popoverPlacement 的桌面定位纯函数、views/tagInput 的标签输入组件、Platform
 * [OUTPUT]: FloatingPanel（定位：桌面贴锚点 / 移动端固定底部 sheet / 点外关闭 / Esc / 键盘与输入法候选栏避让 / 视口重排 / 单例）、
 *           openTagEditorPanel（标签）、openNoteEditorPanel（想法）、openAnnotationPickerPanel（手动添加相关）、
 *           dismissFloatingPanel 与 activeFloatingPanel
 * [POS]: views 模块所有「点卡片上的按钮唤起的编辑」的唯一宿主。
 *        铁律：面板挂在 document.body，**绝不进入 .yh-ov-list 的 DOM**——
 *        卡片高度因此不会因为开编辑器而变化（列表零抖动），整表重绘也删不掉输入框。
 *        历史上的抖动全部来自「把输入框塞进卡片文档流」：只读标签行 20px，换成输入框 + 候选列表
 *        立刻变成 200px，下面所有卡片必然位移；再叠上 content-visibility、延迟正文绘制、
 *        软键盘避让滚动，才需要一堆守卫去防「输入框被顶走 / 一闪就没」。换容器后这些问题一起消失。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */

import { Platform } from "obsidian";
import {
  computeMobileSheet,
  computePopoverPlacement,
  MobileSheetGutters,
  PopoverRect,
  readMobileSheetGutters,
  viewportRect,
} from "./popoverPlacement";
import { renderTagInput, TagInputHandle, TagSuggestion } from "./tagInput";

/** 关闭原因：宿主据此决定要不要落盘（Esc 取消不 flush） */
export type PanelCloseReason = "outside" | "escape" | "anchor-gone" | "programmatic";

/** 面板与屏幕边缘的最小留白 */
const EDGE = 12;
/**
 * 中文输入法候选栏在可视区底部占用的高度。
 * 候选栏是系统窗口、不在 DOM 里测不到；键盘弹起时从可用区底部预留这段，
 * 否则面板贴着可视区底边，输入框下半部与保存按钮正好被候选栏盖住。
 */
const IME_CANDIDATE_INSET = 48;
/** 打开后这段时间内的 pointerdown 不判「点外面」：软键盘弹出时移动端 WebView 会补发一次 target=body 的 pointerdown */
const OPEN_GRACE_MS = 700;

/** navigator.virtualKeyboard：Android WebView 里键盘高度的精确来源，不是所有环境都有 */
interface VirtualKeyboardLike {
  boundingRect?: { height: number };
  addEventListener?: (type: "geometrychange", listener: () => void) => void;
  removeEventListener?: (type: "geometrychange", listener: () => void) => void;
}

function virtualKeyboardOf(): VirtualKeyboardLike | undefined {
  return (navigator as unknown as { virtualKeyboard?: VirtualKeyboardLike }).virtualKeyboard;
}

export interface FloatingPanelOptions {
  /** 定位锚点：一般是「+」或动作按钮，面板贴着它出现 */
  anchor: HTMLElement;
  /** 桌面宽度；移动端固定为「视口宽 − 两侧留白」 */
  width: number;
  /** 额外类名，按内容微调内边距/宽度 */
  className?: string;
  /** 构建面板内容；返回「首帧回调」（通常是聚焦输入框） */
  build: (host: HTMLElement) => (() => void) | void;
  onClose?: (reason: PanelCloseReason) => void;
}

/**
 * 浮动编辑面板外壳。
 *
 * 桌面：贴着锚点四侧择优（复用 computePopoverPlacement），锚点被滚出视口即关闭。
 * 移动端：固定底部 sheet——高度只由可视视口决定（复用 computeMobileSheet），
 *         **完全不读锚点位置**，所以卡片在屏幕顶部还是底部都落在同一位置，
 *         输入框永远在软键盘上方；键盘 + 候选栏 + 底部导航栏从 bottomInset 扣。
 * 两种情况都只动自己的位置，**不碰列表的内边距、不调用 scrollIntoView**，
 * 所以背后的列表不会因为「开个编辑器」而位移或滚动。
 */
export class FloatingPanel {
  readonly el: HTMLElement;

  private readonly options: FloatingPanelOptions;
  private closed = false;
  private openedAt = 0;
  private rafId = 0;
  private resizeObserver: ResizeObserver | null = null;
  private outsideHandler: ((event: PointerEvent) => void) | null = null;
  private keydownHandler: ((event: KeyboardEvent) => void) | null = null;
  /** 键盘动画期间的延迟重测 timer，关闭面板时一并清掉 */
  private keyboardTimers: number[] = [];
  /** 移动端输入框聚焦后为输入法候选栏预留的底部空间；收键盘后归零 */
  private imeInset = 0;
  private readonly handleViewportChange = (event?: Event): void => {
    // 面板自己的内部滚动不改变它相对锚点的位置，重排一次纯属浪费
    if (event?.target instanceof Node && this.el.contains(event.target)) {
      return;
    }
    this.schedulePlace();
  };
  /** 聚焦输入框时键盘才开始弹起；延迟重测兜底 vv/vk 事件过早或漏发 */
  private readonly handleFocusIn = (event: FocusEvent): void => {
    if (!(event.target instanceof Node) || !this.el.contains(event.target)) {
      return;
    }
    // 候选栏浮在可视区底边、vv/vk 都不上报它：聚焦即预留，面板整体离开覆盖区。
    // 桌面没有输入法遮挡问题，不预留（否则普通中文输入法打字时面板会白往上跳）。
    if (Platform.isMobile) {
      this.imeInset = IME_CANDIDATE_INSET;
    }
    this.keyboardTimers.push(window.setTimeout(() => this.schedulePlace(), 120));
    this.keyboardTimers.push(window.setTimeout(() => this.schedulePlace(), 450));
    // 慢速输入法键盘动画可超过 450ms，补一次晚重测兜底
    this.keyboardTimers.push(window.setTimeout(() => this.schedulePlace(), 700));
  };
  /** 焦点离开面板（收键盘）后撤销预留，面板回到正常可视区底边 */
  private readonly handleFocusOut = (event: FocusEvent): void => {
    if (event.relatedTarget instanceof Node && this.el.contains(event.relatedTarget)) {
      return;
    }
    if (this.imeInset === 0) {
      return;
    }
    this.imeInset = 0;
    this.schedulePlace();
  };

  constructor(options: FloatingPanelOptions) {
    this.options = options;
    this.el = document.body.createDiv({ cls: `yh-float-panel ${options.className ?? ""}`.trim() });
  }

  isOpen(): boolean {
    return !this.closed;
  }

  open(): void {
    this.openedAt = Date.now();
    if (Platform.isMobile) {
      this.el.addClass("is-mobile");
    }
    const mount = this.options.build(this.el);
    this.place();
    // place() 在桌面端发现锚点已滚出视口时会直接收掉自己：此时不能再挂监听，
    // 否则一个已移除的面板会留着 document 上的 keydown/pointerdown，抢在真正打开的面板前面 preventDefault
    if (this.closed) {
      return;
    }
    this.el.addClass("is-visible");
    this.watchLayout();
    this.listenOutside();
    // 聚焦必须等面板完成首次布局：先 focus 再定位会让移动端输入法在错误的位置弹起
    window.requestAnimationFrame(() => {
      if (!this.closed) {
        mount?.();
      }
    });
  }

  dismiss(reason: PanelCloseReason = "programmatic"): void {
    if (this.closed) {
      return;
    }
    this.closed = true;
    this.unwatchLayout();
    if (this.outsideHandler) {
      document.removeEventListener("pointerdown", this.outsideHandler, true);
      this.outsideHandler = null;
    }
    if (this.keydownHandler) {
      document.removeEventListener("keydown", this.keydownHandler, true);
      this.keydownHandler = null;
    }
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.el.remove();
    this.options.onClose?.(reason);
  }

  // ---- 定位 ----

  private schedulePlace(): void {
    if (this.closed || this.rafId) {
      return;
    }
    this.rafId = window.requestAnimationFrame(() => {
      this.rafId = 0;
      this.place();
    });
  }

  private place(): void {
    if (this.closed || !this.el.isConnected) {
      return;
    }
    if (Platform.isMobile) {
      this.placeMobile();
      return;
    }
    this.placeAnchored(viewportRect());
  }

  /**
   * 移动端定位：固定底部 sheet，与 AnnotationCard.placeMobile 同一套算法。
   *
   * 为什么不再贴锚点：旧实现面板位置 = f(锚点位置, 可视视口)，键盘弹起把卡片顶出
   * 可视区后只能靠 vv/vk 事件精确重排；Android WebView 里这些事件会漏发/早发，
   * 重排拿不到压缩后的高度 → 面板停在弹键盘前贴底的位置，输入框被盖。改成 sheet
   * 后位置只由可视视口决定，卡片在屏幕顶部还是底部都落在同一处，输入框恒在键盘上方。
   */
  private placeMobile(): void {
    const el = this.el;
    const viewportH = window.innerHeight;
    const vv = window.visualViewport;
    const vkH = virtualKeyboardOf()?.boundingRect?.height ?? 0;

    // vv 高度未收缩但 virtualKeyboard 有值时用键盘矩形估算，与 EpubNoteModal 同一套交叉测量
    let vvH = vv?.height ?? viewportH;
    if (vkH > 0 && vvH >= viewportH - 4) {
      vvH = Math.max(120, viewportH - vkH);
    }
    const visualOffsetTop = vv?.offsetTop ?? 0;
    const visualOffsetLeft = vv?.offsetLeft ?? 0;
    const keyboardInset = Math.max(0, viewportH - vvH - visualOffsetTop);
    const visualBottom = viewportH - keyboardInset;
    // imeInset 是中文输入法候选栏（系统窗口、vv/vk 都不上报），并入底部 inset；
    // 候选栏出现时面板整体上移，不再有「focusout 误触发把预留清零」的脆弱点。
    const bottomInset = Math.min(
      viewportH,
      keyboardInset + this.imeInset + this.measureMobileBarInset(visualBottom),
    );

    const gutters: MobileSheetGutters = readMobileSheetGutters(el);
    const sheet = computeMobileSheet({
      viewportHeight: viewportH,
      visualOffsetTop,
      bottomInset,
      // 只有真键盘弹起才收紧四边；候选栏只从底部扣，不把 top 顶上去让输入框跳
      compact: keyboardInset > 0,
      gutters,
    });
    const viewportW = vv?.width ?? window.innerWidth;
    const width = Math.max(120, viewportW - 2 * gutters.side);
    el.style.left = `${visualOffsetLeft + gutters.side}px`;
    el.style.top = `${sheet.top}px`;
    el.style.width = `${width}px`;
    el.style.maxWidth = "";
    el.style.height = `${sheet.height}px`;
    el.style.maxHeight = `${sheet.height}px`;
  }

  /**
   * 底部固定栏（Obsidian 导航栏/工具栏）在可视区内占用的高度，与
   * AnnotationCard.measureMobileBarInset 同款：只认压在可视区底部的栏，
   * 隐藏（translateY 推出屏外）或 pointer-events:none 的返回 0。
   */
  private measureMobileBarInset(visualBottom: number): number {
    let inset = 0;
    document.querySelectorAll<HTMLElement>(".mobile-navbar, .mobile-toolbar").forEach((bar) => {
      const rect = bar.getBoundingClientRect();
      if (rect.height <= 0) return;
      const style = getComputedStyle(bar);
      if (style.display === "none" || style.visibility === "hidden" || style.pointerEvents === "none") {
        return;
      }
      if (rect.top >= visualBottom - 1) return;
      inset = Math.max(inset, visualBottom - Math.max(0, rect.top));
    });
    return Math.ceil(inset);
  }

  /**
   * 桌面定位：贴着锚点四侧择优（复用 computePopoverPlacement）。锚点滚出视口就收掉，
   * 面板停在没有指向物的位置只会让人以为卡住了。移动端已改走 placeMobile，不再进这里。
   */
  private placeAnchored(bounds: PopoverRect): void {
    const anchorRect = this.options.anchor.getBoundingClientRect();
    const inView = anchorRect.bottom >= bounds.top && anchorRect.top <= bounds.bottom;
    if (!inView) {
      this.dismiss("anchor-gone");
      return;
    }
    const avoid: PopoverRect = anchorRect;

    const availableWidth = Math.max(160, bounds.right - bounds.left - 2 * EDGE);
    this.el.style.maxWidth = "";
    this.el.style.maxHeight = "";
    this.el.style.width = `${Math.min(this.options.width, availableWidth)}px`;
    this.el.style.left = "0px";
    this.el.style.top = "0px";

    // 量尺寸时先隐藏：这一帧内同步写回，不会真的闪
    const previousVisibility = this.el.style.visibility;
    this.el.style.visibility = "hidden";
    const rect = this.el.getBoundingClientRect();
    const placement = computePopoverPlacement(avoid, { width: rect.width, height: rect.height }, bounds);
    this.el.style.visibility = previousVisibility;

    this.el.style.left = `${placement.left}px`;
    this.el.style.top = `${placement.top}px`;
    this.el.style.maxWidth = `${placement.width}px`;
    this.el.style.maxHeight = `${placement.maxHeight}px`;
    this.el.dataset.side = placement.side;
  }

  // ---- 监听 ----

  private watchLayout(): void {
    window.addEventListener("resize", this.handleViewportChange);
    window.visualViewport?.addEventListener("resize", this.handleViewportChange);
    window.visualViewport?.addEventListener("scroll", this.handleViewportChange);
    // Android WebView 里 visualViewport 事件可能漏发；virtualKeyboard 是键盘几何的精确来源
    virtualKeyboardOf()?.addEventListener?.("geometrychange", this.handleViewportChange);
    document.addEventListener("focusin", this.handleFocusIn);
    document.addEventListener("focusout", this.handleFocusOut);
    // 捕获阶段收列表滚动：锚点会跟着列表走，面板得跟上
    document.addEventListener("scroll", this.handleViewportChange, true);
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.schedulePlace());
      this.resizeObserver.observe(this.el);
    }
  }

  private unwatchLayout(): void {
    window.removeEventListener("resize", this.handleViewportChange);
    window.visualViewport?.removeEventListener("resize", this.handleViewportChange);
    window.visualViewport?.removeEventListener("scroll", this.handleViewportChange);
    virtualKeyboardOf()?.removeEventListener?.("geometrychange", this.handleViewportChange);
    document.removeEventListener("focusin", this.handleFocusIn);
    document.removeEventListener("focusout", this.handleFocusOut);
    document.removeEventListener("scroll", this.handleViewportChange, true);
    for (const timer of this.keyboardTimers) {
      window.clearTimeout(timer);
    }
    this.keyboardTimers = [];
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  private listenOutside(): void {
    const openedAt = this.openedAt;
    this.outsideHandler = (event: PointerEvent) => {
      if (this.closed || !this.el.isConnected) {
        return;
      }
      if (event.target instanceof Node && this.el.contains(event.target)) {
        return;
      }
      // 刚打开的一小段时间内不判外点：软键盘弹出时部分移动端 WebView 会补发 pointerdown
      if (Date.now() - openedAt < OPEN_GRACE_MS) {
        return;
      }
      this.dismiss("outside");
    };
    document.addEventListener("pointerdown", this.outsideHandler, true);

    this.keydownHandler = (event: KeyboardEvent) => {
      if (this.closed || event.key !== "Escape" || event.defaultPrevented) {
        return;
      }
      // 移动端没有 Esc 键：这个 Escape 来自输入法的「收起键盘 / 切换输入法」，
      // 不是「取消编辑」。照收就是「键盘一弹出来面板就没了」。
      if (Platform.isMobile) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      this.dismiss("escape");
    };
    document.addEventListener("keydown", this.keydownHandler, true);
  }
}

// ---- 单例：同一时刻只允许一个编辑面板 ----

let activePanel: FloatingPanel | null = null;

function adopt(panel: FloatingPanel): FloatingPanel {
  activePanel = panel;
  return panel;
}

/** 关掉当前面板（视图关闭、切页时调用） */
export function dismissFloatingPanel(): void {
  activePanel?.dismiss("programmatic");
  activePanel = null;
}

export interface TagEditorPanelOptions {
  anchor: HTMLElement;
  tags: readonly string[];
  suggestions: readonly TagSuggestion[];
  quickApply?: { label: string; tags: readonly string[] };
  /** 按需 AI 推荐：只有用户点下拉里的 AI 行才会调用 */
  requestAi?: (force: boolean) => Promise<readonly string[]>;
  onChange: (tags: string[]) => void;
  onClose?: (reason: PanelCloseReason) => void;
}

/**
 * 标签编辑面板。内容沿用 views/tagInput 的组件（三端同一套补全、IME、AI 推荐），
 * 只是把它放进浮动外壳——候选列表在面板内滚动，不会撑高卡片。
 */
export function openTagEditorPanel(options: TagEditorPanelOptions): FloatingPanel {
  activePanel?.dismiss("programmatic");

  let handle: TagInputHandle | null = null;
  const panel: FloatingPanel = new FloatingPanel({
    anchor: options.anchor,
    width: 320,
    className: "yh-float-panel--tags",
    build: (host) => {
      handle = renderTagInput(host, {
        tags: [...options.tags],
        suggestions: options.suggestions,
        showSuggestionsOnOpen: true,
        ...(options.quickApply ? { quickApply: options.quickApply } : {}),
        ...(options.requestAi ? { onRequestAi: options.requestAi } : {}),
        onChange: options.onChange,
        placeholder: "添加标签…",
      });
      return () => handle?.focus();
    },
    onClose: (reason) => {
      if (activePanel === panel) {
        activePanel = null;
      }
      // 输入框里已经打了字但没回车：点外面关闭时补提交；Esc 视为放弃
      if (reason !== "escape") {
        handle?.flush();
      }
      options.onClose?.(reason);
    },
  });
  adopt(panel);
  panel.open();
  return panel;
}

/** 手动添加相关的候选项：key 由宿主自行解释（通常「路径 + 批注 id」） */
export interface PickerItem {
  key: string;
  text: string;
  fileName: string;
}

export interface AnnotationPickerPanelOptions {
  anchor: HTMLElement;
  items: readonly PickerItem[];
  onPick: (item: PickerItem) => void;
  onClose?: (reason: PanelCloseReason) => void;
}

/**
 * 批注选择器：搜索框 + 候选列表，点一项交给宿主落库。
 * 与标签/想法面板共用浮动外壳（含键盘避让），节点在 body 上、不进列表 DOM。
 */
export function openAnnotationPickerPanel(options: AnnotationPickerPanelOptions): FloatingPanel {
  activePanel?.dismiss("programmatic");

  let panel: FloatingPanel;
  let search: HTMLInputElement | null = null;
  let list: HTMLElement | null = null;

  const paint = (query: string): void => {
    if (!list) {
      return;
    }
    list.empty();
    const q = query.trim().toLowerCase();
    const matches = options.items.filter(
      (item) => !q || item.text.toLowerCase().includes(q) || item.fileName.toLowerCase().includes(q),
    );
    // 候选按需铺：全库几百上千条时先给 50 条，继续输入自然收敛
    for (const item of matches.slice(0, 50)) {
      const row = list.createDiv({ cls: "yh-float-picker-item", attr: { role: "button", tabindex: "0" } });
      row.createSpan({ cls: "yh-float-picker-text", text: item.text });
      row.createSpan({ cls: "yh-float-picker-file", text: item.fileName });
      const pick = (): void => {
        panel.dismiss("programmatic");
        options.onPick(item);
      };
      row.addEventListener("click", pick);
      row.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          pick();
        }
      });
    }
    if (matches.length === 0) {
      list.createDiv({ cls: "yh-float-picker-empty", text: q ? "没有匹配的批注" : "暂无可选批注" });
    }
  };

  panel = new FloatingPanel({
    anchor: options.anchor,
    width: 360,
    className: "yh-float-panel--picker",
    build: (host) => {
      search = host.createEl("input", {
        cls: "yh-float-picker-search",
        attr: { type: "search", placeholder: "搜索批注内容或文件名…", "aria-label": "搜索要关联的批注" },
      });
      list = host.createDiv({ cls: "yh-float-picker-list" });
      paint("");
      search.addEventListener("input", () => paint(search!.value));
      search.addEventListener("keydown", (event) => {
        // IME 选词阶段的 Enter 必须还给输入法；keyCode 229 是安卓 WebView 兜底
        if (event.isComposing || event.keyCode === 229) {
          return;
        }
        if (event.key === "Enter") {
          event.preventDefault();
          const first = list?.querySelector<HTMLElement>(".yh-float-picker-item");
          first?.click();
        }
      });
      return () => search?.focus();
    },
    onClose: (reason) => {
      if (activePanel === panel) {
        activePanel = null;
      }
      options.onClose?.(reason);
    },
  });

  adopt(panel);
  panel.open();
  return panel;
}

export interface NoteEditorPanelOptions {
  anchor: HTMLElement;
  /** 初始内容（编辑已有想法时是原文） */
  value: string;
  placeholder?: string;
  /** 保存：面板在 Promise 完成前保持打开，失败由宿主抛错并给 Notice */
  onSave: (value: string) => Promise<void> | void;
  onClose?: (reason: PanelCloseReason) => void;
}

/**
 * 想法编辑面板：textarea + 保存/取消。
 * 与标签面板同一外壳——卡片高度不变，列表不抖；保存成功后关闭。
 */
export function openNoteEditorPanel(options: NoteEditorPanelOptions): FloatingPanel {
  activePanel?.dismiss("programmatic");

  let textarea: HTMLTextAreaElement | null = null;
  let panel: FloatingPanel;

  const runSave = async (): Promise<void> => {
    if (!textarea) {
      return;
    }
    const value = textarea.value;
    const saveButton = panel.el.querySelector<HTMLButtonElement>(".yh-ov-save");
    saveButton?.setAttribute("disabled", "true");
    try {
      await options.onSave(value);
    } catch (error) {
      console.warn("yh-inklight: 保存想法失败", error);
      saveButton?.removeAttribute("disabled");
      textarea.focus();
      return;
    }
    // 保存成功：内容已落盘，直接收起
    panel.dismiss("programmatic");
  };

  panel = new FloatingPanel({
    anchor: options.anchor,
    width: 380,
    className: "yh-float-panel--note",
    build: (host) => {
      const title = host.createDiv({ cls: "yh-float-panel-title" });
      title.createSpan({ text: "想法" });
      const close = title.createSpan({ cls: "yh-float-panel-close", text: "✕" });
      close.setAttribute("role", "button");
      close.setAttribute("aria-label", "关闭");
      close.addEventListener("click", () => panel.dismiss("programmatic"));

      const field = host.createEl("textarea", {
        cls: "yh-float-panel-textarea",
        attr: { placeholder: options.placeholder ?? "写下你的想法…", rows: "4" },
      });
      field.value = options.value;
      textarea = field;

      const actions = host.createDiv({ cls: "yh-float-panel-actions" });
      const cancel = actions.createEl("button", { cls: "yh-ov-cancel", attr: { type: "button" }, text: "取消" });
      const save = actions.createEl("button", { cls: "yh-ov-save", attr: { type: "button" }, text: "保存" });
      cancel.addEventListener("click", () => panel.dismiss("programmatic"));
      save.addEventListener("click", () => void runSave());

      field.addEventListener("keydown", (event) => {
        if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
          event.preventDefault();
          void runSave();
        }
      });
      return () => {
        field.focus();
        field.setSelectionRange(field.value.length, field.value.length);
      };
    },
    onClose: (reason) => {
      if (activePanel === panel) {
        activePanel = null;
      }
      options.onClose?.(reason);
    },
  });

  adopt(panel);
  panel.open();
  return panel;
}
