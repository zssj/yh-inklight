/**
 * [INPUT]: 被测 src/views/relatedBlock.ts 的纯函数与 DOM 渲染、RelatedBlockHost 回调
 * [OUTPUT]: 覆盖摘录折叠判定、零命中时的手动入口、手动条目理由与移除入口
 * [POS]: L1 测试——折叠按钮只在长文本上出现；手动入口必须在算法零命中时仍在，
 *        否则用户恰恰在最需要手动添加的场合无路可走
 */

// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

import {
  RELATED_TEXT_COLLAPSE_LENGTH,
  renderRelatedBlock,
  shouldCollapseRelatedText,
  type RelatedBlockHost,
  type RelatedHitView,
} from "../../src/views/relatedBlock";
import type { SidebarCard } from "../../src/views/cardModel";
import { installObsidianDom } from "../helpers/dom";

installObsidianDom();

describe("shouldCollapseRelatedText", () => {
  it("短摘录不折叠：不给一个点了没反应的展开按钮", () => {
    expect(shouldCollapseRelatedText("复利效应")).toBe(false);
    expect(shouldCollapseRelatedText("a".repeat(RELATED_TEXT_COLLAPSE_LENGTH))).toBe(false);
  });

  it("超过阈值才折叠", () => {
    expect(shouldCollapseRelatedText("a".repeat(RELATED_TEXT_COLLAPSE_LENGTH + 1))).toBe(true);
  });

  it("按去空白后的长度判断：首尾空格不会把短句判成长文", () => {
    const padded = `   ${"a".repeat(RELATED_TEXT_COLLAPSE_LENGTH)}   `;
    expect(shouldCollapseRelatedText(padded)).toBe(false);
  });
});

const self = {
  id: "self",
  kind: "highlight",
  mode: "md",
  sourcePath: "笔记.md",
  text: "自己的划线",
  tags: [],
  relations: [],
} as unknown as SidebarCard;

function makeHost(hits: RelatedHitView[], overrides: Partial<RelatedBlockHost> = {}): RelatedBlockHost {
  return {
    load: () => Promise.resolve(hits),
    isOpen: () => true,
    setOpen: () => undefined,
    fileName: (card) => card.sourcePath,
    canLink: () => true,
    candidates: () => [],
    onJump: () => undefined,
    onConfirm: () => undefined,
    onRemoveSharedTag: () => undefined,
    relationTypes: [],
    ...overrides,
  };
}

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe("相关区手动入口", () => {
  it("算法零命中时仍渲染手动入口", async () => {
    const root = document.createElement("div");
    const onAddManual = vi.fn();
    renderRelatedBlock(root, self, makeHost([], { onAddManual }));
    await flush();

    const add = root.querySelector<HTMLElement>(".yh-ov-related-add");
    expect(add, "零命中正是最需要手动添加的场合").not.toBeNull();
    add!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(onAddManual).toHaveBeenCalledTimes(1);
  });

  it("没有手动回调且零命中时整块不出现（沿用旧行为）", async () => {
    const root = document.createElement("div");
    renderRelatedBlock(root, self, makeHost([]));
    await flush();
    expect(root.querySelector(".yh-ov-related")).toBeNull();
  });

  it("手动条目标「手动关联」并给出移除入口，移除回调收到对应关系", async () => {
    const root = document.createElement("div");
    const relation = {
      targetPath: "别的书.md",
      targetId: "h2",
      targetMode: "md" as const,
      type: "related" as const,
      createdAt: "2026-01-01T00:00:00.000Z",
      targetQuote: "对方划线",
    };
    const onRemoveManual = vi.fn();
    const target = { ...self, id: "h2", sourcePath: "别的书.md", text: "对方划线" } as SidebarCard;
    renderRelatedBlock(
      root,
      self,
      makeHost([{ card: target, reasons: [], manual: relation }], { onRemoveManual }),
    );
    await flush();

    expect(root.querySelector(".yh-ov-related-reason")?.textContent).toBe("手动关联");
    expect(root.querySelector(".yh-ov-related-reason.is-manual")).not.toBeNull();
    const remove = root.querySelector<HTMLElement>(".yh-ov-related-remove");
    expect(remove).not.toBeNull();
    remove!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(onRemoveManual).toHaveBeenCalledWith(relation);
  });

  it("算法命中不显示手动标记与移除入口", async () => {
    const root = document.createElement("div");
    const target = { ...self, id: "h3", text: "算法命中" } as SidebarCard;
    renderRelatedBlock(
      root,
      self,
      makeHost([{ card: target, reasons: ["共同短语"] }], { onRemoveManual: vi.fn() }),
    );
    await flush();

    expect(root.querySelector(".yh-ov-related-reason")?.textContent).toBe("都提到「共同短语」");
    expect(root.querySelector(".yh-ov-related-remove")).toBeNull();
  });
});
