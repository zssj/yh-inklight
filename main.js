"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);
var __privateWrapper = (obj, member, setter, getter) => ({
  set _(value) {
    __privateSet(obj, member, value, setter);
  },
  get _() {
    return __privateGet(obj, member, getter);
  }
});

// node_modules/foliate-js/epubcfi.js
var findIndices, splitAt, concatArrays, isNumber, isCFI, escapeCFI, wrap, unwrap, lift, joinIndir, tokenizer, findTokens, parser, parserIndir, parse, partToString, toInnerString, toString, collapse, buildRange, isTextNode, isElementNode, getChildNodes, indexChildNodes, partsToNode, nodeToParts, fromRange, toRange, fromElements, toElement, fake;
var init_epubcfi = __esm({
  "node_modules/foliate-js/epubcfi.js"() {
    findIndices = (arr, f3) => arr.map((x3, i3, a3) => f3(x3, i3, a3) ? i3 : null).filter((x3) => x3 != null);
    splitAt = (arr, is) => [-1, ...is, arr.length].reduce(({ xs, a: a3 }, b3) => ({ xs: xs?.concat([arr.slice(a3 + 1, b3)]) ?? [], a: b3 }), {}).xs;
    concatArrays = (a3, b3) => a3.slice(0, -1).concat([a3[a3.length - 1].concat(b3[0])]).concat(b3.slice(1));
    isNumber = /\d/;
    isCFI = /^epubcfi\((.*)\)$/;
    escapeCFI = (str) => str.replace(/[\^[\](),;=]/g, "^$&");
    wrap = (x3) => isCFI.test(x3) ? x3 : `epubcfi(${x3})`;
    unwrap = (x3) => x3.match(isCFI)?.[1] ?? x3;
    lift = (f3) => (...xs) => `epubcfi(${f3(...xs.map((x3) => x3.match(isCFI)?.[1] ?? x3))})`;
    joinIndir = lift((...xs) => xs.join("!"));
    tokenizer = (str) => {
      const tokens = [];
      let state, escape, value = "";
      const push = (x3) => (tokens.push(x3), state = null, value = "");
      const cat = (x3) => (value += x3, escape = false);
      for (const char of Array.from(str.trim()).concat("")) {
        if (char === "^" && !escape) {
          escape = true;
          continue;
        }
        if (state === "!") push(["!"]);
        else if (state === ",") push([","]);
        else if (state === "/" || state === ":") {
          if (isNumber.test(char)) {
            cat(char);
            continue;
          } else push([state, parseInt(value)]);
        } else if (state === "~") {
          if (isNumber.test(char) || char === ".") {
            cat(char);
            continue;
          } else push(["~", parseFloat(value)]);
        } else if (state === "@") {
          if (char === ":") {
            push(["@", parseFloat(value)]);
            state = "@";
            continue;
          }
          if (isNumber.test(char) || char === ".") {
            cat(char);
            continue;
          } else push(["@", parseFloat(value)]);
        } else if (state === "[") {
          if (char === ";" && !escape) {
            push(["[", value]);
            state = ";";
          } else if (char === "," && !escape) {
            push(["[", value]);
            state = "[";
          } else if (char === "]" && !escape) push(["[", value]);
          else cat(char);
          continue;
        } else if (state?.startsWith(";")) {
          if (char === "=" && !escape) {
            state = `;${value}`;
            value = "";
          } else if (char === ";" && !escape) {
            push([state, value]);
            state = ";";
          } else if (char === "]" && !escape) push([state, value]);
          else cat(char);
          continue;
        }
        if (char === "/" || char === ":" || char === "~" || char === "@" || char === "[" || char === "!" || char === ",") state = char;
      }
      return tokens;
    };
    findTokens = (tokens, x3) => findIndices(tokens, ([t3]) => t3 === x3);
    parser = (tokens) => {
      const parts = [];
      let state;
      for (const [type, val] of tokens) {
        if (type === "/") parts.push({ index: val });
        else {
          const last = parts[parts.length - 1];
          if (type === ":") last.offset = val;
          else if (type === "~") last.temporal = val;
          else if (type === "@") last.spatial = (last.spatial ?? []).concat(val);
          else if (type === ";s") last.side = val;
          else if (type === "[") {
            if (state === "/" && val) last.id = val;
            else {
              last.text = (last.text ?? []).concat(val);
              continue;
            }
          }
        }
        state = type;
      }
      return parts;
    };
    parserIndir = (tokens) => splitAt(tokens, findTokens(tokens, "!")).map(parser);
    parse = (cfi) => {
      const tokens = tokenizer(unwrap(cfi));
      const commas = findTokens(tokens, ",");
      if (!commas.length) return parserIndir(tokens);
      const [parent, start, end] = splitAt(tokens, commas).map(parserIndir);
      return { parent, start, end };
    };
    partToString = ({ index, id, offset, temporal, spatial, text, side }) => {
      const param = side ? `;s=${side}` : "";
      return `/${index}` + (id ? `[${escapeCFI(id)}${param}]` : "") + (offset != null && index % 2 ? `:${offset}` : "") + (temporal ? `~${temporal}` : "") + (spatial ? `@${spatial.join(":")}` : "") + (text || !id && side ? "[" + (text?.map(escapeCFI)?.join(",") ?? "") + param + "]" : "");
    };
    toInnerString = (parsed) => parsed.parent ? [parsed.parent, parsed.start, parsed.end].map(toInnerString).join(",") : parsed.map((parts) => parts.map(partToString).join("")).join("!");
    toString = (parsed) => wrap(toInnerString(parsed));
    collapse = (x3, toEnd) => typeof x3 === "string" ? toString(collapse(parse(x3), toEnd)) : x3.parent ? concatArrays(x3.parent, x3[toEnd ? "end" : "start"]) : x3;
    buildRange = (from, to) => {
      if (typeof from === "string") from = parse(from);
      if (typeof to === "string") to = parse(to);
      from = collapse(from);
      to = collapse(to, true);
      const localFrom = from[from.length - 1], localTo = to[to.length - 1];
      const localParent = [], localStart = [], localEnd = [];
      let pushToParent = true;
      const len = Math.max(localFrom.length, localTo.length);
      for (let i3 = 0; i3 < len; i3++) {
        const a3 = localFrom[i3], b3 = localTo[i3];
        pushToParent && (pushToParent = a3?.index === b3?.index && !a3?.offset && !b3?.offset);
        if (pushToParent) localParent.push(a3);
        else {
          if (a3) localStart.push(a3);
          if (b3) localEnd.push(b3);
        }
      }
      const parent = from.slice(0, -1).concat([localParent]);
      return toString({ parent, start: [localStart], end: [localEnd] });
    };
    isTextNode = ({ nodeType }) => nodeType === 3 || nodeType === 4;
    isElementNode = ({ nodeType }) => nodeType === 1;
    getChildNodes = (node, filter3) => {
      const nodes = Array.from(node.childNodes).filter((node2) => isTextNode(node2) || isElementNode(node2));
      return filter3 ? nodes.map((node2) => {
        const accept = filter3(node2);
        if (accept === NodeFilter.FILTER_REJECT) return null;
        else if (accept === NodeFilter.FILTER_SKIP) return getChildNodes(node2, filter3);
        else return node2;
      }).flat().filter((x3) => x3) : nodes;
    };
    indexChildNodes = (node, filter3) => {
      const nodes = getChildNodes(node, filter3).reduce((arr, node2) => {
        let last = arr[arr.length - 1];
        if (!last) arr.push(node2);
        else if (isTextNode(node2)) {
          if (Array.isArray(last)) last.push(node2);
          else if (isTextNode(last)) arr[arr.length - 1] = [last, node2];
          else arr.push(node2);
        } else {
          if (isElementNode(last)) arr.push(null, node2);
          else arr.push(node2);
        }
        return arr;
      }, []);
      if (isElementNode(nodes[0])) nodes.unshift("first");
      if (isElementNode(nodes[nodes.length - 1])) nodes.push("last");
      nodes.unshift("before");
      nodes.push("after");
      return nodes;
    };
    partsToNode = (node, parts, filter3) => {
      const { id } = parts[parts.length - 1];
      if (id) {
        const el = node.ownerDocument.getElementById(id);
        if (el) return { node: el, offset: 0 };
      }
      for (const { index } of parts) {
        const newNode = node ? indexChildNodes(node, filter3)[index] : null;
        if (newNode === "first") return { node: node.firstChild ?? node };
        if (newNode === "last") return { node: node.lastChild ?? node };
        if (newNode === "before") return { node, before: true };
        if (newNode === "after") return { node, after: true };
        node = newNode;
      }
      const { offset } = parts[parts.length - 1];
      if (!Array.isArray(node)) return { node, offset };
      let sum = 0;
      for (const n3 of node) {
        const { length } = n3.nodeValue;
        if (sum + length >= offset) return { node: n3, offset: offset - sum };
        sum += length;
      }
    };
    nodeToParts = (node, offset, filter3) => {
      const { parentNode, id } = node;
      const indexed = indexChildNodes(parentNode, filter3);
      const index = indexed.findIndex((x3) => Array.isArray(x3) ? x3.some((x4) => x4 === node) : x3 === node);
      const chunk = indexed[index];
      if (Array.isArray(chunk)) {
        let sum = 0;
        for (const x3 of chunk) {
          if (x3 === node) {
            sum += offset;
            break;
          } else sum += x3.nodeValue.length;
        }
        offset = sum;
      }
      const part = { id, index, offset };
      return (parentNode !== node.ownerDocument.documentElement ? nodeToParts(parentNode, null, filter3).concat(part) : [part]).filter((x3) => x3.index !== -1);
    };
    fromRange = (range, filter3) => {
      const { startContainer, startOffset, endContainer, endOffset } = range;
      const start = nodeToParts(startContainer, startOffset, filter3);
      if (range.collapsed) return toString([start]);
      const end = nodeToParts(endContainer, endOffset, filter3);
      return buildRange([start], [end]);
    };
    toRange = (doc, parts, filter3) => {
      const startParts = collapse(parts);
      const endParts = collapse(parts, true);
      const root = doc.documentElement;
      const start = partsToNode(root, startParts[0], filter3);
      const end = partsToNode(root, endParts[0], filter3);
      const range = doc.createRange();
      if (start.before) range.setStartBefore(start.node);
      else if (start.after) range.setStartAfter(start.node);
      else range.setStart(start.node, start.offset);
      if (end.before) range.setEndBefore(end.node);
      else if (end.after) range.setEndAfter(end.node);
      else range.setEnd(end.node, end.offset);
      return range;
    };
    fromElements = (elements) => {
      const results = [];
      const { parentNode } = elements[0];
      const parts = nodeToParts(parentNode);
      for (const [index, node] of indexChildNodes(parentNode).entries()) {
        const el = elements[results.length];
        if (node === el)
          results.push(toString([parts.concat({ id: el.id, index })]));
      }
      return results;
    };
    toElement = (doc, parts) => partsToNode(doc.documentElement, collapse(parts)).node;
    fake = {
      fromIndex: (index) => wrap(`/6/${(index + 1) * 2}`),
      toIndex: (parts) => parts?.at(-1).index / 2 - 1
    };
  }
});

// node_modules/foliate-js/progress.js
var assignIDs, flatten, TOCProgress, _SectionProgress_instances, getSectionFractions_fn, SectionProgress;
var init_progress = __esm({
  "node_modules/foliate-js/progress.js"() {
    assignIDs = (toc) => {
      let id = 0;
      const assignID = (item) => {
        item.id = id++;
        if (item.subitems) for (const subitem of item.subitems) assignID(subitem);
      };
      for (const item of toc) assignID(item);
      return toc;
    };
    flatten = (items) => items.map((item) => item.subitems?.length ? [item, flatten(item.subitems)].flat() : item).flat();
    TOCProgress = class {
      async init({ toc, ids, splitHref, getFragment }) {
        assignIDs(toc);
        const items = flatten(toc);
        const grouped = /* @__PURE__ */ new Map();
        for (const [i3, item] of items.entries()) {
          const [id, fragment] = await splitHref(item?.href) ?? [];
          const value = { fragment, item };
          if (grouped.has(id)) grouped.get(id).items.push(value);
          else grouped.set(id, { prev: items[i3 - 1], items: [value] });
        }
        const map = /* @__PURE__ */ new Map();
        for (const [i3, id] of ids.entries()) {
          if (grouped.has(id)) map.set(id, grouped.get(id));
          else map.set(id, map.get(ids[i3 - 1]));
        }
        this.ids = ids;
        this.map = map;
        this.getFragment = getFragment;
      }
      getProgress(index, range) {
        if (!this.ids) return;
        const id = this.ids[index];
        const obj = this.map.get(id);
        if (!obj) return null;
        const { prev, items } = obj;
        if (!items) return prev;
        if (!range || items.length === 1 && !items[0].fragment) return items[0].item;
        const doc = range.startContainer.getRootNode();
        for (const [i3, { fragment }] of items.entries()) {
          const el = this.getFragment(doc, fragment);
          if (!el) continue;
          if (range.comparePoint(el, 0) > 0)
            return items[i3 - 1]?.item ?? prev;
        }
        return items[items.length - 1].item;
      }
    };
    SectionProgress = class {
      constructor(sections, sizePerLoc, sizePerTimeUnit) {
        __privateAdd(this, _SectionProgress_instances);
        this.sizes = sections.map((s3) => s3.linear != "no" && s3.size > 0 ? s3.size : 0);
        this.sizePerLoc = sizePerLoc;
        this.sizePerTimeUnit = sizePerTimeUnit;
        this.sizeTotal = this.sizes.reduce((a3, b3) => a3 + b3, 0);
        this.sectionFractions = __privateMethod(this, _SectionProgress_instances, getSectionFractions_fn).call(this);
      }
      // get progress given index of and fractions within a section
      getProgress(index, fractionInSection, pageFraction = 0) {
        const { sizes, sizePerLoc, sizePerTimeUnit, sizeTotal } = this;
        const sizeInSection = sizes[index] ?? 0;
        const sizeBefore = sizes.slice(0, index).reduce((a3, b3) => a3 + b3, 0);
        const size = sizeBefore + fractionInSection * sizeInSection;
        const nextSize = size + pageFraction * sizeInSection;
        const remainingTotal = sizeTotal - size;
        const remainingSection = (1 - fractionInSection) * sizeInSection;
        return {
          fraction: nextSize / sizeTotal,
          section: {
            current: index,
            total: sizes.length
          },
          location: {
            current: Math.floor(size / sizePerLoc),
            next: Math.floor(nextSize / sizePerLoc),
            total: Math.ceil(sizeTotal / sizePerLoc)
          },
          time: {
            section: remainingSection / sizePerTimeUnit,
            total: remainingTotal / sizePerTimeUnit
          }
        };
      }
      // the inverse of `getProgress`
      // get index of and fraction in section based on total fraction
      getSection(fraction) {
        if (fraction <= 0) return [0, 0];
        if (fraction >= 1) return [this.sizes.length - 1, 1];
        fraction = fraction + Number.EPSILON;
        const { sizeTotal } = this;
        let index = this.sectionFractions.findIndex((x3) => x3 > fraction) - 1;
        if (index < 0) return [0, 0];
        while (!this.sizes[index]) index++;
        const fractionInSection = (fraction - this.sectionFractions[index]) / (this.sizes[index] / sizeTotal);
        return [index, fractionInSection];
      }
    };
    _SectionProgress_instances = new WeakSet();
    getSectionFractions_fn = function() {
      const { sizeTotal } = this;
      const results = [0];
      let sum = 0;
      for (const size of this.sizes) results.push((sum += size) / sizeTotal);
      return results;
    };
  }
});

// node_modules/foliate-js/overlayer.js
var createSVGElement, _svg, _map, _doc, _Overlayer_instances, zoom_get, splitRangeByParagraph_fn, Overlayer;
var init_overlayer = __esm({
  "node_modules/foliate-js/overlayer.js"() {
    createSVGElement = (tag) => document.createElementNS("http://www.w3.org/2000/svg", tag);
    Overlayer = class {
      constructor(doc) {
        __privateAdd(this, _Overlayer_instances);
        __privateAdd(this, _svg, createSVGElement("svg"));
        __privateAdd(this, _map, /* @__PURE__ */ new Map());
        __privateAdd(this, _doc, null);
        __privateSet(this, _doc, doc);
        Object.assign(__privateGet(this, _svg).style, {
          position: "absolute",
          top: "0",
          left: "0",
          width: "100%",
          height: "100%",
          pointerEvents: "none"
        });
      }
      get element() {
        return __privateGet(this, _svg);
      }
      add(key, range, draw, options) {
        if (__privateGet(this, _map).has(key)) this.remove(key);
        if (typeof range === "function") range = range(__privateGet(this, _svg).getRootNode());
        const zoom = __privateGet(this, _Overlayer_instances, zoom_get);
        let rects = [];
        __privateMethod(this, _Overlayer_instances, splitRangeByParagraph_fn).call(this, range).forEach((pRange) => {
          const pRects = Array.from(pRange.getClientRects()).map((rect) => ({
            left: rect.left * zoom,
            top: rect.top * zoom,
            right: rect.right * zoom,
            bottom: rect.bottom * zoom,
            width: rect.width * zoom,
            height: rect.height * zoom
          }));
          rects = rects.concat(pRects);
        });
        const element = draw(rects, options);
        __privateGet(this, _svg).append(element);
        __privateGet(this, _map).set(key, { range, draw, options, element, rects });
      }
      remove(key) {
        if (!__privateGet(this, _map).has(key)) return;
        __privateGet(this, _svg).removeChild(__privateGet(this, _map).get(key).element);
        __privateGet(this, _map).delete(key);
      }
      redraw() {
        for (const obj of __privateGet(this, _map).values()) {
          const { range, draw, options, element } = obj;
          __privateGet(this, _svg).removeChild(element);
          const zoom = __privateGet(this, _Overlayer_instances, zoom_get);
          let rects = [];
          __privateMethod(this, _Overlayer_instances, splitRangeByParagraph_fn).call(this, range).forEach((pRange) => {
            const pRects = Array.from(pRange.getClientRects()).map((rect) => ({
              left: rect.left * zoom,
              top: rect.top * zoom,
              right: rect.right * zoom,
              bottom: rect.bottom * zoom,
              width: rect.width * zoom,
              height: rect.height * zoom
            }));
            rects = rects.concat(pRects);
          });
          const el = draw(rects, options);
          __privateGet(this, _svg).append(el);
          obj.element = el;
          obj.rects = rects;
        }
      }
      hitTest({ x: x3, y: y3 }) {
        const arr = Array.from(__privateGet(this, _map).entries());
        for (let i3 = arr.length - 1; i3 >= 0; i3--) {
          const [key, obj] = arr[i3];
          for (const { left, top, right, bottom } of obj.rects)
            if (top <= y3 && left <= x3 && bottom > y3 && right > x3)
              return [key, obj.range];
        }
        return [];
      }
      static underline(rects, options = {}) {
        const { color = "red", width: strokeWidth = 2, padding = 0, writingMode } = options;
        const g3 = createSVGElement("g");
        g3.setAttribute("fill", color);
        if (writingMode === "vertical-rl" || writingMode === "vertical-lr")
          for (const { right, top, height } of rects) {
            const el = createSVGElement("rect");
            el.setAttribute("x", right - strokeWidth / 2 + padding);
            el.setAttribute("y", top);
            el.setAttribute("height", height);
            el.setAttribute("width", strokeWidth);
            g3.append(el);
          }
        else for (const { left, bottom, width } of rects) {
          const el = createSVGElement("rect");
          el.setAttribute("x", left);
          el.setAttribute("y", bottom - strokeWidth / 2 + padding);
          el.setAttribute("height", strokeWidth);
          el.setAttribute("width", width);
          g3.append(el);
        }
        return g3;
      }
      static strikethrough(rects, options = {}) {
        const { color = "red", width: strokeWidth = 2, writingMode } = options;
        const g3 = createSVGElement("g");
        g3.setAttribute("fill", color);
        if (writingMode === "vertical-rl" || writingMode === "vertical-lr")
          for (const { right, left, top, height } of rects) {
            const el = createSVGElement("rect");
            el.setAttribute("x", (right + left) / 2);
            el.setAttribute("y", top);
            el.setAttribute("height", height);
            el.setAttribute("width", strokeWidth);
            g3.append(el);
          }
        else for (const { left, top, bottom, width } of rects) {
          const el = createSVGElement("rect");
          el.setAttribute("x", left);
          el.setAttribute("y", (top + bottom) / 2);
          el.setAttribute("height", strokeWidth);
          el.setAttribute("width", width);
          g3.append(el);
        }
        return g3;
      }
      static squiggly(rects, options = {}) {
        const { color = "red", width: strokeWidth = 2, padding = 0, writingMode } = options;
        const g3 = createSVGElement("g");
        g3.setAttribute("fill", "none");
        g3.setAttribute("stroke", color);
        g3.setAttribute("stroke-width", strokeWidth);
        const block = strokeWidth * 1.5;
        if (writingMode === "vertical-rl" || writingMode === "vertical-lr")
          for (const { right, top, height } of rects) {
            const el = createSVGElement("path");
            const n3 = Math.round(height / block / 1.5);
            const inline = height / n3;
            const ls = Array.from(
              { length: n3 },
              (_2, i3) => `l${i3 % 2 ? -block : block} ${inline}`
            ).join("");
            el.setAttribute("d", `M${right - strokeWidth / 2 + padding} ${top}${ls}`);
            g3.append(el);
          }
        else for (const { left, bottom, width } of rects) {
          const el = createSVGElement("path");
          const n3 = Math.round(width / block / 1.5);
          const inline = width / n3;
          const ls = Array.from(
            { length: n3 },
            (_2, i3) => `l${inline} ${i3 % 2 ? block : -block}`
          ).join("");
          el.setAttribute("d", `M${left} ${bottom + strokeWidth / 2 + padding}${ls}`);
          g3.append(el);
        }
        return g3;
      }
      static highlight(rects, options = {}) {
        const { color = "red", padding = 0 } = options;
        const g3 = createSVGElement("g");
        g3.setAttribute("fill", color);
        g3.style.opacity = "var(--overlayer-highlight-opacity, .3)";
        g3.style.mixBlendMode = "var(--overlayer-highlight-blend-mode, normal)";
        for (const { left, top, height, width } of rects) {
          const el = createSVGElement("rect");
          el.setAttribute("x", left - padding);
          el.setAttribute("y", top - padding);
          el.setAttribute("height", height + padding * 2);
          el.setAttribute("width", width + padding * 2);
          g3.append(el);
        }
        return g3;
      }
      static outline(rects, options = {}) {
        const { color = "red", width: strokeWidth = 3, padding = 0, radius = 3 } = options;
        const g3 = createSVGElement("g");
        g3.setAttribute("fill", "none");
        g3.setAttribute("stroke", color);
        g3.setAttribute("stroke-width", strokeWidth);
        for (const { left, top, height, width } of rects) {
          const el = createSVGElement("rect");
          el.setAttribute("x", left - padding);
          el.setAttribute("y", top - padding);
          el.setAttribute("height", height + padding * 2);
          el.setAttribute("width", width + padding * 2);
          el.setAttribute("rx", radius);
          g3.append(el);
        }
        return g3;
      }
      // make an exact copy of an image in the overlay
      // one can then apply filters to the entire element, without affecting them;
      // it's a bit silly and probably better to just invert images twice
      // (though the color will be off in that case if you do heu-rotate)
      static copyImage([rect], options = {}) {
        const { src } = options;
        const image = createSVGElement("image");
        const { left, top, height, width } = rect;
        image.setAttribute("href", src);
        image.setAttribute("x", left);
        image.setAttribute("y", top);
        image.setAttribute("height", height);
        image.setAttribute("width", width);
        return image;
      }
    };
    _svg = new WeakMap();
    _map = new WeakMap();
    _doc = new WeakMap();
    _Overlayer_instances = new WeakSet();
    zoom_get = function() {
      if (/^((?!chrome|android).)*AppleWebKit/i.test(navigator.userAgent) && !window.chrome) {
        return window.getComputedStyle(__privateGet(this, _doc).body).zoom || 1;
      }
      return 1;
    };
    splitRangeByParagraph_fn = function(range) {
      const ancestor = range.commonAncestorContainer;
      const paragraphs = Array.from(ancestor.querySelectorAll?.("p") || []);
      if (paragraphs.length === 0) return [range];
      const splitRanges = [];
      paragraphs.forEach((p3) => {
        const pRange = document.createRange();
        if (range.intersectsNode(p3)) {
          pRange.selectNodeContents(p3);
          if (pRange.compareBoundaryPoints(Range.START_TO_START, range) < 0) {
            pRange.setStart(range.startContainer, range.startOffset);
          }
          if (pRange.compareBoundaryPoints(Range.END_TO_END, range) > 0) {
            pRange.setEnd(range.endContainer, range.endOffset);
          }
          splitRanges.push(pRange);
        }
      });
      return splitRanges;
    };
  }
});

// node_modules/foliate-js/text-walker.js
var walkRange, walkDocument, filter, acceptNode, textWalker;
var init_text_walker = __esm({
  "node_modules/foliate-js/text-walker.js"() {
    walkRange = (range, walker) => {
      const nodes = [];
      for (let node = walker.currentNode; node; node = walker.nextNode()) {
        const compare = range.comparePoint(node, 0);
        if (compare === 0) nodes.push(node);
        else if (compare > 0) break;
      }
      return nodes;
    };
    walkDocument = (_2, walker) => {
      const nodes = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode())
        nodes.push(node);
      return nodes;
    };
    filter = NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT | NodeFilter.SHOW_CDATA_SECTION;
    acceptNode = (node) => {
      if (node.nodeType === 1) {
        const name = node.tagName.toLowerCase();
        if (name === "script" || name === "style") return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_SKIP;
      }
      return NodeFilter.FILTER_ACCEPT;
    };
    textWalker = function* (x3, func) {
      const root = x3.commonAncestorContainer ?? x3.body ?? x3;
      const walker = document.createTreeWalker(root, filter, { acceptNode });
      const walk = x3.commonAncestorContainer ? walkRange : walkDocument;
      const nodes = walk(x3, walker);
      const strs = nodes.map((node) => node.nodeValue ?? "");
      const makeRange2 = (startIndex, startOffset, endIndex, endOffset) => {
        const range = document.createRange();
        range.setStart(nodes[startIndex], startOffset);
        range.setEnd(nodes[endIndex], endOffset);
        return range;
      };
      for (const match of func(strs, makeRange2)) yield match;
    };
  }
});

// node_modules/foliate-js/vendor/zip.js
var zip_exports = {};
__export(zip_exports, {
  BlobReader: () => ut,
  BlobWriter: () => dt,
  TextWriter: () => ft,
  ZipReader: () => Ht,
  configure: () => T
});
function d() {
  let e3, i3, r3, a3, d2, f3;
  function h3(e4, i4, s3, o3, l3, c2, h4, _3, w2, b3, p3) {
    let m3, g3, y3, x3, k3, v3, S2, z3, A3, U3, D2, E3, F2, T3, O2;
    U3 = 0, k3 = s3;
    do {
      r3[e4[i4 + U3]]++, U3++, k3--;
    } while (0 !== k3);
    if (r3[0] == s3) return h4[0] = -1, _3[0] = 0, 0;
    for (z3 = _3[0], v3 = 1; v3 <= u && 0 === r3[v3]; v3++) ;
    for (S2 = v3, z3 < v3 && (z3 = v3), k3 = u; 0 !== k3 && 0 === r3[k3]; k3--) ;
    for (y3 = k3, z3 > k3 && (z3 = k3), _3[0] = z3, T3 = 1 << v3; v3 < k3; v3++, T3 <<= 1) if ((T3 -= r3[v3]) < 0) return t;
    if ((T3 -= r3[k3]) < 0) return t;
    for (r3[k3] += T3, f3[1] = v3 = 0, U3 = 1, F2 = 2; 0 != --k3; ) f3[F2] = v3 += r3[U3], F2++, U3++;
    k3 = 0, U3 = 0;
    do {
      0 !== (v3 = e4[i4 + U3]) && (p3[f3[v3]++] = k3), U3++;
    } while (++k3 < s3);
    for (s3 = f3[y3], f3[0] = k3 = 0, U3 = 0, x3 = -1, E3 = -z3, d2[0] = 0, D2 = 0, O2 = 0; S2 <= y3; S2++) for (m3 = r3[S2]; 0 != m3--; ) {
      for (; S2 > E3 + z3; ) {
        if (x3++, E3 += z3, O2 = y3 - E3, O2 = O2 > z3 ? z3 : O2, (g3 = 1 << (v3 = S2 - E3)) > m3 + 1 && (g3 -= m3 + 1, F2 = S2, v3 < O2)) for (; ++v3 < O2 && !((g3 <<= 1) <= r3[++F2]); ) g3 -= r3[F2];
        if (O2 = 1 << v3, b3[0] + O2 > 1440) return t;
        d2[x3] = D2 = b3[0], b3[0] += O2, 0 !== x3 ? (f3[x3] = k3, a3[0] = v3, a3[1] = z3, v3 = k3 >>> E3 - z3, a3[2] = D2 - d2[x3 - 1] - v3, w2.set(a3, 3 * (d2[x3 - 1] + v3))) : h4[0] = D2;
      }
      for (a3[1] = S2 - E3, U3 >= s3 ? a3[0] = 192 : p3[U3] < o3 ? (a3[0] = p3[U3] < 256 ? 0 : 96, a3[2] = p3[U3++]) : (a3[0] = c2[p3[U3] - o3] + 16 + 64, a3[2] = l3[p3[U3++] - o3]), g3 = 1 << S2 - E3, v3 = k3 >>> E3; v3 < O2; v3 += g3) w2.set(a3, 3 * (D2 + v3));
      for (v3 = 1 << S2 - 1; k3 & v3; v3 >>>= 1) k3 ^= v3;
      for (k3 ^= v3, A3 = (1 << E3) - 1; (k3 & A3) != f3[x3]; ) x3--, E3 -= z3, A3 = (1 << E3) - 1;
    }
    return 0 !== T3 && 1 != y3 ? n : 0;
  }
  function _2(t3) {
    let n3;
    for (e3 || (e3 = [], i3 = [], r3 = new Int32Array(16), a3 = [], d2 = new Int32Array(u), f3 = new Int32Array(16)), i3.length < t3 && (i3 = []), n3 = 0; n3 < t3; n3++) i3[n3] = 0;
    for (n3 = 0; n3 < 16; n3++) r3[n3] = 0;
    for (n3 = 0; n3 < 3; n3++) a3[n3] = 0;
    d2.set(r3.subarray(0, u), 0), f3.set(r3.subarray(0, 16), 0);
  }
  this.inflate_trees_bits = function(r4, a4, s3, o3, l3) {
    let c2;
    return _2(19), e3[0] = 0, c2 = h3(r4, 0, 19, 19, null, null, s3, a4, o3, e3, i3), c2 == t ? l3.msg = "oversubscribed dynamic bit lengths tree" : c2 != n && 0 !== a4[0] || (l3.msg = "incomplete dynamic bit lengths tree", c2 = t), c2;
  }, this.inflate_trees_dynamic = function(r4, a4, u2, d3, f4, w2, b3, p3, m3) {
    let g3;
    return _2(288), e3[0] = 0, g3 = h3(u2, 0, r4, 257, s, o, w2, d3, p3, e3, i3), 0 != g3 || 0 === d3[0] ? (g3 == t ? m3.msg = "oversubscribed literal/length tree" : -4 != g3 && (m3.msg = "incomplete literal/length tree", g3 = t), g3) : (_2(288), g3 = h3(u2, r4, a4, 0, l, c, b3, f4, p3, e3, i3), 0 != g3 || 0 === f4[0] && r4 > 257 ? (g3 == t ? m3.msg = "oversubscribed distance tree" : g3 == n ? (m3.msg = "incomplete distance tree", g3 = t) : -4 != g3 && (m3.msg = "empty distance tree with lengths", g3 = t), g3) : 0);
  };
}
function f() {
  const n3 = this;
  let r3, a3, s3, o3, l3 = 0, c2 = 0, u2 = 0, d2 = 0, f3 = 0, h3 = 0, _2 = 0, w2 = 0, b3 = 0, p3 = 0;
  function m3(e3, n4, r4, a4, s4, o4, l4, c3) {
    let u3, d3, f4, h4, _3, w3, b4, p4, m4, g3, y3, x3, k3, v3, S2, z3;
    b4 = c3.next_in_index, p4 = c3.avail_in, _3 = l4.bitb, w3 = l4.bitk, m4 = l4.write, g3 = m4 < l4.read ? l4.read - m4 - 1 : l4.end - m4, y3 = i[e3], x3 = i[n4];
    do {
      for (; w3 < 20; ) p4--, _3 |= (255 & c3.read_byte(b4++)) << w3, w3 += 8;
      if (u3 = _3 & y3, d3 = r4, f4 = a4, z3 = 3 * (f4 + u3), 0 !== (h4 = d3[z3])) for (; ; ) {
        if (_3 >>= d3[z3 + 1], w3 -= d3[z3 + 1], 16 & h4) {
          for (h4 &= 15, k3 = d3[z3 + 2] + (_3 & i[h4]), _3 >>= h4, w3 -= h4; w3 < 15; ) p4--, _3 |= (255 & c3.read_byte(b4++)) << w3, w3 += 8;
          for (u3 = _3 & x3, d3 = s4, f4 = o4, z3 = 3 * (f4 + u3), h4 = d3[z3]; ; ) {
            if (_3 >>= d3[z3 + 1], w3 -= d3[z3 + 1], 16 & h4) {
              for (h4 &= 15; w3 < h4; ) p4--, _3 |= (255 & c3.read_byte(b4++)) << w3, w3 += 8;
              if (v3 = d3[z3 + 2] + (_3 & i[h4]), _3 >>= h4, w3 -= h4, g3 -= k3, m4 >= v3) S2 = m4 - v3, m4 - S2 > 0 && 2 > m4 - S2 ? (l4.win[m4++] = l4.win[S2++], l4.win[m4++] = l4.win[S2++], k3 -= 2) : (l4.win.set(l4.win.subarray(S2, S2 + 2), m4), m4 += 2, S2 += 2, k3 -= 2);
              else {
                S2 = m4 - v3;
                do {
                  S2 += l4.end;
                } while (S2 < 0);
                if (h4 = l4.end - S2, k3 > h4) {
                  if (k3 -= h4, m4 - S2 > 0 && h4 > m4 - S2) do {
                    l4.win[m4++] = l4.win[S2++];
                  } while (0 != --h4);
                  else l4.win.set(l4.win.subarray(S2, S2 + h4), m4), m4 += h4, S2 += h4, h4 = 0;
                  S2 = 0;
                }
              }
              if (m4 - S2 > 0 && k3 > m4 - S2) do {
                l4.win[m4++] = l4.win[S2++];
              } while (0 != --k3);
              else l4.win.set(l4.win.subarray(S2, S2 + k3), m4), m4 += k3, S2 += k3, k3 = 0;
              break;
            }
            if (64 & h4) return c3.msg = "invalid distance code", k3 = c3.avail_in - p4, k3 = w3 >> 3 < k3 ? w3 >> 3 : k3, p4 += k3, b4 -= k3, w3 -= k3 << 3, l4.bitb = _3, l4.bitk = w3, c3.avail_in = p4, c3.total_in += b4 - c3.next_in_index, c3.next_in_index = b4, l4.write = m4, t;
            u3 += d3[z3 + 2], u3 += _3 & i[h4], z3 = 3 * (f4 + u3), h4 = d3[z3];
          }
          break;
        }
        if (64 & h4) return 32 & h4 ? (k3 = c3.avail_in - p4, k3 = w3 >> 3 < k3 ? w3 >> 3 : k3, p4 += k3, b4 -= k3, w3 -= k3 << 3, l4.bitb = _3, l4.bitk = w3, c3.avail_in = p4, c3.total_in += b4 - c3.next_in_index, c3.next_in_index = b4, l4.write = m4, 1) : (c3.msg = "invalid literal/length code", k3 = c3.avail_in - p4, k3 = w3 >> 3 < k3 ? w3 >> 3 : k3, p4 += k3, b4 -= k3, w3 -= k3 << 3, l4.bitb = _3, l4.bitk = w3, c3.avail_in = p4, c3.total_in += b4 - c3.next_in_index, c3.next_in_index = b4, l4.write = m4, t);
        if (u3 += d3[z3 + 2], u3 += _3 & i[h4], z3 = 3 * (f4 + u3), 0 === (h4 = d3[z3])) {
          _3 >>= d3[z3 + 1], w3 -= d3[z3 + 1], l4.win[m4++] = d3[z3 + 2], g3--;
          break;
        }
      }
      else _3 >>= d3[z3 + 1], w3 -= d3[z3 + 1], l4.win[m4++] = d3[z3 + 2], g3--;
    } while (g3 >= 258 && p4 >= 10);
    return k3 = c3.avail_in - p4, k3 = w3 >> 3 < k3 ? w3 >> 3 : k3, p4 += k3, b4 -= k3, w3 -= k3 << 3, l4.bitb = _3, l4.bitk = w3, c3.avail_in = p4, c3.total_in += b4 - c3.next_in_index, c3.next_in_index = b4, l4.write = m4, 0;
  }
  n3.init = function(e3, t3, n4, i3, l4, c3) {
    r3 = 0, _2 = e3, w2 = t3, s3 = n4, b3 = i3, o3 = l4, p3 = c3, a3 = null;
  }, n3.proc = function(n4, g3, y3) {
    let x3, k3, v3, S2, z3, A3, U3, D2 = 0, E3 = 0, F2 = 0;
    for (F2 = g3.next_in_index, S2 = g3.avail_in, D2 = n4.bitb, E3 = n4.bitk, z3 = n4.write, A3 = z3 < n4.read ? n4.read - z3 - 1 : n4.end - z3; ; ) switch (r3) {
      case 0:
        if (A3 >= 258 && S2 >= 10 && (n4.bitb = D2, n4.bitk = E3, g3.avail_in = S2, g3.total_in += F2 - g3.next_in_index, g3.next_in_index = F2, n4.write = z3, y3 = m3(_2, w2, s3, b3, o3, p3, n4, g3), F2 = g3.next_in_index, S2 = g3.avail_in, D2 = n4.bitb, E3 = n4.bitk, z3 = n4.write, A3 = z3 < n4.read ? n4.read - z3 - 1 : n4.end - z3, 0 != y3)) {
          r3 = 1 == y3 ? 7 : 9;
          break;
        }
        u2 = _2, a3 = s3, c2 = b3, r3 = 1;
      case 1:
        for (x3 = u2; E3 < x3; ) {
          if (0 === S2) return n4.bitb = D2, n4.bitk = E3, g3.avail_in = S2, g3.total_in += F2 - g3.next_in_index, g3.next_in_index = F2, n4.write = z3, n4.inflate_flush(g3, y3);
          y3 = 0, S2--, D2 |= (255 & g3.read_byte(F2++)) << E3, E3 += 8;
        }
        if (k3 = 3 * (c2 + (D2 & i[x3])), D2 >>>= a3[k3 + 1], E3 -= a3[k3 + 1], v3 = a3[k3], 0 === v3) {
          d2 = a3[k3 + 2], r3 = 6;
          break;
        }
        if (16 & v3) {
          f3 = 15 & v3, l3 = a3[k3 + 2], r3 = 2;
          break;
        }
        if (!(64 & v3)) {
          u2 = v3, c2 = k3 / 3 + a3[k3 + 2];
          break;
        }
        if (32 & v3) {
          r3 = 7;
          break;
        }
        return r3 = 9, g3.msg = "invalid literal/length code", y3 = t, n4.bitb = D2, n4.bitk = E3, g3.avail_in = S2, g3.total_in += F2 - g3.next_in_index, g3.next_in_index = F2, n4.write = z3, n4.inflate_flush(g3, y3);
      case 2:
        for (x3 = f3; E3 < x3; ) {
          if (0 === S2) return n4.bitb = D2, n4.bitk = E3, g3.avail_in = S2, g3.total_in += F2 - g3.next_in_index, g3.next_in_index = F2, n4.write = z3, n4.inflate_flush(g3, y3);
          y3 = 0, S2--, D2 |= (255 & g3.read_byte(F2++)) << E3, E3 += 8;
        }
        l3 += D2 & i[x3], D2 >>= x3, E3 -= x3, u2 = w2, a3 = o3, c2 = p3, r3 = 3;
      case 3:
        for (x3 = u2; E3 < x3; ) {
          if (0 === S2) return n4.bitb = D2, n4.bitk = E3, g3.avail_in = S2, g3.total_in += F2 - g3.next_in_index, g3.next_in_index = F2, n4.write = z3, n4.inflate_flush(g3, y3);
          y3 = 0, S2--, D2 |= (255 & g3.read_byte(F2++)) << E3, E3 += 8;
        }
        if (k3 = 3 * (c2 + (D2 & i[x3])), D2 >>= a3[k3 + 1], E3 -= a3[k3 + 1], v3 = a3[k3], 16 & v3) {
          f3 = 15 & v3, h3 = a3[k3 + 2], r3 = 4;
          break;
        }
        if (!(64 & v3)) {
          u2 = v3, c2 = k3 / 3 + a3[k3 + 2];
          break;
        }
        return r3 = 9, g3.msg = "invalid distance code", y3 = t, n4.bitb = D2, n4.bitk = E3, g3.avail_in = S2, g3.total_in += F2 - g3.next_in_index, g3.next_in_index = F2, n4.write = z3, n4.inflate_flush(g3, y3);
      case 4:
        for (x3 = f3; E3 < x3; ) {
          if (0 === S2) return n4.bitb = D2, n4.bitk = E3, g3.avail_in = S2, g3.total_in += F2 - g3.next_in_index, g3.next_in_index = F2, n4.write = z3, n4.inflate_flush(g3, y3);
          y3 = 0, S2--, D2 |= (255 & g3.read_byte(F2++)) << E3, E3 += 8;
        }
        h3 += D2 & i[x3], D2 >>= x3, E3 -= x3, r3 = 5;
      case 5:
        for (U3 = z3 - h3; U3 < 0; ) U3 += n4.end;
        for (; 0 !== l3; ) {
          if (0 === A3 && (z3 == n4.end && 0 !== n4.read && (z3 = 0, A3 = z3 < n4.read ? n4.read - z3 - 1 : n4.end - z3), 0 === A3 && (n4.write = z3, y3 = n4.inflate_flush(g3, y3), z3 = n4.write, A3 = z3 < n4.read ? n4.read - z3 - 1 : n4.end - z3, z3 == n4.end && 0 !== n4.read && (z3 = 0, A3 = z3 < n4.read ? n4.read - z3 - 1 : n4.end - z3), 0 === A3))) return n4.bitb = D2, n4.bitk = E3, g3.avail_in = S2, g3.total_in += F2 - g3.next_in_index, g3.next_in_index = F2, n4.write = z3, n4.inflate_flush(g3, y3);
          n4.win[z3++] = n4.win[U3++], A3--, U3 == n4.end && (U3 = 0), l3--;
        }
        r3 = 0;
        break;
      case 6:
        if (0 === A3 && (z3 == n4.end && 0 !== n4.read && (z3 = 0, A3 = z3 < n4.read ? n4.read - z3 - 1 : n4.end - z3), 0 === A3 && (n4.write = z3, y3 = n4.inflate_flush(g3, y3), z3 = n4.write, A3 = z3 < n4.read ? n4.read - z3 - 1 : n4.end - z3, z3 == n4.end && 0 !== n4.read && (z3 = 0, A3 = z3 < n4.read ? n4.read - z3 - 1 : n4.end - z3), 0 === A3))) return n4.bitb = D2, n4.bitk = E3, g3.avail_in = S2, g3.total_in += F2 - g3.next_in_index, g3.next_in_index = F2, n4.write = z3, n4.inflate_flush(g3, y3);
        y3 = 0, n4.win[z3++] = d2, A3--, r3 = 0;
        break;
      case 7:
        if (E3 > 7 && (E3 -= 8, S2++, F2--), n4.write = z3, y3 = n4.inflate_flush(g3, y3), z3 = n4.write, A3 = z3 < n4.read ? n4.read - z3 - 1 : n4.end - z3, n4.read != n4.write) return n4.bitb = D2, n4.bitk = E3, g3.avail_in = S2, g3.total_in += F2 - g3.next_in_index, g3.next_in_index = F2, n4.write = z3, n4.inflate_flush(g3, y3);
        r3 = 8;
      case 8:
        return y3 = 1, n4.bitb = D2, n4.bitk = E3, g3.avail_in = S2, g3.total_in += F2 - g3.next_in_index, g3.next_in_index = F2, n4.write = z3, n4.inflate_flush(g3, y3);
      case 9:
        return y3 = t, n4.bitb = D2, n4.bitk = E3, g3.avail_in = S2, g3.total_in += F2 - g3.next_in_index, g3.next_in_index = F2, n4.write = z3, n4.inflate_flush(g3, y3);
      default:
        return y3 = e, n4.bitb = D2, n4.bitk = E3, g3.avail_in = S2, g3.total_in += F2 - g3.next_in_index, g3.next_in_index = F2, n4.write = z3, n4.inflate_flush(g3, y3);
    }
  }, n3.free = function() {
  };
}
function _(r3, a3) {
  const s3 = this;
  let o3, l3 = 0, c2 = 0, u2 = 0, _2 = 0;
  const w2 = [0], b3 = [0], p3 = new f();
  let m3 = 0, g3 = new Int32Array(4320);
  const y3 = new d();
  s3.bitk = 0, s3.bitb = 0, s3.win = new Uint8Array(a3), s3.end = a3, s3.read = 0, s3.write = 0, s3.reset = function(e3, t3) {
    t3 && (t3[0] = 0), 6 == l3 && p3.free(e3), l3 = 0, s3.bitk = 0, s3.bitb = 0, s3.read = s3.write = 0;
  }, s3.reset(r3, null), s3.inflate_flush = function(e3, t3) {
    let i3, r4, a4;
    return r4 = e3.next_out_index, a4 = s3.read, i3 = (a4 <= s3.write ? s3.write : s3.end) - a4, i3 > e3.avail_out && (i3 = e3.avail_out), 0 !== i3 && t3 == n && (t3 = 0), e3.avail_out -= i3, e3.total_out += i3, e3.next_out.set(s3.win.subarray(a4, a4 + i3), r4), r4 += i3, a4 += i3, a4 == s3.end && (a4 = 0, s3.write == s3.end && (s3.write = 0), i3 = s3.write - a4, i3 > e3.avail_out && (i3 = e3.avail_out), 0 !== i3 && t3 == n && (t3 = 0), e3.avail_out -= i3, e3.total_out += i3, e3.next_out.set(s3.win.subarray(a4, a4 + i3), r4), r4 += i3, a4 += i3), e3.next_out_index = r4, s3.read = a4, t3;
  }, s3.proc = function(n3, r4) {
    let a4, f3, x3, k3, v3, S2, z3, A3;
    for (k3 = n3.next_in_index, v3 = n3.avail_in, f3 = s3.bitb, x3 = s3.bitk, S2 = s3.write, z3 = S2 < s3.read ? s3.read - S2 - 1 : s3.end - S2; ; ) {
      let U3, D2, E3, F2, T3, O2, C2, W2;
      switch (l3) {
        case 0:
          for (; x3 < 3; ) {
            if (0 === v3) return s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
            r4 = 0, v3--, f3 |= (255 & n3.read_byte(k3++)) << x3, x3 += 8;
          }
          switch (a4 = 7 & f3, m3 = 1 & a4, a4 >>> 1) {
            case 0:
              f3 >>>= 3, x3 -= 3, a4 = 7 & x3, f3 >>>= a4, x3 -= a4, l3 = 1;
              break;
            case 1:
              U3 = [], D2 = [], E3 = [[]], F2 = [[]], d.inflate_trees_fixed(U3, D2, E3, F2), p3.init(U3[0], D2[0], E3[0], 0, F2[0], 0), f3 >>>= 3, x3 -= 3, l3 = 6;
              break;
            case 2:
              f3 >>>= 3, x3 -= 3, l3 = 3;
              break;
            case 3:
              return f3 >>>= 3, x3 -= 3, l3 = 9, n3.msg = "invalid block type", r4 = t, s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
          }
          break;
        case 1:
          for (; x3 < 32; ) {
            if (0 === v3) return s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
            r4 = 0, v3--, f3 |= (255 & n3.read_byte(k3++)) << x3, x3 += 8;
          }
          if ((~f3 >>> 16 & 65535) != (65535 & f3)) return l3 = 9, n3.msg = "invalid stored block lengths", r4 = t, s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
          c2 = 65535 & f3, f3 = x3 = 0, l3 = 0 !== c2 ? 2 : 0 !== m3 ? 7 : 0;
          break;
        case 2:
          if (0 === v3) return s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
          if (0 === z3 && (S2 == s3.end && 0 !== s3.read && (S2 = 0, z3 = S2 < s3.read ? s3.read - S2 - 1 : s3.end - S2), 0 === z3 && (s3.write = S2, r4 = s3.inflate_flush(n3, r4), S2 = s3.write, z3 = S2 < s3.read ? s3.read - S2 - 1 : s3.end - S2, S2 == s3.end && 0 !== s3.read && (S2 = 0, z3 = S2 < s3.read ? s3.read - S2 - 1 : s3.end - S2), 0 === z3))) return s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
          if (r4 = 0, a4 = c2, a4 > v3 && (a4 = v3), a4 > z3 && (a4 = z3), s3.win.set(n3.read_buf(k3, a4), S2), k3 += a4, v3 -= a4, S2 += a4, z3 -= a4, 0 != (c2 -= a4)) break;
          l3 = 0 !== m3 ? 7 : 0;
          break;
        case 3:
          for (; x3 < 14; ) {
            if (0 === v3) return s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
            r4 = 0, v3--, f3 |= (255 & n3.read_byte(k3++)) << x3, x3 += 8;
          }
          if (u2 = a4 = 16383 & f3, (31 & a4) > 29 || (a4 >> 5 & 31) > 29) return l3 = 9, n3.msg = "too many length or distance symbols", r4 = t, s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
          if (a4 = 258 + (31 & a4) + (a4 >> 5 & 31), !o3 || o3.length < a4) o3 = [];
          else for (A3 = 0; A3 < a4; A3++) o3[A3] = 0;
          f3 >>>= 14, x3 -= 14, _2 = 0, l3 = 4;
        case 4:
          for (; _2 < 4 + (u2 >>> 10); ) {
            for (; x3 < 3; ) {
              if (0 === v3) return s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
              r4 = 0, v3--, f3 |= (255 & n3.read_byte(k3++)) << x3, x3 += 8;
            }
            o3[h[_2++]] = 7 & f3, f3 >>>= 3, x3 -= 3;
          }
          for (; _2 < 19; ) o3[h[_2++]] = 0;
          if (w2[0] = 7, a4 = y3.inflate_trees_bits(o3, w2, b3, g3, n3), 0 != a4) return (r4 = a4) == t && (o3 = null, l3 = 9), s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
          _2 = 0, l3 = 5;
        case 5:
          for (; a4 = u2, !(_2 >= 258 + (31 & a4) + (a4 >> 5 & 31)); ) {
            let e3, c3;
            for (a4 = w2[0]; x3 < a4; ) {
              if (0 === v3) return s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
              r4 = 0, v3--, f3 |= (255 & n3.read_byte(k3++)) << x3, x3 += 8;
            }
            if (a4 = g3[3 * (b3[0] + (f3 & i[a4])) + 1], c3 = g3[3 * (b3[0] + (f3 & i[a4])) + 2], c3 < 16) f3 >>>= a4, x3 -= a4, o3[_2++] = c3;
            else {
              for (A3 = 18 == c3 ? 7 : c3 - 14, e3 = 18 == c3 ? 11 : 3; x3 < a4 + A3; ) {
                if (0 === v3) return s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
                r4 = 0, v3--, f3 |= (255 & n3.read_byte(k3++)) << x3, x3 += 8;
              }
              if (f3 >>>= a4, x3 -= a4, e3 += f3 & i[A3], f3 >>>= A3, x3 -= A3, A3 = _2, a4 = u2, A3 + e3 > 258 + (31 & a4) + (a4 >> 5 & 31) || 16 == c3 && A3 < 1) return o3 = null, l3 = 9, n3.msg = "invalid bit length repeat", r4 = t, s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
              c3 = 16 == c3 ? o3[A3 - 1] : 0;
              do {
                o3[A3++] = c3;
              } while (0 != --e3);
              _2 = A3;
            }
          }
          if (b3[0] = -1, T3 = [], O2 = [], C2 = [], W2 = [], T3[0] = 9, O2[0] = 6, a4 = u2, a4 = y3.inflate_trees_dynamic(257 + (31 & a4), 1 + (a4 >> 5 & 31), o3, T3, O2, C2, W2, g3, n3), 0 != a4) return a4 == t && (o3 = null, l3 = 9), r4 = a4, s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
          p3.init(T3[0], O2[0], g3, C2[0], g3, W2[0]), l3 = 6;
        case 6:
          if (s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, 1 != (r4 = p3.proc(s3, n3, r4))) return s3.inflate_flush(n3, r4);
          if (r4 = 0, p3.free(n3), k3 = n3.next_in_index, v3 = n3.avail_in, f3 = s3.bitb, x3 = s3.bitk, S2 = s3.write, z3 = S2 < s3.read ? s3.read - S2 - 1 : s3.end - S2, 0 === m3) {
            l3 = 0;
            break;
          }
          l3 = 7;
        case 7:
          if (s3.write = S2, r4 = s3.inflate_flush(n3, r4), S2 = s3.write, z3 = S2 < s3.read ? s3.read - S2 - 1 : s3.end - S2, s3.read != s3.write) return s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
          l3 = 8;
        case 8:
          return r4 = 1, s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
        case 9:
          return r4 = t, s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
        default:
          return r4 = e, s3.bitb = f3, s3.bitk = x3, n3.avail_in = v3, n3.total_in += k3 - n3.next_in_index, n3.next_in_index = k3, s3.write = S2, s3.inflate_flush(n3, r4);
      }
    }
  }, s3.free = function(e3) {
    s3.reset(e3, null), s3.win = null, g3 = null;
  }, s3.set_dictionary = function(e3, t3, n3) {
    s3.win.set(e3.subarray(t3, t3 + n3), 0), s3.read = s3.write = n3;
  }, s3.sync_point = function() {
    return 1 == l3 ? 1 : 0;
  };
}
function p() {
  const i3 = this;
  function r3(t3) {
    return t3 && t3.istate ? (t3.total_in = t3.total_out = 0, t3.msg = null, t3.istate.mode = 7, t3.istate.blocks.reset(t3, null), 0) : e;
  }
  i3.mode = 0, i3.method = 0, i3.was = [0], i3.need = 0, i3.marker = 0, i3.wbits = 0, i3.inflateEnd = function(e3) {
    return i3.blocks && i3.blocks.free(e3), i3.blocks = null, 0;
  }, i3.inflateInit = function(t3, n3) {
    return t3.msg = null, i3.blocks = null, n3 < 8 || n3 > 15 ? (i3.inflateEnd(t3), e) : (i3.wbits = n3, t3.istate.blocks = new _(t3, 1 << n3), r3(t3), 0);
  }, i3.inflate = function(i4, r4) {
    let a3, s3;
    if (!i4 || !i4.istate || !i4.next_in) return e;
    const o3 = i4.istate;
    for (r4 = 4 == r4 ? n : 0, a3 = n; ; ) switch (o3.mode) {
      case 0:
        if (0 === i4.avail_in) return a3;
        if (a3 = r4, i4.avail_in--, i4.total_in++, 8 != (15 & (o3.method = i4.read_byte(i4.next_in_index++)))) {
          o3.mode = w, i4.msg = "unknown compression method", o3.marker = 5;
          break;
        }
        if (8 + (o3.method >> 4) > o3.wbits) {
          o3.mode = w, i4.msg = "invalid win size", o3.marker = 5;
          break;
        }
        o3.mode = 1;
      case 1:
        if (0 === i4.avail_in) return a3;
        if (a3 = r4, i4.avail_in--, i4.total_in++, s3 = 255 & i4.read_byte(i4.next_in_index++), ((o3.method << 8) + s3) % 31 != 0) {
          o3.mode = w, i4.msg = "incorrect header check", o3.marker = 5;
          break;
        }
        if (!(32 & s3)) {
          o3.mode = 7;
          break;
        }
        o3.mode = 2;
      case 2:
        if (0 === i4.avail_in) return a3;
        a3 = r4, i4.avail_in--, i4.total_in++, o3.need = (255 & i4.read_byte(i4.next_in_index++)) << 24 & 4278190080, o3.mode = 3;
      case 3:
        if (0 === i4.avail_in) return a3;
        a3 = r4, i4.avail_in--, i4.total_in++, o3.need += (255 & i4.read_byte(i4.next_in_index++)) << 16 & 16711680, o3.mode = 4;
      case 4:
        if (0 === i4.avail_in) return a3;
        a3 = r4, i4.avail_in--, i4.total_in++, o3.need += (255 & i4.read_byte(i4.next_in_index++)) << 8 & 65280, o3.mode = 5;
      case 5:
        return 0 === i4.avail_in ? a3 : (a3 = r4, i4.avail_in--, i4.total_in++, o3.need += 255 & i4.read_byte(i4.next_in_index++), o3.mode = 6, 2);
      case 6:
        return o3.mode = w, i4.msg = "need dictionary", o3.marker = 0, e;
      case 7:
        if (a3 = o3.blocks.proc(i4, a3), a3 == t) {
          o3.mode = w, o3.marker = 0;
          break;
        }
        if (0 == a3 && (a3 = r4), 1 != a3) return a3;
        a3 = r4, o3.blocks.reset(i4, o3.was), o3.mode = 12;
      case 12:
        return i4.avail_in = 0, 1;
      case w:
        return t;
      default:
        return e;
    }
  }, i3.inflateSetDictionary = function(t3, n3, i4) {
    let r4 = 0, a3 = i4;
    if (!t3 || !t3.istate || 6 != t3.istate.mode) return e;
    const s3 = t3.istate;
    return a3 >= 1 << s3.wbits && (a3 = (1 << s3.wbits) - 1, r4 = i4 - a3), s3.blocks.set_dictionary(n3, r4, a3), s3.mode = 7, 0;
  }, i3.inflateSync = function(i4) {
    let a3, s3, o3, l3, c2;
    if (!i4 || !i4.istate) return e;
    const u2 = i4.istate;
    if (u2.mode != w && (u2.mode = w, u2.marker = 0), 0 === (a3 = i4.avail_in)) return n;
    for (s3 = i4.next_in_index, o3 = u2.marker; 0 !== a3 && o3 < 4; ) i4.read_byte(s3) == b[o3] ? o3++ : o3 = 0 !== i4.read_byte(s3) ? 0 : 4 - o3, s3++, a3--;
    return i4.total_in += s3 - i4.next_in_index, i4.next_in_index = s3, i4.avail_in = a3, u2.marker = o3, 4 != o3 ? t : (l3 = i4.total_in, c2 = i4.total_out, r3(i4), i4.total_in = l3, i4.total_out = c2, u2.mode = 7, 0);
  }, i3.inflateSyncPoint = function(t3) {
    return t3 && t3.istate && t3.istate.blocks ? t3.istate.blocks.sync_point() : e;
  };
}
function m() {
}
function T(e3) {
  const { baseURL: t3, chunkSize: n3, maxWorkers: i3, terminateWorkerTimeout: r3, useCompressionStream: a3, useWebWorkers: s3, Deflate: o3, Inflate: l3, CompressionStream: c2, DecompressionStream: u2, workerScripts: d2 } = e3;
  if (O("baseURL", t3), O("chunkSize", n3), O("maxWorkers", i3), O("terminateWorkerTimeout", r3), O("useCompressionStream", a3), O("useWebWorkers", s3), o3 && (F.CompressionStream = new U(o3)), l3 && (F.DecompressionStream = new U(l3)), O("CompressionStream", c2), O("DecompressionStream", u2), d2 !== S) {
    const { deflate: e4, inflate: t4 } = d2;
    if ((e4 || t4) && (F.workerScripts || (F.workerScripts = {})), e4) {
      if (!Array.isArray(e4)) throw new Error("workerScripts.deflate must be an array");
      F.workerScripts.deflate = e4;
    }
    if (t4) {
      if (!Array.isArray(t4)) throw new Error("workerScripts.inflate must be an array");
      F.workerScripts.inflate = t4;
    }
  }
}
function O(e3, t3) {
  t3 !== S && (F[e3] = t3);
}
function Z(e3) {
  return V ? crypto.getRandomValues(e3) : B.getRandomValues(e3);
}
function _e(e3, t3, n3, i3, r3, a3) {
  const { ctr: s3, hmac: o3, pending: l3 } = e3, c2 = t3.length - r3;
  let u2;
  for (l3.length && (t3 = pe(l3, t3), n3 = (function(e4, t4) {
    if (t4 && t4 > e4.length) {
      const n4 = e4;
      (e4 = new Uint8Array(t4)).set(n4, 0);
    }
    return e4;
  })(n3, c2 - c2 % G)), u2 = 0; u2 <= c2 - G; u2 += G) {
    const e4 = ye(se, me(t3, u2, u2 + G));
    a3 && o3.update(e4);
    const r4 = s3.update(e4);
    a3 || o3.update(r4), n3.set(ge(se, r4), u2 + i3);
  }
  return e3.pending = me(t3, u2), n3;
}
async function we(e3, t3, n3, i3) {
  e3.password = null;
  const r3 = await (async function(e4, t4, n4, i4, r4) {
    if (!ue) return N.importKey(t4);
    try {
      return await re.importKey(e4, t4, n4, i4, r4);
    } catch (e5) {
      return ue = false, N.importKey(t4);
    }
  })("raw", n3, Q, false, Y), a3 = await (async function(e4, t4, n4) {
    if (!de) return N.pbkdf2(t4, e4.salt, X.iterations, n4);
    try {
      return await re.deriveBits(e4, t4, n4);
    } catch (i4) {
      return de = false, N.pbkdf2(t4, e4.salt, X.iterations, n4);
    }
  })(Object.assign({ salt: i3 }, X), r3, 8 * (2 * ee[t3] + 2)), s3 = new Uint8Array(a3), o3 = ye(se, me(s3, 0, ee[t3])), l3 = ye(se, me(s3, ee[t3], 2 * ee[t3])), c2 = me(s3, 2 * ee[t3]);
  return Object.assign(e3, { keys: { key: o3, authentication: l3, passwordVerification: c2 }, ctr: new le(new oe(o3), Array.from(ne)), hmac: new ce(l3) }), c2;
}
function be(e3, t3) {
  return t3 === S ? (function(e4) {
    if (typeof TextEncoder == z) {
      e4 = unescape(encodeURIComponent(e4));
      const t4 = new Uint8Array(e4.length);
      for (let n3 = 0; n3 < t4.length; n3++) t4[n3] = e4.charCodeAt(n3);
      return t4;
    }
    return new TextEncoder().encode(e4);
  })(e3) : t3;
}
function pe(e3, t3) {
  let n3 = e3;
  return e3.length + t3.length && (n3 = new Uint8Array(e3.length + t3.length), n3.set(e3, 0), n3.set(t3, e3.length)), n3;
}
function me(e3, t3, n3) {
  return e3.subarray(t3, n3);
}
function ge(e3, t3) {
  return e3.fromBits(t3);
}
function ye(e3, t3) {
  return e3.toBits(t3);
}
function Se(e3, t3) {
  const n3 = new Uint8Array(t3.length);
  for (let i3 = 0; i3 < t3.length; i3++) n3[i3] = De(e3) ^ t3[i3], Ue(e3, n3[i3]);
  return n3;
}
function ze(e3, t3) {
  const n3 = new Uint8Array(t3.length);
  for (let i3 = 0; i3 < t3.length; i3++) n3[i3] = De(e3) ^ t3[i3], Ue(e3, t3[i3]);
  return n3;
}
function Ae(e3, t3) {
  const n3 = [305419896, 591751049, 878082192];
  Object.assign(e3, { keys: n3, crcKey0: new W(n3[0]), crcKey2: new W(n3[2]) });
  for (let n4 = 0; n4 < t3.length; n4++) Ue(e3, t3.charCodeAt(n4));
}
function Ue(e3, t3) {
  let [n3, i3, r3] = e3.keys;
  e3.crcKey0.append([t3]), n3 = ~e3.crcKey0.get(), i3 = Fe(Math.imul(Fe(i3 + Ee(n3)), 134775813) + 1), e3.crcKey2.append([i3 >>> 24]), r3 = ~e3.crcKey2.get(), e3.keys = [n3, i3, r3];
}
function De(e3) {
  const t3 = 2 | e3.keys[2];
  return Ee(Math.imul(t3, 1 ^ t3) >>> 8);
}
function Ee(e3) {
  return 255 & e3;
}
function Fe(e3) {
  return 4294967295 & e3;
}
function We(e3) {
  return Le(e3, new TransformStream({ transform(e4, t3) {
    e4 && e4.length && t3.enqueue(e4);
  } }));
}
function je(e3, t3, n3) {
  t3 = Le(t3, new TransformStream({ flush: n3 })), Object.defineProperty(e3, "readable", { get: () => t3 });
}
function Me(e3, t3, n3, i3, r3) {
  try {
    e3 = Le(e3, new (t3 && i3 ? i3 : r3)(Te, n3));
  } catch (i4) {
    if (!t3) return e3;
    try {
      e3 = Le(e3, new r3(Te, n3));
    } catch (t4) {
      return e3;
    }
  }
  return e3;
}
function Le(e3, t3) {
  return e3.pipeThrough(t3);
}
async function Je(e3, ...t3) {
  try {
    await e3(...t3);
  } catch (e4) {
  }
}
function Qe(e3, t3) {
  return { run: () => (async function({ options: e4, readable: t4, writable: n3, onTaskFinished: i3 }, r3) {
    try {
      const i4 = new qe(e4, r3);
      await t4.pipeThrough(i4).pipeTo(n3, { preventClose: true, preventAbort: true });
      const { signature: a3, inputSize: s3, outputSize: o3 } = i4;
      return { signature: a3, inputSize: s3, outputSize: o3 };
    } finally {
      i3();
    }
  })(e3, t3) };
}
function Xe(e3, t3) {
  const { baseURL: n3, chunkSize: i3 } = t3;
  if (!e3.interface) {
    let r3;
    try {
      r3 = (function(e4, t4, n4) {
        const i4 = { type: "module" };
        let r4, a3;
        typeof e4 == A && (e4 = e4());
        try {
          r4 = new URL(e4, t4);
        } catch (t5) {
          r4 = e4;
        }
        if (Ye) try {
          a3 = new Worker(r4);
        } catch (e5) {
          Ye = false, a3 = new Worker(r4, i4);
        }
        else a3 = new Worker(r4, i4);
        return a3.addEventListener(Pe, ((e5) => (async function({ data: e6 }, t5) {
          const { type: n5, value: i5, messageId: r5, result: a4, error: s3 } = e6, { reader: o3, writer: l3, resolveResult: c2, rejectResult: u2, onTaskFinished: d2 } = t5;
          try {
            if (s3) {
              const { message: e7, stack: t6, code: n6, name: i6 } = s3, r6 = new Error(e7);
              Object.assign(r6, { stack: t6, code: n6, name: i6 }), f3(r6);
            } else {
              if (n5 == Be) {
                const { value: e7, done: n6 } = await o3.read();
                et({ type: Ie, value: e7, done: n6, messageId: r5 }, t5);
              }
              n5 == Ie && (await l3.ready, await l3.write(new Uint8Array(i5)), et({ type: "ack", messageId: r5 }, t5)), n5 == Ne && f3(null, a4);
            }
          } catch (s4) {
            et({ type: Ne, messageId: r5 }, t5), f3(s4);
          }
          function f3(e7, t6) {
            e7 ? u2(e7) : c2(t6), l3 && l3.releaseLock(), d2();
          }
        })(e5, n4))), a3;
      })(e3.scripts[0], n3, e3);
    } catch (n4) {
      return Ke = false, Qe(e3, t3);
    }
    Object.assign(e3, { worker: r3, interface: { run: () => (async function(e4, t4) {
      let n4, i4;
      const r4 = new Promise(((e5, t5) => {
        n4 = e5, i4 = t5;
      }));
      Object.assign(e4, { reader: null, writer: null, resolveResult: n4, rejectResult: i4, result: r4 });
      const { readable: a3, options: s3, scripts: o3 } = e4, { writable: l3, closed: c2 } = (function(e5) {
        let t5;
        const n5 = new Promise(((e6) => t5 = e6)), i5 = new WritableStream({ async write(t6) {
          const n6 = e5.getWriter();
          await n6.ready, await n6.write(t6), n6.releaseLock();
        }, close() {
          t5();
        }, abort: (t6) => e5.getWriter().abort(t6) });
        return { writable: i5, closed: n5 };
      })(e4.writable), u2 = et({ type: Re, scripts: o3.slice(1), options: s3, config: t4, readable: a3, writable: l3 }, e4);
      u2 || Object.assign(e4, { reader: a3.getReader(), writer: l3.getWriter() });
      const d2 = await r4;
      u2 || await l3.getWriter().close();
      return await c2, d2;
    })(e3, { chunkSize: i3 }) } });
  }
  return e3.interface;
}
function et(e3, { worker: t3, writer: n3, onTaskFinished: i3, transferStreams: r3 }) {
  try {
    const { value: n4, readable: i4, writable: a3 } = e3, s3 = [];
    if (n4 && (n4.byteLength < n4.buffer.byteLength ? e3.value = n4.buffer.slice(0, n4.byteLength) : e3.value = n4.buffer, s3.push(e3.value)), r3 && $e ? (i4 && s3.push(i4), a3 && s3.push(a3)) : e3.readable = e3.writable = null, s3.length) try {
      return t3.postMessage(e3, s3), true;
    } catch (n5) {
      $e = false, e3.readable = e3.writable = null, t3.postMessage(e3);
    }
    else t3.postMessage(e3);
  } catch (e4) {
    throw n3 && n3.releaseLock(), i3(), e4;
  }
}
async function rt(e3, t3) {
  const { options: n3, config: i3 } = t3, { transferStreams: r3, useWebWorkers: a3, useCompressionStream: s3, codecType: o3, compressed: l3, signed: c2, encrypted: u2 } = n3, { workerScripts: d2, maxWorkers: f3 } = i3;
  t3.transferStreams = r3 || r3 === S;
  const h3 = !(l3 || c2 || u2 || t3.transferStreams);
  return t3.useWebWorkers = !h3 && (a3 || a3 === S && i3.useWebWorkers), t3.scripts = t3.useWebWorkers && d2 ? d2[o3] : [], n3.useCompressionStream = s3 || s3 === S && i3.useCompressionStream, (await (async function() {
    const n4 = tt.find(((e4) => !e4.busy));
    if (n4) return at(n4), new Ze(n4, e3, t3, _2);
    if (tt.length < f3) {
      const n5 = { indexWorker: it };
      return it++, tt.push(n5), new Ze(n5, e3, t3, _2);
    }
    return new Promise(((n5) => nt.push({ resolve: n5, stream: e3, workerOptions: t3 })));
  })()).run();
  function _2(e4) {
    if (nt.length) {
      const [{ resolve: t4, stream: n4, workerOptions: i4 }] = nt.splice(0, 1);
      t4(new Ze(e4, n4, i4, _2));
    } else e4.worker ? (at(e4), (function(e5, t4) {
      const { config: n4 } = t4, { terminateWorkerTimeout: i4 } = n4;
      Number.isFinite(i4) && i4 >= 0 && (e5.terminated ? e5.terminated = false : e5.terminateTimeout = setTimeout((async () => {
        tt = tt.filter(((t5) => t5 != e5));
        try {
          await e5.terminate();
        } catch (e6) {
        }
      }), i4));
    })(e4, t3)) : tt = tt.filter(((t4) => t4 != e4));
  }
}
function at(e3) {
  const { terminateTimeout: t3 } = e3;
  t3 && (clearTimeout(t3), e3.terminateTimeout = null);
}
async function wt(e3, t3) {
  if (!e3.init || e3.initialized) return Promise.resolve();
  await e3.init(t3);
}
function bt(e3) {
  return Array.isArray(e3) && (e3 = new ht(e3)), e3 instanceof ReadableStream && (e3 = { readable: e3 }), e3;
}
function pt(e3, t3, n3, i3) {
  return e3.readUint8Array(t3, n3, i3);
}
function yt(e3, t3) {
  return t3 && "cp437" == t3.trim().toLowerCase() ? (function(e4) {
    if (gt) {
      let t4 = "";
      for (let n3 = 0; n3 < e4.length; n3++) t4 += mt[e4[n3]];
      return t4;
    }
    return new TextDecoder().decode(e4);
  })(e3) : new TextDecoder(t3).decode(e3);
}
function Zt(e3, t3, n3) {
  const i3 = e3.rawBitFlag = en(t3, n3 + 2), r3 = !(1 & ~i3), a3 = tn(t3, n3 + 6);
  Object.assign(e3, { encrypted: r3, version: en(t3, n3), bitFlag: { level: (6 & i3) >> 1, dataDescriptor: !(8 & ~i3), languageEncodingFlag: !(2048 & ~i3) }, rawLastModDate: a3, lastModDate: Xt(a3), filenameLength: en(t3, n3 + 22), extraFieldLength: en(t3, n3 + 24) });
}
function Gt(e3, t3, n3, i3, r3) {
  const { rawExtraField: a3 } = t3, s3 = t3.extraField = /* @__PURE__ */ new Map(), o3 = rn(new Uint8Array(a3));
  let l3 = 0;
  try {
    for (; l3 < a3.length; ) {
      const e4 = en(o3, l3), t4 = en(o3, l3 + 2);
      s3.set(e4, { type: e4, data: a3.slice(l3 + 4, l3 + 4 + t4) }), l3 += 4 + t4;
    }
  } catch (e4) {
  }
  const c2 = en(n3, i3 + 4);
  Object.assign(t3, { signature: tn(n3, i3 + 10), uncompressedSize: tn(n3, i3 + 18), compressedSize: tn(n3, i3 + 14) });
  const u2 = s3.get(1);
  u2 && (!(function(e4, t4) {
    t4.zip64 = true;
    const n4 = rn(e4.data), i4 = Vt.filter((([e5, n5]) => t4[e5] == n5));
    for (let r4 = 0, a4 = 0; r4 < i4.length; r4++) {
      const [s4, o4] = i4[r4];
      if (t4[s4] == o4) {
        const i5 = qt[o4];
        t4[s4] = e4[s4] = i5.getValue(n4, a4), a4 += i5.bytes;
      } else if (e4[s4]) throw new Error(Pt);
    }
  })(u2, t3), t3.extraFieldZip64 = u2);
  const d2 = s3.get(28789);
  d2 && (Jt(d2, xt, kt, t3, e3), t3.extraFieldUnicodePath = d2);
  const f3 = s3.get(25461);
  f3 && (Jt(f3, vt, St, t3, e3), t3.extraFieldUnicodeComment = f3);
  const h3 = s3.get(39169);
  h3 ? (!(function(e4, t4, n4) {
    const i4 = rn(e4.data), r4 = $t(i4, 4);
    Object.assign(e4, { vendorVersion: $t(i4, 0), vendorId: $t(i4, 2), strength: r4, originalCompressionMethod: n4, compressionMethod: en(i4, 5) }), t4.compressionMethod = e4.compressionMethod;
  })(h3, t3, c2), t3.extraFieldAES = h3) : t3.compressionMethod = c2;
  const _2 = s3.get(10);
  _2 && (!(function(e4, t4) {
    const n4 = rn(e4.data);
    let i4, r4 = 4;
    try {
      for (; r4 < e4.data.length && !i4; ) {
        const t5 = en(n4, r4), a4 = en(n4, r4 + 2);
        1 == t5 && (i4 = e4.data.slice(r4 + 4, r4 + 4 + a4)), r4 += 4 + a4;
      }
    } catch (e5) {
    }
    try {
      if (i4 && 24 == i4.length) {
        const n5 = rn(i4), r5 = n5.getBigUint64(0, true), a4 = n5.getBigUint64(8, true), s4 = n5.getBigUint64(16, true);
        Object.assign(e4, { rawLastModDate: r5, rawLastAccessDate: a4, rawCreationDate: s4 });
        const o4 = Yt(r5), l4 = Yt(a4), c3 = { lastModDate: o4, lastAccessDate: l4, creationDate: Yt(s4) };
        Object.assign(e4, c3), Object.assign(t4, c3);
      }
    } catch (e5) {
    }
  })(_2, t3), t3.extraFieldNTFS = _2);
  const w2 = s3.get(21589);
  w2 && (!(function(e4, t4, n4) {
    const i4 = rn(e4.data), r4 = $t(i4, 0), a4 = [], s4 = [];
    n4 ? (1 & ~r4 || (a4.push(Et), s4.push(Ft)), 2 & ~r4 || (a4.push(Tt), s4.push(Ot)), 4 & ~r4 || (a4.push(Ct), s4.push(Wt))) : e4.data.length >= 5 && (a4.push(Et), s4.push(Ft));
    let o4 = 1;
    a4.forEach(((n5, r5) => {
      if (e4.data.length >= o4 + 4) {
        const a5 = tn(i4, o4);
        t4[n5] = e4[n5] = new Date(1e3 * a5);
        const l4 = s4[r5];
        e4[l4] = a5;
      }
      o4 += 4;
    }));
  })(w2, t3, r3), t3.extraFieldExtendedTimestamp = w2);
  const b3 = s3.get(6534);
  b3 && (t3.extraFieldUSDZ = b3);
}
function Jt(e3, t3, n3, i3, r3) {
  const a3 = rn(e3.data), s3 = new W();
  s3.append(r3[n3]);
  const o3 = rn(new Uint8Array(4));
  o3.setUint32(0, s3.get(), true);
  const l3 = tn(a3, 1);
  Object.assign(e3, { version: $t(a3, 0), [t3]: yt(e3.data.subarray(5)), valid: !r3.bitFlag.languageEncodingFlag && l3 == tn(o3, 0) }), e3.valid && (i3[t3] = e3[t3], i3[t3 + "UTF8"] = true);
}
function Qt(e3, t3, n3) {
  return t3[n3] === S ? e3.options[n3] : t3[n3];
}
function Xt(e3) {
  const t3 = (4294901760 & e3) >> 16, n3 = 65535 & e3;
  try {
    return new Date(1980 + ((65024 & t3) >> 9), ((480 & t3) >> 5) - 1, 31 & t3, (63488 & n3) >> 11, (2016 & n3) >> 5, 2 * (31 & n3), 0);
  } catch (e4) {
  }
}
function Yt(e3) {
  return new Date(Number(e3 / BigInt(1e4) - BigInt(116444736e5)));
}
function $t(e3, t3) {
  return e3.getUint8(t3);
}
function en(e3, t3) {
  return e3.getUint16(t3, true);
}
function tn(e3, t3) {
  return e3.getUint32(t3, true);
}
function nn(e3, t3) {
  return Number(e3.getBigUint64(t3, true));
}
function rn(e3) {
  return new DataView(e3.buffer);
}
var e, t, n, i, r, a, s, o, l, c, u, h, w, b, g, y, x, k, v, S, z, A, U, D, E, F, C, W, j, M, L, P, R, B, I, N, V, q, H, K, G, J, Q, X, Y, $, ee, te, ne, ie, re, ae, se, oe, le, ce, ue, de, fe, he, xe, ke, ve, Te, Oe, Ce, Pe, Re, Be, Ie, Ne, Ve, qe, He, Ke, Ze, Ge, Ye, $e, tt, nt, it, st, ot, lt, ct, ut, dt, ft, ht, _t, mt, gt, xt, kt, vt, St, zt, At, Ut, Dt, Et, Ft, Tt, Ot, Ct, Wt, jt, Mt, Lt, Pt, Rt, Bt, It, Nt, Vt, qt, Ht, Kt;
var init_zip = __esm({
  "node_modules/foliate-js/vendor/zip.js"() {
    e = -2;
    t = -3;
    n = -5;
    i = [0, 1, 3, 7, 15, 31, 63, 127, 255, 511, 1023, 2047, 4095, 8191, 16383, 32767, 65535];
    r = [96, 7, 256, 0, 8, 80, 0, 8, 16, 84, 8, 115, 82, 7, 31, 0, 8, 112, 0, 8, 48, 0, 9, 192, 80, 7, 10, 0, 8, 96, 0, 8, 32, 0, 9, 160, 0, 8, 0, 0, 8, 128, 0, 8, 64, 0, 9, 224, 80, 7, 6, 0, 8, 88, 0, 8, 24, 0, 9, 144, 83, 7, 59, 0, 8, 120, 0, 8, 56, 0, 9, 208, 81, 7, 17, 0, 8, 104, 0, 8, 40, 0, 9, 176, 0, 8, 8, 0, 8, 136, 0, 8, 72, 0, 9, 240, 80, 7, 4, 0, 8, 84, 0, 8, 20, 85, 8, 227, 83, 7, 43, 0, 8, 116, 0, 8, 52, 0, 9, 200, 81, 7, 13, 0, 8, 100, 0, 8, 36, 0, 9, 168, 0, 8, 4, 0, 8, 132, 0, 8, 68, 0, 9, 232, 80, 7, 8, 0, 8, 92, 0, 8, 28, 0, 9, 152, 84, 7, 83, 0, 8, 124, 0, 8, 60, 0, 9, 216, 82, 7, 23, 0, 8, 108, 0, 8, 44, 0, 9, 184, 0, 8, 12, 0, 8, 140, 0, 8, 76, 0, 9, 248, 80, 7, 3, 0, 8, 82, 0, 8, 18, 85, 8, 163, 83, 7, 35, 0, 8, 114, 0, 8, 50, 0, 9, 196, 81, 7, 11, 0, 8, 98, 0, 8, 34, 0, 9, 164, 0, 8, 2, 0, 8, 130, 0, 8, 66, 0, 9, 228, 80, 7, 7, 0, 8, 90, 0, 8, 26, 0, 9, 148, 84, 7, 67, 0, 8, 122, 0, 8, 58, 0, 9, 212, 82, 7, 19, 0, 8, 106, 0, 8, 42, 0, 9, 180, 0, 8, 10, 0, 8, 138, 0, 8, 74, 0, 9, 244, 80, 7, 5, 0, 8, 86, 0, 8, 22, 192, 8, 0, 83, 7, 51, 0, 8, 118, 0, 8, 54, 0, 9, 204, 81, 7, 15, 0, 8, 102, 0, 8, 38, 0, 9, 172, 0, 8, 6, 0, 8, 134, 0, 8, 70, 0, 9, 236, 80, 7, 9, 0, 8, 94, 0, 8, 30, 0, 9, 156, 84, 7, 99, 0, 8, 126, 0, 8, 62, 0, 9, 220, 82, 7, 27, 0, 8, 110, 0, 8, 46, 0, 9, 188, 0, 8, 14, 0, 8, 142, 0, 8, 78, 0, 9, 252, 96, 7, 256, 0, 8, 81, 0, 8, 17, 85, 8, 131, 82, 7, 31, 0, 8, 113, 0, 8, 49, 0, 9, 194, 80, 7, 10, 0, 8, 97, 0, 8, 33, 0, 9, 162, 0, 8, 1, 0, 8, 129, 0, 8, 65, 0, 9, 226, 80, 7, 6, 0, 8, 89, 0, 8, 25, 0, 9, 146, 83, 7, 59, 0, 8, 121, 0, 8, 57, 0, 9, 210, 81, 7, 17, 0, 8, 105, 0, 8, 41, 0, 9, 178, 0, 8, 9, 0, 8, 137, 0, 8, 73, 0, 9, 242, 80, 7, 4, 0, 8, 85, 0, 8, 21, 80, 8, 258, 83, 7, 43, 0, 8, 117, 0, 8, 53, 0, 9, 202, 81, 7, 13, 0, 8, 101, 0, 8, 37, 0, 9, 170, 0, 8, 5, 0, 8, 133, 0, 8, 69, 0, 9, 234, 80, 7, 8, 0, 8, 93, 0, 8, 29, 0, 9, 154, 84, 7, 83, 0, 8, 125, 0, 8, 61, 0, 9, 218, 82, 7, 23, 0, 8, 109, 0, 8, 45, 0, 9, 186, 0, 8, 13, 0, 8, 141, 0, 8, 77, 0, 9, 250, 80, 7, 3, 0, 8, 83, 0, 8, 19, 85, 8, 195, 83, 7, 35, 0, 8, 115, 0, 8, 51, 0, 9, 198, 81, 7, 11, 0, 8, 99, 0, 8, 35, 0, 9, 166, 0, 8, 3, 0, 8, 131, 0, 8, 67, 0, 9, 230, 80, 7, 7, 0, 8, 91, 0, 8, 27, 0, 9, 150, 84, 7, 67, 0, 8, 123, 0, 8, 59, 0, 9, 214, 82, 7, 19, 0, 8, 107, 0, 8, 43, 0, 9, 182, 0, 8, 11, 0, 8, 139, 0, 8, 75, 0, 9, 246, 80, 7, 5, 0, 8, 87, 0, 8, 23, 192, 8, 0, 83, 7, 51, 0, 8, 119, 0, 8, 55, 0, 9, 206, 81, 7, 15, 0, 8, 103, 0, 8, 39, 0, 9, 174, 0, 8, 7, 0, 8, 135, 0, 8, 71, 0, 9, 238, 80, 7, 9, 0, 8, 95, 0, 8, 31, 0, 9, 158, 84, 7, 99, 0, 8, 127, 0, 8, 63, 0, 9, 222, 82, 7, 27, 0, 8, 111, 0, 8, 47, 0, 9, 190, 0, 8, 15, 0, 8, 143, 0, 8, 79, 0, 9, 254, 96, 7, 256, 0, 8, 80, 0, 8, 16, 84, 8, 115, 82, 7, 31, 0, 8, 112, 0, 8, 48, 0, 9, 193, 80, 7, 10, 0, 8, 96, 0, 8, 32, 0, 9, 161, 0, 8, 0, 0, 8, 128, 0, 8, 64, 0, 9, 225, 80, 7, 6, 0, 8, 88, 0, 8, 24, 0, 9, 145, 83, 7, 59, 0, 8, 120, 0, 8, 56, 0, 9, 209, 81, 7, 17, 0, 8, 104, 0, 8, 40, 0, 9, 177, 0, 8, 8, 0, 8, 136, 0, 8, 72, 0, 9, 241, 80, 7, 4, 0, 8, 84, 0, 8, 20, 85, 8, 227, 83, 7, 43, 0, 8, 116, 0, 8, 52, 0, 9, 201, 81, 7, 13, 0, 8, 100, 0, 8, 36, 0, 9, 169, 0, 8, 4, 0, 8, 132, 0, 8, 68, 0, 9, 233, 80, 7, 8, 0, 8, 92, 0, 8, 28, 0, 9, 153, 84, 7, 83, 0, 8, 124, 0, 8, 60, 0, 9, 217, 82, 7, 23, 0, 8, 108, 0, 8, 44, 0, 9, 185, 0, 8, 12, 0, 8, 140, 0, 8, 76, 0, 9, 249, 80, 7, 3, 0, 8, 82, 0, 8, 18, 85, 8, 163, 83, 7, 35, 0, 8, 114, 0, 8, 50, 0, 9, 197, 81, 7, 11, 0, 8, 98, 0, 8, 34, 0, 9, 165, 0, 8, 2, 0, 8, 130, 0, 8, 66, 0, 9, 229, 80, 7, 7, 0, 8, 90, 0, 8, 26, 0, 9, 149, 84, 7, 67, 0, 8, 122, 0, 8, 58, 0, 9, 213, 82, 7, 19, 0, 8, 106, 0, 8, 42, 0, 9, 181, 0, 8, 10, 0, 8, 138, 0, 8, 74, 0, 9, 245, 80, 7, 5, 0, 8, 86, 0, 8, 22, 192, 8, 0, 83, 7, 51, 0, 8, 118, 0, 8, 54, 0, 9, 205, 81, 7, 15, 0, 8, 102, 0, 8, 38, 0, 9, 173, 0, 8, 6, 0, 8, 134, 0, 8, 70, 0, 9, 237, 80, 7, 9, 0, 8, 94, 0, 8, 30, 0, 9, 157, 84, 7, 99, 0, 8, 126, 0, 8, 62, 0, 9, 221, 82, 7, 27, 0, 8, 110, 0, 8, 46, 0, 9, 189, 0, 8, 14, 0, 8, 142, 0, 8, 78, 0, 9, 253, 96, 7, 256, 0, 8, 81, 0, 8, 17, 85, 8, 131, 82, 7, 31, 0, 8, 113, 0, 8, 49, 0, 9, 195, 80, 7, 10, 0, 8, 97, 0, 8, 33, 0, 9, 163, 0, 8, 1, 0, 8, 129, 0, 8, 65, 0, 9, 227, 80, 7, 6, 0, 8, 89, 0, 8, 25, 0, 9, 147, 83, 7, 59, 0, 8, 121, 0, 8, 57, 0, 9, 211, 81, 7, 17, 0, 8, 105, 0, 8, 41, 0, 9, 179, 0, 8, 9, 0, 8, 137, 0, 8, 73, 0, 9, 243, 80, 7, 4, 0, 8, 85, 0, 8, 21, 80, 8, 258, 83, 7, 43, 0, 8, 117, 0, 8, 53, 0, 9, 203, 81, 7, 13, 0, 8, 101, 0, 8, 37, 0, 9, 171, 0, 8, 5, 0, 8, 133, 0, 8, 69, 0, 9, 235, 80, 7, 8, 0, 8, 93, 0, 8, 29, 0, 9, 155, 84, 7, 83, 0, 8, 125, 0, 8, 61, 0, 9, 219, 82, 7, 23, 0, 8, 109, 0, 8, 45, 0, 9, 187, 0, 8, 13, 0, 8, 141, 0, 8, 77, 0, 9, 251, 80, 7, 3, 0, 8, 83, 0, 8, 19, 85, 8, 195, 83, 7, 35, 0, 8, 115, 0, 8, 51, 0, 9, 199, 81, 7, 11, 0, 8, 99, 0, 8, 35, 0, 9, 167, 0, 8, 3, 0, 8, 131, 0, 8, 67, 0, 9, 231, 80, 7, 7, 0, 8, 91, 0, 8, 27, 0, 9, 151, 84, 7, 67, 0, 8, 123, 0, 8, 59, 0, 9, 215, 82, 7, 19, 0, 8, 107, 0, 8, 43, 0, 9, 183, 0, 8, 11, 0, 8, 139, 0, 8, 75, 0, 9, 247, 80, 7, 5, 0, 8, 87, 0, 8, 23, 192, 8, 0, 83, 7, 51, 0, 8, 119, 0, 8, 55, 0, 9, 207, 81, 7, 15, 0, 8, 103, 0, 8, 39, 0, 9, 175, 0, 8, 7, 0, 8, 135, 0, 8, 71, 0, 9, 239, 80, 7, 9, 0, 8, 95, 0, 8, 31, 0, 9, 159, 84, 7, 99, 0, 8, 127, 0, 8, 63, 0, 9, 223, 82, 7, 27, 0, 8, 111, 0, 8, 47, 0, 9, 191, 0, 8, 15, 0, 8, 143, 0, 8, 79, 0, 9, 255];
    a = [80, 5, 1, 87, 5, 257, 83, 5, 17, 91, 5, 4097, 81, 5, 5, 89, 5, 1025, 85, 5, 65, 93, 5, 16385, 80, 5, 3, 88, 5, 513, 84, 5, 33, 92, 5, 8193, 82, 5, 9, 90, 5, 2049, 86, 5, 129, 192, 5, 24577, 80, 5, 2, 87, 5, 385, 83, 5, 25, 91, 5, 6145, 81, 5, 7, 89, 5, 1537, 85, 5, 97, 93, 5, 24577, 80, 5, 4, 88, 5, 769, 84, 5, 49, 92, 5, 12289, 82, 5, 13, 90, 5, 3073, 86, 5, 193, 192, 5, 24577];
    s = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258, 0, 0];
    o = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0, 112, 112];
    l = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
    c = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
    u = 15;
    d.inflate_trees_fixed = function(e3, t3, n3, i3) {
      return e3[0] = 9, t3[0] = 5, n3[0] = r, i3[0] = a, 0;
    };
    h = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
    w = 13;
    b = [0, 0, 255, 255];
    m.prototype = { inflateInit(e3) {
      const t3 = this;
      return t3.istate = new p(), e3 || (e3 = 15), t3.istate.inflateInit(t3, e3);
    }, inflate(t3) {
      const n3 = this;
      return n3.istate ? n3.istate.inflate(n3, t3) : e;
    }, inflateEnd() {
      const t3 = this;
      if (!t3.istate) return e;
      const n3 = t3.istate.inflateEnd(t3);
      return t3.istate = null, n3;
    }, inflateSync() {
      const t3 = this;
      return t3.istate ? t3.istate.inflateSync(t3) : e;
    }, inflateSetDictionary(t3, n3) {
      const i3 = this;
      return i3.istate ? i3.istate.inflateSetDictionary(i3, t3, n3) : e;
    }, read_byte(e3) {
      return this.next_in[e3];
    }, read_buf(e3, t3) {
      return this.next_in.subarray(e3, e3 + t3);
    } };
    g = 4294967295;
    y = 65535;
    x = 33639248;
    k = 101075792;
    v = 22;
    S = void 0;
    z = "undefined";
    A = "function";
    U = class {
      constructor(e3) {
        return class extends TransformStream {
          constructor(t3, n3) {
            const i3 = new e3(n3);
            super({ transform(e4, t4) {
              t4.enqueue(i3.append(e4));
            }, flush(e4) {
              const t4 = i3.flush();
              t4 && e4.enqueue(t4);
            } });
          }
        };
      }
    };
    D = 2;
    try {
      typeof navigator != z && navigator.hardwareConcurrency && (D = navigator.hardwareConcurrency);
    } catch (e3) {
    }
    E = { chunkSize: 524288, maxWorkers: D, terminateWorkerTimeout: 5e3, useWebWorkers: true, useCompressionStream: true, workerScripts: S, CompressionStreamNative: typeof CompressionStream != z && CompressionStream, DecompressionStreamNative: typeof DecompressionStream != z && DecompressionStream };
    F = Object.assign({}, E);
    C = [];
    for (let e3 = 0; e3 < 256; e3++) {
      let t3 = e3;
      for (let e4 = 0; e4 < 8; e4++) 1 & t3 ? t3 = t3 >>> 1 ^ 3988292384 : t3 >>>= 1;
      C[e3] = t3;
    }
    W = class {
      constructor(e3) {
        this.crc = e3 || -1;
      }
      append(e3) {
        let t3 = 0 | this.crc;
        for (let n3 = 0, i3 = 0 | e3.length; n3 < i3; n3++) t3 = t3 >>> 8 ^ C[255 & (t3 ^ e3[n3])];
        this.crc = t3;
      }
      get() {
        return ~this.crc;
      }
    };
    j = class extends TransformStream {
      constructor() {
        let e3;
        const t3 = new W();
        super({ transform(e4, n3) {
          t3.append(e4), n3.enqueue(e4);
        }, flush() {
          const n3 = new Uint8Array(4);
          new DataView(n3.buffer).setUint32(0, t3.get()), e3.value = n3;
        } }), e3 = this;
      }
    };
    M = { concat(e3, t3) {
      if (0 === e3.length || 0 === t3.length) return e3.concat(t3);
      const n3 = e3[e3.length - 1], i3 = M.getPartial(n3);
      return 32 === i3 ? e3.concat(t3) : M._shiftRight(t3, i3, 0 | n3, e3.slice(0, e3.length - 1));
    }, bitLength(e3) {
      const t3 = e3.length;
      if (0 === t3) return 0;
      const n3 = e3[t3 - 1];
      return 32 * (t3 - 1) + M.getPartial(n3);
    }, clamp(e3, t3) {
      if (32 * e3.length < t3) return e3;
      const n3 = (e3 = e3.slice(0, Math.ceil(t3 / 32))).length;
      return t3 &= 31, n3 > 0 && t3 && (e3[n3 - 1] = M.partial(t3, e3[n3 - 1] & 2147483648 >> t3 - 1, 1)), e3;
    }, partial: (e3, t3, n3) => 32 === e3 ? t3 : (n3 ? 0 | t3 : t3 << 32 - e3) + 1099511627776 * e3, getPartial: (e3) => Math.round(e3 / 1099511627776) || 32, _shiftRight(e3, t3, n3, i3) {
      for (void 0 === i3 && (i3 = []); t3 >= 32; t3 -= 32) i3.push(n3), n3 = 0;
      if (0 === t3) return i3.concat(e3);
      for (let r4 = 0; r4 < e3.length; r4++) i3.push(n3 | e3[r4] >>> t3), n3 = e3[r4] << 32 - t3;
      const r3 = e3.length ? e3[e3.length - 1] : 0, a3 = M.getPartial(r3);
      return i3.push(M.partial(t3 + a3 & 31, t3 + a3 > 32 ? n3 : i3.pop(), 1)), i3;
    } };
    L = { bytes: { fromBits(e3) {
      const t3 = M.bitLength(e3) / 8, n3 = new Uint8Array(t3);
      let i3;
      for (let r3 = 0; r3 < t3; r3++) 3 & r3 || (i3 = e3[r3 / 4]), n3[r3] = i3 >>> 24, i3 <<= 8;
      return n3;
    }, toBits(e3) {
      const t3 = [];
      let n3, i3 = 0;
      for (n3 = 0; n3 < e3.length; n3++) i3 = i3 << 8 | e3[n3], 3 & ~n3 || (t3.push(i3), i3 = 0);
      return 3 & n3 && t3.push(M.partial(8 * (3 & n3), i3)), t3;
    } } };
    P = { sha1: class {
      constructor(e3) {
        const t3 = this;
        t3.blockSize = 512, t3._init = [1732584193, 4023233417, 2562383102, 271733878, 3285377520], t3._key = [1518500249, 1859775393, 2400959708, 3395469782], e3 ? (t3._h = e3._h.slice(0), t3._buffer = e3._buffer.slice(0), t3._length = e3._length) : t3.reset();
      }
      reset() {
        const e3 = this;
        return e3._h = e3._init.slice(0), e3._buffer = [], e3._length = 0, e3;
      }
      update(e3) {
        const t3 = this;
        "string" == typeof e3 && (e3 = L.utf8String.toBits(e3));
        const n3 = t3._buffer = M.concat(t3._buffer, e3), i3 = t3._length, r3 = t3._length = i3 + M.bitLength(e3);
        if (r3 > 9007199254740991) throw new Error("Cannot hash more than 2^53 - 1 bits");
        const a3 = new Uint32Array(n3);
        let s3 = 0;
        for (let e4 = t3.blockSize + i3 - (t3.blockSize + i3 & t3.blockSize - 1); e4 <= r3; e4 += t3.blockSize) t3._block(a3.subarray(16 * s3, 16 * (s3 + 1))), s3 += 1;
        return n3.splice(0, 16 * s3), t3;
      }
      finalize() {
        const e3 = this;
        let t3 = e3._buffer;
        const n3 = e3._h;
        t3 = M.concat(t3, [M.partial(1, 1)]);
        for (let e4 = t3.length + 2; 15 & e4; e4++) t3.push(0);
        for (t3.push(Math.floor(e3._length / 4294967296)), t3.push(0 | e3._length); t3.length; ) e3._block(t3.splice(0, 16));
        return e3.reset(), n3;
      }
      _f(e3, t3, n3, i3) {
        return e3 <= 19 ? t3 & n3 | ~t3 & i3 : e3 <= 39 ? t3 ^ n3 ^ i3 : e3 <= 59 ? t3 & n3 | t3 & i3 | n3 & i3 : e3 <= 79 ? t3 ^ n3 ^ i3 : void 0;
      }
      _S(e3, t3) {
        return t3 << e3 | t3 >>> 32 - e3;
      }
      _block(e3) {
        const t3 = this, n3 = t3._h, i3 = Array(80);
        for (let t4 = 0; t4 < 16; t4++) i3[t4] = e3[t4];
        let r3 = n3[0], a3 = n3[1], s3 = n3[2], o3 = n3[3], l3 = n3[4];
        for (let e4 = 0; e4 <= 79; e4++) {
          e4 >= 16 && (i3[e4] = t3._S(1, i3[e4 - 3] ^ i3[e4 - 8] ^ i3[e4 - 14] ^ i3[e4 - 16]));
          const n4 = t3._S(5, r3) + t3._f(e4, a3, s3, o3) + l3 + i3[e4] + t3._key[Math.floor(e4 / 20)] | 0;
          l3 = o3, o3 = s3, s3 = t3._S(30, a3), a3 = r3, r3 = n4;
        }
        n3[0] = n3[0] + r3 | 0, n3[1] = n3[1] + a3 | 0, n3[2] = n3[2] + s3 | 0, n3[3] = n3[3] + o3 | 0, n3[4] = n3[4] + l3 | 0;
      }
    } };
    R = { aes: class {
      constructor(e3) {
        const t3 = this;
        t3._tables = [[[], [], [], [], []], [[], [], [], [], []]], t3._tables[0][0][0] || t3._precompute();
        const n3 = t3._tables[0][4], i3 = t3._tables[1], r3 = e3.length;
        let a3, s3, o3, l3 = 1;
        if (4 !== r3 && 6 !== r3 && 8 !== r3) throw new Error("invalid aes key size");
        for (t3._key = [s3 = e3.slice(0), o3 = []], a3 = r3; a3 < 4 * r3 + 28; a3++) {
          let e4 = s3[a3 - 1];
          (a3 % r3 == 0 || 8 === r3 && a3 % r3 == 4) && (e4 = n3[e4 >>> 24] << 24 ^ n3[e4 >> 16 & 255] << 16 ^ n3[e4 >> 8 & 255] << 8 ^ n3[255 & e4], a3 % r3 == 0 && (e4 = e4 << 8 ^ e4 >>> 24 ^ l3 << 24, l3 = l3 << 1 ^ 283 * (l3 >> 7))), s3[a3] = s3[a3 - r3] ^ e4;
        }
        for (let e4 = 0; a3; e4++, a3--) {
          const t4 = s3[3 & e4 ? a3 : a3 - 4];
          o3[e4] = a3 <= 4 || e4 < 4 ? t4 : i3[0][n3[t4 >>> 24]] ^ i3[1][n3[t4 >> 16 & 255]] ^ i3[2][n3[t4 >> 8 & 255]] ^ i3[3][n3[255 & t4]];
        }
      }
      encrypt(e3) {
        return this._crypt(e3, 0);
      }
      decrypt(e3) {
        return this._crypt(e3, 1);
      }
      _precompute() {
        const e3 = this._tables[0], t3 = this._tables[1], n3 = e3[4], i3 = t3[4], r3 = [], a3 = [];
        let s3, o3, l3, c2;
        for (let e4 = 0; e4 < 256; e4++) a3[(r3[e4] = e4 << 1 ^ 283 * (e4 >> 7)) ^ e4] = e4;
        for (let u2 = s3 = 0; !n3[u2]; u2 ^= o3 || 1, s3 = a3[s3] || 1) {
          let a4 = s3 ^ s3 << 1 ^ s3 << 2 ^ s3 << 3 ^ s3 << 4;
          a4 = a4 >> 8 ^ 255 & a4 ^ 99, n3[u2] = a4, i3[a4] = u2, c2 = r3[l3 = r3[o3 = r3[u2]]];
          let d2 = 16843009 * c2 ^ 65537 * l3 ^ 257 * o3 ^ 16843008 * u2, f3 = 257 * r3[a4] ^ 16843008 * a4;
          for (let n4 = 0; n4 < 4; n4++) e3[n4][u2] = f3 = f3 << 24 ^ f3 >>> 8, t3[n4][a4] = d2 = d2 << 24 ^ d2 >>> 8;
        }
        for (let n4 = 0; n4 < 5; n4++) e3[n4] = e3[n4].slice(0), t3[n4] = t3[n4].slice(0);
      }
      _crypt(e3, t3) {
        if (4 !== e3.length) throw new Error("invalid aes block size");
        const n3 = this._key[t3], i3 = n3.length / 4 - 2, r3 = [0, 0, 0, 0], a3 = this._tables[t3], s3 = a3[0], o3 = a3[1], l3 = a3[2], c2 = a3[3], u2 = a3[4];
        let d2, f3, h3, _2 = e3[0] ^ n3[0], w2 = e3[t3 ? 3 : 1] ^ n3[1], b3 = e3[2] ^ n3[2], p3 = e3[t3 ? 1 : 3] ^ n3[3], m3 = 4;
        for (let e4 = 0; e4 < i3; e4++) d2 = s3[_2 >>> 24] ^ o3[w2 >> 16 & 255] ^ l3[b3 >> 8 & 255] ^ c2[255 & p3] ^ n3[m3], f3 = s3[w2 >>> 24] ^ o3[b3 >> 16 & 255] ^ l3[p3 >> 8 & 255] ^ c2[255 & _2] ^ n3[m3 + 1], h3 = s3[b3 >>> 24] ^ o3[p3 >> 16 & 255] ^ l3[_2 >> 8 & 255] ^ c2[255 & w2] ^ n3[m3 + 2], p3 = s3[p3 >>> 24] ^ o3[_2 >> 16 & 255] ^ l3[w2 >> 8 & 255] ^ c2[255 & b3] ^ n3[m3 + 3], m3 += 4, _2 = d2, w2 = f3, b3 = h3;
        for (let e4 = 0; e4 < 4; e4++) r3[t3 ? 3 & -e4 : e4] = u2[_2 >>> 24] << 24 ^ u2[w2 >> 16 & 255] << 16 ^ u2[b3 >> 8 & 255] << 8 ^ u2[255 & p3] ^ n3[m3++], d2 = _2, _2 = w2, w2 = b3, b3 = p3, p3 = d2;
        return r3;
      }
    } };
    B = { getRandomValues(e3) {
      const t3 = new Uint32Array(e3.buffer), n3 = (e4) => {
        let t4 = 987654321;
        const n4 = 4294967295;
        return function() {
          t4 = 36969 * (65535 & t4) + (t4 >> 16) & n4;
          return (((t4 << 16) + (e4 = 18e3 * (65535 & e4) + (e4 >> 16) & n4) & n4) / 4294967296 + 0.5) * (Math.random() > 0.5 ? 1 : -1);
        };
      };
      for (let i3, r3 = 0; r3 < e3.length; r3 += 4) {
        const e4 = n3(4294967296 * (i3 || Math.random()));
        i3 = 987654071 * e4(), t3[r3 / 4] = 4294967296 * e4() | 0;
      }
      return e3;
    } };
    I = { ctrGladman: class {
      constructor(e3, t3) {
        this._prf = e3, this._initIv = t3, this._iv = t3;
      }
      reset() {
        this._iv = this._initIv;
      }
      update(e3) {
        return this.calculate(this._prf, e3, this._iv);
      }
      incWord(e3) {
        if (255 & ~(e3 >> 24)) e3 += 1 << 24;
        else {
          let t3 = e3 >> 16 & 255, n3 = e3 >> 8 & 255, i3 = 255 & e3;
          255 === t3 ? (t3 = 0, 255 === n3 ? (n3 = 0, 255 === i3 ? i3 = 0 : ++i3) : ++n3) : ++t3, e3 = 0, e3 += t3 << 16, e3 += n3 << 8, e3 += i3;
        }
        return e3;
      }
      incCounter(e3) {
        0 === (e3[0] = this.incWord(e3[0])) && (e3[1] = this.incWord(e3[1]));
      }
      calculate(e3, t3, n3) {
        let i3;
        if (!(i3 = t3.length)) return [];
        const r3 = M.bitLength(t3);
        for (let r4 = 0; r4 < i3; r4 += 4) {
          this.incCounter(n3);
          const i4 = e3.encrypt(n3);
          t3[r4] ^= i4[0], t3[r4 + 1] ^= i4[1], t3[r4 + 2] ^= i4[2], t3[r4 + 3] ^= i4[3];
        }
        return M.clamp(t3, r3);
      }
    } };
    N = { importKey: (e3) => new N.hmacSha1(L.bytes.toBits(e3)), pbkdf2(e3, t3, n3, i3) {
      if (n3 = n3 || 1e4, i3 < 0 || n3 < 0) throw new Error("invalid params to pbkdf2");
      const r3 = 1 + (i3 >> 5) << 2;
      let a3, s3, o3, l3, c2;
      const u2 = new ArrayBuffer(r3), d2 = new DataView(u2);
      let f3 = 0;
      const h3 = M;
      for (t3 = L.bytes.toBits(t3), c2 = 1; f3 < (r3 || 1); c2++) {
        for (a3 = s3 = e3.encrypt(h3.concat(t3, [c2])), o3 = 1; o3 < n3; o3++) for (s3 = e3.encrypt(s3), l3 = 0; l3 < s3.length; l3++) a3[l3] ^= s3[l3];
        for (o3 = 0; f3 < (r3 || 1) && o3 < a3.length; o3++) d2.setInt32(f3, a3[o3]), f3 += 4;
      }
      return u2.slice(0, i3 / 8);
    }, hmacSha1: class {
      constructor(e3) {
        const t3 = this, n3 = t3._hash = P.sha1, i3 = [[], []];
        t3._baseHash = [new n3(), new n3()];
        const r3 = t3._baseHash[0].blockSize / 32;
        e3.length > r3 && (e3 = new n3().update(e3).finalize());
        for (let t4 = 0; t4 < r3; t4++) i3[0][t4] = 909522486 ^ e3[t4], i3[1][t4] = 1549556828 ^ e3[t4];
        t3._baseHash[0].update(i3[0]), t3._baseHash[1].update(i3[1]), t3._resultHash = new n3(t3._baseHash[0]);
      }
      reset() {
        const e3 = this;
        e3._resultHash = new e3._hash(e3._baseHash[0]), e3._updated = false;
      }
      update(e3) {
        this._updated = true, this._resultHash.update(e3);
      }
      digest() {
        const e3 = this, t3 = e3._resultHash.finalize(), n3 = new e3._hash(e3._baseHash[1]).update(t3).finalize();
        return e3.reset(), n3;
      }
      encrypt(e3) {
        if (this._updated) throw new Error("encrypt on already updated hmac called!");
        return this.update(e3), this.digest(e3);
      }
    } };
    V = typeof crypto != z && typeof crypto.getRandomValues == A;
    q = "Invalid password";
    H = "Invalid signature";
    K = "zipjs-abort-check-password";
    G = 16;
    J = { name: "PBKDF2" };
    Q = Object.assign({ hash: { name: "HMAC" } }, J);
    X = Object.assign({ iterations: 1e3, hash: { name: "SHA-1" } }, J);
    Y = ["deriveBits"];
    $ = [8, 12, 16];
    ee = [16, 24, 32];
    te = 10;
    ne = [0, 0, 0, 0];
    ie = typeof crypto != z;
    re = ie && crypto.subtle;
    ae = ie && typeof re != z;
    se = L.bytes;
    oe = R.aes;
    le = I.ctrGladman;
    ce = N.hmacSha1;
    ue = ie && ae && typeof re.importKey == A;
    de = ie && ae && typeof re.deriveBits == A;
    fe = class extends TransformStream {
      constructor({ password: e3, rawPassword: t3, signed: n3, encryptionStrength: i3, checkPasswordOnly: r3 }) {
        super({ start() {
          Object.assign(this, { ready: new Promise(((e4) => this.resolveReady = e4)), password: be(e3, t3), signed: n3, strength: i3 - 1, pending: new Uint8Array() });
        }, async transform(e4, t4) {
          const n4 = this, { password: i4, strength: a3, resolveReady: s3, ready: o3 } = n4;
          i4 ? (await (async function(e5, t5, n5, i5) {
            const r4 = await we(e5, t5, n5, me(i5, 0, $[t5])), a4 = me(i5, $[t5]);
            if (r4[0] != a4[0] || r4[1] != a4[1]) throw new Error(q);
          })(n4, a3, i4, me(e4, 0, $[a3] + 2)), e4 = me(e4, $[a3] + 2), r3 ? t4.error(new Error(K)) : s3()) : await o3;
          const l3 = new Uint8Array(e4.length - te - (e4.length - te) % G);
          t4.enqueue(_e(n4, e4, l3, 0, te, true));
        }, async flush(e4) {
          const { signed: t4, ctr: n4, hmac: i4, pending: r4, ready: a3 } = this;
          if (i4 && n4) {
            await a3;
            const s3 = me(r4, 0, r4.length - te), o3 = me(r4, r4.length - te);
            let l3 = new Uint8Array();
            if (s3.length) {
              const e5 = ye(se, s3);
              i4.update(e5);
              const t5 = n4.update(e5);
              l3 = ge(se, t5);
            }
            if (t4) {
              const e5 = me(ge(se, i4.digest()), 0, te);
              for (let t5 = 0; t5 < te; t5++) if (e5[t5] != o3[t5]) throw new Error(H);
            }
            e4.enqueue(l3);
          }
        } });
      }
    };
    he = class extends TransformStream {
      constructor({ password: e3, rawPassword: t3, encryptionStrength: n3 }) {
        let i3;
        super({ start() {
          Object.assign(this, { ready: new Promise(((e4) => this.resolveReady = e4)), password: be(e3, t3), strength: n3 - 1, pending: new Uint8Array() });
        }, async transform(e4, t4) {
          const n4 = this, { password: i4, strength: r3, resolveReady: a3, ready: s3 } = n4;
          let o3 = new Uint8Array();
          i4 ? (o3 = await (async function(e5, t5, n5) {
            const i5 = Z(new Uint8Array($[t5])), r4 = await we(e5, t5, n5, i5);
            return pe(i5, r4);
          })(n4, r3, i4), a3()) : await s3;
          const l3 = new Uint8Array(o3.length + e4.length - e4.length % G);
          l3.set(o3, 0), t4.enqueue(_e(n4, e4, l3, o3.length, 0));
        }, async flush(e4) {
          const { ctr: t4, hmac: n4, pending: r3, ready: a3 } = this;
          if (n4 && t4) {
            await a3;
            let s3 = new Uint8Array();
            if (r3.length) {
              const e5 = t4.update(ye(se, r3));
              n4.update(e5), s3 = ge(se, e5);
            }
            i3.signature = ge(se, n4.digest()).slice(0, te), e4.enqueue(pe(s3, i3.signature));
          }
        } }), i3 = this;
      }
    };
    xe = 12;
    ke = class extends TransformStream {
      constructor({ password: e3, passwordVerification: t3, checkPasswordOnly: n3 }) {
        super({ start() {
          Object.assign(this, { password: e3, passwordVerification: t3 }), Ae(this, e3);
        }, transform(e4, t4) {
          const i3 = this;
          if (i3.password) {
            const t5 = Se(i3, e4.subarray(0, xe));
            if (i3.password = null, t5[11] != i3.passwordVerification) throw new Error(q);
            e4 = e4.subarray(xe);
          }
          n3 ? t4.error(new Error(K)) : t4.enqueue(Se(i3, e4));
        } });
      }
    };
    ve = class extends TransformStream {
      constructor({ password: e3, passwordVerification: t3 }) {
        super({ start() {
          Object.assign(this, { password: e3, passwordVerification: t3 }), Ae(this, e3);
        }, transform(e4, t4) {
          const n3 = this;
          let i3, r3;
          if (n3.password) {
            n3.password = null;
            const t5 = Z(new Uint8Array(xe));
            t5[11] = n3.passwordVerification, i3 = new Uint8Array(e4.length + t5.length), i3.set(ze(n3, t5), 0), r3 = xe;
          } else i3 = new Uint8Array(e4.length), r3 = 0;
          i3.set(ze(n3, e4), r3), t4.enqueue(i3);
        } });
      }
    };
    Te = "deflate-raw";
    Oe = class extends TransformStream {
      constructor(e3, { chunkSize: t3, CompressionStream: n3, CompressionStreamNative: i3 }) {
        super({});
        const { compressed: r3, encrypted: a3, useCompressionStream: s3, zipCrypto: o3, signed: l3, level: c2 } = e3, u2 = this;
        let d2, f3, h3 = We(super.readable);
        a3 && !o3 || !l3 || (d2 = new j(), h3 = Le(h3, d2)), r3 && (h3 = Me(h3, s3, { level: c2, chunkSize: t3 }, i3, n3)), a3 && (o3 ? h3 = Le(h3, new ve(e3)) : (f3 = new he(e3), h3 = Le(h3, f3))), je(u2, h3, (() => {
          let e4;
          a3 && !o3 && (e4 = f3.signature), a3 && !o3 || !l3 || (e4 = new DataView(d2.value.buffer).getUint32(0)), u2.signature = e4;
        }));
      }
    };
    Ce = class extends TransformStream {
      constructor(e3, { chunkSize: t3, DecompressionStream: n3, DecompressionStreamNative: i3 }) {
        super({});
        const { zipCrypto: r3, encrypted: a3, signed: s3, signature: o3, compressed: l3, useCompressionStream: c2 } = e3;
        let u2, d2, f3 = We(super.readable);
        a3 && (r3 ? f3 = Le(f3, new ke(e3)) : (d2 = new fe(e3), f3 = Le(f3, d2))), l3 && (f3 = Me(f3, c2, { chunkSize: t3 }, i3, n3)), a3 && !r3 || !s3 || (u2 = new j(), f3 = Le(f3, u2)), je(this, f3, (() => {
          if ((!a3 || r3) && s3) {
            const e4 = new DataView(u2.value.buffer);
            if (o3 != e4.getUint32(0, false)) throw new Error(H);
          }
        }));
      }
    };
    Pe = "message";
    Re = "start";
    Be = "pull";
    Ie = "data";
    Ne = "close";
    Ve = "inflate";
    qe = class extends TransformStream {
      constructor(e3, t3) {
        super({});
        const n3 = this, { codecType: i3 } = e3;
        let r3;
        i3.startsWith("deflate") ? r3 = Oe : i3.startsWith(Ve) && (r3 = Ce);
        let a3 = 0, s3 = 0;
        const o3 = new r3(e3, t3), l3 = super.readable, c2 = new TransformStream({ transform(e4, t4) {
          e4 && e4.length && (s3 += e4.length, t4.enqueue(e4));
        }, flush() {
          Object.assign(n3, { inputSize: s3 });
        } }), u2 = new TransformStream({ transform(e4, t4) {
          e4 && e4.length && (a3 += e4.length, t4.enqueue(e4));
        }, flush() {
          const { signature: e4 } = o3;
          Object.assign(n3, { signature: e4, outputSize: a3, inputSize: s3 });
        } });
        Object.defineProperty(n3, "readable", { get: () => l3.pipeThrough(c2).pipeThrough(o3).pipeThrough(u2) });
      }
    };
    He = class extends TransformStream {
      constructor(e3) {
        let t3;
        super({ transform: function n3(i3, r3) {
          if (t3) {
            const e4 = new Uint8Array(t3.length + i3.length);
            e4.set(t3), e4.set(i3, t3.length), i3 = e4, t3 = null;
          }
          i3.length > e3 ? (r3.enqueue(i3.slice(0, e3)), n3(i3.slice(e3), r3)) : t3 = i3;
        }, flush(e4) {
          t3 && t3.length && e4.enqueue(t3);
        } });
      }
    };
    Ke = typeof Worker != z;
    Ze = class {
      constructor(e3, { readable: t3, writable: n3 }, { options: i3, config: r3, streamOptions: a3, useWebWorkers: s3, transferStreams: o3, scripts: l3 }, c2) {
        const { signal: u2 } = a3;
        return Object.assign(e3, { busy: true, readable: t3.pipeThrough(new He(r3.chunkSize)).pipeThrough(new Ge(t3, a3), { signal: u2 }), writable: n3, options: Object.assign({}, i3), scripts: l3, transferStreams: o3, terminate: () => new Promise(((t4) => {
          const { worker: n4, busy: i4 } = e3;
          n4 ? (i4 ? e3.resolveTerminated = t4 : (n4.terminate(), t4()), e3.interface = null) : t4();
        })), onTaskFinished() {
          const { resolveTerminated: t4 } = e3;
          t4 && (e3.resolveTerminated = null, e3.terminated = true, e3.worker.terminate(), t4()), e3.busy = false, c2(e3);
        } }), (s3 && Ke ? Xe : Qe)(e3, r3);
      }
    };
    Ge = class extends TransformStream {
      constructor(e3, { onstart: t3, onprogress: n3, size: i3, onend: r3 }) {
        let a3 = 0;
        super({ async start() {
          t3 && await Je(t3, i3);
        }, async transform(e4, t4) {
          a3 += e4.length, n3 && await Je(n3, a3, i3), t4.enqueue(e4);
        }, async flush() {
          e3.size = a3, r3 && await Je(r3, a3);
        } });
      }
    };
    Ye = true;
    $e = true;
    tt = [];
    nt = [];
    it = 0;
    st = 65536;
    ot = "writable";
    lt = class {
      constructor() {
        this.size = 0;
      }
      init() {
        this.initialized = true;
      }
    };
    ct = class extends lt {
      get readable() {
        const e3 = this, { chunkSize: t3 = st } = e3, n3 = new ReadableStream({ start() {
          this.chunkOffset = 0;
        }, async pull(i3) {
          const { offset: r3 = 0, size: a3, diskNumberStart: s3 } = n3, { chunkOffset: o3 } = this, l3 = a3 === S ? t3 : Math.min(t3, a3 - o3), c2 = await pt(e3, r3 + o3, l3, s3);
          i3.enqueue(c2), o3 + t3 > a3 || a3 === S && !c2.length && l3 ? i3.close() : this.chunkOffset += t3;
        } });
        return n3;
      }
    };
    ut = class extends ct {
      constructor(e3) {
        super(), Object.assign(this, { blob: e3, size: e3.size });
      }
      async readUint8Array(e3, t3) {
        const n3 = this, i3 = e3 + t3, r3 = e3 || i3 < n3.size ? n3.blob.slice(e3, i3) : n3.blob;
        let a3 = await r3.arrayBuffer();
        return a3.byteLength > t3 && (a3 = a3.slice(e3, i3)), new Uint8Array(a3);
      }
    };
    dt = class extends lt {
      constructor(e3) {
        super();
        const t3 = new TransformStream(), n3 = [];
        e3 && n3.push(["Content-Type", e3]), Object.defineProperty(this, ot, { get: () => t3.writable }), this.blob = new Response(t3.readable, { headers: n3 }).blob();
      }
      getData() {
        return this.blob;
      }
    };
    ft = class extends dt {
      constructor(e3) {
        super(e3), Object.assign(this, { encoding: e3, utf8: !e3 || "utf-8" == e3.toLowerCase() });
      }
      async getData() {
        const { encoding: e3, utf8: t3 } = this, n3 = await super.getData();
        if (n3.text && t3) return n3.text();
        {
          const t4 = new FileReader();
          return new Promise(((i3, r3) => {
            Object.assign(t4, { onload: ({ target: e4 }) => i3(e4.result), onerror: () => r3(t4.error) }), t4.readAsText(n3, e3);
          }));
        }
      }
    };
    ht = class extends ct {
      constructor(e3) {
        super(), this.readers = e3;
      }
      async init() {
        const e3 = this, { readers: t3 } = e3;
        e3.lastDiskNumber = 0, e3.lastDiskOffset = 0, await Promise.all(t3.map((async (n3, i3) => {
          await n3.init(), i3 != t3.length - 1 && (e3.lastDiskOffset += n3.size), e3.size += n3.size;
        }))), super.init();
      }
      async readUint8Array(e3, t3, n3 = 0) {
        const i3 = this, { readers: r3 } = this;
        let a3, s3 = n3;
        -1 == s3 && (s3 = r3.length - 1);
        let o3 = e3;
        for (; o3 >= r3[s3].size; ) o3 -= r3[s3].size, s3++;
        const l3 = r3[s3], c2 = l3.size;
        if (o3 + t3 <= c2) a3 = await pt(l3, o3, t3);
        else {
          const r4 = c2 - o3;
          a3 = new Uint8Array(t3), a3.set(await pt(l3, o3, r4)), a3.set(await i3.readUint8Array(e3 + r4, t3 - r4, n3), r4);
        }
        return i3.lastDiskNumber = Math.max(s3, i3.lastDiskNumber), a3;
      }
    };
    _t = class extends lt {
      constructor(e3, t3 = 4294967295) {
        super();
        const n3 = this;
        let i3, r3, a3;
        Object.assign(n3, { diskNumber: 0, diskOffset: 0, size: 0, maxSize: t3, availableSize: t3 });
        const s3 = new WritableStream({ async write(t4) {
          const { availableSize: s4 } = n3;
          if (a3) t4.length >= s4 ? (await o3(t4.slice(0, s4)), await l3(), n3.diskOffset += i3.size, n3.diskNumber++, a3 = null, await this.write(t4.slice(s4))) : await o3(t4);
          else {
            const { value: s5, done: o4 } = await e3.next();
            if (o4 && !s5) throw new Error("Writer iterator completed too soon");
            i3 = s5, i3.size = 0, i3.maxSize && (n3.maxSize = i3.maxSize), n3.availableSize = n3.maxSize, await wt(i3), r3 = s5.writable, a3 = r3.getWriter(), await this.write(t4);
          }
        }, async close() {
          await a3.ready, await l3();
        } });
        async function o3(e4) {
          const t4 = e4.length;
          t4 && (await a3.ready, await a3.write(e4), i3.size += t4, n3.size += t4, n3.availableSize -= t4);
        }
        async function l3() {
          r3.size = i3.size, await a3.close();
        }
        Object.defineProperty(n3, ot, { get: () => s3 });
      }
    };
    mt = "\0\u263A\u263B\u2665\u2666\u2663\u2660\u2022\u25D8\u25CB\u25D9\u2642\u2640\u266A\u266B\u263C\u25BA\u25C4\u2195\u203C\xB6\xA7\u25AC\u21A8\u2191\u2193\u2192\u2190\u221F\u2194\u25B2\u25BC !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~\u2302\xC7\xFC\xE9\xE2\xE4\xE0\xE5\xE7\xEA\xEB\xE8\xEF\xEE\xEC\xC4\xC5\xC9\xE6\xC6\xF4\xF6\xF2\xFB\xF9\xFF\xD6\xDC\xA2\xA3\xA5\u20A7\u0192\xE1\xED\xF3\xFA\xF1\xD1\xAA\xBA\xBF\u2310\xAC\xBD\xBC\xA1\xAB\xBB\u2591\u2592\u2593\u2502\u2524\u2561\u2562\u2556\u2555\u2563\u2551\u2557\u255D\u255C\u255B\u2510\u2514\u2534\u252C\u251C\u2500\u253C\u255E\u255F\u255A\u2554\u2569\u2566\u2560\u2550\u256C\u2567\u2568\u2564\u2565\u2559\u2558\u2552\u2553\u256B\u256A\u2518\u250C\u2588\u2584\u258C\u2590\u2580\u03B1\xDF\u0393\u03C0\u03A3\u03C3\xB5\u03C4\u03A6\u0398\u03A9\u03B4\u221E\u03C6\u03B5\u2229\u2261\xB1\u2265\u2264\u2320\u2321\xF7\u2248\xB0\u2219\xB7\u221A\u207F\xB2\u25A0 ".split("");
    gt = 256 == mt.length;
    xt = "filename";
    kt = "rawFilename";
    vt = "comment";
    St = "rawComment";
    zt = "uncompressedSize";
    At = "compressedSize";
    Ut = "offset";
    Dt = "diskNumberStart";
    Et = "lastModDate";
    Ft = "rawLastModDate";
    Tt = "lastAccessDate";
    Ot = "rawLastAccessDate";
    Ct = "creationDate";
    Wt = "rawCreationDate";
    jt = [xt, kt, At, zt, Et, Ft, vt, St, Tt, Ct, Ut, Dt, Dt, "internalFileAttribute", "internalFileAttributes", "externalFileAttribute", "externalFileAttributes", "msDosCompatible", "zip64", "encrypted", "version", "versionMadeBy", "zipCrypto", "directory", "executable", "bitFlag", "signature", "filenameUTF8", "commentUTF8", "compressionMethod", "extraField", "rawExtraField", "extraFieldZip64", "extraFieldUnicodePath", "extraFieldUnicodeComment", "extraFieldAES", "extraFieldNTFS", "extraFieldExtendedTimestamp"];
    Mt = class {
      constructor(e3) {
        jt.forEach(((t3) => this[t3] = e3[t3]));
      }
    };
    Lt = "File format is not recognized";
    Pt = "Zip64 extra field not found";
    Rt = "Compression method not supported";
    Bt = "Split zip file";
    It = "utf-8";
    Nt = "cp437";
    Vt = [[zt, g], [At, g], [Ut, g], [Dt, y]];
    qt = { [y]: { getValue: tn, bytes: 4 }, [g]: { getValue: nn, bytes: 8 } };
    Ht = class {
      constructor(e3, t3 = {}) {
        Object.assign(this, { reader: bt(e3), options: t3, config: F });
      }
      async *getEntriesGenerator(e3 = {}) {
        const t3 = this;
        let { reader: n3 } = t3;
        const { config: i3 } = t3;
        if (await wt(n3), n3.size !== S && n3.readUint8Array || (n3 = new ut(await new Response(n3.readable).blob()), await wt(n3)), n3.size < v) throw new Error(Lt);
        n3.chunkSize = (function(e4) {
          return Math.max(e4.chunkSize, 64);
        })(i3);
        const r3 = await (async function(e4, t4, n4, i4, r4) {
          const a4 = new Uint8Array(4);
          !(function(e5, t5, n5) {
            e5.setUint32(t5, n5, true);
          })(rn(a4), 0, t4);
          const s4 = i4 + r4;
          return await o4(i4) || await o4(Math.min(s4, n4));
          async function o4(t5) {
            const r5 = n4 - t5, s5 = await pt(e4, r5, t5);
            for (let e5 = s5.length - i4; e5 >= 0; e5--) if (s5[e5] == a4[0] && s5[e5 + 1] == a4[1] && s5[e5 + 2] == a4[2] && s5[e5 + 3] == a4[3]) return { offset: r5 + e5, buffer: s5.slice(e5, e5 + i4).buffer };
          }
        })(n3, 101010256, n3.size, v, 1048560);
        if (!r3) {
          throw 134695760 == tn(rn(await pt(n3, 0, 4))) ? new Error(Bt) : new Error("End of central directory not found");
        }
        const a3 = rn(r3);
        let s3 = tn(a3, 12), o3 = tn(a3, 16);
        const l3 = r3.offset, c2 = en(a3, 20), u2 = l3 + v + c2;
        let d2 = en(a3, 4);
        const f3 = n3.lastDiskNumber || 0;
        let h3 = en(a3, 6), _2 = en(a3, 8), w2 = 0, b3 = 0;
        if (o3 == g || s3 == g || _2 == y || h3 == y) {
          const e4 = rn(await pt(n3, r3.offset - 20, 20));
          if (117853008 == tn(e4, 0)) {
            o3 = nn(e4, 8);
            let t4 = await pt(n3, o3, 56, -1), i4 = rn(t4);
            const a4 = r3.offset - 20 - 56;
            if (tn(i4, 0) != k && o3 != a4) {
              const e5 = o3;
              o3 = a4, w2 = o3 - e5, t4 = await pt(n3, o3, 56, -1), i4 = rn(t4);
            }
            if (tn(i4, 0) != k) throw new Error("End of Zip64 central directory locator not found");
            d2 == y && (d2 = tn(i4, 16)), h3 == y && (h3 = tn(i4, 20)), _2 == y && (_2 = nn(i4, 32)), s3 == g && (s3 = nn(i4, 40)), o3 -= s3;
          }
        }
        if (o3 >= n3.size && (w2 = n3.size - o3 - s3 - v, o3 = n3.size - s3 - v), f3 != d2) throw new Error(Bt);
        if (o3 < 0) throw new Error(Lt);
        let p3 = 0, m3 = await pt(n3, o3, s3, h3), z3 = rn(m3);
        if (s3) {
          const e4 = r3.offset - s3;
          if (tn(z3, p3) != x && o3 != e4) {
            const t4 = o3;
            o3 = e4, w2 += o3 - t4, m3 = await pt(n3, o3, s3, h3), z3 = rn(m3);
          }
        }
        const A3 = r3.offset - o3 - (n3.lastDiskOffset || 0);
        if (s3 != A3 && A3 >= 0 && (s3 = A3, m3 = await pt(n3, o3, s3, h3), z3 = rn(m3)), o3 < 0 || o3 >= n3.size) throw new Error(Lt);
        const U3 = Qt(t3, e3, "filenameEncoding"), D2 = Qt(t3, e3, "commentEncoding");
        for (let r4 = 0; r4 < _2; r4++) {
          const a4 = new Kt(n3, i3, t3.options);
          if (tn(z3, p3) != x) throw new Error("Central directory header not found");
          Zt(a4, z3, p3 + 6);
          const s4 = Boolean(a4.bitFlag.languageEncodingFlag), o4 = p3 + 46, l4 = o4 + a4.filenameLength, c3 = l4 + a4.extraFieldLength, u3 = en(z3, p3 + 4), d3 = !(u3 >> 8), f4 = u3 >> 8 == 3, h4 = m3.subarray(o4, l4), g3 = en(z3, p3 + 32), y3 = c3 + g3, k3 = m3.subarray(c3, y3), v3 = s4, A4 = s4, E4 = tn(z3, p3 + 38), F3 = d3 && !(16 & ~$t(z3, p3 + 38)) || f4 && !(16384 & ~(E4 >> 16)) || h4.length && h4[h4.length - 1] == "/".charCodeAt(0), T3 = f4 && !(73 & ~(E4 >> 16)), O2 = tn(z3, p3 + 42) + w2;
          Object.assign(a4, { versionMadeBy: u3, msDosCompatible: d3, compressedSize: 0, uncompressedSize: 0, commentLength: g3, directory: F3, offset: O2, diskNumberStart: en(z3, p3 + 34), internalFileAttributes: en(z3, p3 + 36), externalFileAttributes: E4, rawFilename: h4, filenameUTF8: v3, commentUTF8: A4, rawExtraField: m3.subarray(l4, c3), executable: T3 }), a4.internalFileAttribute = a4.internalFileAttributes, a4.externalFileAttribute = a4.externalFileAttributes;
          const C2 = Qt(t3, e3, "decodeText") || yt, W2 = v3 ? It : U3 || Nt, j2 = A4 ? It : D2 || Nt;
          let M2 = C2(h4, W2);
          M2 === S && (M2 = yt(h4, W2));
          let L2 = C2(k3, j2);
          L2 === S && (L2 = yt(k3, j2)), Object.assign(a4, { rawComment: k3, filename: M2, comment: L2, directory: F3 || M2.endsWith("/") }), b3 = Math.max(O2, b3), Gt(a4, a4, z3, p3 + 6), a4.zipCrypto = a4.encrypted && !a4.extraFieldAES;
          const P2 = new Mt(a4);
          P2.getData = (e4, t4) => a4.getData(e4, P2, t4), p3 = y3;
          const { onprogress: R2 } = e3;
          if (R2) try {
            await R2(r4 + 1, _2, new Mt(a4));
          } catch (e4) {
          }
          yield P2;
        }
        const E3 = Qt(t3, e3, "extractPrependedData"), F2 = Qt(t3, e3, "extractAppendedData");
        return E3 && (t3.prependedData = b3 > 0 ? await pt(n3, 0, b3) : new Uint8Array()), t3.comment = c2 ? await pt(n3, l3 + v, c2) : new Uint8Array(), F2 && (t3.appendedData = u2 < n3.size ? await pt(n3, u2, n3.size - u2) : new Uint8Array()), true;
      }
      async getEntries(e3 = {}) {
        const t3 = [];
        for await (const n3 of this.getEntriesGenerator(e3)) t3.push(n3);
        return t3;
      }
      async close() {
      }
    };
    Kt = class {
      constructor(e3, t3, n3) {
        Object.assign(this, { reader: e3, config: t3, options: n3 });
      }
      async getData(e3, t3, n3 = {}) {
        const i3 = this, { reader: r3, offset: a3, diskNumberStart: s3, extraFieldAES: o3, compressionMethod: l3, config: c2, bitFlag: u2, signature: d2, rawLastModDate: f3, uncompressedSize: h3, compressedSize: _2 } = i3, w2 = t3.localDirectory = {}, b3 = rn(await pt(r3, a3, 30, s3));
        let p3 = Qt(i3, n3, "password"), m3 = Qt(i3, n3, "rawPassword");
        const g3 = Qt(i3, n3, "passThrough");
        if (p3 = p3 && p3.length && p3, m3 = m3 && m3.length && m3, o3 && 99 != o3.originalCompressionMethod) throw new Error(Rt);
        if (0 != l3 && 8 != l3 && !g3) throw new Error(Rt);
        if (67324752 != tn(b3, 0)) throw new Error("Local file header not found");
        Zt(w2, b3, 4), w2.rawExtraField = w2.extraFieldLength ? await pt(r3, a3 + 30 + w2.filenameLength, w2.extraFieldLength, s3) : new Uint8Array(), Gt(i3, w2, b3, 4, true), Object.assign(t3, { lastAccessDate: w2.lastAccessDate, creationDate: w2.creationDate });
        const y3 = i3.encrypted && w2.encrypted && !g3, x3 = y3 && !o3;
        if (g3 || (t3.zipCrypto = x3), y3) {
          if (!x3 && o3.strength === S) throw new Error("Encryption method not supported");
          if (!p3 && !m3) throw new Error("File contains encrypted entry");
        }
        const k3 = a3 + 30 + w2.filenameLength + w2.extraFieldLength, v3 = _2, z3 = r3.readable;
        Object.assign(z3, { diskNumberStart: s3, offset: k3, size: v3 });
        const U3 = Qt(i3, n3, "signal"), D2 = Qt(i3, n3, "checkPasswordOnly");
        D2 && (e3 = new WritableStream()), e3 = (function(e4) {
          e4.writable === S && typeof e4.next == A && (e4 = new _t(e4)), e4 instanceof WritableStream && (e4 = { writable: e4 });
          const { writable: t4 } = e4;
          return t4.size === S && (t4.size = 0), e4 instanceof _t || Object.assign(e4, { diskNumber: 0, diskOffset: 0, availableSize: 1 / 0, maxSize: 1 / 0 }), e4;
        })(e3), await wt(e3, g3 ? _2 : h3);
        const { writable: E3 } = e3, { onstart: F2, onprogress: T3, onend: O2 } = n3, C2 = { options: { codecType: Ve, password: p3, rawPassword: m3, zipCrypto: x3, encryptionStrength: o3 && o3.strength, signed: Qt(i3, n3, "checkSignature") && !g3, passwordVerification: x3 && (u2.dataDescriptor ? f3 >>> 8 & 255 : d2 >>> 24 & 255), signature: d2, compressed: 0 != l3 && !g3, encrypted: i3.encrypted && !g3, useWebWorkers: Qt(i3, n3, "useWebWorkers"), useCompressionStream: Qt(i3, n3, "useCompressionStream"), transferStreams: Qt(i3, n3, "transferStreams"), checkPasswordOnly: D2 }, config: c2, streamOptions: { signal: U3, size: v3, onstart: F2, onprogress: T3, onend: O2 } };
        let W2 = 0;
        try {
          ({ outputSize: W2 } = await rt({ readable: z3, writable: E3 }, C2));
        } catch (e4) {
          if (!D2 || e4.message != K) throw e4;
        } finally {
          const e4 = Qt(i3, n3, "preventClose");
          E3.size += W2, e4 || E3.locked || await E3.getWriter().close();
        }
        return D2 ? S : e3.getData ? e3.getData() : E3;
      }
    };
    T({ Inflate: function(e3) {
      const t3 = new m(), i3 = e3 && e3.chunkSize ? Math.floor(2 * e3.chunkSize) : 131072, r3 = new Uint8Array(i3);
      let a3 = false;
      t3.inflateInit(), t3.next_out = r3, this.append = function(e4, s3) {
        const o3 = [];
        let l3, c2, u2 = 0, d2 = 0, f3 = 0;
        if (0 !== e4.length) {
          t3.next_in_index = 0, t3.next_in = e4, t3.avail_in = e4.length;
          do {
            if (t3.next_out_index = 0, t3.avail_out = i3, 0 !== t3.avail_in || a3 || (t3.next_in_index = 0, a3 = true), l3 = t3.inflate(0), a3 && l3 === n) {
              if (0 !== t3.avail_in) throw new Error("inflating: bad input");
            } else if (0 !== l3 && 1 !== l3) throw new Error("inflating: " + t3.msg);
            if ((a3 || 1 === l3) && t3.avail_in === e4.length) throw new Error("inflating: bad input");
            t3.next_out_index && (t3.next_out_index === i3 ? o3.push(new Uint8Array(r3)) : o3.push(r3.subarray(0, t3.next_out_index))), f3 += t3.next_out_index, s3 && t3.next_in_index > 0 && t3.next_in_index != u2 && (s3(t3.next_in_index), u2 = t3.next_in_index);
          } while (t3.avail_in > 0 || 0 === t3.avail_out);
          return o3.length > 1 ? (c2 = new Uint8Array(f3), o3.forEach((function(e5) {
            c2.set(e5, d2), d2 += e5.length;
          }))) : c2 = o3[0] ? new Uint8Array(o3[0]) : new Uint8Array(), c2;
        }
      }, this.flush = function() {
        t3.inflateEnd();
      };
    } });
  }
});

// node_modules/foliate-js/epub.js
var epub_exports = {};
__export(epub_exports, {
  EPUB: () => EPUB
});
var NS, MIME, PREFIX, RELATORS, ONIX5, camel, normalizeWhitespace, filterAttribute, getAttributes, getElementText, childGetter, resolveURL, isExternal, pathRelative, pathDirname, replaceSeries, regexEscape, tidy, getPrefixes, getPropertyURL, getMetadata, parseNav, parseNCX, parseClock, _entries, _lastMediaOverlayItem, _sectionIndex, _audioIndex, _itemIndex, _audio, _volume, _rate, _state, _MediaOverlay_instances, loadSMIL_fn, activeAudio_get, activeItem_get, error_fn, highlight_fn, unhighlight_fn, play_fn, stop_fn, MediaOverlay, isUUID, getUUID, getIdentifier, deobfuscate, WebCryptoSHA1, deobfuscators, _uris, _decoders, _algorithms, Encryption, Resources, _cache, _children, _refCount, Loader, getHTMLFragment, getPageSpread, getDisplayOptions, _loader, _encryption, _EPUB_instances, loadXML_fn, EPUB;
var init_epub = __esm({
  "node_modules/foliate-js/epub.js"() {
    init_epubcfi();
    NS = {
      CONTAINER: "urn:oasis:names:tc:opendocument:xmlns:container",
      XHTML: "http://www.w3.org/1999/xhtml",
      OPF: "http://www.idpf.org/2007/opf",
      EPUB: "http://www.idpf.org/2007/ops",
      DC: "http://purl.org/dc/elements/1.1/",
      DCTERMS: "http://purl.org/dc/terms/",
      ENC: "http://www.w3.org/2001/04/xmlenc#",
      NCX: "http://www.daisy.org/z3986/2005/ncx/",
      XLINK: "http://www.w3.org/1999/xlink",
      SMIL: "http://www.w3.org/ns/SMIL"
    };
    MIME = {
      XML: "application/xml",
      NCX: "application/x-dtbncx+xml",
      XHTML: "application/xhtml+xml",
      HTML: "text/html",
      CSS: "text/css",
      SVG: "image/svg+xml",
      JS: /\/(x-)?(javascript|ecmascript)/
    };
    PREFIX = {
      a11y: "http://www.idpf.org/epub/vocab/package/a11y/#",
      dcterms: "http://purl.org/dc/terms/",
      marc: "http://id.loc.gov/vocabulary/",
      media: "http://www.idpf.org/epub/vocab/overlays/#",
      onix: "http://www.editeur.org/ONIX/book/codelists/current.html#",
      rendition: "http://www.idpf.org/vocab/rendition/#",
      schema: "http://schema.org/",
      xsd: "http://www.w3.org/2001/XMLSchema#",
      msv: "http://www.idpf.org/epub/vocab/structure/magazine/#",
      prism: "http://www.prismstandard.org/specifications/3.0/PRISM_CV_Spec_3.0.htm#"
    };
    RELATORS = {
      art: "artist",
      aut: "author",
      clr: "colorist",
      edt: "editor",
      ill: "illustrator",
      nrt: "narrator",
      trl: "translator",
      pbl: "publisher"
    };
    ONIX5 = {
      "02": "isbn",
      "06": "doi",
      "15": "isbn",
      "26": "doi",
      "34": "issn"
    };
    camel = (x3) => x3.toLowerCase().replace(/[-:](.)/g, (_2, g3) => g3.toUpperCase());
    normalizeWhitespace = (str) => str ? str.replace(/[\t\n\f\r ]+/g, " ").replace(/^[\t\n\f\r ]+/, "").replace(/[\t\n\f\r ]+$/, "") : "";
    filterAttribute = (attr, value, isList) => isList ? (el) => el.getAttribute(attr)?.split(/\s/)?.includes(value) : typeof value === "function" ? (el) => value(el.getAttribute(attr)) : (el) => el.getAttribute(attr) === value;
    getAttributes = (...xs) => (el) => el ? Object.fromEntries(xs.map((x3) => [camel(x3), el.getAttribute(x3)])) : null;
    getElementText = (el) => normalizeWhitespace(el?.textContent);
    childGetter = (doc, ns) => {
      const useNS = doc.lookupNamespaceURI(null) === ns || doc.lookupPrefix(ns);
      const f3 = useNS ? (el, name) => (el2) => el2.namespaceURI === ns && el2.localName === name : (el, name) => (el2) => el2.localName === name;
      return {
        $: (el, name) => [...el.children].find(f3(el, name)),
        $$: (el, name) => [...el.children].filter(f3(el, name)),
        $$$: useNS ? (el, name) => [...el.getElementsByTagNameNS(ns, name)] : (el, name) => [...el.getElementsByTagName(name)]
      };
    };
    resolveURL = (url, relativeTo) => {
      try {
        url = url.replace(/%2c/, ",");
        if (relativeTo.includes(":") && !relativeTo.startsWith("OEBPS")) return new URL(url, relativeTo);
        const root = "https://invalid.invalid/";
        const obj = new URL(url, root + relativeTo);
        obj.search = "";
        return decodeURI(obj.href.replace(root, ""));
      } catch (e3) {
        console.warn(e3);
        return url;
      }
    };
    isExternal = (uri) => /^(?!blob)\w+:/i.test(uri);
    pathRelative = (from, to) => {
      if (!from) return to;
      const as = from.replace(/\/$/, "").split("/");
      const bs = to.replace(/\/$/, "").split("/");
      const i3 = (as.length > bs.length ? as : bs).findIndex((_2, i4) => as[i4] !== bs[i4]);
      return i3 < 0 ? "" : Array(as.length - i3).fill("..").concat(bs.slice(i3)).join("/");
    };
    pathDirname = (str) => str.slice(0, str.lastIndexOf("/") + 1);
    replaceSeries = async (str, regex, f3) => {
      const matches = [];
      str.replace(regex, (...args) => (matches.push(args), null));
      const results = [];
      for (const args of matches) results.push(await f3(...args));
      return str.replace(regex, () => results.shift());
    };
    regexEscape = (str) => str.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
    tidy = (obj) => {
      for (const [key, val] of Object.entries(obj))
        if (val == null) delete obj[key];
        else if (Array.isArray(val)) {
          obj[key] = val.filter((x3) => x3).map((x3) => typeof x3 === "object" && !Array.isArray(x3) ? tidy(x3) : x3);
          if (!obj[key].length) delete obj[key];
          else if (obj[key].length === 1) obj[key] = obj[key][0];
        } else if (typeof val === "object") {
          obj[key] = tidy(val);
          if (!Object.keys(val).length) delete obj[key];
        }
      const keys = Object.keys(obj);
      if (keys.length === 1 && keys[0] === "name") return obj[keys[0]];
      return obj;
    };
    getPrefixes = (doc) => {
      const map = new Map(Object.entries(PREFIX));
      const value = doc.documentElement.getAttributeNS(NS.EPUB, "prefix") || doc.documentElement.getAttribute("prefix");
      if (value) for (const [, prefix, url] of value.matchAll(/(.+): +(.+)[ \t\r\n]*/g)) map.set(prefix, url);
      return map;
    };
    getPropertyURL = (value, prefixes) => {
      if (!value) return null;
      const [a3, b3] = value.split(":");
      const prefix = b3 ? a3 : null;
      const reference = b3 ? b3 : a3;
      const baseURL = prefixes.get(prefix);
      return baseURL ? baseURL + reference : null;
    };
    getMetadata = (opf) => {
      const { $: $2 } = childGetter(opf, NS.OPF);
      const $metadata = $2(opf.documentElement, "metadata");
      const els = Object.groupBy($metadata.children, (el) => el.namespaceURI === NS.DC ? "dc" : el.namespaceURI === NS.OPF && el.localName === "meta" ? el.hasAttribute("name") ? "legacyMeta" : "meta" : "");
      const baseLang = $metadata.getAttribute("xml:lang") ?? opf.documentElement.getAttribute("xml:lang") ?? "und";
      const prefixes = getPrefixes(opf);
      const parse2 = (el) => {
        const property = el.getAttribute("property");
        const scheme = el.getAttribute("scheme");
        return {
          property: getPropertyURL(property, prefixes) ?? property,
          scheme: getPropertyURL(scheme, prefixes) ?? scheme,
          lang: el.getAttribute("xml:lang"),
          value: getElementText(el),
          props: getProperties(el),
          // `opf:` attributes from EPUB 2 & EPUB 3.1 (removed in EPUB 3.2)
          attrs: Object.fromEntries(Array.from(el.attributes).filter((attr) => attr.namespaceURI === NS.OPF).map((attr) => [attr.localName, attr.value]))
        };
      };
      const refines = Map.groupBy(els.meta ?? [], (el) => el.getAttribute("refines"));
      const getProperties = (el) => {
        const els2 = refines.get(el ? "#" + el.getAttribute("id") : null);
        if (!els2) return null;
        return Object.groupBy(els2.map(parse2), (x3) => x3.property);
      };
      const dc = Object.fromEntries(Object.entries(Object.groupBy(els.dc || [], (el) => el.localName)).map(([name, els2]) => [name, els2.map(parse2)]));
      const properties = getProperties() ?? {};
      const legacyMeta = Object.fromEntries(els.legacyMeta?.map((el) => [el.getAttribute("name"), el.getAttribute("content")]) ?? []);
      const one = (x3) => x3?.[0]?.value;
      const prop = (x3, p3) => one(x3?.props?.[p3]);
      const makeLanguageMap = (x3) => {
        var _a;
        if (!x3) return null;
        const alts = x3.props?.["alternate-script"] ?? [];
        const altRep = x3.attrs["alt-rep"];
        if (!alts.length && (!x3.lang || x3.lang === baseLang) && !altRep) return x3.value;
        const map = { [x3.lang ?? baseLang]: x3.value };
        if (altRep) map[x3.attrs["alt-rep-lang"]] = altRep;
        for (const y3 of alts) map[_a = y3.lang] ?? (map[_a] = y3.value);
        return map;
      };
      const makeContributor = (x3) => x3 ? {
        name: makeLanguageMap(x3),
        sortAs: makeLanguageMap(x3.props?.["file-as"]?.[0]) ?? x3.attrs["file-as"],
        role: x3.props?.role?.filter((x4) => x4.scheme === PREFIX.marc + "relators")?.map((x4) => x4.value) ?? [x3.attrs.role],
        code: prop(x3, "term") ?? x3.attrs.term,
        scheme: prop(x3, "authority") ?? x3.attrs.authority
      } : null;
      const makeCollection = (x3) => ({
        name: makeLanguageMap(x3),
        // NOTE: webpub requires number but EPUB allows values like "2.2.1"
        position: one(x3.props?.["group-position"])
      });
      const makeAltIdentifier = (x3) => {
        const { value } = x3;
        if (/^urn:/i.test(value)) return value;
        if (/^doi:/i.test(value)) return `urn:${value}`;
        const type = x3.props?.["identifier-type"];
        if (!type) {
          const scheme = x3.attrs.scheme;
          if (!scheme) return value;
          if (/^(doi|isbn|uuid)$/i.test(scheme)) return `urn:${scheme}:${value}`;
          return { scheme, value };
        }
        if (type.scheme === PREFIX.onix + "codelist5") {
          const nid = ONIX5[type.value];
          if (nid) return `urn:${nid}:${value}`;
        }
        return value;
      };
      const belongsTo = Object.groupBy(
        properties["belongs-to-collection"] ?? [],
        (x3) => prop(x3, "collection-type") === "series" ? "series" : "collection"
      );
      const mainTitle = dc.title?.find((x3) => prop(x3, "title-type") === "main") ?? dc.title?.[0];
      const metadata = {
        identifier: getIdentifier(opf),
        title: makeLanguageMap(mainTitle),
        sortAs: makeLanguageMap(mainTitle?.props?.["file-as"]?.[0]) ?? mainTitle?.attrs?.["file-as"] ?? legacyMeta?.["calibre:title_sort"],
        subtitle: dc.title?.find((x3) => prop(x3, "title-type") === "subtitle")?.value,
        language: dc.language?.map((x3) => x3.value),
        description: one(dc.description),
        publisher: makeContributor(dc.publisher?.[0]),
        published: dc.date?.find((x3) => x3.attrs.event === "publication")?.value ?? one(dc.date),
        modified: one(properties[PREFIX.dcterms + "modified"]) ?? dc.date?.find((x3) => x3.attrs.event === "modification")?.value,
        subject: dc.subject?.map(makeContributor),
        belongsTo: {
          collection: belongsTo.collection?.map(makeCollection),
          series: belongsTo.series?.map(makeCollection) ?? legacyMeta?.["calibre:series"] ? {
            name: legacyMeta?.["calibre:series"],
            position: parseFloat(legacyMeta?.["calibre:series_index"])
          } : null
        },
        altIdentifier: dc.identifier?.map(makeAltIdentifier),
        source: dc.source?.map(makeAltIdentifier),
        // NOTE: not in webpub schema
        rights: one(dc.rights)
        // NOTE: not in webpub schema
      };
      const remapContributor = (defaultKey) => (x3) => {
        const keys = new Set(x3.role?.map((role) => RELATORS[role] ?? defaultKey));
        return [keys.size ? keys : [defaultKey], x3];
      };
      for (const [keys, val] of [].concat(
        dc.creator?.map(makeContributor)?.map(remapContributor("author")) ?? [],
        dc.contributor?.map(makeContributor)?.map(remapContributor("contributor")) ?? []
      ))
        for (const key of keys)
          if (metadata[key]) metadata[key].push(val);
          else metadata[key] = [val];
      tidy(metadata);
      if (metadata.altIdentifier === metadata.identifier)
        delete metadata.altIdentifier;
      const rendition = {};
      const media = {};
      for (const [key, val] of Object.entries(properties)) {
        if (key.startsWith(PREFIX.rendition))
          rendition[camel(key.replace(PREFIX.rendition, ""))] = one(val);
        else if (key.startsWith(PREFIX.media))
          media[camel(key.replace(PREFIX.media, ""))] = one(val);
      }
      if (media.duration) media.duration = parseClock(media.duration);
      return { metadata, rendition, media };
    };
    parseNav = (doc, resolve = (f3) => f3) => {
      const { $: $2, $$, $$$ } = childGetter(doc, NS.XHTML);
      const resolveHref = (href) => href ? decodeURI(resolve(href)) : null;
      const parseLI = (getType) => ($li) => {
        const $a = $2($li, "a") ?? $2($li, "span");
        const $ol = $2($li, "ol");
        const href = resolveHref($a?.getAttribute("href"));
        const label = getElementText($a) || $a?.getAttribute("title");
        const result = { label, href, subitems: parseOL($ol) };
        if (getType) result.type = $a?.getAttributeNS(NS.EPUB, "type")?.split(/\s/);
        return result;
      };
      const parseOL = ($ol, getType) => $ol ? $$($ol, "li").map(parseLI(getType)) : null;
      const parseNav2 = ($nav, getType) => parseOL($2($nav, "ol"), getType);
      const $$nav = $$$(doc, "nav");
      let toc = null, pageList = null, landmarks = null, others = [];
      for (const $nav of $$nav) {
        const type = $nav.getAttributeNS(NS.EPUB, "type")?.split(/\s/) ?? [];
        if (type.includes("toc")) toc ?? (toc = parseNav2($nav));
        else if (type.includes("page-list")) pageList ?? (pageList = parseNav2($nav));
        else if (type.includes("landmarks")) landmarks ?? (landmarks = parseNav2($nav, true));
        else others.push({
          label: getElementText($nav.firstElementChild),
          type,
          list: parseNav2($nav)
        });
      }
      return { toc, pageList, landmarks, others };
    };
    parseNCX = (doc, resolve = (f3) => f3) => {
      const { $: $2, $$ } = childGetter(doc, NS.NCX);
      const resolveHref = (href) => href ? decodeURI(resolve(href)) : null;
      const parseItem = (el) => {
        const $label = $2(el, "navLabel");
        const $content = $2(el, "content");
        const label = getElementText($label);
        const href = resolveHref($content.getAttribute("src"));
        if (el.localName === "navPoint") {
          const els = $$(el, "navPoint");
          return { label, href, subitems: els.length ? els.map(parseItem) : null };
        }
        return { label, href };
      };
      const parseList = (el, itemName) => $$(el, itemName).map(parseItem);
      const getSingle = (container, itemName) => {
        const $container = $2(doc.documentElement, container);
        return $container ? parseList($container, itemName) : null;
      };
      return {
        toc: getSingle("navMap", "navPoint"),
        pageList: getSingle("pageList", "pageTarget"),
        others: $$(doc.documentElement, "navList").map((el) => ({
          label: getElementText($2(el, "navLabel")),
          list: parseList(el, "navTarget")
        }))
      };
    };
    parseClock = (str) => {
      if (!str) return;
      const parts = str.split(":").map((x4) => parseFloat(x4));
      if (parts.length === 3) {
        const [h3, m3, s3] = parts;
        return h3 * 60 * 60 + m3 * 60 + s3;
      }
      if (parts.length === 2) {
        const [m3, s3] = parts;
        return m3 * 60 + s3;
      }
      const [x3, unit] = str.split(/(?=[^\d.])/);
      const n3 = parseFloat(x3);
      const f3 = unit === "h" ? 60 * 60 : unit === "min" ? 60 : unit === "ms" ? 1e-3 : 1;
      return n3 * f3;
    };
    MediaOverlay = class extends EventTarget {
      constructor(book, loadXML) {
        super();
        __privateAdd(this, _MediaOverlay_instances);
        __privateAdd(this, _entries);
        __privateAdd(this, _lastMediaOverlayItem);
        __privateAdd(this, _sectionIndex);
        __privateAdd(this, _audioIndex);
        __privateAdd(this, _itemIndex);
        __privateAdd(this, _audio);
        __privateAdd(this, _volume, 1);
        __privateAdd(this, _rate, 1);
        __privateAdd(this, _state);
        this.book = book;
        this.loadXML = loadXML;
      }
      async start(sectionIndex, filter3 = () => true) {
        __privateGet(this, _audio)?.pause();
        const section = this.book.sections[sectionIndex];
        const href = section?.id;
        if (!href) return;
        const { mediaOverlay } = section;
        if (!mediaOverlay) return this.start(sectionIndex + 1);
        __privateSet(this, _sectionIndex, sectionIndex);
        await __privateMethod(this, _MediaOverlay_instances, loadSMIL_fn).call(this, mediaOverlay);
        for (let i3 = 0; i3 < __privateGet(this, _entries).length; i3++) {
          const { items } = __privateGet(this, _entries)[i3];
          for (let j2 = 0; j2 < items.length; j2++) {
            if (items[j2].text.split("#")[0] === href && filter3(items[j2], j2, items))
              return __privateMethod(this, _MediaOverlay_instances, play_fn).call(this, i3, j2).catch((e3) => __privateMethod(this, _MediaOverlay_instances, error_fn).call(this, e3));
          }
        }
      }
      pause() {
        __privateSet(this, _state, "paused");
        __privateGet(this, _audio)?.pause();
      }
      resume() {
        __privateSet(this, _state, "playing");
        __privateGet(this, _audio)?.play().catch((e3) => __privateMethod(this, _MediaOverlay_instances, error_fn).call(this, e3));
      }
      stop() {
        __privateSet(this, _state, "stopped");
        __privateMethod(this, _MediaOverlay_instances, stop_fn).call(this);
      }
      prev() {
        if (__privateGet(this, _itemIndex) > 0) __privateMethod(this, _MediaOverlay_instances, play_fn).call(this, __privateGet(this, _audioIndex), __privateGet(this, _itemIndex) - 1);
        else if (__privateGet(this, _audioIndex) > 0) __privateMethod(this, _MediaOverlay_instances, play_fn).call(this, __privateGet(this, _audioIndex) - 1, __privateGet(this, _entries)[__privateGet(this, _audioIndex) - 1].items.length - 1);
        else if (__privateGet(this, _sectionIndex) > 0)
          this.start(__privateGet(this, _sectionIndex) - 1, (_2, i3, items) => i3 === items.length - 1);
      }
      next() {
        __privateMethod(this, _MediaOverlay_instances, play_fn).call(this, __privateGet(this, _audioIndex), __privateGet(this, _itemIndex) + 1);
      }
      setVolume(volume) {
        __privateSet(this, _volume, volume);
        if (__privateGet(this, _audio)) __privateGet(this, _audio).volume = volume;
      }
      setRate(rate) {
        __privateSet(this, _rate, rate);
        if (__privateGet(this, _audio)) __privateGet(this, _audio).playbackRate = rate;
      }
    };
    _entries = new WeakMap();
    _lastMediaOverlayItem = new WeakMap();
    _sectionIndex = new WeakMap();
    _audioIndex = new WeakMap();
    _itemIndex = new WeakMap();
    _audio = new WeakMap();
    _volume = new WeakMap();
    _rate = new WeakMap();
    _state = new WeakMap();
    _MediaOverlay_instances = new WeakSet();
    loadSMIL_fn = async function(item) {
      if (__privateGet(this, _lastMediaOverlayItem) === item) return;
      const doc = await this.loadXML(item.href);
      const resolve = (href) => href ? resolveURL(href, item.href) : null;
      const { $: $2, $$$ } = childGetter(doc, NS.SMIL);
      __privateSet(this, _audioIndex, -1);
      __privateSet(this, _itemIndex, -1);
      __privateSet(this, _entries, $$$(doc, "par").reduce((arr, $par) => {
        const text = resolve($2($par, "text")?.getAttribute("src"));
        const $audio = $2($par, "audio");
        if (!text || !$audio) return arr;
        const src = resolve($audio.getAttribute("src"));
        const begin = parseClock($audio.getAttribute("clipBegin"));
        const end = parseClock($audio.getAttribute("clipEnd"));
        const last = arr.at(-1);
        if (last?.src === src) last.items.push({ text, begin, end });
        else arr.push({ src, items: [{ text, begin, end }] });
        return arr;
      }, []));
      __privateSet(this, _lastMediaOverlayItem, item);
    };
    activeAudio_get = function() {
      return __privateGet(this, _entries)[__privateGet(this, _audioIndex)];
    };
    activeItem_get = function() {
      return __privateGet(this, _MediaOverlay_instances, activeAudio_get)?.items?.[__privateGet(this, _itemIndex)];
    };
    error_fn = function(e3) {
      console.error(e3);
      this.dispatchEvent(new CustomEvent("error", { detail: e3 }));
    };
    highlight_fn = function() {
      this.dispatchEvent(new CustomEvent("highlight", { detail: __privateGet(this, _MediaOverlay_instances, activeItem_get) }));
    };
    unhighlight_fn = function() {
      this.dispatchEvent(new CustomEvent("unhighlight", { detail: __privateGet(this, _MediaOverlay_instances, activeItem_get) }));
    };
    play_fn = async function(audioIndex, itemIndex) {
      __privateMethod(this, _MediaOverlay_instances, stop_fn).call(this);
      __privateSet(this, _audioIndex, audioIndex);
      __privateSet(this, _itemIndex, itemIndex);
      const src = __privateGet(this, _MediaOverlay_instances, activeAudio_get)?.src;
      if (!src || !__privateGet(this, _MediaOverlay_instances, activeItem_get)) return this.start(__privateGet(this, _sectionIndex) + 1);
      const url = URL.createObjectURL(await this.book.loadBlob(src));
      const audio = new Audio(url);
      __privateSet(this, _audio, audio);
      audio.volume = __privateGet(this, _volume);
      audio.playbackRate = __privateGet(this, _rate);
      audio.addEventListener("timeupdate", () => {
        if (audio.paused) return;
        const t3 = audio.currentTime;
        const { items } = __privateGet(this, _MediaOverlay_instances, activeAudio_get);
        if (t3 > __privateGet(this, _MediaOverlay_instances, activeItem_get)?.end) {
          __privateMethod(this, _MediaOverlay_instances, unhighlight_fn).call(this);
          if (__privateGet(this, _itemIndex) === items.length - 1) {
            __privateMethod(this, _MediaOverlay_instances, play_fn).call(this, __privateGet(this, _audioIndex) + 1, 0).catch((e3) => __privateMethod(this, _MediaOverlay_instances, error_fn).call(this, e3));
            return;
          }
        }
        const oldIndex = __privateGet(this, _itemIndex);
        while (items[__privateGet(this, _itemIndex) + 1]?.begin <= t3) __privateWrapper(this, _itemIndex)._++;
        if (__privateGet(this, _itemIndex) !== oldIndex) __privateMethod(this, _MediaOverlay_instances, highlight_fn).call(this);
      });
      audio.addEventListener("error", () => __privateMethod(this, _MediaOverlay_instances, error_fn).call(this, new Error(`Failed to load ${src}`)));
      audio.addEventListener("playing", () => __privateMethod(this, _MediaOverlay_instances, highlight_fn).call(this));
      audio.addEventListener("ended", () => {
        __privateMethod(this, _MediaOverlay_instances, unhighlight_fn).call(this);
        URL.revokeObjectURL(url);
        __privateSet(this, _audio, null);
        __privateMethod(this, _MediaOverlay_instances, play_fn).call(this, audioIndex + 1, 0).catch((e3) => __privateMethod(this, _MediaOverlay_instances, error_fn).call(this, e3));
      });
      if (__privateGet(this, _state) === "paused") {
        __privateMethod(this, _MediaOverlay_instances, highlight_fn).call(this);
        audio.currentTime = __privateGet(this, _MediaOverlay_instances, activeItem_get).begin ?? 0;
      } else audio.addEventListener("canplaythrough", () => {
        audio.currentTime = __privateGet(this, _MediaOverlay_instances, activeItem_get).begin ?? 0;
        __privateSet(this, _state, "playing");
        audio.play().catch((e3) => __privateMethod(this, _MediaOverlay_instances, error_fn).call(this, e3));
      }, { once: true });
    };
    stop_fn = function() {
      if (__privateGet(this, _audio)) {
        __privateGet(this, _audio).pause();
        URL.revokeObjectURL(__privateGet(this, _audio).src);
        __privateSet(this, _audio, null);
        __privateMethod(this, _MediaOverlay_instances, unhighlight_fn).call(this);
      }
    };
    isUUID = /([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})/;
    getUUID = (opf) => {
      for (const el of opf.getElementsByTagNameNS(NS.DC, "identifier")) {
        const [id] = getElementText(el).split(":").slice(-1);
        if (isUUID.test(id)) return id;
      }
      return "";
    };
    getIdentifier = (opf) => getElementText(
      opf.getElementById(opf.documentElement.getAttribute("unique-identifier")) ?? opf.getElementsByTagNameNS(NS.DC, "identifier")[0]
    );
    deobfuscate = async (key, length, blob) => {
      const array = new Uint8Array(await blob.slice(0, length).arrayBuffer());
      length = Math.min(length, array.length);
      for (var i3 = 0; i3 < length; i3++) array[i3] = array[i3] ^ key[i3 % key.length];
      return new Blob([array, blob.slice(length)], { type: blob.type });
    };
    WebCryptoSHA1 = async (str) => {
      const data = new TextEncoder().encode(str);
      const buffer = await globalThis.crypto.subtle.digest("SHA-1", data);
      return new Uint8Array(buffer);
    };
    deobfuscators = (sha1 = WebCryptoSHA1) => ({
      "http://www.idpf.org/2008/embedding": {
        key: (opf) => sha1(getIdentifier(opf).replaceAll(/[\u0020\u0009\u000d\u000a]/g, "")),
        decode: (key, blob) => deobfuscate(key, 1040, blob)
      },
      "http://ns.adobe.com/pdf/enc#RC": {
        key: (opf) => {
          const uuid = getUUID(opf).replaceAll("-", "");
          return Uint8Array.from({ length: 16 }, (_2, i3) => parseInt(uuid.slice(i3 * 2, i3 * 2 + 2), 16));
        },
        decode: (key, blob) => deobfuscate(key, 1024, blob)
      }
    });
    Encryption = class {
      constructor(algorithms) {
        __privateAdd(this, _uris, /* @__PURE__ */ new Map());
        __privateAdd(this, _decoders, /* @__PURE__ */ new Map());
        __privateAdd(this, _algorithms);
        __privateSet(this, _algorithms, algorithms);
      }
      async init(encryption, opf) {
        if (!encryption) return;
        const data = Array.from(
          encryption.getElementsByTagNameNS(NS.ENC, "EncryptedData"),
          (el) => ({
            algorithm: el.getElementsByTagNameNS(NS.ENC, "EncryptionMethod")[0]?.getAttribute("Algorithm"),
            uri: el.getElementsByTagNameNS(NS.ENC, "CipherReference")[0]?.getAttribute("URI")
          })
        );
        for (const { algorithm, uri } of data) {
          if (!__privateGet(this, _decoders).has(algorithm)) {
            const algo = __privateGet(this, _algorithms)[algorithm];
            if (!algo) {
              console.warn("Unknown encryption algorithm");
              continue;
            }
            const key = await algo.key(opf);
            __privateGet(this, _decoders).set(algorithm, (blob) => algo.decode(key, blob));
          }
          __privateGet(this, _uris).set(uri, algorithm);
        }
      }
      getDecoder(uri) {
        return __privateGet(this, _decoders).get(__privateGet(this, _uris).get(uri)) ?? ((x3) => x3);
      }
    };
    _uris = new WeakMap();
    _decoders = new WeakMap();
    _algorithms = new WeakMap();
    Resources = class {
      constructor({ opf, resolveHref }) {
        this.opf = opf;
        const { $: $2, $$, $$$ } = childGetter(opf, NS.OPF);
        const $manifest = $2(opf.documentElement, "manifest");
        const $spine = $2(opf.documentElement, "spine");
        const $$itemref = $$($spine, "itemref");
        this.manifest = $$($manifest, "item").map(getAttributes("href", "id", "media-type", "properties", "media-overlay")).map((item) => {
          item.href = resolveHref(item.href);
          item.properties = item.properties?.split(/\s/);
          return item;
        });
        this.spine = $$itemref.map(getAttributes("idref", "id", "linear", "properties")).map((item) => (item.properties = item.properties?.split(/\s/), item));
        this.pageProgressionDirection = $spine.getAttribute("page-progression-direction");
        this.navPath = this.getItemByProperty("nav")?.href;
        this.ncxPath = (this.getItemByID($spine.getAttribute("toc")) ?? this.manifest.find((item) => item.mediaType === MIME.NCX))?.href;
        const $guide = $2(opf.documentElement, "guide");
        if ($guide) this.guide = $$($guide, "reference").map(getAttributes("type", "title", "href")).map(({ type, title, href }) => ({
          label: title,
          type: type.split(/\s/),
          href: resolveHref(href)
        }));
        this.cover = this.getItemByProperty("cover-image") ?? this.getItemByID($$$(opf, "meta").find(filterAttribute("name", "cover"))?.getAttribute("content")) ?? this.manifest.find((item) => item.href.includes("cover") && item.mediaType.startsWith("image")) ?? this.getItemByHref(this.guide?.find((ref) => ref.type.includes("cover"))?.href);
        this.cfis = fromElements($$itemref);
      }
      getItemByID(id) {
        return this.manifest.find((item) => item.id === id);
      }
      getItemByHref(href) {
        return this.manifest.find((item) => item.href === href);
      }
      getItemByProperty(prop) {
        return this.manifest.find((item) => item.properties?.includes(prop));
      }
      resolveCFI(cfi) {
        const parts = parse(cfi);
        const top = (parts.parent ?? parts).shift();
        let $itemref = toElement(this.opf, top);
        if ($itemref && $itemref.nodeName !== "idref") {
          top.at(-1).id = null;
          $itemref = toElement(this.opf, top);
        }
        const idref = $itemref?.getAttribute("idref");
        const index = this.spine.findIndex((item) => item.idref === idref);
        const anchor = (doc) => toRange(doc, parts);
        return { index, anchor };
      }
    };
    Loader = class {
      constructor({ loadText, loadBlob, resources }) {
        __privateAdd(this, _cache, /* @__PURE__ */ new Map());
        __privateAdd(this, _children, /* @__PURE__ */ new Map());
        __privateAdd(this, _refCount, /* @__PURE__ */ new Map());
        __publicField(this, "allowScript", false);
        __publicField(this, "eventTarget", new EventTarget());
        this.loadText = loadText;
        this.loadBlob = loadBlob;
        this.manifest = resources.manifest;
        this.assets = resources.manifest;
      }
      async createURL(href, data, type, parent) {
        if (!data) return "";
        const detail = { data, type };
        Object.defineProperty(detail, "name", { value: href });
        const event = new CustomEvent("data", { detail });
        this.eventTarget.dispatchEvent(event);
        const newData = await event.detail.data;
        const newType = await event.detail.type;
        const url = URL.createObjectURL(new Blob([newData], { type: newType }));
        __privateGet(this, _cache).set(href, url);
        __privateGet(this, _refCount).set(href, 1);
        if (parent) {
          const childList = __privateGet(this, _children).get(parent);
          if (childList) childList.push(href);
          else __privateGet(this, _children).set(parent, [href]);
        }
        return url;
      }
      ref(href, parent) {
        const childList = __privateGet(this, _children).get(parent);
        if (!childList?.includes(href)) {
          __privateGet(this, _refCount).set(href, __privateGet(this, _refCount).get(href) + 1);
          if (childList) childList.push(href);
          else __privateGet(this, _children).set(parent, [href]);
        }
        return __privateGet(this, _cache).get(href);
      }
      unref(href) {
        if (!__privateGet(this, _refCount).has(href)) return;
        const count = __privateGet(this, _refCount).get(href) - 1;
        if (count < 1) {
          URL.revokeObjectURL(__privateGet(this, _cache).get(href));
          __privateGet(this, _cache).delete(href);
          __privateGet(this, _refCount).delete(href);
          const childList = __privateGet(this, _children).get(href);
          if (childList) while (childList.length) this.unref(childList.pop());
          __privateGet(this, _children).delete(href);
        } else __privateGet(this, _refCount).set(href, count);
      }
      // load manifest item, recursively loading all resources as needed
      async loadItem(item, parents = []) {
        if (!item) return null;
        const { href, mediaType } = item;
        const isScript = MIME.JS.test(item.mediaType);
        if (isScript && !this.allowScript) return null;
        const parent = parents.at(-1);
        if (__privateGet(this, _cache).has(href)) return this.ref(href, parent);
        const shouldReplace = (isScript || [MIME.XHTML, MIME.HTML, MIME.CSS, MIME.SVG].includes(mediaType)) && parents.every((p3) => p3 !== href);
        if (shouldReplace) return this.loadReplaced(item, parents);
        const tryLoadBlob = Promise.resolve().then(() => this.loadBlob(href));
        return this.createURL(href, tryLoadBlob, mediaType, parent);
      }
      async loadHref(href, base, parents = []) {
        if (isExternal(href)) return href;
        const path = resolveURL(href, base);
        const item = this.manifest.find((item2) => item2.href === path);
        if (!item) return href;
        return this.loadItem(item, parents.concat(base));
      }
      async loadReplaced(item, parents = []) {
        const { href, mediaType } = item;
        const parent = parents.at(-1);
        let str = "";
        try {
          str = await this.loadText(href);
        } catch (e3) {
          return this.createURL(href, Promise.reject(e3), mediaType, parent);
        }
        if (!str) return null;
        if ([MIME.XHTML, MIME.HTML, MIME.SVG].includes(mediaType)) {
          let doc = new DOMParser().parseFromString(str, mediaType);
          if (mediaType === MIME.XHTML && (doc.querySelector("parsererror") || !doc.documentElement?.namespaceURI)) {
            console.warn(doc.querySelector("parsererror")?.innerText ?? "Invalid XHTML");
            item.mediaType = MIME.HTML;
            doc = new DOMParser().parseFromString(str, item.mediaType);
          }
          if ([MIME.XHTML, MIME.SVG].includes(item.mediaType)) {
            let child = doc.firstChild;
            while (child instanceof ProcessingInstruction) {
              if (child.data) {
                const replacedData = await replaceSeries(
                  child.data,
                  /(?:^|\s*)(href\s*=\s*['"])([^'"]*)(['"])/i,
                  (_2, p1, p22, p3) => this.loadHref(p22, href, parents).then((p23) => `${p1}${p23}${p3}`)
                );
                child.replaceWith(doc.createProcessingInstruction(
                  child.target,
                  replacedData
                ));
              }
              child = child.nextSibling;
            }
          }
          const replace = async (el, attr) => el.setAttribute(
            attr,
            await this.loadHref(el.getAttribute(attr), href, parents)
          );
          for (const el of doc.querySelectorAll("link[href]")) await replace(el, "href");
          for (const el of doc.querySelectorAll("[src]")) await replace(el, "src");
          for (const el of doc.querySelectorAll("[poster]")) await replace(el, "poster");
          for (const el of doc.querySelectorAll("object[data]")) await replace(el, "data");
          for (const el of doc.querySelectorAll("[*|href]:not([href])"))
            el.setAttributeNS(NS.XLINK, "href", await this.loadHref(
              el.getAttributeNS(NS.XLINK, "href"),
              href,
              parents
            ));
          for (const el of doc.querySelectorAll("style"))
            if (el.textContent) el.textContent = await this.replaceCSS(el.textContent, href, parents);
          for (const el of doc.querySelectorAll("[style]"))
            el.setAttribute(
              "style",
              await this.replaceCSS(el.getAttribute("style"), href, parents)
            );
          const result2 = new XMLSerializer().serializeToString(doc);
          return this.createURL(href, result2, item.mediaType, parent);
        }
        const result = mediaType === MIME.CSS ? await this.replaceCSS(str, href, parents) : await this.replaceString(str, href, parents);
        return this.createURL(href, result, mediaType, parent);
      }
      async replaceCSS(str, href, parents = []) {
        const replacedUrls = await replaceSeries(
          str,
          /url\(\s*["']?([^'"\n]*?)\s*["']?\s*\)/gi,
          (_2, url) => this.loadHref(url, href, parents).then((url2) => `url("${url2}")`)
        );
        return replaceSeries(
          replacedUrls,
          /@import\s*["']([^"'\n]*?)["']/gi,
          (_2, url) => this.loadHref(url, href, parents).then((url2) => `@import "${url2}"`)
        );
      }
      // find & replace all possible relative paths for all assets without parsing
      replaceString(str, href, parents = []) {
        const assetMap = /* @__PURE__ */ new Map();
        const urls = this.assets.map((asset) => {
          if (asset.href === href) return;
          const relative = pathRelative(pathDirname(href), asset.href);
          const relativeEnc = encodeURI(relative);
          const rootRelative = "/" + asset.href;
          const rootRelativeEnc = encodeURI(rootRelative);
          const set = /* @__PURE__ */ new Set([relative, relativeEnc, rootRelative, rootRelativeEnc]);
          for (const url of set) assetMap.set(url, asset);
          return Array.from(set);
        }).flat().filter((x3) => x3);
        if (!urls.length) return str;
        const regex = new RegExp(urls.map(regexEscape).join("|"), "g");
        return replaceSeries(str, regex, async (match) => this.loadItem(
          assetMap.get(match.replace(/^\//, "")),
          parents.concat(href)
        ));
      }
      unloadItem(item) {
        this.unref(item?.href);
      }
      destroy() {
        for (const url of __privateGet(this, _cache).values()) URL.revokeObjectURL(url);
      }
    };
    _cache = new WeakMap();
    _children = new WeakMap();
    _refCount = new WeakMap();
    getHTMLFragment = (doc, id) => doc.getElementById(id) ?? doc.querySelector(`[name="${CSS.escape(id)}"]`);
    getPageSpread = (properties) => {
      for (const p3 of properties) {
        if (p3 === "page-spread-left" || p3 === "rendition:page-spread-left")
          return "left";
        if (p3 === "page-spread-right" || p3 === "rendition:page-spread-right")
          return "right";
        if (p3 === "rendition:page-spread-center") return "center";
      }
    };
    getDisplayOptions = (doc) => {
      if (!doc) return null;
      return {
        fixedLayout: getElementText(doc.querySelector('option[name="fixed-layout"]')),
        openToSpread: getElementText(doc.querySelector('option[name="open-to-spread"]'))
      };
    };
    EPUB = class {
      constructor({ loadText, loadBlob, getSize, sha1 }) {
        __privateAdd(this, _EPUB_instances);
        __publicField(this, "parser", new DOMParser());
        __privateAdd(this, _loader);
        __privateAdd(this, _encryption);
        this.loadText = loadText;
        this.loadBlob = loadBlob;
        this.getSize = getSize;
        __privateSet(this, _encryption, new Encryption(deobfuscators(sha1)));
      }
      async init() {
        var _a, _b;
        const $container = await __privateMethod(this, _EPUB_instances, loadXML_fn).call(this, "META-INF/container.xml");
        if (!$container) throw new Error("Failed to load container file");
        const opfs = Array.from(
          $container.getElementsByTagNameNS(NS.CONTAINER, "rootfile"),
          getAttributes("full-path", "media-type")
        ).filter((file) => file.mediaType === "application/oebps-package+xml");
        if (!opfs.length) throw new Error("No package document defined in container");
        const opfPath = opfs[0].fullPath;
        const opf = await __privateMethod(this, _EPUB_instances, loadXML_fn).call(this, opfPath);
        if (!opf) throw new Error("Failed to load package document");
        const $encryption = await __privateMethod(this, _EPUB_instances, loadXML_fn).call(this, "META-INF/encryption.xml");
        await __privateGet(this, _encryption).init($encryption, opf);
        this.resources = new Resources({
          opf,
          resolveHref: (url) => resolveURL(url, opfPath)
        });
        __privateSet(this, _loader, new Loader({
          loadText: this.loadText,
          loadBlob: (uri) => Promise.resolve(this.loadBlob(uri)).then(__privateGet(this, _encryption).getDecoder(uri)),
          resources: this.resources
        }));
        this.transformTarget = __privateGet(this, _loader).eventTarget;
        this.sections = this.resources.spine.map((spineItem, index) => {
          const { idref, linear, properties = [] } = spineItem;
          const item = this.resources.getItemByID(idref);
          if (!item) {
            console.warn(`Could not find item with ID "${idref}" in manifest`);
            return null;
          }
          return {
            id: item.href,
            load: () => __privateGet(this, _loader).loadItem(item),
            unload: () => __privateGet(this, _loader).unloadItem(item),
            createDocument: () => this.loadDocument(item),
            size: this.getSize(item.href),
            cfi: this.resources.cfis[index],
            linear,
            pageSpread: getPageSpread(properties),
            resolveHref: (href) => resolveURL(href, item.href),
            mediaOverlay: item.mediaOverlay ? this.resources.getItemByID(item.mediaOverlay) : null
          };
        }).filter((s3) => s3);
        const { navPath, ncxPath } = this.resources;
        if (navPath) try {
          const resolve = (url) => resolveURL(url, navPath);
          const nav = parseNav(await __privateMethod(this, _EPUB_instances, loadXML_fn).call(this, navPath), resolve);
          this.toc = nav.toc;
          this.pageList = nav.pageList;
          this.landmarks = nav.landmarks;
        } catch (e3) {
          console.warn(e3);
        }
        if (!this.toc && ncxPath) try {
          const resolve = (url) => resolveURL(url, ncxPath);
          const ncx = parseNCX(await __privateMethod(this, _EPUB_instances, loadXML_fn).call(this, ncxPath), resolve);
          this.toc = ncx.toc;
          this.pageList = ncx.pageList;
        } catch (e3) {
          console.warn(e3);
        }
        this.landmarks ?? (this.landmarks = this.resources.guide);
        const { metadata, rendition, media } = getMetadata(opf);
        this.metadata = metadata;
        this.rendition = rendition;
        this.media = media;
        this.dir = this.resources.pageProgressionDirection;
        const displayOptions = getDisplayOptions(
          await __privateMethod(this, _EPUB_instances, loadXML_fn).call(this, "META-INF/com.apple.ibooks.display-options.xml") ?? await __privateMethod(this, _EPUB_instances, loadXML_fn).call(this, "META-INF/com.kobobooks.display-options.xml")
        );
        if (displayOptions) {
          if (displayOptions.fixedLayout === "true")
            (_a = this.rendition).layout ?? (_a.layout = "pre-paginated");
          if (displayOptions.openToSpread === "false") (_b = this.sections.find((section) => section.linear !== "no")).pageSpread ?? (_b.pageSpread = this.dir === "rtl" ? "left" : "right");
        }
        return this;
      }
      async loadDocument(item) {
        const str = await this.loadText(item.href);
        return this.parser.parseFromString(str, item.mediaType);
      }
      getMediaOverlay() {
        return new MediaOverlay(this, __privateMethod(this, _EPUB_instances, loadXML_fn).bind(this));
      }
      resolveCFI(cfi) {
        return this.resources.resolveCFI(cfi);
      }
      resolveHref(href) {
        const [path, hash] = href.split("#");
        const item = this.resources.getItemByHref(decodeURI(path));
        if (!item) return null;
        const index = this.resources.spine.findIndex(({ idref }) => idref === item.id);
        const anchor = hash ? (doc) => getHTMLFragment(doc, hash) : () => 0;
        return { index, anchor };
      }
      splitTOCHref(href) {
        return href?.split("#") ?? [];
      }
      getTOCFragment(doc, id) {
        return doc.getElementById(id) ?? doc.querySelector(`[name="${CSS.escape(id)}"]`);
      }
      isExternal(uri) {
        return isExternal(uri);
      }
      async getCover() {
        const cover = this.resources?.cover;
        return cover?.href ? new Blob([await this.loadBlob(cover.href)], { type: cover.mediaType }) : null;
      }
      async getCalibreBookmarks() {
        const txt = await this.loadText("META-INF/calibre_bookmarks.txt");
        const magic = "encoding=json+base64:";
        if (txt?.startsWith(magic)) {
          const json = atob(txt.slice(magic.length));
          return JSON.parse(json);
        }
      }
      destroy() {
        __privateGet(this, _loader)?.destroy();
      }
    };
    _loader = new WeakMap();
    _encryption = new WeakMap();
    _EPUB_instances = new WeakSet();
    loadXML_fn = async function(uri) {
      const str = await this.loadText(uri);
      if (!str) return null;
      const doc = this.parser.parseFromString(str, MIME.XML);
      if (doc.querySelector("parsererror"))
        throw new Error(`XML parsing error: ${uri}
${doc.querySelector("parsererror").innerText}`);
      return doc;
    };
  }
});

// node_modules/foliate-js/comic-book.js
var comic_book_exports = {};
__export(comic_book_exports, {
  makeComicBook: () => makeComicBook
});
var makeComicBook;
var init_comic_book = __esm({
  "node_modules/foliate-js/comic-book.js"() {
    makeComicBook = async ({ entries, loadBlob, getSize, getComment }, file) => {
      const cache = /* @__PURE__ */ new Map();
      const urls = /* @__PURE__ */ new Map();
      const load = async (name) => {
        if (cache.has(name)) return cache.get(name);
        const src = URL.createObjectURL(await loadBlob(name));
        const page = URL.createObjectURL(
          new Blob([`<body style="margin: 0"><img src="${src}">`], { type: "text/html" })
        );
        urls.set(name, [src, page]);
        cache.set(name, page);
        return page;
      };
      const unload = (name) => {
        urls.get(name)?.forEach?.((url) => URL.revokeObjectURL(url));
        urls.delete(name);
        cache.delete(name);
      };
      const exts = [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".svg", ".jxl", ".avif"];
      const files = entries.map((entry) => entry.filename).filter((name) => exts.some((ext) => name.endsWith(ext))).sort();
      if (!files.length) throw new Error("No supported image files in archive");
      const book = {};
      try {
        const jsonComment = JSON.parse(await getComment() || "");
        const info = jsonComment["ComicBookInfo/1.0"];
        if (info) {
          const year = info.publicationYear;
          const month = info.publicationMonth;
          const mm = month && month >= 1 && month <= 12 ? String(month).padStart(2, "0") : null;
          book.metadata = {
            title: info.title || file.name,
            publisher: info.publisher,
            language: info.language || info.lang,
            author: info.credits ? info.credits.map((c2) => `${c2.person} (${c2.role})`).join(", ") : "",
            published: year && month ? `${year}-${mm}` : void 0
          };
        } else {
          book.metadata = { title: file.name };
        }
      } catch {
        book.metadata = { title: file.name };
      }
      book.getCover = () => loadBlob(files[0]);
      book.sections = files.map((name) => ({
        id: name,
        load: () => load(name),
        unload: () => unload(name),
        size: getSize(name)
      }));
      book.toc = files.map((name) => ({ label: name, href: name }));
      book.rendition = { layout: "pre-paginated" };
      book.resolveHref = (href) => ({ index: book.sections.findIndex((s3) => s3.id === href) });
      book.splitTOCHref = (href) => [href, null];
      book.getTOCFragment = (doc) => doc.documentElement;
      book.destroy = () => {
        for (const arr of urls.values())
          for (const url of arr) URL.revokeObjectURL(url);
      };
      return book;
    };
  }
});

// node_modules/foliate-js/fb2.js
var fb2_exports = {};
__export(fb2_exports, {
  makeFB2: () => makeFB2
});
var normalizeWhitespace2, getElementText2, NS2, MIME2, STYLE, TABLE, POEM, SECTION, BODY, FB2Converter, parseXML, style, template, dataID, makeFB2;
var init_fb2 = __esm({
  "node_modules/foliate-js/fb2.js"() {
    normalizeWhitespace2 = (str) => str ? str.replace(/[\t\n\f\r ]+/g, " ").replace(/^[\t\n\f\r ]+/, "").replace(/[\t\n\f\r ]+$/, "") : "";
    getElementText2 = (el) => normalizeWhitespace2(el?.textContent);
    NS2 = {
      XLINK: "http://www.w3.org/1999/xlink",
      EPUB: "http://www.idpf.org/2007/ops"
    };
    MIME2 = {
      XML: "application/xml",
      XHTML: "application/xhtml+xml"
    };
    STYLE = {
      "strong": ["strong", "self"],
      "emphasis": ["em", "self"],
      "style": ["span", "self"],
      "a": "anchor",
      "strikethrough": ["s", "self"],
      "sub": ["sub", "self"],
      "sup": ["sup", "self"],
      "code": ["code", "self"],
      "image": "image"
    };
    TABLE = {
      "tr": ["tr", {
        "th": ["th", STYLE, ["colspan", "rowspan", "align", "valign"]],
        "td": ["td", STYLE, ["colspan", "rowspan", "align", "valign"]]
      }, ["align"]]
    };
    POEM = {
      "epigraph": ["blockquote"],
      "subtitle": ["h2", STYLE],
      "text-author": ["p", STYLE],
      "date": ["p", STYLE],
      "stanza": "stanza"
    };
    SECTION = {
      "title": ["header", {
        "p": ["h1", STYLE],
        "empty-line": ["br"]
      }],
      "epigraph": ["blockquote", "self"],
      "image": "image",
      "annotation": ["aside"],
      "section": ["section", "self"],
      "p": ["p", STYLE],
      "poem": ["blockquote", POEM],
      "subtitle": ["h2", STYLE],
      "cite": ["blockquote", "self"],
      "empty-line": ["br"],
      "table": ["table", TABLE],
      "text-author": ["p", STYLE]
    };
    POEM["epigraph"].push(SECTION);
    BODY = {
      "image": "image",
      "title": ["section", {
        "p": ["h1", STYLE],
        "empty-line": ["br"]
      }],
      "epigraph": ["section", SECTION],
      "section": ["section", SECTION]
    };
    FB2Converter = class {
      constructor(fb2) {
        this.fb2 = fb2;
        this.doc = document.implementation.createDocument(NS2.XHTML, "html");
        this.bins = new Map(Array.from(
          this.fb2.getElementsByTagName("binary"),
          (el) => [el.id, el]
        ));
      }
      getImageSrc(el) {
        const href = el.getAttributeNS(NS2.XLINK, "href");
        if (!href) return "data:,";
        const [, id] = href.split("#");
        if (!id) return href;
        const bin = this.bins.get(id);
        return bin ? `data:${bin.getAttribute("content-type")};base64,${bin.textContent}` : href;
      }
      image(node) {
        const el = this.doc.createElement("img");
        el.alt = node.getAttribute("alt");
        el.title = node.getAttribute("title");
        el.setAttribute("src", this.getImageSrc(node));
        return el;
      }
      anchor(node) {
        const el = this.convert(node, { "a": ["a", STYLE] });
        el.setAttribute("href", node.getAttributeNS(NS2.XLINK, "href"));
        if (node.getAttribute("type") === "note")
          el.setAttributeNS(NS2.EPUB, "epub:type", "noteref");
        return el;
      }
      stanza(node) {
        const el = this.convert(node, {
          "stanza": ["p", {
            "title": ["header", {
              "p": ["strong", STYLE],
              "empty-line": ["br"]
            }],
            "subtitle": ["p", STYLE]
          }]
        });
        for (const child of node.children) if (child.nodeName === "v") {
          el.append(this.doc.createTextNode(child.textContent));
          el.append(this.doc.createElement("br"));
        }
        return el;
      }
      convert(node, def) {
        if (node.nodeType === 3) return this.doc.createTextNode(node.textContent);
        if (node.nodeType === 4) return this.doc.createCDATASection(node.textContent);
        if (node.nodeType === 8) return this.doc.createComment(node.textContent);
        const d2 = def?.[node.nodeName];
        if (!d2) return null;
        if (typeof d2 === "string") return this[d2](node);
        const [name, opts, attrs] = d2;
        const el = this.doc.createElement(name);
        if (node.id) el.id = node.id;
        el.classList.add(node.nodeName);
        if (Array.isArray(attrs)) for (const attr of attrs) {
          const value = node.getAttribute(attr);
          if (value) el.setAttribute(attr, value);
        }
        const childDef = opts === "self" ? def : opts;
        let child = node.firstChild;
        while (child) {
          const childEl = this.convert(child, childDef);
          if (childEl) el.append(childEl);
          child = child.nextSibling;
        }
        return el;
      }
    };
    parseXML = async (blob) => {
      const buffer = await blob.arrayBuffer();
      const str = new TextDecoder("utf-8").decode(buffer);
      const parser2 = new DOMParser();
      const doc = parser2.parseFromString(str, MIME2.XML);
      const encoding = doc.xmlEncoding || str.match(/^<\?xml\s+version\s*=\s*["']1.\d+"\s+encoding\s*=\s*["']([A-Za-z0-9._-]*)["']/)?.[1];
      if (encoding && encoding.toLowerCase() !== "utf-8") {
        const str2 = new TextDecoder(encoding).decode(buffer);
        return parser2.parseFromString(str2, MIME2.XML);
      }
      return doc;
    };
    style = URL.createObjectURL(new Blob([`
@namespace epub "http://www.idpf.org/2007/ops";
body > img, section > img {
    display: block;
    margin: auto;
}
.title h1 {
    text-align: center;
}
body > section > .title, body.notesBodyType > .title {
    margin: 3em 0;
}
body.notesBodyType > section .title h1 {
    text-align: start;
}
body.notesBodyType > section .title {
    margin: 1em 0;
}
p {
    text-indent: 1em;
    margin: 0;
}
:not(p) + p, p:first-child {
    text-indent: 0;
}
.poem p {
    text-indent: 0;
    margin: 1em 0;
}
.text-author, .date {
    text-align: end;
}
.text-author:before {
    content: "\u2014";
}
table {
    border-collapse: collapse;
}
td, th {
    padding: .25em;
}
a[epub|type~="noteref"] {
    font-size: .75em;
    vertical-align: super;
}
body:not(.notesBodyType) > .title, body:not(.notesBodyType) > .epigraph {
    margin: 3em 0;
}
`], { type: "text/css" }));
    template = (html) => `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
    <head><link href="${style}" rel="stylesheet" type="text/css"/></head>
    <body>${html}</body>
</html>`;
    dataID = "data-foliate-id";
    makeFB2 = async (blob) => {
      const book = {};
      const doc = await parseXML(blob);
      const converter = new FB2Converter(doc);
      const $2 = (x3) => doc.querySelector(x3);
      const $$ = (x3) => [...doc.querySelectorAll(x3)];
      const getPerson = (el) => {
        const nick = getElementText2(el.querySelector("nickname"));
        if (nick) return nick;
        const first = getElementText2(el.querySelector("first-name"));
        const middle = getElementText2(el.querySelector("middle-name"));
        const last = getElementText2(el.querySelector("last-name"));
        const name = [first, middle, last].filter((x3) => x3).join(" ");
        const sortAs = last ? [last, [first, middle].filter((x3) => x3).join(" ")].join(", ") : null;
        return { name, sortAs };
      };
      const getDate = (el) => el?.getAttribute("value") ?? getElementText2(el);
      const annotation = $2("title-info annotation");
      book.metadata = {
        title: getElementText2($2("title-info book-title")),
        identifier: getElementText2($2("document-info id")),
        language: getElementText2($2("title-info lang")),
        author: $$("title-info author").map(getPerson),
        translator: $$("title-info translator").map(getPerson),
        contributor: $$("document-info author").map(getPerson).concat($$("document-info program-used").map(getElementText2)).map((x3) => Object.assign(
          typeof x3 === "string" ? { name: x3 } : x3,
          { role: "bkp" }
        )),
        publisher: getElementText2($2("publish-info publisher")),
        published: getDate($2("title-info date")),
        modified: getDate($2("document-info date")),
        description: annotation ? converter.convert(
          annotation,
          { annotation: ["div", SECTION] }
        ).innerHTML : null,
        subject: $$("title-info genre").map(getElementText2)
      };
      if ($2("coverpage image")) {
        const src = converter.getImageSrc($2("coverpage image"));
        book.getCover = () => fetch(src).then((res) => res.blob());
      } else book.getCover = () => null;
      const bodyData = Array.from(doc.querySelectorAll("body"), (body) => {
        const converted = converter.convert(body, { body: ["body", BODY] });
        return [Array.from(converted.children, (el) => {
          const ids = [el, ...el.querySelectorAll("[id]")].map((el2) => el2.id);
          return { el, ids };
        }), converted];
      });
      const urls = [];
      const sectionData = bodyData[0][0].map(({ el, ids }) => {
        const titles = Array.from(
          el.querySelectorAll(":scope > section > .title"),
          (el2, index) => {
            el2.setAttribute(dataID, index);
            return { title: getElementText2(el2), index };
          }
        );
        return { ids, titles, el };
      }).concat(bodyData.slice(1).map(([sections, body]) => {
        const ids = sections.map((s3) => s3.ids).flat();
        body.classList.add("notesBodyType");
        return { ids, el: body, linear: "no" };
      })).map(({ ids, titles, el, linear }) => {
        const str = template(el.outerHTML);
        const blob2 = new Blob([str], { type: MIME2.XHTML });
        const url = URL.createObjectURL(blob2);
        urls.push(url);
        const title = normalizeWhitespace2(
          el.querySelector(".title, .subtitle, p")?.textContent ?? (el.classList.contains("title") ? el.textContent : "")
        );
        return {
          ids,
          title,
          titles,
          load: () => url,
          createDocument: () => new DOMParser().parseFromString(str, MIME2.XHTML),
          // doo't count image data as it'd skew the size too much
          size: blob2.size - Array.from(
            el.querySelectorAll("[src]"),
            (el2) => el2.getAttribute("src")?.length ?? 0
          ).reduce((a3, b3) => a3 + b3, 0),
          linear
        };
      });
      const idMap = /* @__PURE__ */ new Map();
      book.sections = sectionData.map((section, index) => {
        const { ids, load, createDocument, size, linear } = section;
        for (const id of ids) if (id) idMap.set(id, index);
        return { id: index, load, createDocument, size, linear };
      });
      book.toc = sectionData.map(({ title, titles }, index) => {
        const id = index.toString();
        return {
          label: title,
          href: id,
          subitems: titles?.length ? titles.map(({ title: title2, index: index2 }) => ({
            label: title2,
            href: `${id}#${index2}`
          })) : null
        };
      }).filter((item) => item);
      book.resolveHref = (href) => {
        const [a3, b3] = href.split("#");
        return a3 ? { index: Number(a3), anchor: (doc2) => doc2.querySelector(`[${dataID}="${b3}"]`) } : { index: idMap.get(b3), anchor: (doc2) => doc2.getElementById(b3) };
      };
      book.splitTOCHref = (href) => href?.split("#")?.map((x3) => Number(x3)) ?? [];
      book.getTOCFragment = (doc2, id) => doc2.querySelector(`[${dataID}="${id}"]`);
      book.destroy = () => {
        for (const url of urls) URL.revokeObjectURL(url);
      };
      return book;
    };
  }
});

// node_modules/foliate-js/mobi.js
var mobi_exports = {};
__export(mobi_exports, {
  MOBI: () => MOBI,
  isMOBI: () => isMOBI
});
var unescapeHTML, MIME3, PDB_HEADER, PALMDOC_HEADER, MOBI_HEADER, KF8_HEADER, EXTH_HEADER, INDX_HEADER, TAGX_HEADER, HUFF_HEADER, CDIC_HEADER, FDST_HEADER, FONT_HEADER, MOBI_ENCODING, EXTH_RECORD_TYPE, MOBI_LANG, concatTypedArray, concatTypedArray3, decoder, getString, getUint, getStruct, getDecoder, getVarLen, getVarLenFromEnd, countBitsSet, countUnsetEnd, decompressPalmDOC, read32Bits, huffcdic, getIndexData, getNCX, getEXTH, getFont, isMOBI, _file, _offsets, PDB, _start, _resourceStart, _decoder, _encoder, _decompress, _removeTrailingEntries, _MOBI_instances, getHeaders_fn, setup_fn, MOBI, mbpPagebreakRegex, fileposRegex, getIndent, _resourceCache, _textCache, _cache2, _sections, _fileposList, _type, MOBI6, kindleResourceRegex, kindlePosRegex, parseResourceURI, parsePosURI, makePosURI, getFragmentSelector, replaceSeries2, getPageSpread2, _cache3, _fragmentOffsets, _fragmentSelectors, _tables, _sections2, _fullRawLength, _rawHead, _rawTail, _lastLoadedHead, _lastLoadedTail, _type2, _inlineMap, _KF8_instances, setFragmentSelector_fn, KF8;
var init_mobi = __esm({
  "node_modules/foliate-js/mobi.js"() {
    unescapeHTML = (str) => {
      if (!str) return "";
      const textarea = document.createElement("textarea");
      textarea.innerHTML = str;
      return textarea.value;
    };
    MIME3 = {
      XML: "application/xml",
      XHTML: "application/xhtml+xml",
      HTML: "text/html",
      CSS: "text/css",
      SVG: "image/svg+xml"
    };
    PDB_HEADER = {
      name: [0, 32, "string"],
      type: [60, 4, "string"],
      creator: [64, 4, "string"],
      numRecords: [76, 2, "uint"]
    };
    PALMDOC_HEADER = {
      compression: [0, 2, "uint"],
      numTextRecords: [8, 2, "uint"],
      recordSize: [10, 2, "uint"],
      encryption: [12, 2, "uint"]
    };
    MOBI_HEADER = {
      magic: [16, 4, "string"],
      length: [20, 4, "uint"],
      type: [24, 4, "uint"],
      encoding: [28, 4, "uint"],
      uid: [32, 4, "uint"],
      version: [36, 4, "uint"],
      titleOffset: [84, 4, "uint"],
      titleLength: [88, 4, "uint"],
      localeRegion: [94, 1, "uint"],
      localeLanguage: [95, 1, "uint"],
      resourceStart: [108, 4, "uint"],
      huffcdic: [112, 4, "uint"],
      numHuffcdic: [116, 4, "uint"],
      exthFlag: [128, 4, "uint"],
      trailingFlags: [240, 4, "uint"],
      indx: [244, 4, "uint"]
    };
    KF8_HEADER = {
      resourceStart: [108, 4, "uint"],
      fdst: [192, 4, "uint"],
      numFdst: [196, 4, "uint"],
      frag: [248, 4, "uint"],
      skel: [252, 4, "uint"],
      guide: [260, 4, "uint"]
    };
    EXTH_HEADER = {
      magic: [0, 4, "string"],
      length: [4, 4, "uint"],
      count: [8, 4, "uint"]
    };
    INDX_HEADER = {
      magic: [0, 4, "string"],
      length: [4, 4, "uint"],
      type: [8, 4, "uint"],
      idxt: [20, 4, "uint"],
      numRecords: [24, 4, "uint"],
      encoding: [28, 4, "uint"],
      language: [32, 4, "uint"],
      total: [36, 4, "uint"],
      ordt: [40, 4, "uint"],
      ligt: [44, 4, "uint"],
      numLigt: [48, 4, "uint"],
      numCncx: [52, 4, "uint"]
    };
    TAGX_HEADER = {
      magic: [0, 4, "string"],
      length: [4, 4, "uint"],
      numControlBytes: [8, 4, "uint"]
    };
    HUFF_HEADER = {
      magic: [0, 4, "string"],
      offset1: [8, 4, "uint"],
      offset2: [12, 4, "uint"]
    };
    CDIC_HEADER = {
      magic: [0, 4, "string"],
      length: [4, 4, "uint"],
      numEntries: [8, 4, "uint"],
      codeLength: [12, 4, "uint"]
    };
    FDST_HEADER = {
      magic: [0, 4, "string"],
      numEntries: [8, 4, "uint"]
    };
    FONT_HEADER = {
      flags: [8, 4, "uint"],
      dataStart: [12, 4, "uint"],
      keyLength: [16, 4, "uint"],
      keyStart: [20, 4, "uint"]
    };
    MOBI_ENCODING = {
      1252: "windows-1252",
      65001: "utf-8"
    };
    EXTH_RECORD_TYPE = {
      100: ["creator", "string", true],
      101: ["publisher"],
      103: ["description"],
      104: ["isbn"],
      105: ["subject", "string", true],
      106: ["date"],
      108: ["contributor", "string", true],
      109: ["rights"],
      110: ["subjectCode", "string", true],
      112: ["source", "string", true],
      113: ["asin"],
      121: ["boundary", "uint"],
      122: ["fixedLayout"],
      125: ["numResources", "uint"],
      126: ["originalResolution"],
      127: ["zeroGutter"],
      128: ["zeroMargin"],
      129: ["coverURI"],
      132: ["regionMagnification"],
      201: ["coverOffset", "uint"],
      202: ["thumbnailOffset", "uint"],
      503: ["title"],
      524: ["language", "string", true],
      527: ["pageProgressionDirection"]
    };
    MOBI_LANG = {
      1: [
        "ar",
        "ar-SA",
        "ar-IQ",
        "ar-EG",
        "ar-LY",
        "ar-DZ",
        "ar-MA",
        "ar-TN",
        "ar-OM",
        "ar-YE",
        "ar-SY",
        "ar-JO",
        "ar-LB",
        "ar-KW",
        "ar-AE",
        "ar-BH",
        "ar-QA"
      ],
      2: ["bg"],
      3: ["ca"],
      4: ["zh", "zh-TW", "zh-CN", "zh-HK", "zh-SG"],
      5: ["cs"],
      6: ["da"],
      7: ["de", "de-DE", "de-CH", "de-AT", "de-LU", "de-LI"],
      8: ["el"],
      9: [
        "en",
        "en-US",
        "en-GB",
        "en-AU",
        "en-CA",
        "en-NZ",
        "en-IE",
        "en-ZA",
        "en-JM",
        null,
        "en-BZ",
        "en-TT",
        "en-ZW",
        "en-PH"
      ],
      10: [
        "es",
        "es-ES",
        "es-MX",
        null,
        "es-GT",
        "es-CR",
        "es-PA",
        "es-DO",
        "es-VE",
        "es-CO",
        "es-PE",
        "es-AR",
        "es-EC",
        "es-CL",
        "es-UY",
        "es-PY",
        "es-BO",
        "es-SV",
        "es-HN",
        "es-NI",
        "es-PR"
      ],
      11: ["fi"],
      12: ["fr", "fr-FR", "fr-BE", "fr-CA", "fr-CH", "fr-LU", "fr-MC"],
      13: ["he"],
      14: ["hu"],
      15: ["is"],
      16: ["it", "it-IT", "it-CH"],
      17: ["ja"],
      18: ["ko"],
      19: ["nl", "nl-NL", "nl-BE"],
      20: ["no", "nb", "nn"],
      21: ["pl"],
      22: ["pt", "pt-BR", "pt-PT"],
      23: ["rm"],
      24: ["ro"],
      25: ["ru"],
      26: ["hr", null, "sr"],
      27: ["sk"],
      28: ["sq"],
      29: ["sv", "sv-SE", "sv-FI"],
      30: ["th"],
      31: ["tr"],
      32: ["ur"],
      33: ["id"],
      34: ["uk"],
      35: ["be"],
      36: ["sl"],
      37: ["et"],
      38: ["lv"],
      39: ["lt"],
      41: ["fa"],
      42: ["vi"],
      43: ["hy"],
      44: ["az"],
      45: ["eu"],
      46: ["hsb"],
      47: ["mk"],
      48: ["st"],
      49: ["ts"],
      50: ["tn"],
      52: ["xh"],
      53: ["zu"],
      54: ["af"],
      55: ["ka"],
      56: ["fo"],
      57: ["hi"],
      58: ["mt"],
      59: ["se"],
      62: ["ms"],
      63: ["kk"],
      65: ["sw"],
      67: ["uz", null, "uz-UZ"],
      68: ["tt"],
      69: ["bn"],
      70: ["pa"],
      71: ["gu"],
      72: ["or"],
      73: ["ta"],
      74: ["te"],
      75: ["kn"],
      76: ["ml"],
      77: ["as"],
      78: ["mr"],
      79: ["sa"],
      82: ["cy", "cy-GB"],
      83: ["gl", "gl-ES"],
      87: ["kok"],
      97: ["ne"],
      98: ["fy"]
    };
    concatTypedArray = (a3, b3) => {
      const result = new a3.constructor(a3.length + b3.length);
      result.set(a3);
      result.set(b3, a3.length);
      return result;
    };
    concatTypedArray3 = (a3, b3, c2) => {
      const result = new a3.constructor(a3.length + b3.length + c2.length);
      result.set(a3);
      result.set(b3, a3.length);
      result.set(c2, a3.length + b3.length);
      return result;
    };
    decoder = new TextDecoder();
    getString = (buffer) => decoder.decode(buffer);
    getUint = (buffer) => {
      if (!buffer) return;
      const l3 = buffer.byteLength;
      const func = l3 === 4 ? "getUint32" : l3 === 2 ? "getUint16" : "getUint8";
      return new DataView(buffer)[func](0);
    };
    getStruct = (def, buffer) => Object.fromEntries(Array.from(Object.entries(def)).map(([key, [start, len, type]]) => [
      key,
      (type === "string" ? getString : getUint)(buffer.slice(start, start + len))
    ]));
    getDecoder = (x3) => new TextDecoder(MOBI_ENCODING[x3]);
    getVarLen = (byteArray, i3 = 0) => {
      let value = 0, length = 0;
      for (const byte of byteArray.subarray(i3, i3 + 4)) {
        value = value << 7 | (byte & 127) >>> 0;
        length++;
        if (byte & 128) break;
      }
      return { value, length };
    };
    getVarLenFromEnd = (byteArray) => {
      let value = 0;
      for (const byte of byteArray.subarray(-4)) {
        if (byte & 128) value = 0;
        value = value << 7 | byte & 127;
      }
      return value;
    };
    countBitsSet = (x3) => {
      let count = 0;
      for (; x3 > 0; x3 = x3 >> 1) if ((x3 & 1) === 1) count++;
      return count;
    };
    countUnsetEnd = (x3) => {
      let count = 0;
      while ((x3 & 1) === 0) x3 = x3 >> 1, count++;
      return count;
    };
    decompressPalmDOC = (array) => {
      let output = [];
      for (let i3 = 0; i3 < array.length; i3++) {
        const byte = array[i3];
        if (byte === 0) output.push(0);
        else if (byte <= 8)
          for (const x3 of array.subarray(i3 + 1, (i3 += byte) + 1))
            output.push(x3);
        else if (byte <= 127) output.push(byte);
        else if (byte <= 191) {
          const bytes = byte << 8 | array[i3++ + 1];
          const distance = (bytes & 16383) >>> 3;
          const length = (bytes & 7) + 3;
          for (let j2 = 0; j2 < length; j2++)
            output.push(output[output.length - distance]);
        } else output.push(32, byte ^ 128);
      }
      return Uint8Array.from(output);
    };
    read32Bits = (byteArray, from) => {
      const startByte = from >> 3;
      const end = from + 32;
      const endByte = end >> 3;
      let bits = 0n;
      for (let i3 = startByte; i3 <= endByte; i3++)
        bits = bits << 8n | BigInt(byteArray[i3] ?? 0);
      return bits >> 8n - BigInt(end & 7) & 0xffffffffn;
    };
    huffcdic = async (mobi, loadRecord) => {
      const huffRecord = await loadRecord(mobi.huffcdic);
      const { magic, offset1, offset2 } = getStruct(HUFF_HEADER, huffRecord);
      if (magic !== "HUFF") throw new Error("Invalid HUFF record");
      const table1 = Array.from({ length: 256 }, (_2, i3) => offset1 + i3 * 4).map((offset) => getUint(huffRecord.slice(offset, offset + 4))).map((x3) => [x3 & 128, x3 & 31, x3 >>> 8]);
      const table2 = [null].concat(Array.from({ length: 32 }, (_2, i3) => offset2 + i3 * 8).map((offset) => [
        getUint(huffRecord.slice(offset, offset + 4)),
        getUint(huffRecord.slice(offset + 4, offset + 8))
      ]));
      const dictionary = [];
      for (let i3 = 1; i3 < mobi.numHuffcdic; i3++) {
        const record = await loadRecord(mobi.huffcdic + i3);
        const cdic = getStruct(CDIC_HEADER, record);
        if (cdic.magic !== "CDIC") throw new Error("Invalid CDIC record");
        const n3 = Math.min(1 << cdic.codeLength, cdic.numEntries - dictionary.length);
        const buffer = record.slice(cdic.length);
        for (let i4 = 0; i4 < n3; i4++) {
          const offset = getUint(buffer.slice(i4 * 2, i4 * 2 + 2));
          const x3 = getUint(buffer.slice(offset, offset + 2));
          const length = x3 & 32767;
          const decompressed = x3 & 32768;
          const value = new Uint8Array(
            buffer.slice(offset + 2, offset + 2 + length)
          );
          dictionary.push([value, decompressed]);
        }
      }
      const decompress = (byteArray) => {
        let output = new Uint8Array();
        const bitLength = byteArray.byteLength * 8;
        for (let i3 = 0; i3 < bitLength; ) {
          const bits = Number(read32Bits(byteArray, i3));
          let [found, codeLength, value] = table1[bits >>> 24];
          if (!found) {
            while (bits >>> 32 - codeLength < table2[codeLength][0])
              codeLength += 1;
            value = table2[codeLength][1];
          }
          if ((i3 += codeLength) > bitLength) break;
          const code = value - (bits >>> 32 - codeLength);
          let [result, decompressed] = dictionary[code];
          if (!decompressed) {
            result = decompress(result);
            dictionary[code] = [result, true];
          }
          output = concatTypedArray(output, result);
        }
        return output;
      };
      return decompress;
    };
    getIndexData = async (indxIndex, loadRecord) => {
      const indxRecord = await loadRecord(indxIndex);
      const indx = getStruct(INDX_HEADER, indxRecord);
      if (indx.magic !== "INDX") throw new Error("Invalid INDX record");
      const decoder2 = getDecoder(indx.encoding);
      const tagxBuffer = indxRecord.slice(indx.length);
      const tagx = getStruct(TAGX_HEADER, tagxBuffer);
      if (tagx.magic !== "TAGX") throw new Error("Invalid TAGX section");
      const numTags = (tagx.length - 12) / 4;
      const tagTable = Array.from({ length: numTags }, (_2, i3) => new Uint8Array(tagxBuffer.slice(12 + i3 * 4, 12 + i3 * 4 + 4)));
      const cncx = {};
      let cncxRecordOffset = 0;
      for (let i3 = 0; i3 < indx.numCncx; i3++) {
        const record = await loadRecord(indxIndex + indx.numRecords + i3 + 1);
        const array = new Uint8Array(record);
        for (let pos = 0; pos < array.byteLength; ) {
          const index = pos;
          const { value, length } = getVarLen(array, pos);
          pos += length;
          const result = record.slice(pos, pos + value);
          pos += value;
          cncx[cncxRecordOffset + index] = decoder2.decode(result);
        }
        cncxRecordOffset += 65536;
      }
      const table = [];
      for (let i3 = 0; i3 < indx.numRecords; i3++) {
        const record = await loadRecord(indxIndex + 1 + i3);
        const array = new Uint8Array(record);
        const indx2 = getStruct(INDX_HEADER, record);
        if (indx2.magic !== "INDX") throw new Error("Invalid INDX record");
        for (let j2 = 0; j2 < indx2.numRecords; j2++) {
          const offsetOffset = indx2.idxt + 4 + 2 * j2;
          const offset = getUint(record.slice(offsetOffset, offsetOffset + 2));
          const length = getUint(record.slice(offset, offset + 1));
          const name = getString(record.slice(offset + 1, offset + 1 + length));
          const tags = [];
          const startPos = offset + 1 + length;
          let controlByteIndex = 0;
          let pos = startPos + tagx.numControlBytes;
          for (const [tag, numValues, mask, end] of tagTable) {
            if (end & 1) {
              controlByteIndex++;
              continue;
            }
            const offset2 = startPos + controlByteIndex;
            const value = getUint(record.slice(offset2, offset2 + 1)) & mask;
            if (value === mask) {
              if (countBitsSet(mask) > 1) {
                const { value: value2, length: length2 } = getVarLen(array, pos);
                tags.push([tag, null, value2, numValues]);
                pos += length2;
              } else tags.push([tag, 1, null, numValues]);
            } else tags.push([tag, value >> countUnsetEnd(mask), null, numValues]);
          }
          const tagMap = {};
          for (const [tag, valueCount, valueBytes, numValues] of tags) {
            const values = [];
            if (valueCount != null) {
              for (let i4 = 0; i4 < valueCount * numValues; i4++) {
                const { value, length: length2 } = getVarLen(array, pos);
                values.push(value);
                pos += length2;
              }
            } else {
              let count = 0;
              while (count < valueBytes) {
                const { value, length: length2 } = getVarLen(array, pos);
                values.push(value);
                pos += length2;
                count += length2;
              }
            }
            tagMap[tag] = values;
          }
          table.push({ name, tagMap });
        }
      }
      return { table, cncx };
    };
    getNCX = async (indxIndex, loadRecord) => {
      const { table, cncx } = await getIndexData(indxIndex, loadRecord);
      const items = table.map(({ tagMap }, index) => ({
        index,
        offset: tagMap[1]?.[0],
        size: tagMap[2]?.[0],
        label: cncx[tagMap[3]] ?? "",
        headingLevel: tagMap[4]?.[0],
        pos: tagMap[6],
        parent: tagMap[21]?.[0],
        firstChild: tagMap[22]?.[0],
        lastChild: tagMap[23]?.[0]
      }));
      const getChildren = (item) => {
        if (item.firstChild == null) return item;
        item.children = items.filter((x3) => x3.parent === item.index).map(getChildren);
        return item;
      };
      return items.filter((item) => item.headingLevel === 0).map(getChildren);
    };
    getEXTH = (buf, encoding) => {
      const { magic, count } = getStruct(EXTH_HEADER, buf);
      if (magic !== "EXTH") throw new Error("Invalid EXTH header");
      const decoder2 = getDecoder(encoding);
      const results = {};
      let offset = 12;
      for (let i3 = 0; i3 < count; i3++) {
        const type = getUint(buf.slice(offset, offset + 4));
        const length = getUint(buf.slice(offset + 4, offset + 8));
        if (type in EXTH_RECORD_TYPE) {
          const [name, typ, many] = EXTH_RECORD_TYPE[type];
          const data = buf.slice(offset + 8, offset + length);
          const value = typ === "uint" ? getUint(data) : decoder2.decode(data);
          if (many) {
            results[name] ?? (results[name] = []);
            results[name].push(value);
          } else results[name] = value;
        }
        offset += length;
      }
      return results;
    };
    getFont = async (buf, unzlib) => {
      const { flags, dataStart, keyLength, keyStart } = getStruct(FONT_HEADER, buf);
      const array = new Uint8Array(buf.slice(dataStart));
      if (flags & 2) {
        const bytes = keyLength === 16 ? 1024 : 1040;
        const key = new Uint8Array(buf.slice(keyStart, keyStart + keyLength));
        const length = Math.min(bytes, array.length);
        for (var i3 = 0; i3 < length; i3++) array[i3] = array[i3] ^ key[i3 % key.length];
      }
      if (flags & 1) try {
        return await unzlib(array);
      } catch (e3) {
        console.warn(e3);
        console.warn("Failed to decompress font");
      }
      return array;
    };
    isMOBI = async (file) => {
      const magic = getString(await file.slice(60, 68).arrayBuffer());
      return magic === "BOOKMOBI";
    };
    PDB = class {
      constructor() {
        __privateAdd(this, _file);
        __privateAdd(this, _offsets);
        __publicField(this, "pdb");
      }
      async open(file) {
        __privateSet(this, _file, file);
        const pdb = getStruct(PDB_HEADER, await file.slice(0, 78).arrayBuffer());
        this.pdb = pdb;
        const buffer = await file.slice(78, 78 + pdb.numRecords * 8).arrayBuffer();
        __privateSet(this, _offsets, Array.from(
          { length: pdb.numRecords },
          (_2, i3) => getUint(buffer.slice(i3 * 8, i3 * 8 + 4))
        ).map((x3, i3, a3) => [x3, a3[i3 + 1]]));
      }
      loadRecord(index) {
        const offsets = __privateGet(this, _offsets)[index];
        if (!offsets) throw new RangeError("Record index out of bounds");
        return __privateGet(this, _file).slice(...offsets).arrayBuffer();
      }
      async loadMagic(index) {
        const start = __privateGet(this, _offsets)[index][0];
        return getString(await __privateGet(this, _file).slice(start, start + 4).arrayBuffer());
      }
    };
    _file = new WeakMap();
    _offsets = new WeakMap();
    MOBI = class extends PDB {
      constructor({ unzlib }) {
        super();
        __privateAdd(this, _MOBI_instances);
        __privateAdd(this, _start, 0);
        __privateAdd(this, _resourceStart);
        __privateAdd(this, _decoder);
        __privateAdd(this, _encoder);
        __privateAdd(this, _decompress);
        __privateAdd(this, _removeTrailingEntries);
        this.unzlib = unzlib;
      }
      async open(file) {
        await super.open(file);
        this.headers = __privateMethod(this, _MOBI_instances, getHeaders_fn).call(this, await super.loadRecord(0));
        __privateSet(this, _resourceStart, this.headers.mobi.resourceStart);
        let isKF8 = this.headers.mobi.version >= 8;
        if (!isKF8) {
          const boundary = this.headers.exth?.boundary;
          if (boundary < 4294967295) try {
            this.headers = __privateMethod(this, _MOBI_instances, getHeaders_fn).call(this, await super.loadRecord(boundary));
            __privateSet(this, _start, boundary);
            isKF8 = true;
          } catch (e3) {
            console.warn(e3);
            console.warn("Failed to open KF8; falling back to MOBI");
          }
        }
        await __privateMethod(this, _MOBI_instances, setup_fn).call(this);
        return isKF8 ? new KF8(this).init() : new MOBI6(this).init();
      }
      decode(...args) {
        return __privateGet(this, _decoder).decode(...args);
      }
      encode(...args) {
        return __privateGet(this, _encoder).encode(...args);
      }
      loadRecord(index) {
        return super.loadRecord(__privateGet(this, _start) + index);
      }
      loadMagic(index) {
        return super.loadMagic(__privateGet(this, _start) + index);
      }
      loadText(index) {
        return this.loadRecord(index + 1).then((buf) => new Uint8Array(buf)).then(__privateGet(this, _removeTrailingEntries)).then(__privateGet(this, _decompress));
      }
      async loadResource(index) {
        const buf = await super.loadRecord(__privateGet(this, _resourceStart) + index);
        const magic = getString(buf.slice(0, 4));
        if (magic === "FONT") return getFont(buf, this.unzlib);
        if (magic === "VIDE" || magic === "AUDI") return buf.slice(12);
        return buf;
      }
      getNCX() {
        const index = this.headers.mobi.indx;
        if (index < 4294967295) return getNCX(index, this.loadRecord.bind(this));
      }
      getMetadata() {
        const { mobi, exth } = this.headers;
        return {
          identifier: mobi.uid.toString(),
          title: unescapeHTML(exth?.title || this.decode(mobi.title)),
          author: exth?.creator?.map(unescapeHTML),
          publisher: unescapeHTML(exth?.publisher),
          language: exth?.language ?? mobi.language,
          published: exth?.date,
          description: unescapeHTML(exth?.description),
          subject: exth?.subject?.map(unescapeHTML),
          rights: unescapeHTML(exth?.rights),
          contributor: exth?.contributor
        };
      }
      async getCover() {
        const { exth } = this.headers;
        const offset = exth?.coverOffset < 4294967295 ? exth?.coverOffset : exth?.thumbnailOffset < 4294967295 ? exth?.thumbnailOffset : null;
        if (offset != null) {
          const buf = await this.loadResource(offset);
          return new Blob([buf]);
        }
      }
    };
    _start = new WeakMap();
    _resourceStart = new WeakMap();
    _decoder = new WeakMap();
    _encoder = new WeakMap();
    _decompress = new WeakMap();
    _removeTrailingEntries = new WeakMap();
    _MOBI_instances = new WeakSet();
    getHeaders_fn = function(buf) {
      const palmdoc = getStruct(PALMDOC_HEADER, buf);
      const mobi = getStruct(MOBI_HEADER, buf);
      if (mobi.magic !== "MOBI") throw new Error("Missing MOBI header");
      const { titleOffset, titleLength, localeLanguage, localeRegion } = mobi;
      mobi.title = buf.slice(titleOffset, titleOffset + titleLength);
      const lang = MOBI_LANG[localeLanguage];
      mobi.language = lang?.[localeRegion >> 2] ?? lang?.[0];
      const exth = mobi.exthFlag & 64 ? getEXTH(buf.slice(mobi.length + 16), mobi.encoding) : null;
      const kf8 = mobi.version >= 8 ? getStruct(KF8_HEADER, buf) : null;
      return { palmdoc, mobi, exth, kf8 };
    };
    setup_fn = async function() {
      const { palmdoc, mobi } = this.headers;
      __privateSet(this, _decoder, getDecoder(mobi.encoding));
      __privateSet(this, _encoder, new TextEncoder());
      const { compression } = palmdoc;
      __privateSet(this, _decompress, compression === 1 ? (f3) => f3 : compression === 2 ? decompressPalmDOC : compression === 17480 ? await huffcdic(mobi, this.loadRecord.bind(this)) : null);
      if (!__privateGet(this, _decompress)) throw new Error("Unknown compression type");
      const { trailingFlags } = mobi;
      const multibyte = trailingFlags & 1;
      const numTrailingEntries = countBitsSet(trailingFlags >>> 1);
      __privateSet(this, _removeTrailingEntries, (array) => {
        for (let i3 = 0; i3 < numTrailingEntries; i3++) {
          const length = getVarLenFromEnd(array);
          array = array.subarray(0, -length);
        }
        if (multibyte) {
          const length = (array[array.length - 1] & 3) + 1;
          array = array.subarray(0, -length);
        }
        return array;
      });
    };
    mbpPagebreakRegex = /<\s*(?:mbp:)?pagebreak[^>]*>/gi;
    fileposRegex = /<[^<>]+filepos=['"]{0,1}(\d+)[^<>]*>/gi;
    getIndent = (el) => {
      let x3 = 0;
      while (el) {
        const parent = el.parentElement;
        if (parent) {
          const tag = parent.tagName.toLowerCase();
          if (tag === "p") x3 += 1.5;
          else if (tag === "blockquote") x3 += 2;
        }
        el = parent;
      }
      return x3;
    };
    MOBI6 = class {
      constructor(mobi) {
        __publicField(this, "parser", new DOMParser());
        __publicField(this, "serializer", new XMLSerializer());
        __privateAdd(this, _resourceCache, /* @__PURE__ */ new Map());
        __privateAdd(this, _textCache, /* @__PURE__ */ new Map());
        __privateAdd(this, _cache2, /* @__PURE__ */ new Map());
        __privateAdd(this, _sections);
        __privateAdd(this, _fileposList, []);
        __privateAdd(this, _type, MIME3.HTML);
        this.mobi = mobi;
      }
      async init() {
        let array = new Uint8Array();
        for (let i3 = 0; i3 < this.mobi.headers.palmdoc.numTextRecords; i3++)
          array = concatTypedArray(array, await this.mobi.loadText(i3));
        const str = Array.from(
          new Uint8Array(array),
          (c2) => String.fromCharCode(c2)
        ).join("");
        __privateSet(this, _sections, [0].concat(Array.from(str.matchAll(mbpPagebreakRegex), (m3) => m3.index)).map((x3, i3, a3) => str.slice(x3, a3[i3 + 1])).map((str2) => Uint8Array.from(str2, (x3) => x3.charCodeAt(0))).map((raw) => ({ book: this, raw })).reduce((arr, x3) => {
          const last = arr[arr.length - 1];
          x3.start = last?.end ?? 0;
          x3.end = x3.start + x3.raw.byteLength;
          return arr.concat(x3);
        }, []));
        this.sections = __privateGet(this, _sections).map((section, index) => ({
          id: index,
          load: () => this.loadSection(section),
          createDocument: () => this.createDocument(section),
          size: section.end - section.start
        }));
        try {
          this.landmarks = await this.getGuide();
          const tocHref = this.landmarks.find(({ type }) => type?.includes("toc"))?.href;
          if (tocHref) {
            const { index } = this.resolveHref(tocHref);
            const doc = await this.sections[index].createDocument();
            let lastItem;
            let lastLevel = 0;
            let lastIndent = 0;
            const lastLevelOfIndent = /* @__PURE__ */ new Map();
            const lastParentOfLevel = /* @__PURE__ */ new Map();
            this.toc = Array.from(doc.querySelectorAll("a[filepos]")).reduce((arr, a3) => {
              const indent = getIndent(a3);
              const item = {
                label: a3.innerText?.trim() ?? "",
                href: `filepos:${a3.getAttribute("filepos")}`
              };
              const level = indent > lastIndent ? lastLevel + 1 : indent === lastIndent ? lastLevel : lastLevelOfIndent.get(indent) ?? Math.max(0, lastLevel - 1);
              if (level > lastLevel) {
                if (lastItem) {
                  lastItem.subitems ?? (lastItem.subitems = []);
                  lastItem.subitems.push(item);
                  lastParentOfLevel.set(level, lastItem);
                } else arr.push(item);
              } else {
                const parent = lastParentOfLevel.get(level);
                if (parent) parent.subitems.push(item);
                else arr.push(item);
              }
              lastItem = item;
              lastLevel = level;
              lastIndent = indent;
              lastLevelOfIndent.set(indent, level);
              return arr;
            }, []);
          }
        } catch (e3) {
          console.warn(e3);
        }
        __privateSet(this, _fileposList, [...new Set(
          Array.from(str.matchAll(fileposRegex), (m3) => m3[1])
        )].map((filepos) => ({ filepos, number: Number(filepos) })).sort((a3, b3) => a3.number - b3.number));
        this.metadata = this.mobi.getMetadata();
        this.getCover = this.mobi.getCover.bind(this.mobi);
        return this;
      }
      async getGuide() {
        const doc = await this.createDocument(__privateGet(this, _sections)[0]);
        return Array.from(doc.getElementsByTagName("reference"), (ref) => ({
          label: ref.getAttribute("title"),
          type: ref.getAttribute("type")?.split(/\s/),
          href: `filepos:${ref.getAttribute("filepos")}`
        }));
      }
      async loadResource(index) {
        if (__privateGet(this, _resourceCache).has(index)) return __privateGet(this, _resourceCache).get(index);
        const raw = await this.mobi.loadResource(index);
        const url = URL.createObjectURL(new Blob([raw]));
        __privateGet(this, _resourceCache).set(index, url);
        return url;
      }
      async loadRecindex(recindex) {
        return this.loadResource(Number(recindex) - 1);
      }
      async replaceResources(doc) {
        for (const img of doc.querySelectorAll("img[recindex]")) {
          const recindex = img.getAttribute("recindex");
          try {
            img.src = await this.loadRecindex(recindex);
          } catch {
            console.warn(`Failed to load image ${recindex}`);
          }
        }
        for (const media of doc.querySelectorAll("[mediarecindex]")) {
          const mediarecindex = media.getAttribute("mediarecindex");
          const recindex = media.getAttribute("recindex");
          try {
            media.src = await this.loadRecindex(mediarecindex);
            if (recindex) media.poster = await this.loadRecindex(recindex);
          } catch {
            console.warn(`Failed to load media ${mediarecindex}`);
          }
        }
        for (const a3 of doc.querySelectorAll("[filepos]")) {
          const filepos = a3.getAttribute("filepos");
          a3.href = `filepos:${filepos}`;
        }
      }
      async loadText(section) {
        if (__privateGet(this, _textCache).has(section)) return __privateGet(this, _textCache).get(section);
        const { raw } = section;
        const fileposList = __privateGet(this, _fileposList).filter(({ number }) => number >= section.start && number < section.end).map((obj) => ({ ...obj, offset: obj.number - section.start }));
        let arr = raw;
        if (fileposList.length) {
          arr = raw.subarray(0, fileposList[0].offset);
          fileposList.forEach(({ filepos, offset }, i3) => {
            const next = fileposList[i3 + 1];
            const a3 = this.mobi.encode(`<a id="filepos${filepos}"></a>`);
            arr = concatTypedArray3(arr, a3, raw.subarray(offset, next?.offset));
          });
        }
        const str = this.mobi.decode(arr).replaceAll(mbpPagebreakRegex, "");
        __privateGet(this, _textCache).set(section, str);
        return str;
      }
      async createDocument(section) {
        const str = await this.loadText(section);
        return this.parser.parseFromString(str, __privateGet(this, _type));
      }
      async loadSection(section) {
        if (__privateGet(this, _cache2).has(section)) return __privateGet(this, _cache2).get(section);
        const doc = await this.createDocument(section);
        const style2 = doc.createElement("style");
        doc.head.append(style2);
        style2.append(doc.createTextNode(`blockquote {
            margin-block-start: 0;
            margin-block-end: 0;
            margin-inline-start: 1em;
            margin-inline-end: 0;
        }`));
        await this.replaceResources(doc);
        const result = this.serializer.serializeToString(doc);
        const url = URL.createObjectURL(new Blob([result], { type: __privateGet(this, _type) }));
        __privateGet(this, _cache2).set(section, url);
        return url;
      }
      resolveHref(href) {
        const filepos = href.match(/filepos:(.*)/)[1];
        const number = Number(filepos);
        const index = __privateGet(this, _sections).findIndex((section) => section.end > number);
        const anchor = (doc) => doc.getElementById(`filepos${filepos}`);
        return { index, anchor };
      }
      splitTOCHref(href) {
        const filepos = href.match(/filepos:(.*)/)[1];
        const number = Number(filepos);
        const index = __privateGet(this, _sections).findIndex((section) => section.end > number);
        return [index, `filepos${filepos}`];
      }
      getTOCFragment(doc, id) {
        return doc.getElementById(id);
      }
      isExternal(uri) {
        return /^(?!blob|filepos)\w+:/i.test(uri);
      }
      destroy() {
        for (const url of __privateGet(this, _resourceCache).values()) URL.revokeObjectURL(url);
        for (const url of __privateGet(this, _cache2).values()) URL.revokeObjectURL(url);
      }
    };
    _resourceCache = new WeakMap();
    _textCache = new WeakMap();
    _cache2 = new WeakMap();
    _sections = new WeakMap();
    _fileposList = new WeakMap();
    _type = new WeakMap();
    kindleResourceRegex = /kindle:(flow|embed):(\w+)(?:\?mime=(\w+\/[-+.\w]+))?/;
    kindlePosRegex = /kindle:pos:fid:(\w+):off:(\w+)/;
    parseResourceURI = (str) => {
      const [resourceType, id, type] = str.match(kindleResourceRegex).slice(1);
      return { resourceType, id: parseInt(id, 32), type };
    };
    parsePosURI = (str) => {
      const [fid, off] = str.match(kindlePosRegex).slice(1);
      return { fid: parseInt(fid, 32), off: parseInt(off, 32) };
    };
    makePosURI = (fid = 0, off = 0) => `kindle:pos:fid:${fid.toString(32).toUpperCase().padStart(4, "0")}:off:${off.toString(32).toUpperCase().padStart(10, "0")}`;
    getFragmentSelector = (str) => {
      const match = str.match(/\s(id|name|aid)\s*=\s*['"]([^'"]*)['"]/i);
      if (!match) return;
      const [, attr, value] = match;
      return `[${attr}="${CSS.escape(value)}"]`;
    };
    replaceSeries2 = async (str, regex, f3) => {
      const matches = [];
      str.replace(regex, (...args) => (matches.push(args), null));
      const results = [];
      for (const args of matches) results.push(await f3(...args));
      return str.replace(regex, () => results.shift());
    };
    getPageSpread2 = (properties) => {
      for (const p3 of properties) {
        if (p3 === "page-spread-left" || p3 === "rendition:page-spread-left")
          return "left";
        if (p3 === "page-spread-right" || p3 === "rendition:page-spread-right")
          return "right";
        if (p3 === "rendition:page-spread-center") return "center";
      }
    };
    KF8 = class {
      constructor(mobi) {
        __privateAdd(this, _KF8_instances);
        __publicField(this, "parser", new DOMParser());
        __publicField(this, "serializer", new XMLSerializer());
        __privateAdd(this, _cache3, /* @__PURE__ */ new Map());
        __privateAdd(this, _fragmentOffsets, /* @__PURE__ */ new Map());
        __privateAdd(this, _fragmentSelectors, /* @__PURE__ */ new Map());
        __privateAdd(this, _tables, {});
        __privateAdd(this, _sections2);
        __privateAdd(this, _fullRawLength);
        __privateAdd(this, _rawHead, new Uint8Array());
        __privateAdd(this, _rawTail, new Uint8Array());
        __privateAdd(this, _lastLoadedHead, -1);
        __privateAdd(this, _lastLoadedTail, -1);
        __privateAdd(this, _type2, MIME3.XHTML);
        __privateAdd(this, _inlineMap, /* @__PURE__ */ new Map());
        this.mobi = mobi;
      }
      async init() {
        const loadRecord = this.mobi.loadRecord.bind(this.mobi);
        const { kf8 } = this.mobi.headers;
        try {
          const fdstBuffer = await loadRecord(kf8.fdst);
          const fdst = getStruct(FDST_HEADER, fdstBuffer);
          if (fdst.magic !== "FDST") throw new Error("Missing FDST record");
          const fdstTable = Array.from(
            { length: fdst.numEntries },
            (_2, i3) => 12 + i3 * 8
          ).map((offset) => [
            getUint(fdstBuffer.slice(offset, offset + 4)),
            getUint(fdstBuffer.slice(offset + 4, offset + 8))
          ]);
          __privateGet(this, _tables).fdstTable = fdstTable;
          __privateSet(this, _fullRawLength, fdstTable[fdstTable.length - 1][1]);
        } catch {
        }
        const skelTable = (await getIndexData(kf8.skel, loadRecord)).table.map(({ name, tagMap }, index) => ({
          index,
          name,
          numFrag: tagMap[1][0],
          offset: tagMap[6][0],
          length: tagMap[6][1]
        }));
        const fragData = await getIndexData(kf8.frag, loadRecord);
        const fragTable = fragData.table.map(({ name, tagMap }) => ({
          insertOffset: parseInt(name),
          selector: fragData.cncx[tagMap[2][0]],
          index: tagMap[4][0],
          offset: tagMap[6][0],
          length: tagMap[6][1]
        }));
        __privateGet(this, _tables).skelTable = skelTable;
        __privateGet(this, _tables).fragTable = fragTable;
        __privateSet(this, _sections2, skelTable.reduce((arr, skel) => {
          const last = arr[arr.length - 1];
          const fragStart = last?.fragEnd ?? 0, fragEnd = fragStart + skel.numFrag;
          const frags = fragTable.slice(fragStart, fragEnd);
          const length = skel.length + frags.map((f3) => f3.length).reduce((a3, b3) => a3 + b3);
          const totalLength = (last?.totalLength ?? 0) + length;
          return arr.concat({ skel, frags, fragEnd, length, totalLength });
        }, []));
        const resources = await this.getResourcesByMagic(["RESC", "PAGE"]);
        const pageSpreads = /* @__PURE__ */ new Map();
        if (resources.RESC) {
          const buf = await this.mobi.loadRecord(resources.RESC);
          const str = this.mobi.decode(buf.slice(16)).replace(/\0/g, "");
          const index = str.search(/\?>/);
          const xmlStr = `<package>${str.slice(index)}</package>`;
          const opf = this.parser.parseFromString(xmlStr, MIME3.XML);
          for (const $itemref of opf.querySelectorAll("spine > itemref")) {
            const i3 = parseInt($itemref.getAttribute("skelid"));
            pageSpreads.set(i3, getPageSpread2(
              $itemref.getAttribute("properties")?.split(" ") ?? []
            ));
          }
        }
        this.sections = __privateGet(this, _sections2).map((section, index) => section.frags.length ? {
          id: index,
          load: () => this.loadSection(section),
          createDocument: () => this.createDocument(section),
          size: section.length,
          pageSpread: pageSpreads.get(index)
        } : { linear: "no" });
        try {
          const ncx = await this.mobi.getNCX();
          const map = ({ label, pos, children }) => {
            const [fid, off] = pos;
            const href = makePosURI(fid, off);
            const arr = __privateGet(this, _fragmentOffsets).get(fid);
            if (arr) arr.push(off);
            else __privateGet(this, _fragmentOffsets).set(fid, [off]);
            return { label: unescapeHTML(label), href, subitems: children?.map(map) };
          };
          this.toc = ncx?.map(map);
          this.landmarks = await this.getGuide();
        } catch (e3) {
          console.warn(e3);
        }
        const { exth } = this.mobi.headers;
        this.dir = exth.pageProgressionDirection;
        this.rendition = {
          layout: exth.fixedLayout === "true" ? "pre-paginated" : "reflowable",
          viewport: Object.fromEntries(exth.originalResolution?.split("x")?.slice(0, 2)?.map((x3, i3) => [i3 ? "height" : "width", x3]) ?? [])
        };
        this.metadata = this.mobi.getMetadata();
        this.getCover = this.mobi.getCover.bind(this.mobi);
        return this;
      }
      // is this really the only way of getting to RESC, PAGE, etc.?
      async getResourcesByMagic(keys) {
        const results = {};
        const start = this.mobi.headers.kf8.resourceStart;
        const end = this.mobi.pdb.numRecords;
        for (let i3 = start; i3 < end; i3++) {
          try {
            const magic = await this.mobi.loadMagic(i3);
            const match = keys.find((key) => key === magic);
            if (match) results[match] = i3;
          } catch {
          }
        }
        return results;
      }
      async getGuide() {
        const index = this.mobi.headers.kf8.guide;
        if (index < 4294967295) {
          const loadRecord = this.mobi.loadRecord.bind(this.mobi);
          const { table, cncx } = await getIndexData(index, loadRecord);
          return table.map(({ name, tagMap }) => ({
            label: cncx[tagMap[1][0]] ?? "",
            type: name?.split(/\s/),
            href: makePosURI(tagMap[6]?.[0] ?? tagMap[3]?.[0])
          }));
        }
      }
      async loadResourceBlob(str) {
        const { resourceType, id, type } = parseResourceURI(str);
        const raw = resourceType === "flow" ? await this.loadFlow(id) : await this.mobi.loadResource(id - 1);
        const result = [MIME3.XHTML, MIME3.HTML, MIME3.CSS, MIME3.SVG].includes(type) ? await this.replaceResources(this.mobi.decode(raw)) : raw;
        const doc = type === MIME3.SVG ? this.parser.parseFromString(result, type) : null;
        return [
          new Blob([result], { type }),
          // SVG wrappers need to be inlined
          // as browsers don't allow external resources when loading SVG as an image
          doc?.getElementsByTagNameNS("http://www.w3.org/2000/svg", "image")?.length ? doc.documentElement : null
        ];
      }
      async loadResource(str) {
        if (__privateGet(this, _cache3).has(str)) return __privateGet(this, _cache3).get(str);
        const [blob, inline] = await this.loadResourceBlob(str);
        const url = inline ? str : URL.createObjectURL(blob);
        if (inline) __privateGet(this, _inlineMap).set(url, inline);
        __privateGet(this, _cache3).set(str, url);
        return url;
      }
      replaceResources(str) {
        const regex = new RegExp(kindleResourceRegex, "g");
        return replaceSeries2(str, regex, this.loadResource.bind(this));
      }
      // NOTE: there doesn't seem to be a way to access text randomly?
      // how to know the decompressed size of the records without decompressing?
      // 4096 is just the maximum size
      async loadRaw(start, end) {
        const distanceHead = end - __privateGet(this, _rawHead).length;
        const distanceEnd = __privateGet(this, _fullRawLength) == null ? Infinity : __privateGet(this, _fullRawLength) - __privateGet(this, _rawTail).length - start;
        if (distanceHead < 0 || distanceHead < distanceEnd) {
          while (__privateGet(this, _rawHead).length < end) {
            const index = ++__privateWrapper(this, _lastLoadedHead)._;
            const data = await this.mobi.loadText(index);
            __privateSet(this, _rawHead, concatTypedArray(__privateGet(this, _rawHead), data));
          }
          return __privateGet(this, _rawHead).slice(start, end);
        }
        while (__privateGet(this, _fullRawLength) - __privateGet(this, _rawTail).length > start) {
          const index = this.mobi.headers.palmdoc.numTextRecords - 1 - ++__privateWrapper(this, _lastLoadedTail)._;
          const data = await this.mobi.loadText(index);
          __privateSet(this, _rawTail, concatTypedArray(data, __privateGet(this, _rawTail)));
        }
        const rawTailStart = __privateGet(this, _fullRawLength) - __privateGet(this, _rawTail).length;
        return __privateGet(this, _rawTail).slice(start - rawTailStart, end - rawTailStart);
      }
      loadFlow(index) {
        if (index < 4294967295)
          return this.loadRaw(...__privateGet(this, _tables).fdstTable[index]);
      }
      async loadText(section) {
        const { skel, frags, length } = section;
        const raw = await this.loadRaw(skel.offset, skel.offset + length);
        let skeleton = raw.slice(0, skel.length);
        for (const frag of frags) {
          const insertOffset = frag.insertOffset - skel.offset;
          const offset = skel.length + frag.offset;
          const fragRaw = raw.slice(offset, offset + frag.length);
          skeleton = concatTypedArray3(
            skeleton.slice(0, insertOffset),
            fragRaw,
            skeleton.slice(insertOffset)
          );
          const offsets = __privateGet(this, _fragmentOffsets).get(frag.index);
          if (offsets) for (const offset2 of offsets) {
            const str = this.mobi.decode(fragRaw).slice(offset2);
            const selector = getFragmentSelector(str);
            __privateMethod(this, _KF8_instances, setFragmentSelector_fn).call(this, frag.index, offset2, selector);
          }
        }
        return this.mobi.decode(skeleton);
      }
      async createDocument(section) {
        const str = await this.loadText(section);
        return this.parser.parseFromString(str, __privateGet(this, _type2));
      }
      async loadSection(section) {
        if (__privateGet(this, _cache3).has(section)) return __privateGet(this, _cache3).get(section);
        const str = await this.loadText(section);
        const replaced = await this.replaceResources(str);
        let doc = this.parser.parseFromString(replaced, __privateGet(this, _type2));
        if (doc.querySelector("parsererror") || !doc.documentElement?.namespaceURI) {
          __privateSet(this, _type2, MIME3.HTML);
          doc = this.parser.parseFromString(replaced, __privateGet(this, _type2));
        }
        for (const [url2, node] of __privateGet(this, _inlineMap)) {
          for (const el of doc.querySelectorAll(`img[src="${url2}"]`))
            el.replaceWith(node);
        }
        const url = URL.createObjectURL(
          new Blob([this.serializer.serializeToString(doc)], { type: __privateGet(this, _type2) })
        );
        __privateGet(this, _cache3).set(section, url);
        return url;
      }
      getIndexByFID(fid) {
        return __privateGet(this, _sections2).findIndex((section) => section.frags.some((frag) => frag.index === fid));
      }
      async resolveHref(href) {
        const { fid, off } = parsePosURI(href);
        const index = this.getIndexByFID(fid);
        if (index < 0) return;
        const saved = __privateGet(this, _fragmentSelectors).get(fid)?.get(off);
        if (saved) return { index, anchor: (doc) => doc.querySelector(saved) };
        const { skel, frags } = __privateGet(this, _sections2)[index];
        const frag = frags.find((frag2) => frag2.index === fid);
        const offset = skel.offset + skel.length + frag.offset;
        const fragRaw = await this.loadRaw(offset, offset + frag.length);
        const str = this.mobi.decode(fragRaw).slice(off);
        const selector = getFragmentSelector(str);
        __privateMethod(this, _KF8_instances, setFragmentSelector_fn).call(this, fid, off, selector);
        const anchor = (doc) => doc.querySelector(selector);
        return { index, anchor };
      }
      splitTOCHref(href) {
        const pos = parsePosURI(href);
        const index = this.getIndexByFID(pos.fid);
        return [index, pos];
      }
      getTOCFragment(doc, { fid, off }) {
        const selector = __privateGet(this, _fragmentSelectors).get(fid)?.get(off);
        return doc.querySelector(selector);
      }
      isExternal(uri) {
        return /^(?!blob|kindle)\w+:/i.test(uri);
      }
      destroy() {
        for (const url of __privateGet(this, _cache3).values()) URL.revokeObjectURL(url);
      }
    };
    _cache3 = new WeakMap();
    _fragmentOffsets = new WeakMap();
    _fragmentSelectors = new WeakMap();
    _tables = new WeakMap();
    _sections2 = new WeakMap();
    _fullRawLength = new WeakMap();
    _rawHead = new WeakMap();
    _rawTail = new WeakMap();
    _lastLoadedHead = new WeakMap();
    _lastLoadedTail = new WeakMap();
    _type2 = new WeakMap();
    _inlineMap = new WeakMap();
    _KF8_instances = new WeakSet();
    setFragmentSelector_fn = function(id, offset, selector) {
      const map = __privateGet(this, _fragmentSelectors).get(id);
      if (map) map.set(offset, selector);
      else {
        const map2 = /* @__PURE__ */ new Map();
        __privateGet(this, _fragmentSelectors).set(id, map2);
        map2.set(offset, selector);
      }
    };
  }
});

// node_modules/foliate-js/vendor/fflate.js
var fflate_exports = {};
__export(fflate_exports, {
  unzlibSync: () => A2
});
function A2(r3, a3) {
  return E2(r3.subarray((e3 = r3, n3 = a3 && a3.dictionary, (8 != (15 & e3[0]) || e3[0] >> 4 > 7 || (e3[0] << 8 | e3[1]) % 31) && T2(6, "invalid zlib data"), (e3[1] >> 5 & 1) == +!n3 && T2(6, "invalid zlib data: " + (32 & e3[1] ? "need" : "unexpected") + " dictionary"), 2 + (e3[1] >> 3 & 4)), -4), { i: 2 }, a3 && a3.out, a3 && a3.dictionary);
  var e3, n3;
}
var r2, a2, e2, n2, i2, t2, f2, o2, v2, l2, w2, u2, c2, d2, b2, s2, h2, y2, g2, p2, k2, m2, x2, T2, E2, z2, U2;
var init_fflate = __esm({
  "node_modules/foliate-js/vendor/fflate.js"() {
    r2 = Uint8Array;
    a2 = Uint16Array;
    e2 = Int32Array;
    n2 = new r2([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0, 0, 0, 0]);
    i2 = new r2([0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 0, 0]);
    t2 = new r2([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
    f2 = function(r3, n3) {
      for (var i3 = new a2(31), t3 = 0; t3 < 31; ++t3) i3[t3] = n3 += 1 << r3[t3 - 1];
      var f3 = new e2(i3[30]);
      for (t3 = 1; t3 < 30; ++t3) for (var o3 = i3[t3]; o3 < i3[t3 + 1]; ++o3) f3[o3] = o3 - i3[t3] << 5 | t3;
      return { b: i3, r: f3 };
    };
    o2 = f2(n2, 2);
    v2 = o2.b;
    l2 = o2.r;
    v2[28] = 258, l2[258] = 28;
    for (u2 = f2(i2, 0).b, c2 = new a2(32768), d2 = 0; d2 < 32768; ++d2) {
      w2 = (43690 & d2) >> 1 | (21845 & d2) << 1;
      w2 = (61680 & (w2 = (52428 & w2) >> 2 | (13107 & w2) << 2)) >> 4 | (3855 & w2) << 4, c2[d2] = ((65280 & w2) >> 8 | (255 & w2) << 8) >> 1;
    }
    b2 = function(r3, e3, n3) {
      for (var i3 = r3.length, t3 = 0, f3 = new a2(e3); t3 < i3; ++t3) r3[t3] && ++f3[r3[t3] - 1];
      var o3, v3 = new a2(e3);
      for (t3 = 1; t3 < e3; ++t3) v3[t3] = v3[t3 - 1] + f3[t3 - 1] << 1;
      if (n3) {
        o3 = new a2(1 << e3);
        var l3 = 15 - e3;
        for (t3 = 0; t3 < i3; ++t3) if (r3[t3]) for (var u2 = t3 << 4 | r3[t3], d2 = e3 - r3[t3], w2 = v3[r3[t3] - 1]++ << d2, b3 = w2 | (1 << d2) - 1; w2 <= b3; ++w2) o3[c2[w2] >> l3] = u2;
      } else for (o3 = new a2(i3), t3 = 0; t3 < i3; ++t3) r3[t3] && (o3[t3] = c2[v3[r3[t3] - 1]++] >> 15 - r3[t3]);
      return o3;
    };
    s2 = new r2(288);
    for (d2 = 0; d2 < 144; ++d2) s2[d2] = 8;
    for (d2 = 144; d2 < 256; ++d2) s2[d2] = 9;
    for (d2 = 256; d2 < 280; ++d2) s2[d2] = 7;
    for (d2 = 280; d2 < 288; ++d2) s2[d2] = 8;
    h2 = new r2(32);
    for (d2 = 0; d2 < 32; ++d2) h2[d2] = 5;
    y2 = b2(s2, 9, 1);
    g2 = b2(h2, 5, 1);
    p2 = function(r3) {
      for (var a3 = r3[0], e3 = 1; e3 < r3.length; ++e3) r3[e3] > a3 && (a3 = r3[e3]);
      return a3;
    };
    k2 = function(r3, a3, e3) {
      var n3 = a3 / 8 | 0;
      return (r3[n3] | r3[n3 + 1] << 8) >> (7 & a3) & e3;
    };
    m2 = function(r3, a3) {
      var e3 = a3 / 8 | 0;
      return (r3[e3] | r3[e3 + 1] << 8 | r3[e3 + 2] << 16) >> (7 & a3);
    };
    x2 = ["unexpected EOF", "invalid block type", "invalid length/literal", "invalid distance", "stream finished", "no stream handler", , "no callback", "invalid UTF-8 data", "extra field too long", "date not in range 1980-2099", "filename too long", "stream finishing", "invalid zip data"];
    T2 = function(r3, a3, e3) {
      var n3 = new Error(a3 || x2[r3]);
      if (n3.code = r3, Error.captureStackTrace && Error.captureStackTrace(n3, T2), !e3) throw n3;
      return n3;
    };
    E2 = function(a3, e3, f3, o3) {
      var l3 = a3.length, c2 = o3 ? o3.length : 0;
      if (!l3 || e3.f && !e3.l) return f3 || new r2(0);
      var d2 = !f3, w2 = d2 || 2 != e3.i, s3 = e3.i;
      d2 && (f3 = new r2(3 * l3));
      var h3 = function(a4) {
        var e4 = f3.length;
        if (a4 > e4) {
          var n3 = new r2(Math.max(2 * e4, a4));
          n3.set(f3), f3 = n3;
        }
      }, x3 = e3.f || 0, E3 = e3.p || 0, z3 = e3.b || 0, A3 = e3.l, U3 = e3.d, D2 = e3.m, F2 = e3.n, M2 = 8 * l3;
      do {
        if (!A3) {
          x3 = k2(a3, E3, 1);
          var S2 = k2(a3, E3 + 1, 3);
          if (E3 += 3, !S2) {
            var I2 = a3[(N2 = 4 + ((E3 + 7) / 8 | 0)) - 4] | a3[N2 - 3] << 8, O2 = N2 + I2;
            if (O2 > l3) {
              s3 && T2(0);
              break;
            }
            w2 && h3(z3 + I2), f3.set(a3.subarray(N2, O2), z3), e3.b = z3 += I2, e3.p = E3 = 8 * O2, e3.f = x3;
            continue;
          }
          if (1 == S2) A3 = y2, U3 = g2, D2 = 9, F2 = 5;
          else if (2 == S2) {
            var j2 = k2(a3, E3, 31) + 257, q2 = k2(a3, E3 + 10, 15) + 4, B2 = j2 + k2(a3, E3 + 5, 31) + 1;
            E3 += 14;
            for (var C2 = new r2(B2), G2 = new r2(19), H2 = 0; H2 < q2; ++H2) G2[t2[H2]] = k2(a3, E3 + 3 * H2, 7);
            E3 += 3 * q2;
            var J2 = p2(G2), K2 = (1 << J2) - 1, L2 = b2(G2, J2, 1);
            for (H2 = 0; H2 < B2; ) {
              var N2, P2 = L2[k2(a3, E3, K2)];
              if (E3 += 15 & P2, (N2 = P2 >> 4) < 16) C2[H2++] = N2;
              else {
                var Q2 = 0, R2 = 0;
                for (16 == N2 ? (R2 = 3 + k2(a3, E3, 3), E3 += 2, Q2 = C2[H2 - 1]) : 17 == N2 ? (R2 = 3 + k2(a3, E3, 7), E3 += 3) : 18 == N2 && (R2 = 11 + k2(a3, E3, 127), E3 += 7); R2--; ) C2[H2++] = Q2;
              }
            }
            var V2 = C2.subarray(0, j2), W2 = C2.subarray(j2);
            D2 = p2(V2), F2 = p2(W2), A3 = b2(V2, D2, 1), U3 = b2(W2, F2, 1);
          } else T2(1);
          if (E3 > M2) {
            s3 && T2(0);
            break;
          }
        }
        w2 && h3(z3 + 131072);
        for (var X2 = (1 << D2) - 1, Y2 = (1 << F2) - 1, Z2 = E3; ; Z2 = E3) {
          var $2 = (Q2 = A3[m2(a3, E3) & X2]) >> 4;
          if ((E3 += 15 & Q2) > M2) {
            s3 && T2(0);
            break;
          }
          if (Q2 || T2(2), $2 < 256) f3[z3++] = $2;
          else {
            if (256 == $2) {
              Z2 = E3, A3 = null;
              break;
            }
            var _2 = $2 - 254;
            if ($2 > 264) {
              var rr = n2[H2 = $2 - 257];
              _2 = k2(a3, E3, (1 << rr) - 1) + v2[H2], E3 += rr;
            }
            var ar = U3[m2(a3, E3) & Y2], er = ar >> 4;
            ar || T2(3), E3 += 15 & ar;
            W2 = u2[er];
            if (er > 3) {
              rr = i2[er];
              W2 += m2(a3, E3) & (1 << rr) - 1, E3 += rr;
            }
            if (E3 > M2) {
              s3 && T2(0);
              break;
            }
            w2 && h3(z3 + 131072);
            var nr = z3 + _2;
            if (z3 < W2) {
              var ir = c2 - W2, tr = Math.min(W2, nr);
              for (ir + z3 < 0 && T2(3); z3 < tr; ++z3) f3[z3] = o3[ir + z3];
            }
            for (; z3 < nr; ++z3) f3[z3] = f3[z3 - W2];
          }
        }
        e3.l = A3, e3.p = Z2, e3.b = z3, e3.f = x3, A3 && (x3 = 1, e3.m = D2, e3.d = U3, e3.n = F2);
      } while (!x3);
      return z3 != f3.length && d2 ? (function(a4, e4, n3) {
        return (null == n3 || n3 > a4.length) && (n3 = a4.length), new r2(a4.subarray(e4, n3));
      })(f3, 0, z3) : f3.subarray(0, z3);
    };
    z2 = new r2(0);
    U2 = "undefined" != typeof TextDecoder && new TextDecoder();
    try {
      U2.decode(z2, { stream: true });
    } catch (r3) {
    }
  }
});

// node_modules/construct-style-sheets-polyfill/dist/adoptedStyleSheets.js
var init_adoptedStyleSheets = __esm({
  "node_modules/construct-style-sheets-polyfill/dist/adoptedStyleSheets.js"() {
    (function() {
      "use strict";
      if (typeof document === "undefined" || "adoptedStyleSheets" in document) {
        return;
      }
      var hasShadyCss = "ShadyCSS" in window && !ShadyCSS.nativeShadow;
      var bootstrapper = document.implementation.createHTMLDocument("");
      var closedShadowRootRegistry = /* @__PURE__ */ new WeakMap();
      var _DOMException = typeof DOMException === "object" ? Error : DOMException;
      var defineProperty = Object.defineProperty;
      var forEach = Array.prototype.forEach;
      var importPattern = /@import.+?;?$/gm;
      function rejectImports(contents) {
        var _contents = contents.replace(importPattern, "");
        if (_contents !== contents) {
          console.warn("@import rules are not allowed here. See https://github.com/WICG/construct-stylesheets/issues/119#issuecomment-588352418");
        }
        return _contents.trim();
      }
      function isElementConnected(element) {
        return "isConnected" in element ? element.isConnected : document.contains(element);
      }
      function unique(arr) {
        return arr.filter(function(value, index) {
          return arr.indexOf(value) === index;
        });
      }
      function diff(arr1, arr2) {
        return arr1.filter(function(value) {
          return arr2.indexOf(value) === -1;
        });
      }
      function removeNode(node) {
        node.parentNode.removeChild(node);
      }
      function getShadowRoot(element) {
        return element.shadowRoot || closedShadowRootRegistry.get(element);
      }
      var cssStyleSheetMethods = [
        "addRule",
        "deleteRule",
        "insertRule",
        "removeRule"
      ];
      var NonConstructedStyleSheet = CSSStyleSheet;
      var nonConstructedProto = NonConstructedStyleSheet.prototype;
      nonConstructedProto.replace = function() {
        return Promise.reject(new _DOMException("Can't call replace on non-constructed CSSStyleSheets."));
      };
      nonConstructedProto.replaceSync = function() {
        throw new _DOMException("Failed to execute 'replaceSync' on 'CSSStyleSheet': Can't call replaceSync on non-constructed CSSStyleSheets.");
      };
      function isCSSStyleSheetInstance(instance) {
        return typeof instance === "object" ? proto$1.isPrototypeOf(instance) || nonConstructedProto.isPrototypeOf(instance) : false;
      }
      function isNonConstructedStyleSheetInstance(instance) {
        return typeof instance === "object" ? nonConstructedProto.isPrototypeOf(instance) : false;
      }
      var $basicStyleElement = /* @__PURE__ */ new WeakMap();
      var $locations = /* @__PURE__ */ new WeakMap();
      var $adoptersByLocation = /* @__PURE__ */ new WeakMap();
      var $appliedMethods = /* @__PURE__ */ new WeakMap();
      function addAdopterLocation(sheet, location) {
        var adopter = document.createElement("style");
        $adoptersByLocation.get(sheet).set(location, adopter);
        $locations.get(sheet).push(location);
        return adopter;
      }
      function getAdopterByLocation(sheet, location) {
        return $adoptersByLocation.get(sheet).get(location);
      }
      function removeAdopterLocation(sheet, location) {
        $adoptersByLocation.get(sheet).delete(location);
        $locations.set(sheet, $locations.get(sheet).filter(function(_location) {
          return _location !== location;
        }));
      }
      function restyleAdopter(sheet, adopter) {
        requestAnimationFrame(function() {
          adopter.textContent = $basicStyleElement.get(sheet).textContent;
          $appliedMethods.get(sheet).forEach(function(command) {
            return adopter.sheet[command.method].apply(adopter.sheet, command.args);
          });
        });
      }
      function checkInvocationCorrectness(self) {
        if (!$basicStyleElement.has(self)) {
          throw new TypeError("Illegal invocation");
        }
      }
      function ConstructedStyleSheet() {
        var self = this;
        var style2 = document.createElement("style");
        bootstrapper.body.appendChild(style2);
        $basicStyleElement.set(self, style2);
        $locations.set(self, []);
        $adoptersByLocation.set(self, /* @__PURE__ */ new WeakMap());
        $appliedMethods.set(self, []);
      }
      var proto$1 = ConstructedStyleSheet.prototype;
      proto$1.replace = function replace(contents) {
        try {
          this.replaceSync(contents);
          return Promise.resolve(this);
        } catch (e3) {
          return Promise.reject(e3);
        }
      };
      proto$1.replaceSync = function replaceSync(contents) {
        checkInvocationCorrectness(this);
        if (typeof contents === "string") {
          var self_1 = this;
          $basicStyleElement.get(self_1).textContent = rejectImports(contents);
          $appliedMethods.set(self_1, []);
          $locations.get(self_1).forEach(function(location) {
            if (location.isConnected()) {
              restyleAdopter(self_1, getAdopterByLocation(self_1, location));
            }
          });
        }
      };
      defineProperty(proto$1, "cssRules", {
        configurable: true,
        enumerable: true,
        get: function cssRules() {
          checkInvocationCorrectness(this);
          return $basicStyleElement.get(this).sheet.cssRules;
        }
      });
      defineProperty(proto$1, "media", {
        configurable: true,
        enumerable: true,
        get: function media() {
          checkInvocationCorrectness(this);
          return $basicStyleElement.get(this).sheet.media;
        }
      });
      cssStyleSheetMethods.forEach(function(method) {
        proto$1[method] = function() {
          var self = this;
          checkInvocationCorrectness(self);
          var args = arguments;
          $appliedMethods.get(self).push({ method, args });
          $locations.get(self).forEach(function(location) {
            if (location.isConnected()) {
              var sheet = getAdopterByLocation(self, location).sheet;
              sheet[method].apply(sheet, args);
            }
          });
          var basicSheet = $basicStyleElement.get(self).sheet;
          return basicSheet[method].apply(basicSheet, args);
        };
      });
      defineProperty(ConstructedStyleSheet, Symbol.hasInstance, {
        configurable: true,
        value: isCSSStyleSheetInstance
      });
      var defaultObserverOptions = {
        childList: true,
        subtree: true
      };
      var locations = /* @__PURE__ */ new WeakMap();
      function getAssociatedLocation(element) {
        var location = locations.get(element);
        if (!location) {
          location = new Location(element);
          locations.set(element, location);
        }
        return location;
      }
      function attachAdoptedStyleSheetProperty(constructor) {
        defineProperty(constructor.prototype, "adoptedStyleSheets", {
          configurable: true,
          enumerable: true,
          get: function() {
            return getAssociatedLocation(this).sheets;
          },
          set: function(sheets) {
            getAssociatedLocation(this).update(sheets);
          }
        });
      }
      function traverseWebComponents(node, callback) {
        var iter = document.createNodeIterator(
          node,
          NodeFilter.SHOW_ELEMENT,
          function(foundNode) {
            return getShadowRoot(foundNode) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
          },
          null,
          false
        );
        for (var next = void 0; next = iter.nextNode(); ) {
          callback(getShadowRoot(next));
        }
      }
      var $element = /* @__PURE__ */ new WeakMap();
      var $uniqueSheets = /* @__PURE__ */ new WeakMap();
      var $observer = /* @__PURE__ */ new WeakMap();
      function isExistingAdopter(self, element) {
        return element instanceof HTMLStyleElement && $uniqueSheets.get(self).some(function(sheet) {
          return getAdopterByLocation(sheet, self);
        });
      }
      function getAdopterContainer(self) {
        var element = $element.get(self);
        return element instanceof Document ? element.body : element;
      }
      function adopt2(self) {
        var styleList = document.createDocumentFragment();
        var sheets = $uniqueSheets.get(self);
        var observer = $observer.get(self);
        var container = getAdopterContainer(self);
        observer.disconnect();
        sheets.forEach(function(sheet) {
          styleList.appendChild(getAdopterByLocation(sheet, self) || addAdopterLocation(sheet, self));
        });
        container.insertBefore(styleList, null);
        observer.observe(container, defaultObserverOptions);
        sheets.forEach(function(sheet) {
          restyleAdopter(sheet, getAdopterByLocation(sheet, self));
        });
      }
      function Location(element) {
        var self = this;
        self.sheets = [];
        $element.set(self, element);
        $uniqueSheets.set(self, []);
        $observer.set(self, new MutationObserver(function(mutations, observer) {
          if (!document) {
            observer.disconnect();
            return;
          }
          mutations.forEach(function(mutation) {
            if (!hasShadyCss) {
              forEach.call(mutation.addedNodes, function(node) {
                if (!(node instanceof Element)) {
                  return;
                }
                traverseWebComponents(node, function(root) {
                  getAssociatedLocation(root).connect();
                });
              });
            }
            forEach.call(mutation.removedNodes, function(node) {
              if (!(node instanceof Element)) {
                return;
              }
              if (isExistingAdopter(self, node)) {
                adopt2(self);
              }
              if (!hasShadyCss) {
                traverseWebComponents(node, function(root) {
                  getAssociatedLocation(root).disconnect();
                });
              }
            });
          });
        }));
      }
      Location.prototype = {
        isConnected: function() {
          var element = $element.get(this);
          return element instanceof Document ? element.readyState !== "loading" : isElementConnected(element.host);
        },
        connect: function() {
          var container = getAdopterContainer(this);
          $observer.get(this).observe(container, defaultObserverOptions);
          if ($uniqueSheets.get(this).length > 0) {
            adopt2(this);
          }
          traverseWebComponents(container, function(root) {
            getAssociatedLocation(root).connect();
          });
        },
        disconnect: function() {
          $observer.get(this).disconnect();
        },
        update: function(sheets) {
          var self = this;
          var locationType = $element.get(self) === document ? "Document" : "ShadowRoot";
          if (!Array.isArray(sheets)) {
            throw new TypeError("Failed to set the 'adoptedStyleSheets' property on " + locationType + ": Iterator getter is not callable.");
          }
          if (!sheets.every(isCSSStyleSheetInstance)) {
            throw new TypeError("Failed to set the 'adoptedStyleSheets' property on " + locationType + ": Failed to convert value to 'CSSStyleSheet'");
          }
          if (sheets.some(isNonConstructedStyleSheetInstance)) {
            throw new TypeError("Failed to set the 'adoptedStyleSheets' property on " + locationType + ": Can't adopt non-constructed stylesheets");
          }
          self.sheets = sheets;
          var oldUniqueSheets = $uniqueSheets.get(self);
          var uniqueSheets = unique(sheets);
          var removedSheets = diff(oldUniqueSheets, uniqueSheets);
          removedSheets.forEach(function(sheet) {
            removeNode(getAdopterByLocation(sheet, self));
            removeAdopterLocation(sheet, self);
          });
          $uniqueSheets.set(self, uniqueSheets);
          if (self.isConnected() && uniqueSheets.length > 0) {
            adopt2(self);
          }
        }
      };
      window.CSSStyleSheet = ConstructedStyleSheet;
      attachAdoptedStyleSheetProperty(Document);
      if ("ShadowRoot" in window) {
        attachAdoptedStyleSheetProperty(ShadowRoot);
        var proto = Element.prototype;
        var attach_1 = proto.attachShadow;
        proto.attachShadow = function attachShadow(init) {
          var root = attach_1.call(this, init);
          if (init.mode === "closed") {
            closedShadowRootRegistry.set(this, root);
          }
          return root;
        };
      }
      var documentLocation = getAssociatedLocation(document);
      if (documentLocation.isConnected()) {
        documentLocation.connect();
      } else {
        document.addEventListener("DOMContentLoaded", documentLocation.connect.bind(documentLocation));
      }
    })();
  }
});

// node_modules/foliate-js/fixed-layout.js
var fixed_layout_exports = {};
__export(fixed_layout_exports, {
  FixedLayout: () => FixedLayout
});
var parseViewport, getViewport, _root, _observer, _spreads, _index, _portrait, _left, _right, _center, _side, _zoom, _FixedLayout_instances, createFrame_fn, render_fn, showSpread_fn, goLeft_fn, goRight_fn, reportLocation_fn, FixedLayout;
var init_fixed_layout = __esm({
  "node_modules/foliate-js/fixed-layout.js"() {
    init_adoptedStyleSheets();
    parseViewport = (str) => str?.split(/[,;\s]/)?.filter((x3) => x3)?.map((x3) => x3.split("=").map((x4) => x4.trim()));
    getViewport = (doc, viewport) => {
      if (doc.documentElement.localName === "svg") {
        const [, , width, height] = doc.documentElement.getAttribute("viewBox")?.split(/\s/) ?? [];
        return { width, height };
      }
      const meta = parseViewport(doc.querySelector('meta[name="viewport"]')?.getAttribute("content"));
      if (meta) return Object.fromEntries(meta);
      if (typeof viewport === "string") return parseViewport(viewport);
      if (viewport) return viewport;
      const img = doc.querySelector("img");
      if (img) return { width: img.naturalWidth, height: img.naturalHeight };
      console.warn(new Error("Missing viewport properties"));
      return { width: 1e3, height: 2e3 };
    };
    FixedLayout = class extends HTMLElement {
      constructor() {
        super();
        __privateAdd(this, _FixedLayout_instances);
        __privateAdd(this, _root, this.attachShadow({ mode: "closed" }));
        __privateAdd(this, _observer, new ResizeObserver(() => __privateMethod(this, _FixedLayout_instances, render_fn).call(this)));
        __privateAdd(this, _spreads);
        __privateAdd(this, _index, -1);
        __publicField(this, "defaultViewport");
        __publicField(this, "spread");
        __privateAdd(this, _portrait, false);
        __privateAdd(this, _left);
        __privateAdd(this, _right);
        __privateAdd(this, _center);
        __privateAdd(this, _side);
        __privateAdd(this, _zoom);
        const sheet = new CSSStyleSheet();
        __privateGet(this, _root).adoptedStyleSheets = [sheet];
        sheet.replaceSync(`:host {
            width: 100%;
            height: 100%;
            display: flex;
            justify-content: center;
            align-items: center;
            overflow: auto;
        }`);
        __privateGet(this, _observer).observe(this);
      }
      attributeChangedCallback(name, _2, value) {
        switch (name) {
          case "zoom":
            __privateSet(this, _zoom, value !== "fit-width" && value !== "fit-page" ? parseFloat(value) : value);
            __privateMethod(this, _FixedLayout_instances, render_fn).call(this);
            break;
        }
      }
      open(book) {
        this.book = book;
        const { rendition } = book;
        this.spread = rendition?.spread;
        this.defaultViewport = rendition?.viewport;
        const rtl = book.dir === "rtl";
        const ltr = !rtl;
        this.rtl = rtl;
        if (rendition?.spread === "none")
          __privateSet(this, _spreads, book.sections.map((section) => ({ center: section })));
        else __privateSet(this, _spreads, book.sections.reduce((arr, section, i3) => {
          const last = arr[arr.length - 1];
          const { pageSpread } = section;
          const newSpread = () => {
            const spread = {};
            arr.push(spread);
            return spread;
          };
          if (pageSpread === "center") {
            const spread = last.left || last.right ? newSpread() : last;
            spread.center = section;
          } else if (pageSpread === "left") {
            const spread = last.center || last.left || ltr && i3 ? newSpread() : last;
            spread.left = section;
          } else if (pageSpread === "right") {
            const spread = last.center || last.right || rtl && i3 ? newSpread() : last;
            spread.right = section;
          } else if (ltr) {
            if (last.center || last.right) newSpread().left = section;
            else if (last.left || !i3) last.right = section;
            else last.left = section;
          } else {
            if (last.center || last.left) newSpread().right = section;
            else if (last.right || !i3) last.left = section;
            else last.right = section;
          }
          return arr;
        }, [{}]));
      }
      get index() {
        const spread = __privateGet(this, _spreads)[__privateGet(this, _index)];
        const section = spread?.center ?? (this.side === "left" ? spread.left ?? spread.right : spread.right ?? spread.left);
        return this.book.sections.indexOf(section);
      }
      getSpreadOf(section) {
        const spreads = __privateGet(this, _spreads);
        for (let index = 0; index < spreads.length; index++) {
          const { left, right, center } = spreads[index];
          if (left === section) return { index, side: "left" };
          if (right === section) return { index, side: "right" };
          if (center === section) return { index, side: "center" };
        }
      }
      async goToSpread(index, side, reason) {
        if (index < 0 || index > __privateGet(this, _spreads).length - 1) return;
        if (index === __privateGet(this, _index)) {
          __privateMethod(this, _FixedLayout_instances, render_fn).call(this, side);
          return;
        }
        __privateSet(this, _index, index);
        const spread = __privateGet(this, _spreads)[index];
        if (spread.center) {
          const index2 = this.book.sections.indexOf(spread.center);
          const src = await spread.center?.load?.();
          await __privateMethod(this, _FixedLayout_instances, showSpread_fn).call(this, { center: { index: index2, src } });
        } else {
          const indexL = this.book.sections.indexOf(spread.left);
          const indexR = this.book.sections.indexOf(spread.right);
          const srcL = await spread.left?.load?.();
          const srcR = await spread.right?.load?.();
          const left = { index: indexL, src: srcL };
          const right = { index: indexR, src: srcR };
          await __privateMethod(this, _FixedLayout_instances, showSpread_fn).call(this, { left, right, side });
        }
        __privateMethod(this, _FixedLayout_instances, reportLocation_fn).call(this, reason);
      }
      async select(target) {
        await this.goTo(target);
      }
      async goTo(target) {
        const { book } = this;
        const resolved = await target;
        const section = book.sections[resolved.index];
        if (!section) return;
        const { index, side } = this.getSpreadOf(section);
        await this.goToSpread(index, side);
      }
      async next() {
        const s3 = this.rtl ? __privateMethod(this, _FixedLayout_instances, goLeft_fn).call(this) : __privateMethod(this, _FixedLayout_instances, goRight_fn).call(this);
        if (s3) __privateMethod(this, _FixedLayout_instances, reportLocation_fn).call(this, "page");
        else return this.goToSpread(__privateGet(this, _index) + 1, this.rtl ? "right" : "left", "page");
      }
      async prev() {
        const s3 = this.rtl ? __privateMethod(this, _FixedLayout_instances, goRight_fn).call(this) : __privateMethod(this, _FixedLayout_instances, goLeft_fn).call(this);
        if (s3) __privateMethod(this, _FixedLayout_instances, reportLocation_fn).call(this, "page");
        else return this.goToSpread(__privateGet(this, _index) - 1, this.rtl ? "left" : "right", "page");
      }
      getContents() {
        return Array.from(__privateGet(this, _root).querySelectorAll("iframe"), (frame) => ({
          doc: frame.contentDocument
          // TODO: index, overlayer
        }));
      }
      destroy() {
        __privateGet(this, _observer).unobserve(this);
      }
    };
    _root = new WeakMap();
    _observer = new WeakMap();
    _spreads = new WeakMap();
    _index = new WeakMap();
    _portrait = new WeakMap();
    _left = new WeakMap();
    _right = new WeakMap();
    _center = new WeakMap();
    _side = new WeakMap();
    _zoom = new WeakMap();
    _FixedLayout_instances = new WeakSet();
    createFrame_fn = async function({ index, src: srcOption }) {
      const srcOptionIsString = typeof srcOption === "string";
      const src = srcOptionIsString ? srcOption : srcOption?.src;
      const onZoom = srcOptionIsString ? null : srcOption?.onZoom;
      const element = document.createElement("div");
      const iframe = document.createElement("iframe");
      element.append(iframe);
      Object.assign(iframe.style, {
        border: "0",
        display: "none",
        overflow: "hidden"
      });
      iframe.setAttribute("sandbox", "allow-same-origin allow-scripts");
      iframe.setAttribute("scrolling", "no");
      iframe.setAttribute("part", "filter");
      __privateGet(this, _root).append(element);
      if (!src) return { blank: true, element, iframe };
      return new Promise((resolve) => {
        iframe.addEventListener("load", () => {
          const doc = iframe.contentDocument;
          this.dispatchEvent(new CustomEvent("load", { detail: { doc, index } }));
          const { width, height } = getViewport(doc, this.defaultViewport);
          resolve({
            element,
            iframe,
            width: parseFloat(width),
            height: parseFloat(height),
            onZoom
          });
        }, { once: true });
        iframe.src = src;
      });
    };
    render_fn = function(side = __privateGet(this, _side)) {
      if (!side) return;
      const left = __privateGet(this, _left) ?? {};
      const right = __privateGet(this, _center) ?? __privateGet(this, _right);
      const target = side === "left" ? left : right;
      const { width, height } = this.getBoundingClientRect();
      const portrait = this.spread !== "both" && this.spread !== "portrait" && height > width;
      __privateSet(this, _portrait, portrait);
      const blankWidth = left.width ?? right.width;
      const blankHeight = left.height ?? right.height;
      const scale = typeof __privateGet(this, _zoom) === "number" && !isNaN(__privateGet(this, _zoom)) ? __privateGet(this, _zoom) : __privateGet(this, _zoom) === "fit-width" ? portrait || __privateGet(this, _center) ? width / (target.width ?? blankWidth) : width / ((left.width ?? blankWidth) + (right.width ?? blankWidth)) : portrait || __privateGet(this, _center) ? Math.min(
        width / (target.width ?? blankWidth),
        height / (target.height ?? blankHeight)
      ) : Math.min(
        width / ((left.width ?? blankWidth) + (right.width ?? blankWidth)),
        height / Math.max(
          left.height ?? blankHeight,
          right.height ?? blankHeight
        )
      );
      const transform = (frame) => {
        let { element, iframe, width: width2, height: height2, blank, onZoom } = frame;
        if (onZoom) onZoom({ doc: frame.iframe.contentDocument, scale });
        const iframeScale = onZoom ? scale : 1;
        Object.assign(iframe.style, {
          width: `${width2 * iframeScale}px`,
          height: `${height2 * iframeScale}px`,
          transform: onZoom ? "none" : `scale(${scale})`,
          transformOrigin: "top left",
          display: blank ? "none" : "block"
        });
        Object.assign(element.style, {
          width: `${(width2 ?? blankWidth) * scale}px`,
          height: `${(height2 ?? blankHeight) * scale}px`,
          overflow: "hidden",
          display: "block",
          flexShrink: "0",
          marginBlock: "auto"
        });
        if (portrait && frame !== target) {
          element.style.display = "none";
        }
      };
      if (__privateGet(this, _center)) {
        transform(__privateGet(this, _center));
      } else {
        transform(left);
        transform(right);
      }
    };
    showSpread_fn = async function({ left, right, center, side }) {
      __privateGet(this, _root).replaceChildren();
      __privateSet(this, _left, null);
      __privateSet(this, _right, null);
      __privateSet(this, _center, null);
      if (center) {
        __privateSet(this, _center, await __privateMethod(this, _FixedLayout_instances, createFrame_fn).call(this, center));
        __privateSet(this, _side, "center");
        __privateMethod(this, _FixedLayout_instances, render_fn).call(this);
      } else {
        __privateSet(this, _left, await __privateMethod(this, _FixedLayout_instances, createFrame_fn).call(this, left));
        __privateSet(this, _right, await __privateMethod(this, _FixedLayout_instances, createFrame_fn).call(this, right));
        __privateSet(this, _side, __privateGet(this, _left).blank ? "right" : __privateGet(this, _right).blank ? "left" : side);
        __privateMethod(this, _FixedLayout_instances, render_fn).call(this);
      }
    };
    goLeft_fn = function() {
      if (__privateGet(this, _center) || __privateGet(this, _left)?.blank) return;
      if (__privateGet(this, _portrait) && __privateGet(this, _left)?.element?.style?.display === "none") {
        __privateGet(this, _right).element.style.display = "none";
        __privateGet(this, _left).element.style.display = "block";
        __privateSet(this, _side, "left");
        return true;
      }
    };
    goRight_fn = function() {
      if (__privateGet(this, _center) || __privateGet(this, _right)?.blank) return;
      if (__privateGet(this, _portrait) && __privateGet(this, _right)?.element?.style?.display === "none") {
        __privateGet(this, _left).element.style.display = "none";
        __privateGet(this, _right).element.style.display = "block";
        __privateSet(this, _side, "right");
        return true;
      }
    };
    reportLocation_fn = function(reason) {
      this.dispatchEvent(new CustomEvent("relocate", { detail: { reason, range: null, index: this.index, fraction: 0, size: 1 } }));
    };
    __publicField(FixedLayout, "observedAttributes", ["zoom"]);
    customElements.define("foliate-fxl", FixedLayout);
  }
});

// node_modules/foliate-js/paginator.js
var paginator_exports = {};
__export(paginator_exports, {
  Paginator: () => Paginator
});
var wait, debounce, lerp, easeOutQuad, animate, uncollapse, makeRange, bisectNode, SHOW_ELEMENT, SHOW_TEXT, SHOW_CDATA_SECTION, FILTER_ACCEPT, FILTER_REJECT, FILTER_SKIP, filter2, getBoundingClientRect, getVisibleRange, selectionIsBackward, setSelectionTo, getDirection, getBackground, makeMarginals, setStylesImportant, _observer2, _element, _iframe, _contentRange, _overlayer, _vertical, _rtl, _column, _size, _layout, View, _root2, _observer3, _top, _background, _container, _header, _footer, _view, _vertical2, _rtl2, _margin, _index2, _anchor, _justAnchored, _locked, _styles, _styleMap, _mediaQuery, _mediaQueryListener, _scrollBounds, _touchState, _touchScrolled, _lastVisibleRange, _Paginator_instances, createView_fn, replaceBackground_fn, beforeRender_fn, onTouchStart_fn, onTouchMove_fn, onTouchEnd_fn, getRectMapper_fn, scrollToRect_fn, scrollTo_fn, scrollToPage_fn, scrollToAnchor_fn, getVisibleRange_fn, afterScroll_fn, display_fn, canGoToIndex_fn, goTo_fn, scrollPrev_fn, scrollNext_fn, adjacentIndex_fn, turnPage_fn, Paginator;
var init_paginator = __esm({
  "node_modules/foliate-js/paginator.js"() {
    wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    debounce = (f3, wait2, immediate) => {
      let timeout;
      return (...args) => {
        const later = () => {
          timeout = null;
          if (!immediate) f3(...args);
        };
        const callNow = immediate && !timeout;
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(later, wait2);
        if (callNow) f3(...args);
      };
    };
    lerp = (min, max, x3) => x3 * (max - min) + min;
    easeOutQuad = (x3) => 1 - (1 - x3) * (1 - x3);
    animate = (a3, b3, duration, ease, render) => new Promise((resolve) => {
      let start;
      const step = (now) => {
        start ?? (start = now);
        const fraction = Math.min(1, (now - start) / duration);
        render(lerp(a3, b3, ease(fraction)));
        if (fraction < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
    uncollapse = (range) => {
      if (!range?.collapsed) return range;
      const { endOffset, endContainer } = range;
      if (endContainer.nodeType === 1) {
        const node = endContainer.childNodes[endOffset];
        if (node?.nodeType === 1) return node;
        return endContainer;
      }
      if (endOffset + 1 < endContainer.length) range.setEnd(endContainer, endOffset + 1);
      else if (endOffset > 1) range.setStart(endContainer, endOffset - 1);
      else return endContainer.parentNode;
      return range;
    };
    makeRange = (doc, node, start, end = start) => {
      const range = doc.createRange();
      range.setStart(node, start);
      range.setEnd(node, end);
      return range;
    };
    bisectNode = (doc, node, cb, start = 0, end = node.nodeValue.length) => {
      if (end - start === 1) {
        const result2 = cb(makeRange(doc, node, start), makeRange(doc, node, end));
        return result2 < 0 ? start : end;
      }
      const mid = Math.floor(start + (end - start) / 2);
      const result = cb(makeRange(doc, node, start, mid), makeRange(doc, node, mid, end));
      return result < 0 ? bisectNode(doc, node, cb, start, mid) : result > 0 ? bisectNode(doc, node, cb, mid, end) : mid;
    };
    ({
      SHOW_ELEMENT,
      SHOW_TEXT,
      SHOW_CDATA_SECTION,
      FILTER_ACCEPT,
      FILTER_REJECT,
      FILTER_SKIP
    } = NodeFilter);
    filter2 = SHOW_ELEMENT | SHOW_TEXT | SHOW_CDATA_SECTION;
    getBoundingClientRect = (target) => {
      let top = Infinity, right = -Infinity, left = Infinity, bottom = -Infinity;
      for (const rect of target.getClientRects()) {
        left = Math.min(left, rect.left);
        top = Math.min(top, rect.top);
        right = Math.max(right, rect.right);
        bottom = Math.max(bottom, rect.bottom);
      }
      return new DOMRect(left, top, right - left, bottom - top);
    };
    getVisibleRange = (doc, start, end, mapRect) => {
      const acceptNode2 = (node) => {
        const name = node.localName?.toLowerCase();
        if (name === "script" || name === "style") return FILTER_REJECT;
        if (node.nodeType === 1) {
          const { left, right } = mapRect(node.getBoundingClientRect());
          if (right < start || left > end) return FILTER_REJECT;
          if (left >= start && right <= end) return FILTER_ACCEPT;
        } else {
          if (!node.nodeValue?.trim()) return FILTER_SKIP;
          const range2 = doc.createRange();
          range2.selectNodeContents(node);
          const { left, right } = mapRect(range2.getBoundingClientRect());
          if (right >= start && left <= end) return FILTER_ACCEPT;
        }
        return FILTER_SKIP;
      };
      const walker = doc.createTreeWalker(doc.body, filter2, { acceptNode: acceptNode2 });
      const nodes = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode())
        nodes.push(node);
      const from = nodes[0] ?? doc.body;
      const to = nodes[nodes.length - 1] ?? from;
      const startOffset = from.nodeType === 1 ? 0 : bisectNode(doc, from, (a3, b3) => {
        const p3 = mapRect(getBoundingClientRect(a3));
        const q2 = mapRect(getBoundingClientRect(b3));
        if (p3.right < start && q2.left > start) return 0;
        return q2.left > start ? -1 : 1;
      });
      const endOffset = to.nodeType === 1 ? 0 : bisectNode(doc, to, (a3, b3) => {
        const p3 = mapRect(getBoundingClientRect(a3));
        const q2 = mapRect(getBoundingClientRect(b3));
        if (p3.right < end && q2.left > end) return 0;
        return q2.left > end ? -1 : 1;
      });
      const range = doc.createRange();
      range.setStart(from, startOffset);
      range.setEnd(to, endOffset);
      return range;
    };
    selectionIsBackward = (sel) => {
      const range = document.createRange();
      range.setStart(sel.anchorNode, sel.anchorOffset);
      range.setEnd(sel.focusNode, sel.focusOffset);
      return range.collapsed;
    };
    setSelectionTo = (target, collapse2) => {
      let range;
      if (target.startContainer) range = target.cloneRange();
      else if (target.nodeType) {
        range = document.createRange();
        range.selectNode(target);
      }
      if (range) {
        const sel = range.startContainer.ownerDocument.defaultView.getSelection();
        sel.removeAllRanges();
        if (collapse2 === -1) range.collapse(true);
        else if (collapse2 === 1) range.collapse();
        sel.addRange(range);
      }
    };
    getDirection = (doc) => {
      const { defaultView } = doc;
      const { writingMode, direction } = defaultView.getComputedStyle(doc.body);
      const vertical = writingMode === "vertical-rl" || writingMode === "vertical-lr";
      const rtl = doc.body.dir === "rtl" || direction === "rtl" || doc.documentElement.dir === "rtl";
      return { vertical, rtl };
    };
    getBackground = (doc) => {
      const bodyStyle = doc.defaultView.getComputedStyle(doc.body);
      return bodyStyle.backgroundColor === "rgba(0, 0, 0, 0)" && bodyStyle.backgroundImage === "none" ? doc.defaultView.getComputedStyle(doc.documentElement).background : bodyStyle.background;
    };
    makeMarginals = (length, part) => Array.from({ length }, () => {
      const div = document.createElement("div");
      const child = document.createElement("div");
      div.append(child);
      child.setAttribute("part", part);
      return div;
    });
    setStylesImportant = (el, styles) => {
      const { style: style2 } = el;
      for (const [k3, v3] of Object.entries(styles)) style2.setProperty(k3, v3, "important");
    };
    View = class {
      constructor({ container, onExpand }) {
        __privateAdd(this, _observer2, new ResizeObserver(() => this.expand()));
        __privateAdd(this, _element, document.createElement("div"));
        __privateAdd(this, _iframe, document.createElement("iframe"));
        __privateAdd(this, _contentRange, document.createRange());
        __privateAdd(this, _overlayer);
        __privateAdd(this, _vertical, false);
        __privateAdd(this, _rtl, false);
        __privateAdd(this, _column, true);
        __privateAdd(this, _size);
        __privateAdd(this, _layout, {});
        this.container = container;
        this.onExpand = onExpand;
        __privateGet(this, _iframe).setAttribute("part", "filter");
        __privateGet(this, _element).append(__privateGet(this, _iframe));
        Object.assign(__privateGet(this, _element).style, {
          boxSizing: "content-box",
          position: "relative",
          overflow: "hidden",
          flex: "0 0 auto",
          width: "100%",
          height: "100%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center"
        });
        Object.assign(__privateGet(this, _iframe).style, {
          overflow: "hidden",
          border: "0",
          display: "none",
          width: "100%",
          height: "100%"
        });
        __privateGet(this, _iframe).setAttribute("sandbox", "allow-same-origin allow-scripts");
        __privateGet(this, _iframe).setAttribute("scrolling", "no");
      }
      get element() {
        return __privateGet(this, _element);
      }
      get document() {
        return __privateGet(this, _iframe).contentDocument;
      }
      async load(src, afterLoad, beforeRender) {
        if (typeof src !== "string") throw new Error(`${src} is not string`);
        return new Promise((resolve) => {
          __privateGet(this, _iframe).addEventListener("load", () => {
            const doc = this.document;
            afterLoad?.(doc);
            __privateGet(this, _iframe).style.display = "block";
            const { vertical, rtl } = getDirection(doc);
            this.docBackground = getBackground(doc);
            doc.body.style.background = "none";
            const background = this.docBackground;
            __privateGet(this, _iframe).style.display = "none";
            __privateSet(this, _vertical, vertical);
            __privateSet(this, _rtl, rtl);
            __privateGet(this, _contentRange).selectNodeContents(doc.body);
            const layout = beforeRender?.({ vertical, rtl, background });
            __privateGet(this, _iframe).style.display = "block";
            this.render(layout);
            __privateGet(this, _observer2).observe(doc.body);
            doc.fonts.ready.then(() => this.expand());
            resolve();
          }, { once: true });
          __privateGet(this, _iframe).src = src;
        });
      }
      render(layout) {
        if (!layout || !this.document) return;
        __privateSet(this, _column, layout.flow !== "scrolled");
        __privateSet(this, _layout, layout);
        if (__privateGet(this, _column)) this.columnize(layout);
        else this.scrolled(layout);
      }
      scrolled({ margin, gap, columnWidth }) {
        const vertical = __privateGet(this, _vertical);
        const doc = this.document;
        setStylesImportant(doc.documentElement, {
          "box-sizing": "border-box",
          "padding": vertical ? `${margin * 1.5}px ${gap}px` : `0 ${gap}px`,
          "column-width": "auto",
          "height": "auto",
          "width": "auto"
        });
        setStylesImportant(doc.body, {
          [vertical ? "max-height" : "max-width"]: `${columnWidth}px`,
          "margin": "auto"
        });
        this.setImageSize();
        this.expand();
      }
      columnize({ width, height, margin, gap, columnWidth }) {
        const vertical = __privateGet(this, _vertical);
        __privateSet(this, _size, vertical ? height : width);
        const doc = this.document;
        setStylesImportant(doc.documentElement, {
          "box-sizing": "border-box",
          "column-width": `${Math.trunc(columnWidth)}px`,
          "column-gap": vertical ? `${margin}px` : `${gap}px`,
          "column-fill": "auto",
          ...vertical ? { "width": `${width}px` } : { "height": `${height}px` },
          "padding": vertical ? `${margin / 2}px ${gap}px` : `0 ${gap / 2}px`,
          "overflow": "hidden",
          // force wrap long words
          "overflow-wrap": "break-word",
          // reset some potentially problematic props
          "position": "static",
          "border": "0",
          "margin": "0",
          "max-height": "none",
          "max-width": "none",
          "min-height": "none",
          "min-width": "none",
          // fix glyph clipping in WebKit
          "-webkit-line-box-contain": "block glyphs replaced"
        });
        setStylesImportant(doc.body, {
          "max-height": "none",
          "max-width": "none",
          "margin": "0"
        });
        this.setImageSize();
        this.expand();
      }
      setImageSize() {
        const { width, height, margin } = __privateGet(this, _layout);
        const vertical = __privateGet(this, _vertical);
        const doc = this.document;
        for (const el of doc.body.querySelectorAll("img, svg, video")) {
          const { maxHeight, maxWidth } = doc.defaultView.getComputedStyle(el);
          setStylesImportant(el, {
            "max-height": vertical ? maxHeight !== "none" && maxHeight !== "0px" ? maxHeight : "100%" : `${height - margin * 2}px`,
            "max-width": vertical ? `${width - margin * 2}px` : maxWidth !== "none" && maxWidth !== "0px" ? maxWidth : "100%",
            "object-fit": "contain",
            "page-break-inside": "avoid",
            "break-inside": "avoid",
            "box-sizing": "border-box"
          });
        }
      }
      expand() {
        const { documentElement } = this.document;
        if (__privateGet(this, _column)) {
          const side = __privateGet(this, _vertical) ? "height" : "width";
          const otherSide = __privateGet(this, _vertical) ? "width" : "height";
          const contentRect = __privateGet(this, _contentRange).getBoundingClientRect();
          const rootRect = documentElement.getBoundingClientRect();
          const contentStart = __privateGet(this, _vertical) ? 0 : __privateGet(this, _rtl) ? rootRect.right - contentRect.right : contentRect.left - rootRect.left;
          const contentSize = contentStart + contentRect[side];
          const pageCount = Math.ceil(contentSize / __privateGet(this, _size));
          const expandedSize = pageCount * __privateGet(this, _size);
          __privateGet(this, _element).style.padding = "0";
          __privateGet(this, _iframe).style[side] = `${expandedSize}px`;
          __privateGet(this, _element).style[side] = `${expandedSize + __privateGet(this, _size) * 2}px`;
          __privateGet(this, _iframe).style[otherSide] = "100%";
          __privateGet(this, _element).style[otherSide] = "100%";
          documentElement.style[side] = `${__privateGet(this, _size)}px`;
          if (__privateGet(this, _overlayer)) {
            __privateGet(this, _overlayer).element.style.margin = "0";
            __privateGet(this, _overlayer).element.style.left = __privateGet(this, _vertical) ? "0" : `${__privateGet(this, _size)}px`;
            __privateGet(this, _overlayer).element.style.top = __privateGet(this, _vertical) ? `${__privateGet(this, _size)}px` : "0";
            __privateGet(this, _overlayer).element.style[side] = `${expandedSize}px`;
            __privateGet(this, _overlayer).redraw();
          }
        } else {
          const side = __privateGet(this, _vertical) ? "width" : "height";
          const otherSide = __privateGet(this, _vertical) ? "height" : "width";
          const contentSize = documentElement.getBoundingClientRect()[side];
          const expandedSize = contentSize;
          const { margin, gap } = __privateGet(this, _layout);
          const padding = __privateGet(this, _vertical) ? `0 ${gap}px` : `${margin}px 0`;
          __privateGet(this, _element).style.padding = padding;
          __privateGet(this, _iframe).style[side] = `${expandedSize}px`;
          __privateGet(this, _element).style[side] = `${expandedSize}px`;
          __privateGet(this, _iframe).style[otherSide] = "100%";
          __privateGet(this, _element).style[otherSide] = "100%";
          if (__privateGet(this, _overlayer)) {
            __privateGet(this, _overlayer).element.style.margin = padding;
            __privateGet(this, _overlayer).element.style.left = "0";
            __privateGet(this, _overlayer).element.style.top = "0";
            __privateGet(this, _overlayer).element.style[side] = `${expandedSize}px`;
            __privateGet(this, _overlayer).redraw();
          }
        }
        this.onExpand();
      }
      set overlayer(overlayer) {
        __privateSet(this, _overlayer, overlayer);
        __privateGet(this, _element).append(overlayer.element);
      }
      get overlayer() {
        return __privateGet(this, _overlayer);
      }
      destroy() {
        if (this.document) __privateGet(this, _observer2).unobserve(this.document.body);
      }
    };
    _observer2 = new WeakMap();
    _element = new WeakMap();
    _iframe = new WeakMap();
    _contentRange = new WeakMap();
    _overlayer = new WeakMap();
    _vertical = new WeakMap();
    _rtl = new WeakMap();
    _column = new WeakMap();
    _size = new WeakMap();
    _layout = new WeakMap();
    Paginator = class extends HTMLElement {
      constructor() {
        super();
        __privateAdd(this, _Paginator_instances);
        __privateAdd(this, _root2, this.attachShadow({ mode: "closed" }));
        __privateAdd(this, _observer3, new ResizeObserver(() => this.render()));
        __privateAdd(this, _top);
        __privateAdd(this, _background);
        __privateAdd(this, _container);
        __privateAdd(this, _header);
        __privateAdd(this, _footer);
        __privateAdd(this, _view);
        __privateAdd(this, _vertical2, false);
        __privateAdd(this, _rtl2, false);
        __privateAdd(this, _margin, 0);
        __privateAdd(this, _index2, -1);
        __privateAdd(this, _anchor, 0);
        // anchor view to a fraction (0-1), Range, or Element
        __privateAdd(this, _justAnchored, false);
        __privateAdd(this, _locked, false);
        // while true, prevent any further navigation
        __privateAdd(this, _styles);
        __privateAdd(this, _styleMap, /* @__PURE__ */ new WeakMap());
        __privateAdd(this, _mediaQuery, matchMedia("(prefers-color-scheme: dark)"));
        __privateAdd(this, _mediaQueryListener);
        __privateAdd(this, _scrollBounds);
        __privateAdd(this, _touchState);
        __privateAdd(this, _touchScrolled);
        __privateAdd(this, _lastVisibleRange);
        __privateGet(this, _root2).innerHTML = `<style>
        :host {
            display: block;
            container-type: size;
        }
        :host, #top {
            box-sizing: border-box;
            position: relative;
            overflow: hidden;
            width: 100%;
            height: 100%;
        }
        #top {
            --_gap: 7%;
            --_margin: 48px;
            --_max-inline-size: 720px;
            --_max-block-size: 1440px;
            --_max-column-count: 2;
            --_max-column-count-portrait: 1;
            --_max-column-count-spread: var(--_max-column-count);
            --_half-gap: calc(var(--_gap) / 2);
            --_max-width: calc(var(--_max-inline-size) * var(--_max-column-count-spread));
            --_max-height: var(--_max-block-size);
            display: grid;
            grid-template-columns:
                minmax(var(--_half-gap), 1fr)
                var(--_half-gap)
                minmax(0, calc(var(--_max-width) - var(--_gap)))
                var(--_half-gap)
                minmax(var(--_half-gap), 1fr);
            grid-template-rows:
                minmax(var(--_margin), 1fr)
                minmax(0, var(--_max-height))
                minmax(var(--_margin), 1fr);
            &.vertical {
                --_max-column-count-spread: var(--_max-column-count-portrait);
                --_max-width: var(--_max-block-size);
                --_max-height: calc(var(--_max-inline-size) * var(--_max-column-count-spread));
            }
            @container (orientation: portrait) {
                & {
                    --_max-column-count-spread: var(--_max-column-count-portrait);
                }
                &.vertical {
                    --_max-column-count-spread: var(--_max-column-count);
                }
            }
        }
        #background {
            grid-column: 1 / -1;
            grid-row: 1 / -1;
        }
        #container {
            grid-column: 2 / 5;
            grid-row: 2;
            overflow: hidden;
        }
        :host([flow="scrolled"]) #container {
            grid-column: 1 / -1;
            grid-row: 1 / -1;
            overflow: auto;
        }
        #header {
            grid-column: 3 / 4;
            grid-row: 1;
        }
        #footer {
            grid-column: 3 / 4;
            grid-row: 3;
            align-self: end;
        }
        #header, #footer {
            display: grid;
            height: var(--_margin);
        }
        :is(#header, #footer) > * {
            display: flex;
            align-items: center;
            min-width: 0;
        }
        :is(#header, #footer) > * > * {
            width: 100%;
            overflow: hidden;
            white-space: nowrap;
            text-overflow: ellipsis;
            text-align: center;
            font-size: .75em;
            opacity: .6;
        }
        </style>
        <div id="top">
            <div id="background" part="filter"></div>
            <div id="header"></div>
            <div id="container" part="container"></div>
            <div id="footer"></div>
        </div>
        `;
        __privateSet(this, _top, __privateGet(this, _root2).getElementById("top"));
        __privateSet(this, _background, __privateGet(this, _root2).getElementById("background"));
        __privateSet(this, _container, __privateGet(this, _root2).getElementById("container"));
        __privateSet(this, _header, __privateGet(this, _root2).getElementById("header"));
        __privateSet(this, _footer, __privateGet(this, _root2).getElementById("footer"));
        __privateGet(this, _observer3).observe(__privateGet(this, _container));
        __privateGet(this, _container).addEventListener("scroll", () => this.dispatchEvent(new Event("scroll")));
        __privateGet(this, _container).addEventListener("scroll", debounce(() => {
          if (this.scrolled) {
            if (__privateGet(this, _justAnchored)) __privateSet(this, _justAnchored, false);
            else __privateMethod(this, _Paginator_instances, afterScroll_fn).call(this, "scroll");
          }
        }, 250));
        const opts = { passive: false };
        this.addEventListener("touchstart", __privateMethod(this, _Paginator_instances, onTouchStart_fn).bind(this), opts);
        this.addEventListener("touchmove", __privateMethod(this, _Paginator_instances, onTouchMove_fn).bind(this), opts);
        this.addEventListener("touchend", __privateMethod(this, _Paginator_instances, onTouchEnd_fn).bind(this));
        this.addEventListener("load", ({ detail: { doc } }) => {
          doc.addEventListener("touchstart", __privateMethod(this, _Paginator_instances, onTouchStart_fn).bind(this), opts);
          doc.addEventListener("touchmove", __privateMethod(this, _Paginator_instances, onTouchMove_fn).bind(this), opts);
          doc.addEventListener("touchend", __privateMethod(this, _Paginator_instances, onTouchEnd_fn).bind(this));
        });
        this.addEventListener("relocate", ({ detail }) => {
          if (detail.reason === "selection") setSelectionTo(__privateGet(this, _anchor), 0);
          else if (detail.reason === "navigation") {
            if (__privateGet(this, _anchor) === 1) setSelectionTo(detail.range, 1);
            else if (typeof __privateGet(this, _anchor) === "number")
              setSelectionTo(detail.range, -1);
            else setSelectionTo(__privateGet(this, _anchor), -1);
          }
        });
        const checkPointerSelection = debounce((range, sel) => {
          if (!sel.rangeCount) return;
          const selRange = sel.getRangeAt(0);
          const backward = selectionIsBackward(sel);
          if (backward && selRange.compareBoundaryPoints(Range.START_TO_START, range) < 0)
            this.prev();
          else if (!backward && selRange.compareBoundaryPoints(Range.END_TO_END, range) > 0)
            this.next();
        }, 700);
        this.addEventListener("load", ({ detail: { doc } }) => {
          let isPointerSelecting = false;
          doc.addEventListener("pointerdown", () => isPointerSelecting = true);
          doc.addEventListener("pointerup", () => isPointerSelecting = false);
          let isKeyboardSelecting = false;
          doc.addEventListener("keydown", () => isKeyboardSelecting = true);
          doc.addEventListener("keyup", () => isKeyboardSelecting = false);
          doc.addEventListener("selectionchange", () => {
            if (this.scrolled) return;
            const range = __privateGet(this, _lastVisibleRange);
            if (!range) return;
            const sel = doc.getSelection();
            if (!sel.rangeCount) return;
            if (isPointerSelecting && sel.type === "Range")
              checkPointerSelection(range, sel);
            else if (isKeyboardSelecting) {
              const selRange = sel.getRangeAt(0).cloneRange();
              const backward = selectionIsBackward(sel);
              if (!backward) selRange.collapse();
              __privateMethod(this, _Paginator_instances, scrollToAnchor_fn).call(this, selRange);
            }
          });
          doc.addEventListener("focusin", (e3) => this.scrolled ? null : (
            // NOTE: `requestAnimationFrame` is needed in WebKit
            requestAnimationFrame(() => __privateMethod(this, _Paginator_instances, scrollToAnchor_fn).call(this, e3.target))
          ));
        });
        __privateSet(this, _mediaQueryListener, () => {
          if (!__privateGet(this, _view)) return;
          __privateMethod(this, _Paginator_instances, replaceBackground_fn).call(this, __privateGet(this, _view).docBackground, this.columnCount);
        });
        __privateGet(this, _mediaQuery).addEventListener("change", __privateGet(this, _mediaQueryListener));
      }
      attributeChangedCallback(name, _2, value) {
        switch (name) {
          case "flow":
            this.render();
            break;
          case "gap":
          case "margin":
          case "max-block-size":
          case "max-column-count":
            __privateGet(this, _top).style.setProperty("--_" + name, value);
            this.render();
            break;
          case "max-inline-size":
            __privateGet(this, _top).style.setProperty("--_" + name, value);
            this.render();
            break;
        }
      }
      open(book) {
        this.bookDir = book.dir;
        this.sections = book.sections;
        book.transformTarget?.addEventListener("data", ({ detail }) => {
          if (detail.type !== "text/css") return;
          const w2 = innerWidth;
          const h3 = innerHeight;
          detail.data = Promise.resolve(detail.data).then((data) => data.replace(/(?<=[{\s;])-epub-/gi, "").replace(/(\d*\.?\d+)vw/gi, (_2, d2) => parseFloat(d2) * w2 / 100 + "px").replace(/(\d*\.?\d+)vh/gi, (_2, d2) => parseFloat(d2) * h3 / 100 + "px").replace(/page-break-(after|before|inside)\s*:/gi, (_2, x3) => `-webkit-column-break-${x3}:`).replace(/break-(after|before|inside)\s*:\s*(avoid-)?page/gi, (_2, x3, y3) => `break-${x3}: ${y3 ?? ""}column`));
        });
      }
      render() {
        if (!__privateGet(this, _view)) return;
        __privateGet(this, _view).render(__privateMethod(this, _Paginator_instances, beforeRender_fn).call(this, {
          vertical: __privateGet(this, _vertical2),
          rtl: __privateGet(this, _rtl2)
        }));
        __privateMethod(this, _Paginator_instances, scrollToAnchor_fn).call(this, __privateGet(this, _anchor));
      }
      get scrolled() {
        return this.getAttribute("flow") === "scrolled";
      }
      get scrollProp() {
        const { scrolled } = this;
        return __privateGet(this, _vertical2) ? scrolled ? "scrollLeft" : "scrollTop" : scrolled ? "scrollTop" : "scrollLeft";
      }
      get sideProp() {
        const { scrolled } = this;
        return __privateGet(this, _vertical2) ? scrolled ? "width" : "height" : scrolled ? "height" : "width";
      }
      get size() {
        return __privateGet(this, _container).getBoundingClientRect()[this.sideProp];
      }
      get viewSize() {
        return __privateGet(this, _view).element.getBoundingClientRect()[this.sideProp];
      }
      get start() {
        return Math.abs(__privateGet(this, _container)[this.scrollProp]);
      }
      get end() {
        return this.start + this.size;
      }
      get page() {
        return Math.floor((this.start + this.end) / 2 / this.size);
      }
      get pages() {
        return Math.round(this.viewSize / this.size);
      }
      // this is the current position of the container
      get containerPosition() {
        return __privateGet(this, _container)[this.scrollProp];
      }
      // this is the new position of the containr
      set containerPosition(newVal) {
        __privateGet(this, _container)[this.scrollProp] = newVal;
      }
      scrollBy(dx, dy) {
        const delta = __privateGet(this, _vertical2) ? dy : dx;
        const [offset, a3, b3] = __privateGet(this, _scrollBounds);
        const rtl = __privateGet(this, _rtl2);
        const min = rtl ? offset - b3 : offset - a3;
        const max = rtl ? offset + a3 : offset + b3;
        this.containerPosition = Math.max(min, Math.min(
          max,
          this.containerPosition + delta
        ));
      }
      snap(vx, vy) {
        const velocity = __privateGet(this, _vertical2) ? vy : vx;
        const [offset, a3, b3] = __privateGet(this, _scrollBounds);
        const { start, end, pages, size } = this;
        const min = Math.abs(offset) - a3;
        const max = Math.abs(offset) + b3;
        const d2 = velocity * (__privateGet(this, _rtl2) ? -size : size);
        const page = Math.floor(
          Math.max(min, Math.min(max, (start + end) / 2 + (isNaN(d2) ? 0 : d2))) / size
        );
        __privateMethod(this, _Paginator_instances, scrollToPage_fn).call(this, page, "snap").then(() => {
          const dir = page <= 0 ? -1 : page >= pages - 1 ? 1 : null;
          if (dir) return __privateMethod(this, _Paginator_instances, goTo_fn).call(this, {
            index: __privateMethod(this, _Paginator_instances, adjacentIndex_fn).call(this, dir),
            anchor: dir < 0 ? () => 1 : () => 0
          });
        });
      }
      async scrollToAnchor(anchor, select) {
        return __privateMethod(this, _Paginator_instances, scrollToAnchor_fn).call(this, anchor, select ? "selection" : "navigation");
      }
      async goTo(target) {
        if (__privateGet(this, _locked)) return;
        const resolved = await target;
        if (__privateMethod(this, _Paginator_instances, canGoToIndex_fn).call(this, resolved.index)) return __privateMethod(this, _Paginator_instances, goTo_fn).call(this, resolved);
      }
      get atStart() {
        return __privateMethod(this, _Paginator_instances, adjacentIndex_fn).call(this, -1) == null && this.page <= 1;
      }
      get atEnd() {
        return __privateMethod(this, _Paginator_instances, adjacentIndex_fn).call(this, 1) == null && this.page >= this.pages - 2;
      }
      async prev(distance) {
        return await __privateMethod(this, _Paginator_instances, turnPage_fn).call(this, -1, distance);
      }
      async next(distance) {
        return await __privateMethod(this, _Paginator_instances, turnPage_fn).call(this, 1, distance);
      }
      prevSection() {
        return this.goTo({ index: __privateMethod(this, _Paginator_instances, adjacentIndex_fn).call(this, -1) });
      }
      nextSection() {
        return this.goTo({ index: __privateMethod(this, _Paginator_instances, adjacentIndex_fn).call(this, 1) });
      }
      firstSection() {
        const index = this.sections.findIndex((section) => section.linear !== "no");
        return this.goTo({ index });
      }
      lastSection() {
        const index = this.sections.findLastIndex((section) => section.linear !== "no");
        return this.goTo({ index });
      }
      getContents() {
        if (__privateGet(this, _view)) return [{
          index: __privateGet(this, _index2),
          overlayer: __privateGet(this, _view).overlayer,
          doc: __privateGet(this, _view).document
        }];
        return [];
      }
      setStyles(styles) {
        __privateSet(this, _styles, styles);
        const $$styles = __privateGet(this, _styleMap).get(__privateGet(this, _view)?.document);
        if (!$$styles) return;
        const [$beforeStyle, $style] = $$styles;
        if (Array.isArray(styles)) {
          const [beforeStyle, style2] = styles;
          $beforeStyle.textContent = beforeStyle;
          $style.textContent = style2;
        } else $style.textContent = styles;
        requestAnimationFrame(() => {
          __privateMethod(this, _Paginator_instances, replaceBackground_fn).call(this, __privateGet(this, _view).docBackground, this.columnCount);
        });
        __privateGet(this, _view)?.document?.fonts?.ready?.then(() => __privateGet(this, _view).expand());
      }
      focusView() {
        __privateGet(this, _view).document.defaultView.focus();
      }
      destroy() {
        __privateGet(this, _observer3).unobserve(this);
        __privateGet(this, _view).destroy();
        __privateSet(this, _view, null);
        this.sections[__privateGet(this, _index2)]?.unload?.();
        __privateGet(this, _mediaQuery).removeEventListener("change", __privateGet(this, _mediaQueryListener));
      }
    };
    _root2 = new WeakMap();
    _observer3 = new WeakMap();
    _top = new WeakMap();
    _background = new WeakMap();
    _container = new WeakMap();
    _header = new WeakMap();
    _footer = new WeakMap();
    _view = new WeakMap();
    _vertical2 = new WeakMap();
    _rtl2 = new WeakMap();
    _margin = new WeakMap();
    _index2 = new WeakMap();
    _anchor = new WeakMap();
    _justAnchored = new WeakMap();
    _locked = new WeakMap();
    _styles = new WeakMap();
    _styleMap = new WeakMap();
    _mediaQuery = new WeakMap();
    _mediaQueryListener = new WeakMap();
    _scrollBounds = new WeakMap();
    _touchState = new WeakMap();
    _touchScrolled = new WeakMap();
    _lastVisibleRange = new WeakMap();
    _Paginator_instances = new WeakSet();
    createView_fn = function() {
      if (__privateGet(this, _view)) {
        __privateGet(this, _view).destroy();
        __privateGet(this, _container).removeChild(__privateGet(this, _view).element);
      }
      __privateSet(this, _view, new View({
        container: this,
        onExpand: () => __privateMethod(this, _Paginator_instances, scrollToAnchor_fn).call(this, __privateGet(this, _anchor))
      }));
      __privateGet(this, _container).append(__privateGet(this, _view).element);
      return __privateGet(this, _view);
    };
    replaceBackground_fn = function(background, columnCount) {
      const doc = __privateGet(this, _view)?.document;
      if (!doc) return;
      const htmlStyle = doc.defaultView.getComputedStyle(doc.documentElement);
      const themeBgColor = htmlStyle.getPropertyValue("--theme-bg-color");
      if (background && themeBgColor) {
        const parsedBackground = background.split(/\s(?=(?:url|rgb|hsl|#[0-9a-fA-F]{3,6}))/);
        parsedBackground[0] = themeBgColor;
        background = parsedBackground.join(" ");
      }
      if (/cover.*fixed|fixed.*cover/.test(background)) {
        background = background.replace("cover", "auto 100%").replace("fixed", "");
      }
      __privateGet(this, _background).innerHTML = "";
      __privateGet(this, _background).style.display = "grid";
      __privateGet(this, _background).style.gridTemplateColumns = `repeat(${columnCount}, 1fr)`;
      for (let i3 = 0; i3 < columnCount; i3++) {
        const column = document.createElement("div");
        column.style.background = background;
        column.style.width = "100%";
        column.style.height = "100%";
        __privateGet(this, _background).appendChild(column);
      }
    };
    beforeRender_fn = function({ vertical, rtl, background }) {
      __privateSet(this, _vertical2, vertical);
      __privateSet(this, _rtl2, rtl);
      __privateGet(this, _top).classList.toggle("vertical", vertical);
      const { width, height } = __privateGet(this, _container).getBoundingClientRect();
      const size = vertical ? height : width;
      const style2 = getComputedStyle(__privateGet(this, _top));
      const maxInlineSize = parseFloat(style2.getPropertyValue("--_max-inline-size"));
      const maxColumnCount = parseInt(style2.getPropertyValue("--_max-column-count-spread"));
      const margin = parseFloat(style2.getPropertyValue("--_margin"));
      __privateSet(this, _margin, margin);
      const g3 = parseFloat(style2.getPropertyValue("--_gap")) / 100;
      const gap = -g3 / (g3 - 1) * size;
      const flow = this.getAttribute("flow");
      if (flow === "scrolled") {
        this.setAttribute("dir", vertical ? "rtl" : "ltr");
        __privateGet(this, _top).style.padding = "0";
        const columnWidth2 = maxInlineSize;
        this.heads = null;
        this.feet = null;
        __privateGet(this, _header).replaceChildren();
        __privateGet(this, _footer).replaceChildren();
        return { flow, margin, gap, columnWidth: columnWidth2 };
      }
      const divisor = Math.min(maxColumnCount, Math.ceil(size / maxInlineSize));
      const columnWidth = vertical ? size / divisor - margin : size / divisor - gap;
      this.setAttribute("dir", rtl ? "rtl" : "ltr");
      this.columnCount = divisor;
      __privateMethod(this, _Paginator_instances, replaceBackground_fn).call(this, background, this.columnCount);
      const marginalDivisor = vertical ? Math.min(2, Math.ceil(width / maxInlineSize)) : divisor;
      const marginalStyle = {
        gridTemplateColumns: `repeat(${marginalDivisor}, 1fr)`,
        gap: `${gap}px`,
        direction: this.bookDir === "rtl" ? "rtl" : "ltr"
      };
      Object.assign(__privateGet(this, _header).style, marginalStyle);
      Object.assign(__privateGet(this, _footer).style, marginalStyle);
      const heads = makeMarginals(marginalDivisor, "head");
      const feet = makeMarginals(marginalDivisor, "foot");
      this.heads = heads.map((el) => el.children[0]);
      this.feet = feet.map((el) => el.children[0]);
      __privateGet(this, _header).replaceChildren(...heads);
      __privateGet(this, _footer).replaceChildren(...feet);
      return { height, width, margin, gap, columnWidth };
    };
    onTouchStart_fn = function(e3) {
      const touch = e3.changedTouches[0];
      __privateSet(this, _touchState, {
        x: touch?.screenX,
        y: touch?.screenY,
        t: e3.timeStamp,
        vx: 0,
        xy: 0
      });
    };
    onTouchMove_fn = function(e3) {
      const state = __privateGet(this, _touchState);
      if (state.pinched) return;
      state.pinched = globalThis.visualViewport.scale > 1;
      if (this.scrolled || state.pinched) return;
      if (e3.touches.length > 1) {
        if (__privateGet(this, _touchScrolled)) e3.preventDefault();
        return;
      }
      const doc = __privateGet(this, _view)?.document;
      const selection = doc?.getSelection();
      if (selection && selection.rangeCount > 0 && !selection.isCollapsed) {
        return;
      }
      e3.preventDefault();
      const touch = e3.changedTouches[0];
      const x3 = touch.screenX, y3 = touch.screenY;
      const dx = state.x - x3, dy = state.y - y3;
      const dt2 = e3.timeStamp - state.t;
      state.x = x3;
      state.y = y3;
      state.t = e3.timeStamp;
      state.vx = dx / dt2;
      state.vy = dy / dt2;
      __privateSet(this, _touchScrolled, true);
      if (Math.abs(dx) >= Math.abs(dy)) {
        this.scrollBy(dx, 0);
      } else if (Math.abs(dy) > Math.abs(dx)) {
        this.scrollBy(0, dy);
      }
    };
    onTouchEnd_fn = function() {
      __privateSet(this, _touchScrolled, false);
      if (this.scrolled) return;
      requestAnimationFrame(() => {
        if (globalThis.visualViewport.scale === 1)
          this.snap(__privateGet(this, _touchState).vx, __privateGet(this, _touchState).vy);
      });
    };
    // allows one to process rects as if they were LTR and horizontal
    getRectMapper_fn = function() {
      if (this.scrolled) {
        const size = this.viewSize;
        const margin = __privateGet(this, _margin);
        return __privateGet(this, _vertical2) ? ({ left, right }) => ({ left: size - right - margin, right: size - left - margin }) : ({ top, bottom }) => ({ left: top + margin, right: bottom + margin });
      }
      const pxSize = this.pages * this.size;
      return __privateGet(this, _rtl2) ? ({ left, right }) => ({ left: pxSize - right, right: pxSize - left }) : __privateGet(this, _vertical2) ? ({ top, bottom }) => ({ left: top, right: bottom }) : (f3) => f3;
    };
    scrollToRect_fn = async function(rect, reason) {
      if (this.scrolled) {
        const offset2 = __privateMethod(this, _Paginator_instances, getRectMapper_fn).call(this)(rect).left - __privateGet(this, _margin);
        return __privateMethod(this, _Paginator_instances, scrollTo_fn).call(this, offset2, reason);
      }
      const offset = __privateMethod(this, _Paginator_instances, getRectMapper_fn).call(this)(rect).left;
      return __privateMethod(this, _Paginator_instances, scrollToPage_fn).call(this, Math.floor(offset / this.size) + (__privateGet(this, _rtl2) ? -1 : 1), reason);
    };
    scrollTo_fn = async function(offset, reason, smooth) {
      const { size } = this;
      if (this.containerPosition === offset) {
        __privateSet(this, _scrollBounds, [offset, this.atStart ? 0 : size, this.atEnd ? 0 : size]);
        __privateMethod(this, _Paginator_instances, afterScroll_fn).call(this, reason);
        return;
      }
      if (this.scrolled && __privateGet(this, _vertical2)) offset = -offset;
      if ((reason === "snap" || smooth) && this.hasAttribute("animated")) return animate(
        this.containerPosition,
        offset,
        300,
        easeOutQuad,
        (x3) => this.containerPosition = x3
      ).then(() => {
        __privateSet(this, _scrollBounds, [offset, this.atStart ? 0 : size, this.atEnd ? 0 : size]);
        __privateMethod(this, _Paginator_instances, afterScroll_fn).call(this, reason);
      });
      else {
        this.containerPosition = offset;
        __privateSet(this, _scrollBounds, [offset, this.atStart ? 0 : size, this.atEnd ? 0 : size]);
        __privateMethod(this, _Paginator_instances, afterScroll_fn).call(this, reason);
      }
    };
    scrollToPage_fn = async function(page, reason, smooth) {
      const offset = this.size * (__privateGet(this, _rtl2) ? -page : page);
      return __privateMethod(this, _Paginator_instances, scrollTo_fn).call(this, offset, reason, smooth);
    };
    scrollToAnchor_fn = async function(anchor, reason = "anchor") {
      __privateSet(this, _anchor, anchor);
      const rects = uncollapse(anchor)?.getClientRects?.();
      if (rects) {
        const rect = Array.from(rects).find((r3) => r3.width > 0 && r3.height > 0) || rects[0];
        if (!rect) return;
        await __privateMethod(this, _Paginator_instances, scrollToRect_fn).call(this, rect, reason);
        return;
      }
      if (this.scrolled) {
        await __privateMethod(this, _Paginator_instances, scrollTo_fn).call(this, anchor * this.viewSize, reason);
        return;
      }
      const { pages } = this;
      if (!pages) return;
      const textPages = pages - 2;
      const newPage = Math.round(anchor * (textPages - 1));
      await __privateMethod(this, _Paginator_instances, scrollToPage_fn).call(this, newPage + 1, reason);
    };
    getVisibleRange_fn = function() {
      if (this.scrolled) return getVisibleRange(
        __privateGet(this, _view).document,
        this.start + __privateGet(this, _margin),
        this.end - __privateGet(this, _margin),
        __privateMethod(this, _Paginator_instances, getRectMapper_fn).call(this)
      );
      const size = __privateGet(this, _rtl2) ? -this.size : this.size;
      return getVisibleRange(
        __privateGet(this, _view).document,
        this.start - size,
        this.end - size,
        __privateMethod(this, _Paginator_instances, getRectMapper_fn).call(this)
      );
    };
    afterScroll_fn = function(reason) {
      const range = __privateMethod(this, _Paginator_instances, getVisibleRange_fn).call(this);
      __privateSet(this, _lastVisibleRange, range);
      if (reason !== "selection" && reason !== "navigation" && reason !== "anchor")
        __privateSet(this, _anchor, range);
      else __privateSet(this, _justAnchored, true);
      const index = __privateGet(this, _index2);
      const detail = { reason, range, index };
      if (this.scrolled) detail.fraction = this.start / this.viewSize;
      else if (this.pages > 0) {
        const { page, pages } = this;
        __privateGet(this, _header).style.visibility = page > 1 ? "visible" : "hidden";
        detail.fraction = (page - 1) / (pages - 2);
        detail.size = 1 / (pages - 2);
      }
      this.dispatchEvent(new CustomEvent("relocate", { detail }));
    };
    display_fn = async function(promise) {
      const { index, src, anchor, onLoad, select } = await promise;
      __privateSet(this, _index2, index);
      const hasFocus = __privateGet(this, _view)?.document?.hasFocus();
      if (src) {
        const view = __privateMethod(this, _Paginator_instances, createView_fn).call(this);
        const afterLoad = (doc) => {
          if (doc.head) {
            const $styleBefore = doc.createElement("style");
            doc.head.prepend($styleBefore);
            const $style = doc.createElement("style");
            doc.head.append($style);
            __privateGet(this, _styleMap).set(doc, [$styleBefore, $style]);
          }
          onLoad?.({ doc, index });
        };
        const beforeRender = __privateMethod(this, _Paginator_instances, beforeRender_fn).bind(this);
        await view.load(src, afterLoad, beforeRender);
        this.dispatchEvent(new CustomEvent("create-overlayer", {
          detail: {
            doc: view.document,
            index,
            attach: (overlayer) => view.overlayer = overlayer
          }
        }));
        __privateSet(this, _view, view);
      }
      await this.scrollToAnchor((typeof anchor === "function" ? anchor(__privateGet(this, _view).document) : anchor) ?? 0, select);
      if (hasFocus) this.focusView();
    };
    canGoToIndex_fn = function(index) {
      return index >= 0 && index <= this.sections.length - 1;
    };
    goTo_fn = async function({ index, anchor, select }) {
      if (index === __privateGet(this, _index2)) await __privateMethod(this, _Paginator_instances, display_fn).call(this, { index, anchor, select });
      else {
        const oldIndex = __privateGet(this, _index2);
        const onLoad = (detail) => {
          this.sections[oldIndex]?.unload?.();
          this.setStyles(__privateGet(this, _styles));
          this.dispatchEvent(new CustomEvent("load", { detail }));
        };
        await __privateMethod(this, _Paginator_instances, display_fn).call(this, Promise.resolve(this.sections[index].load()).then((src) => ({ index, src, anchor, onLoad, select })).catch((e3) => {
          console.warn(e3);
          console.warn(new Error(`Failed to load section ${index}`));
          return {};
        }));
      }
    };
    scrollPrev_fn = function(distance) {
      if (!__privateGet(this, _view)) return true;
      if (this.scrolled) {
        if (this.start > 0) return __privateMethod(this, _Paginator_instances, scrollTo_fn).call(this, Math.max(0, this.start - (distance ?? this.size)), null, true);
        return !this.atStart;
      }
      if (this.atStart) return;
      const page = this.page - 1;
      return __privateMethod(this, _Paginator_instances, scrollToPage_fn).call(this, page, "page", true).then(() => page <= 0);
    };
    scrollNext_fn = function(distance) {
      if (!__privateGet(this, _view)) return true;
      if (this.scrolled) {
        if (this.viewSize - this.end > 2) return __privateMethod(this, _Paginator_instances, scrollTo_fn).call(this, Math.min(this.viewSize, distance ? this.start + distance : this.end), null, true);
        return !this.atEnd;
      }
      if (this.atEnd) return;
      const page = this.page + 1;
      const pages = this.pages;
      return __privateMethod(this, _Paginator_instances, scrollToPage_fn).call(this, page, "page", true).then(() => page >= pages - 1);
    };
    adjacentIndex_fn = function(dir) {
      for (let index = __privateGet(this, _index2) + dir; __privateMethod(this, _Paginator_instances, canGoToIndex_fn).call(this, index); index += dir)
        if (this.sections[index]?.linear !== "no") return index;
    };
    turnPage_fn = async function(dir, distance) {
      if (__privateGet(this, _locked)) return;
      __privateSet(this, _locked, true);
      const prev = dir === -1;
      const shouldGo = await (prev ? __privateMethod(this, _Paginator_instances, scrollPrev_fn).call(this, distance) : __privateMethod(this, _Paginator_instances, scrollNext_fn).call(this, distance));
      if (shouldGo) await __privateMethod(this, _Paginator_instances, goTo_fn).call(this, {
        index: __privateMethod(this, _Paginator_instances, adjacentIndex_fn).call(this, dir),
        anchor: prev ? () => 1 : () => 0
      });
      if (shouldGo || !this.hasAttribute("animated")) await wait(100);
      __privateSet(this, _locked, false);
    };
    __publicField(Paginator, "observedAttributes", [
      "flow",
      "gap",
      "margin",
      "max-inline-size",
      "max-block-size",
      "max-column-count"
    ]);
    customElements.define("foliate-paginator", Paginator);
  }
});

// node_modules/foliate-js/search.js
var search_exports = {};
__export(search_exports, {
  search: () => search,
  searchMatcher: () => searchMatcher
});
var CONTEXT_LENGTH2, normalizeWhitespace3, makeExcerpt, simpleSearch, segmenterSearch, search, searchMatcher;
var init_search = __esm({
  "node_modules/foliate-js/search.js"() {
    CONTEXT_LENGTH2 = 50;
    normalizeWhitespace3 = (str) => str.replace(/\s+/g, " ");
    makeExcerpt = (strs, { startIndex, startOffset, endIndex, endOffset }) => {
      const start = strs[startIndex];
      const end = strs[endIndex];
      const match = start === end ? start.slice(startOffset, endOffset) : start.slice(startOffset) + strs.slice(start + 1, end).join("") + end.slice(0, endOffset);
      const trimmedStart = normalizeWhitespace3(start.slice(0, startOffset)).trimStart();
      const trimmedEnd = normalizeWhitespace3(end.slice(endOffset)).trimEnd();
      const ellipsisPre = trimmedStart.length < CONTEXT_LENGTH2 ? "" : "\u2026";
      const ellipsisPost = trimmedEnd.length < CONTEXT_LENGTH2 ? "" : "\u2026";
      const pre = `${ellipsisPre}${trimmedStart.slice(-CONTEXT_LENGTH2)}`;
      const post = `${trimmedEnd.slice(0, CONTEXT_LENGTH2)}${ellipsisPost}`;
      return { pre, match, post };
    };
    simpleSearch = function* (strs, query, options = {}) {
      const { locales = "en", sensitivity } = options;
      const matchCase = sensitivity === "variant";
      const haystack = strs.join("");
      const lowerHaystack = matchCase ? haystack : haystack.toLocaleLowerCase(locales);
      const needle = matchCase ? query : query.toLocaleLowerCase(locales);
      const needleLength = needle.length;
      let index = -1;
      let strIndex = -1;
      let sum = 0;
      do {
        index = lowerHaystack.indexOf(needle, index + 1);
        if (index > -1) {
          while (sum <= index) sum += strs[++strIndex].length;
          const startIndex = strIndex;
          const startOffset = index - (sum - strs[strIndex].length);
          const end = index + needleLength;
          while (sum <= end) sum += strs[++strIndex].length;
          const endIndex = strIndex;
          const endOffset = end - (sum - strs[strIndex].length);
          const range = { startIndex, startOffset, endIndex, endOffset };
          yield { range, excerpt: makeExcerpt(strs, range) };
        }
      } while (index > -1);
    };
    segmenterSearch = function* (strs, query, options = {}) {
      const { locales = "en", granularity = "word", sensitivity = "base" } = options;
      let segmenter, collator;
      try {
        segmenter = new Intl.Segmenter(locales, { usage: "search", granularity });
        collator = new Intl.Collator(locales, { sensitivity });
      } catch (e3) {
        console.warn(e3);
        segmenter = new Intl.Segmenter("en", { usage: "search", granularity });
        collator = new Intl.Collator("en", { sensitivity });
      }
      const queryLength = Array.from(segmenter.segment(query)).length;
      const substrArr = [];
      let strIndex = 0;
      let segments = segmenter.segment(strs[strIndex])[Symbol.iterator]();
      main: while (strIndex < strs.length) {
        while (substrArr.length < queryLength) {
          const { done, value } = segments.next();
          if (done) {
            strIndex++;
            if (strIndex < strs.length) {
              segments = segmenter.segment(strs[strIndex])[Symbol.iterator]();
              continue;
            } else break main;
          }
          const { index, segment } = value;
          if (!/[^\p{Format}]/u.test(segment)) continue;
          if (/\s/u.test(segment)) {
            if (!/\s/u.test(substrArr[substrArr.length - 1]?.segment))
              substrArr.push({ strIndex, index, segment: " " });
            continue;
          }
          value.strIndex = strIndex;
          substrArr.push(value);
        }
        const substr = substrArr.map((x3) => x3.segment).join("");
        if (collator.compare(query, substr) === 0) {
          const endIndex = strIndex;
          const lastSeg = substrArr[substrArr.length - 1];
          const endOffset = lastSeg.index + lastSeg.segment.length;
          const startIndex = substrArr[0].strIndex;
          const startOffset = substrArr[0].index;
          const range = { startIndex, startOffset, endIndex, endOffset };
          yield { range, excerpt: makeExcerpt(strs, range) };
        }
        substrArr.shift();
      }
    };
    search = (strs, query, options) => {
      const { granularity = "grapheme", sensitivity = "base" } = options;
      if (!Intl?.Segmenter || granularity === "grapheme" && (sensitivity === "variant" || sensitivity === "accent"))
        return simpleSearch(strs, query, options);
      return segmenterSearch(strs, query, options);
    };
    searchMatcher = (textWalker2, opts) => {
      const { defaultLocale, matchCase, matchDiacritics, matchWholeWords } = opts;
      return function* (doc, query) {
        const iter = textWalker2(doc, function* (strs, makeRange2) {
          for (const result of search(strs, query, {
            locales: doc.body.lang || doc.documentElement.lang || defaultLocale || "en",
            granularity: matchWholeWords ? "word" : "grapheme",
            sensitivity: matchDiacritics && matchCase ? "variant" : matchDiacritics && !matchCase ? "accent" : !matchDiacritics && matchCase ? "case" : "base"
          })) {
            const { startIndex, startOffset, endIndex, endOffset } = result.range;
            result.range = makeRange2(startIndex, startOffset, endIndex, endOffset);
            yield result;
          }
        });
        for (const result of iter) yield result;
      };
    };
  }
});

// node_modules/foliate-js/tts.js
var tts_exports = {};
__export(tts_exports, {
  TTS: () => TTS
});
function* getBlocks(doc) {
  let last;
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const name = node.tagName.toLowerCase();
    if (blockTags.has(name)) {
      if (last) {
        last.setEndBefore(node);
        if (!rangeIsEmpty(last)) yield last;
      }
      last = doc.createRange();
      last.setStart(node, 0);
    }
  }
  if (!last) {
    last = doc.createRange();
    last.setStart(doc.body.firstChild ?? doc.body, 0);
  }
  last.setEndAfter(doc.body.lastChild ?? doc.body);
  if (!rangeIsEmpty(last)) yield last;
}
var NS3, blockTags, getLang, getAlphabet, getSegmenter, fragmentToSSML, getFragmentWithMarks, rangeIsEmpty, _arr, _iter, _index3, _f, ListIterator, _list, _ranges, _lastMark, _serializer, _TTS_instances, getMarkElement_fn, speak_fn, TTS;
var init_tts = __esm({
  "node_modules/foliate-js/tts.js"() {
    NS3 = {
      XML: "http://www.w3.org/XML/1998/namespace",
      SSML: "http://www.w3.org/2001/10/synthesis"
    };
    blockTags = /* @__PURE__ */ new Set([
      "article",
      "aside",
      "audio",
      "blockquote",
      "caption",
      "details",
      "dialog",
      "div",
      "dl",
      "dt",
      "dd",
      "figure",
      "footer",
      "form",
      "figcaption",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "header",
      "hgroup",
      "hr",
      "li",
      "main",
      "math",
      "nav",
      "ol",
      "p",
      "pre",
      "section",
      "tr"
    ]);
    getLang = (el) => {
      const x3 = el.lang || el?.getAttributeNS?.(NS3.XML, "lang");
      return x3 ? x3 : el.parentElement ? getLang(el.parentElement) : null;
    };
    getAlphabet = (el) => {
      const x3 = el?.getAttributeNS?.(NS3.XML, "lang");
      return x3 ? x3 : el.parentElement ? getAlphabet(el.parentElement) : null;
    };
    getSegmenter = (lang = "en", granularity = "word") => {
      const segmenter = new Intl.Segmenter(lang, { granularity });
      const granularityIsWord = granularity === "word";
      return function* (strs, makeRange2) {
        const str = strs.join("").replace(/\r\n/g, "  ").replace(/\r/g, " ").replace(/\n/g, " ");
        let name = 0;
        let strIndex = -1;
        let sum = 0;
        const rawSegments = Array.from(segmenter.segment(str));
        const mergedSegments = [];
        for (let i3 = 0; i3 < rawSegments.length; i3++) {
          const current = rawSegments[i3];
          const next = rawSegments[i3 + 1];
          const segment = current.segment.trim();
          const nextSegment = next?.segment?.trim();
          const endsWithAbbr = /(?:^|\s)([A-Z][a-z]{1,5})\.$/.test(segment);
          const nextStartsWithCapital = /^[A-Z]/.test(nextSegment || "");
          if (endsWithAbbr && nextStartsWithCapital) {
            const mergedSegment = {
              index: current.index,
              segment: current.segment + (next?.segment || ""),
              isWordLike: true
            };
            mergedSegments.push(mergedSegment);
            i3++;
          } else {
            mergedSegments.push(current);
          }
        }
        for (const { index, segment, isWordLike } of mergedSegments) {
          if (granularityIsWord && !isWordLike) continue;
          while (sum <= index) sum += strs[++strIndex].length;
          const startIndex = strIndex;
          const startOffset = index - (sum - strs[strIndex].length);
          const end = index + segment.length - 1;
          if (end < str.length) while (sum <= end) sum += strs[++strIndex].length;
          const endIndex = strIndex;
          const endOffset = end - (sum - strs[strIndex].length) + 1;
          yield [
            (name++).toString(),
            makeRange2(startIndex, startOffset, endIndex, endOffset)
          ];
        }
      };
    };
    fragmentToSSML = (fragment, inherited) => {
      const ssml = document.implementation.createDocument(NS3.SSML, "speak");
      const { lang } = inherited;
      if (lang) ssml.documentElement.setAttributeNS(NS3.XML, "lang", lang);
      const convert = (node, parent, inheritedAlphabet) => {
        if (!node) return;
        if (node.nodeType === 3) return ssml.createTextNode(node.textContent);
        if (node.nodeType === 4) return ssml.createCDATASection(node.textContent);
        if (node.nodeType !== 1) return;
        let el;
        const nodeName = node.nodeName.toLowerCase();
        if (nodeName === "foliate-mark") {
          el = ssml.createElementNS(NS3.SSML, "mark");
          el.setAttribute("name", node.dataset.name);
        } else if (nodeName === "br")
          el = ssml.createElementNS(NS3.SSML, "break");
        else if (nodeName === "em" || nodeName === "strong")
          el = ssml.createElementNS(NS3.SSML, "emphasis");
        const lang2 = node.lang || node.getAttributeNS(NS3.XML, "lang");
        if (lang2) {
          if (!el) el = ssml.createElementNS(NS3.SSML, "lang");
          el.setAttributeNS(NS3.XML, "lang", lang2);
        }
        const alphabet = node.getAttributeNS(NS3.SSML, "alphabet") || inheritedAlphabet;
        if (!el) {
          const ph = node.getAttributeNS(NS3.SSML, "ph");
          if (ph) {
            el = ssml.createElementNS(NS3.SSML, "phoneme");
            if (alphabet) el.setAttribute("alphabet", alphabet);
            el.setAttribute("ph", ph);
          }
        }
        if (!el) el = parent;
        let child = node.firstChild;
        while (child) {
          const childEl = convert(child, el, alphabet);
          if (childEl && el !== childEl) el.append(childEl);
          child = child.nextSibling;
        }
        return el;
      };
      convert(fragment.firstChild, ssml.documentElement, inherited.alphabet);
      return ssml;
    };
    getFragmentWithMarks = (range, textWalker2, granularity) => {
      const lang = getLang(range.commonAncestorContainer);
      const alphabet = getAlphabet(range.commonAncestorContainer);
      const segmenter = getSegmenter(lang, granularity);
      const fragment = range.cloneContents();
      const entries = [...textWalker2(range, segmenter)];
      const fragmentEntries = [...textWalker2(fragment, segmenter)];
      for (const [name, range2] of fragmentEntries) {
        const mark = document.createElement("foliate-mark");
        mark.dataset.name = name;
        range2.insertNode(mark);
      }
      const ssml = fragmentToSSML(fragment, { lang, alphabet });
      return { entries, ssml };
    };
    rangeIsEmpty = (range) => !range.toString().trim();
    ListIterator = class {
      constructor(iter, f3 = (x3) => x3) {
        __privateAdd(this, _arr, []);
        __privateAdd(this, _iter);
        __privateAdd(this, _index3, -1);
        __privateAdd(this, _f);
        __privateSet(this, _iter, iter);
        __privateSet(this, _f, f3);
      }
      current() {
        if (__privateGet(this, _arr)[__privateGet(this, _index3)]) return __privateGet(this, _f).call(this, __privateGet(this, _arr)[__privateGet(this, _index3)]);
      }
      first() {
        const newIndex = 0;
        if (__privateGet(this, _arr)[newIndex]) {
          __privateSet(this, _index3, newIndex);
          return __privateGet(this, _f).call(this, __privateGet(this, _arr)[newIndex]);
        }
      }
      prev() {
        const newIndex = __privateGet(this, _index3) - 1;
        if (__privateGet(this, _arr)[newIndex]) {
          __privateSet(this, _index3, newIndex);
          return __privateGet(this, _f).call(this, __privateGet(this, _arr)[newIndex]);
        }
      }
      next() {
        const newIndex = __privateGet(this, _index3) + 1;
        if (__privateGet(this, _arr)[newIndex]) {
          __privateSet(this, _index3, newIndex);
          return __privateGet(this, _f).call(this, __privateGet(this, _arr)[newIndex]);
        }
        while (true) {
          const { done, value } = __privateGet(this, _iter).next();
          if (done) break;
          __privateGet(this, _arr).push(value);
          if (__privateGet(this, _arr)[newIndex]) {
            __privateSet(this, _index3, newIndex);
            return __privateGet(this, _f).call(this, __privateGet(this, _arr)[newIndex]);
          }
        }
      }
      find(f3) {
        const index = __privateGet(this, _arr).findIndex((x3) => f3(x3));
        if (index > -1) {
          __privateSet(this, _index3, index);
          return __privateGet(this, _f).call(this, __privateGet(this, _arr)[index]);
        }
        while (true) {
          const { done, value } = __privateGet(this, _iter).next();
          if (done) break;
          __privateGet(this, _arr).push(value);
          if (f3(value)) {
            __privateSet(this, _index3, __privateGet(this, _arr).length - 1);
            return __privateGet(this, _f).call(this, value);
          }
        }
      }
    };
    _arr = new WeakMap();
    _iter = new WeakMap();
    _index3 = new WeakMap();
    _f = new WeakMap();
    TTS = class {
      constructor(doc, textWalker2, highlight, granularity) {
        __privateAdd(this, _TTS_instances);
        __privateAdd(this, _list);
        __privateAdd(this, _ranges);
        __privateAdd(this, _lastMark);
        __privateAdd(this, _serializer, new XMLSerializer());
        this.doc = doc;
        this.highlight = highlight;
        __privateSet(this, _list, new ListIterator(getBlocks(doc), (range) => {
          const { entries, ssml } = getFragmentWithMarks(range, textWalker2, granularity);
          __privateSet(this, _ranges, new Map(entries));
          return [ssml, range];
        }));
      }
      start() {
        __privateSet(this, _lastMark, null);
        const [doc] = __privateGet(this, _list).first() ?? [];
        if (!doc) return this.next();
        return __privateMethod(this, _TTS_instances, speak_fn).call(this, doc, (ssml) => __privateMethod(this, _TTS_instances, getMarkElement_fn).call(this, ssml, __privateGet(this, _lastMark)));
      }
      resume() {
        const [doc] = __privateGet(this, _list).current() ?? [];
        if (!doc) return this.next();
        return __privateMethod(this, _TTS_instances, speak_fn).call(this, doc, (ssml) => __privateMethod(this, _TTS_instances, getMarkElement_fn).call(this, ssml, __privateGet(this, _lastMark)));
      }
      prev(paused) {
        __privateSet(this, _lastMark, null);
        const [doc, range] = __privateGet(this, _list).prev() ?? [];
        if (paused && range) this.highlight(range.cloneRange());
        return __privateMethod(this, _TTS_instances, speak_fn).call(this, doc);
      }
      next(paused) {
        __privateSet(this, _lastMark, null);
        const [doc, range] = __privateGet(this, _list).next() ?? [];
        if (paused && range) this.highlight(range.cloneRange());
        return __privateMethod(this, _TTS_instances, speak_fn).call(this, doc);
      }
      from(range) {
        __privateSet(this, _lastMark, null);
        const [doc] = __privateGet(this, _list).find((range_) => range.compareBoundaryPoints(Range.END_TO_START, range_) <= 0);
        let mark;
        for (const [name, range_] of __privateGet(this, _ranges).entries())
          if (range.compareBoundaryPoints(Range.START_TO_START, range_) <= 0) {
            mark = name;
            break;
          }
        return __privateMethod(this, _TTS_instances, speak_fn).call(this, doc, (ssml) => __privateMethod(this, _TTS_instances, getMarkElement_fn).call(this, ssml, mark));
      }
      setMark(mark) {
        const range = __privateGet(this, _ranges).get(mark);
        if (range) {
          __privateSet(this, _lastMark, mark);
          this.highlight(range.cloneRange());
        }
      }
    };
    _list = new WeakMap();
    _ranges = new WeakMap();
    _lastMark = new WeakMap();
    _serializer = new WeakMap();
    _TTS_instances = new WeakSet();
    getMarkElement_fn = function(doc, mark) {
      if (!mark) return null;
      return doc.querySelector(`mark[name="${CSS.escape(mark)}"`);
    };
    speak_fn = function(doc, getNode) {
      if (!doc) return;
      if (!getNode) return __privateGet(this, _serializer).serializeToString(doc);
      const ssml = document.implementation.createDocument(NS3.SSML, "speak");
      ssml.documentElement.replaceWith(ssml.importNode(doc.documentElement, true));
      let node = getNode(ssml)?.previousSibling;
      while (node) {
        const next = node.previousSibling ?? node.parentNode?.previousSibling;
        node.parentNode.removeChild(node);
        node = next;
      }
      return __privateGet(this, _serializer).serializeToString(ssml);
    };
  }
});

// node_modules/foliate-js/view.js
var view_exports = {};
__export(view_exports, {
  NotFoundError: () => NotFoundError,
  ResponseError: () => ResponseError,
  UnsupportedTypeError: () => UnsupportedTypeError,
  View: () => View2,
  makeBook: () => makeBook
});
var SEARCH_PREFIX, isZip, isCBZ, isFB2, isFBZ, makeZipLoader, getFileEntries, makeDirectoryLoader, ResponseError, NotFoundError, UnsupportedTypeError, fetchFile, makeBook, _timeout, _el, _check, _state2, _CursorAutohider, CursorAutohider, _arr2, _index4, History, languageInfo, _root3, _sectionProgress, _tocProgress, _pageProgress, _searchResults, _cursorAutohider, _View_instances, emit_fn, onRelocate_fn, onLoad_fn, handleLinks_fn, getOverlayer_fn, createOverlayer_fn, searchSection_fn, searchBook_fn, View2;
var init_view = __esm({
  "node_modules/foliate-js/view.js"() {
    init_epubcfi();
    init_progress();
    init_overlayer();
    init_text_walker();
    SEARCH_PREFIX = "foliate-search:";
    isZip = async (file) => {
      const arr = new Uint8Array(await file.slice(0, 4).arrayBuffer());
      return arr[0] === 80 && arr[1] === 75 && arr[2] === 3 && arr[3] === 4;
    };
    isCBZ = ({ name, type }) => type === "application/vnd.comicbook+zip" || name.endsWith(".cbz");
    isFB2 = ({ name, type }) => type === "application/x-fictionbook+xml" || name.endsWith(".fb2");
    isFBZ = ({ name, type }) => type === "application/x-zip-compressed-fb2" || name.endsWith(".fb2.zip") || name.endsWith(".fbz");
    makeZipLoader = async (file) => {
      const { configure, ZipReader, BlobReader, TextWriter, BlobWriter } = await Promise.resolve().then(() => (init_zip(), zip_exports));
      configure({ useWebWorkers: false });
      const reader = new ZipReader(new BlobReader(file));
      const entries = await reader.getEntries();
      const map = new Map(entries.map((entry) => [entry.filename, entry]));
      const load = (f3) => (name, ...args) => map.has(name) ? f3(map.get(name), ...args) : null;
      const loadText = load((entry) => entry.getData(new TextWriter()));
      const loadBlob = load((entry, type) => entry.getData(new BlobWriter(type)));
      const getSize = (name) => map.get(name)?.uncompressedSize ?? 0;
      return { entries, loadText, loadBlob, getSize };
    };
    getFileEntries = async (entry) => entry.isFile ? entry : (await Promise.all(Array.from(
      await new Promise((resolve, reject) => entry.createReader().readEntries((entries) => resolve(entries), (error) => reject(error))),
      getFileEntries
    ))).flat();
    makeDirectoryLoader = async (entry) => {
      const entries = await getFileEntries(entry);
      const files = await Promise.all(
        entries.map((entry2) => new Promise((resolve, reject) => entry2.file(
          (file) => resolve([file, entry2.fullPath]),
          (error) => reject(error)
        )))
      );
      const map = new Map(files.map(([file, path]) => [path.replace(entry.fullPath + "/", ""), file]));
      const decoder2 = new TextDecoder();
      const decode = (x3) => x3 ? decoder2.decode(x3) : null;
      const getBuffer = (name) => map.get(name)?.arrayBuffer() ?? null;
      const loadText = async (name) => decode(await getBuffer(name));
      const loadBlob = (name) => map.get(name);
      const getSize = (name) => map.get(name)?.size ?? 0;
      return { loadText, loadBlob, getSize };
    };
    ResponseError = class extends Error {
    };
    NotFoundError = class extends Error {
    };
    UnsupportedTypeError = class extends Error {
    };
    fetchFile = async (url) => {
      const res = await fetch(url);
      if (!res.ok) throw new ResponseError(
        `${res.status} ${res.statusText}`,
        { cause: res }
      );
      return new File([await res.blob()], new URL(res.url).pathname);
    };
    makeBook = async (file) => {
      if (typeof file === "string") file = await fetchFile(file);
      let book;
      if (file.isDirectory) {
        const loader = await makeDirectoryLoader(file);
        const { EPUB: EPUB2 } = await Promise.resolve().then(() => (init_epub(), epub_exports));
        book = await new EPUB2(loader).init();
      } else if (!file.size) throw new NotFoundError("File not found");
      else if (await isZip(file)) {
        const loader = await makeZipLoader(file);
        if (isCBZ(file)) {
          const { makeComicBook: makeComicBook2 } = await Promise.resolve().then(() => (init_comic_book(), comic_book_exports));
          book = makeComicBook2(loader, file);
        } else if (isFBZ(file)) {
          const { makeFB2: makeFB22 } = await Promise.resolve().then(() => (init_fb2(), fb2_exports));
          const { entries } = loader;
          const entry = entries.find((entry2) => entry2.filename.endsWith(".fb2"));
          const blob = await loader.loadBlob((entry ?? entries[0]).filename);
          book = await makeFB22(blob);
        } else {
          const { EPUB: EPUB2 } = await Promise.resolve().then(() => (init_epub(), epub_exports));
          book = await new EPUB2(loader).init();
        }
      } else {
        const { isMOBI: isMOBI2, MOBI: MOBI2 } = await Promise.resolve().then(() => (init_mobi(), mobi_exports));
        if (await isMOBI2(file)) {
          const fflate = await Promise.resolve().then(() => (init_fflate(), fflate_exports));
          book = await new MOBI2({ unzlib: fflate.unzlibSync }).open(file);
        } else if (isFB2(file)) {
          const { makeFB2: makeFB22 } = await Promise.resolve().then(() => (init_fb2(), fb2_exports));
          book = await makeFB22(file);
        }
      }
      if (!book) throw new UnsupportedTypeError("File type not supported");
      return book;
    };
    _CursorAutohider = class _CursorAutohider {
      constructor(el, check, state = {}) {
        __privateAdd(this, _timeout);
        __privateAdd(this, _el);
        __privateAdd(this, _check);
        __privateAdd(this, _state2);
        __privateSet(this, _el, el);
        __privateSet(this, _check, check);
        __privateSet(this, _state2, state);
        if (__privateGet(this, _state2).hidden) this.hide();
        __privateGet(this, _el).addEventListener("mousemove", ({ screenX, screenY }) => {
          if (screenX === __privateGet(this, _state2).x && screenY === __privateGet(this, _state2).y) return;
          __privateGet(this, _state2).x = screenX, __privateGet(this, _state2).y = screenY;
          this.show();
          if (__privateGet(this, _timeout)) clearTimeout(__privateGet(this, _timeout));
          if (check()) __privateSet(this, _timeout, setTimeout(this.hide.bind(this), 1e3));
        }, false);
      }
      cloneFor(el) {
        return new _CursorAutohider(el, __privateGet(this, _check), __privateGet(this, _state2));
      }
      hide() {
        __privateGet(this, _el).style.cursor = "none";
        __privateGet(this, _state2).hidden = true;
      }
      show() {
        __privateGet(this, _el).style.removeProperty("cursor");
        __privateGet(this, _state2).hidden = false;
      }
    };
    _timeout = new WeakMap();
    _el = new WeakMap();
    _check = new WeakMap();
    _state2 = new WeakMap();
    CursorAutohider = _CursorAutohider;
    History = class extends EventTarget {
      constructor() {
        super(...arguments);
        __privateAdd(this, _arr2, []);
        __privateAdd(this, _index4, -1);
      }
      pushState(x3) {
        const last = __privateGet(this, _arr2)[__privateGet(this, _index4)];
        if (last === x3 || last?.fraction && last.fraction === x3.fraction) return;
        __privateGet(this, _arr2)[++__privateWrapper(this, _index4)._] = x3;
        __privateGet(this, _arr2).length = __privateGet(this, _index4) + 1;
        this.dispatchEvent(new Event("index-change"));
      }
      replaceState(x3) {
        const index = __privateGet(this, _index4);
        __privateGet(this, _arr2)[index] = x3;
      }
      back() {
        const index = __privateGet(this, _index4);
        if (index <= 0) return;
        const detail = { state: __privateGet(this, _arr2)[index - 1] };
        __privateSet(this, _index4, index - 1);
        this.dispatchEvent(new CustomEvent("popstate", { detail }));
        this.dispatchEvent(new Event("index-change"));
      }
      forward() {
        const index = __privateGet(this, _index4);
        if (index >= __privateGet(this, _arr2).length - 1) return;
        const detail = { state: __privateGet(this, _arr2)[index + 1] };
        __privateSet(this, _index4, index + 1);
        this.dispatchEvent(new CustomEvent("popstate", { detail }));
        this.dispatchEvent(new Event("index-change"));
      }
      get canGoBack() {
        return __privateGet(this, _index4) > 0;
      }
      get canGoForward() {
        return __privateGet(this, _index4) < __privateGet(this, _arr2).length - 1;
      }
      clear() {
        __privateSet(this, _arr2, []);
        __privateSet(this, _index4, -1);
      }
    };
    _arr2 = new WeakMap();
    _index4 = new WeakMap();
    languageInfo = (lang) => {
      if (!lang) return {};
      try {
        const canonical = Intl.getCanonicalLocales(lang)[0];
        const locale = new Intl.Locale(canonical);
        const isCJK = ["zh", "ja", "kr"].includes(locale.language);
        const direction = (locale.getTextInfo?.() ?? locale.textInfo)?.direction;
        return { canonical, locale, isCJK, direction };
      } catch (e3) {
        console.warn(e3);
        return {};
      }
    };
    View2 = class extends HTMLElement {
      constructor() {
        super();
        __privateAdd(this, _View_instances);
        __privateAdd(this, _root3, this.attachShadow({ mode: "closed" }));
        __privateAdd(this, _sectionProgress);
        __privateAdd(this, _tocProgress);
        __privateAdd(this, _pageProgress);
        __privateAdd(this, _searchResults, /* @__PURE__ */ new Map());
        __privateAdd(this, _cursorAutohider, new CursorAutohider(this, () => this.hasAttribute("autohide-cursor")));
        __publicField(this, "isFixedLayout", false);
        __publicField(this, "lastLocation");
        __publicField(this, "history", new History());
        this.history.addEventListener("popstate", ({ detail }) => {
          const resolved = this.resolveNavigation(detail.state);
          this.renderer.goTo(resolved);
        });
      }
      async open(book) {
        if (typeof book === "string" || typeof book.arrayBuffer === "function" || book.isDirectory) book = await makeBook(book);
        this.book = book;
        this.language = languageInfo(book.metadata?.language);
        if (book.splitTOCHref && book.getTOCFragment) {
          const ids = book.sections.map((s3) => s3.id);
          __privateSet(this, _sectionProgress, new SectionProgress(book.sections, 1500, 1600));
          const splitHref = book.splitTOCHref.bind(book);
          const getFragment = book.getTOCFragment.bind(book);
          __privateSet(this, _tocProgress, new TOCProgress());
          await __privateGet(this, _tocProgress).init({
            toc: book.toc ?? [],
            ids,
            splitHref,
            getFragment
          });
          __privateSet(this, _pageProgress, new TOCProgress());
          await __privateGet(this, _pageProgress).init({
            toc: book.pageList ?? [],
            ids,
            splitHref,
            getFragment
          });
        }
        this.isFixedLayout = this.book.rendition?.layout === "pre-paginated";
        if (this.isFixedLayout) {
          await Promise.resolve().then(() => (init_fixed_layout(), fixed_layout_exports));
          this.renderer = document.createElement("foliate-fxl");
        } else {
          await Promise.resolve().then(() => (init_paginator(), paginator_exports));
          this.renderer = document.createElement("foliate-paginator");
        }
        this.renderer.setAttribute("exportparts", "head,foot,filter,container");
        this.renderer.addEventListener("load", (e3) => __privateMethod(this, _View_instances, onLoad_fn).call(this, e3.detail));
        this.renderer.addEventListener("relocate", (e3) => __privateMethod(this, _View_instances, onRelocate_fn).call(this, e3.detail));
        this.renderer.addEventListener("create-overlayer", (e3) => e3.detail.attach(__privateMethod(this, _View_instances, createOverlayer_fn).call(this, e3.detail)));
        this.renderer.open(book);
        __privateGet(this, _root3).append(this.renderer);
        if (book.sections.some((section) => section.mediaOverlay)) {
          const activeClass = book.media.activeClass;
          const playbackActiveClass = book.media.playbackActiveClass;
          this.mediaOverlay = book.getMediaOverlay();
          let lastActive;
          this.mediaOverlay.addEventListener("highlight", (e3) => {
            const resolved = this.resolveNavigation(e3.detail.text);
            this.renderer.goTo(resolved).then(() => {
              const { doc } = this.renderer.getContents().find((x3) => x3.index = resolved.index);
              const el = resolved.anchor(doc);
              el.classList.add(activeClass);
              if (playbackActiveClass) el.ownerDocument.documentElement.classList.add(playbackActiveClass);
              lastActive = new WeakRef(el);
            });
          });
          this.mediaOverlay.addEventListener("unhighlight", () => {
            const el = lastActive?.deref();
            if (el) {
              el.classList.remove(activeClass);
              if (playbackActiveClass) el.ownerDocument.documentElement.classList.remove(playbackActiveClass);
            }
          });
        }
      }
      close() {
        this.renderer?.destroy();
        this.renderer?.remove();
        __privateSet(this, _sectionProgress, null);
        __privateSet(this, _tocProgress, null);
        __privateSet(this, _pageProgress, null);
        __privateSet(this, _searchResults, /* @__PURE__ */ new Map());
        this.lastLocation = null;
        this.history.clear();
        this.tts = null;
        this.mediaOverlay = null;
      }
      goToTextStart() {
        return this.goTo(this.book.landmarks?.find((m3) => m3.type.includes("bodymatter") || m3.type.includes("text"))?.href ?? this.book.sections.findIndex((s3) => s3.linear !== "no"));
      }
      async init({ lastLocation, showTextStart }) {
        const resolved = lastLocation ? this.resolveNavigation(lastLocation) : null;
        if (resolved) {
          await this.renderer.goTo(resolved);
          this.history.pushState(lastLocation);
        } else if (showTextStart) await this.goToTextStart();
        else {
          this.history.pushState(0);
          await this.next();
        }
      }
      async addAnnotation(annotation, remove) {
        const { value } = annotation;
        if (value.startsWith(SEARCH_PREFIX)) {
          const cfi = value.replace(SEARCH_PREFIX, "");
          const { index: index2, anchor: anchor2 } = await this.resolveNavigation(cfi);
          const obj2 = __privateMethod(this, _View_instances, getOverlayer_fn).call(this, index2);
          if (obj2) {
            const { overlayer, doc } = obj2;
            if (remove) {
              overlayer.remove(value);
              return;
            }
            const range = doc ? anchor2(doc) : anchor2;
            overlayer.add(value, range, Overlayer.outline);
          }
          return;
        }
        const { index, anchor } = await this.resolveNavigation(value);
        const obj = __privateMethod(this, _View_instances, getOverlayer_fn).call(this, index);
        if (obj) {
          const { overlayer, doc } = obj;
          overlayer.remove(value);
          if (!remove) {
            const range = doc ? anchor(doc) : anchor;
            const draw = (func, opts) => overlayer.add(value, range, func, opts);
            __privateMethod(this, _View_instances, emit_fn).call(this, "draw-annotation", { draw, annotation, doc, range });
          }
        }
        const label = __privateGet(this, _tocProgress).getProgress(index)?.label ?? "";
        return { index, label };
      }
      deleteAnnotation(annotation) {
        return this.addAnnotation(annotation, true);
      }
      async showAnnotation(annotation) {
        const { value } = annotation;
        const resolved = await this.goTo(value);
        if (resolved) {
          const { index, anchor } = resolved;
          const { doc } = __privateMethod(this, _View_instances, getOverlayer_fn).call(this, index);
          const range = anchor(doc);
          __privateMethod(this, _View_instances, emit_fn).call(this, "show-annotation", { value, index, range });
        }
      }
      getCFI(index, range) {
        const baseCFI = this.book.sections[index].cfi ?? fake.fromIndex(index);
        if (!range) return baseCFI;
        return joinIndir(baseCFI, fromRange(range));
      }
      resolveCFI(cfi) {
        if (this.book.resolveCFI)
          return this.book.resolveCFI(cfi);
        else {
          const parts = parse(cfi);
          const index = fake.toIndex((parts.parent ?? parts).shift());
          const anchor = (doc) => toRange(doc, parts);
          return { index, anchor };
        }
      }
      resolveNavigation(target) {
        try {
          if (typeof target === "number") return { index: target };
          if (typeof target.fraction === "number") {
            const [index, anchor] = __privateGet(this, _sectionProgress).getSection(target.fraction);
            return { index, anchor };
          }
          if (isCFI.test(target)) return this.resolveCFI(target);
          return this.book.resolveHref(target);
        } catch (e3) {
          console.error(e3);
          console.error(`Could not resolve target ${target}`);
        }
      }
      async goTo(target) {
        const resolved = this.resolveNavigation(target);
        try {
          await this.renderer.goTo(resolved);
          this.history.pushState(target);
          return resolved;
        } catch (e3) {
          console.error(e3);
          console.error(`Could not go to ${target}`);
        }
      }
      async goToFraction(frac) {
        const [index, anchor] = __privateGet(this, _sectionProgress).getSection(frac);
        await this.renderer.goTo({ index, anchor });
        this.history.pushState({ fraction: frac });
      }
      async select(target) {
        try {
          const obj = await this.resolveNavigation(target);
          await this.renderer.goTo({ ...obj, select: true });
          this.history.pushState(target);
        } catch (e3) {
          console.error(e3);
          console.error(`Could not go to ${target}`);
        }
      }
      deselect() {
        for (const { doc } of this.renderer.getContents())
          doc.defaultView.getSelection().removeAllRanges();
      }
      getSectionFractions() {
        return (__privateGet(this, _sectionProgress)?.sectionFractions ?? []).map((x3) => x3 + Number.EPSILON);
      }
      getProgressOf(index, range) {
        const tocItem = __privateGet(this, _tocProgress)?.getProgress(index, range);
        const pageItem = __privateGet(this, _pageProgress)?.getProgress(index, range);
        return { tocItem, pageItem };
      }
      async getTOCItemOf(target) {
        try {
          const { index, anchor } = await this.resolveNavigation(target);
          const doc = await this.book.sections[index].createDocument();
          const frag = anchor(doc);
          const isRange = frag instanceof Range;
          const range = isRange ? frag : doc.createRange();
          if (!isRange) range.selectNodeContents(frag);
          return __privateGet(this, _tocProgress).getProgress(index, range);
        } catch (e3) {
          console.error(e3);
          console.error(`Could not get ${target}`);
        }
      }
      async prev(distance) {
        await this.renderer.prev(distance);
      }
      async next(distance) {
        await this.renderer.next(distance);
      }
      goLeft() {
        return this.book.dir === "rtl" ? this.next() : this.prev();
      }
      goRight() {
        return this.book.dir === "rtl" ? this.prev() : this.next();
      }
      async *search(opts) {
        this.clearSearch();
        const { searchMatcher: searchMatcher2 } = await Promise.resolve().then(() => (init_search(), search_exports));
        const { query, index } = opts;
        const matcher = searchMatcher2(
          textWalker,
          { defaultLocale: this.language, ...opts }
        );
        const iter = index != null ? __privateMethod(this, _View_instances, searchSection_fn).call(this, matcher, query, index) : __privateMethod(this, _View_instances, searchBook_fn).call(this, matcher, query);
        const list = [];
        __privateGet(this, _searchResults).set(index, list);
        for await (const result of iter) {
          if (result.subitems) {
            const list2 = result.subitems.map(({ cfi }) => ({ value: SEARCH_PREFIX + cfi }));
            __privateGet(this, _searchResults).set(result.index, list2);
            for (const item of list2) this.addAnnotation(item);
            yield {
              label: __privateGet(this, _tocProgress).getProgress(result.index)?.label ?? "",
              subitems: result.subitems
            };
          } else {
            if (result.cfi) {
              const item = { value: SEARCH_PREFIX + result.cfi };
              list.push(item);
              this.addAnnotation(item);
            }
            yield result;
          }
        }
        yield "done";
      }
      clearSearch() {
        for (const list of __privateGet(this, _searchResults).values())
          for (const item of list) this.deleteAnnotation(item);
        __privateGet(this, _searchResults).clear();
      }
      async initTTS(granularity = "word") {
        const doc = this.renderer.getContents()[0].doc;
        if (this.tts && this.tts.doc === doc) return;
        const { TTS: TTS2 } = await Promise.resolve().then(() => (init_tts(), tts_exports));
        this.tts = new TTS2(doc, textWalker, (range) => this.renderer.scrollToAnchor(range, true), granularity);
      }
      startMediaOverlay() {
        const { index } = this.renderer.getContents()[0];
        return this.mediaOverlay.start(index);
      }
    };
    _root3 = new WeakMap();
    _sectionProgress = new WeakMap();
    _tocProgress = new WeakMap();
    _pageProgress = new WeakMap();
    _searchResults = new WeakMap();
    _cursorAutohider = new WeakMap();
    _View_instances = new WeakSet();
    emit_fn = function(name, detail, cancelable) {
      return this.dispatchEvent(new CustomEvent(name, { detail, cancelable }));
    };
    onRelocate_fn = function({ reason, range, index, fraction, size }) {
      const progress = __privateGet(this, _sectionProgress)?.getProgress(index, fraction, size) ?? {};
      const tocItem = __privateGet(this, _tocProgress)?.getProgress(index, range);
      const pageItem = __privateGet(this, _pageProgress)?.getProgress(index, range);
      const cfi = this.getCFI(index, range);
      this.lastLocation = { ...progress, tocItem, pageItem, cfi, range };
      if (reason === "snap" || reason === "page" || reason === "scroll")
        this.history.replaceState(cfi);
      __privateMethod(this, _View_instances, emit_fn).call(this, "relocate", this.lastLocation);
    };
    onLoad_fn = function({ doc, index }) {
      var _a, _b;
      (_a = doc.documentElement).lang || (_a.lang = this.language.canonical ?? "");
      if (!this.language.isCJK)
        (_b = doc.documentElement).dir || (_b.dir = this.language.direction ?? "");
      __privateMethod(this, _View_instances, handleLinks_fn).call(this, doc, index);
      __privateGet(this, _cursorAutohider).cloneFor(doc.documentElement);
      __privateMethod(this, _View_instances, emit_fn).call(this, "load", { doc, index });
    };
    handleLinks_fn = function(doc, index) {
      const { book } = this;
      const section = book.sections[index];
      doc.addEventListener("click", (e3) => {
        const a3 = e3.target.closest("a[href]");
        if (!a3) return;
        e3.preventDefault();
        const href_ = a3.getAttribute("href");
        const href = section?.resolveHref?.(href_) ?? href_;
        if (book?.isExternal?.(href))
          Promise.resolve(__privateMethod(this, _View_instances, emit_fn).call(this, "external-link", { a: a3, href }, true)).then((x3) => x3 ? globalThis.open(href, "_blank") : null).catch((e4) => console.error(e4));
        else Promise.resolve(__privateMethod(this, _View_instances, emit_fn).call(this, "link", { a: a3, href }, true)).then((x3) => x3 ? this.goTo(href) : null).catch((e4) => console.error(e4));
      });
    };
    getOverlayer_fn = function(index) {
      return this.renderer.getContents().find((x3) => x3.index === index && x3.overlayer);
    };
    createOverlayer_fn = function({ doc, index }) {
      const overlayer = new Overlayer(doc);
      doc.addEventListener("click", (e3) => {
        const [value, range] = overlayer.hitTest(e3);
        if (value && !value.startsWith(SEARCH_PREFIX)) {
          __privateMethod(this, _View_instances, emit_fn).call(this, "show-annotation", { value, index, range });
        }
      }, false);
      const list = __privateGet(this, _searchResults).get(index);
      if (list) for (const item of list) this.addAnnotation(item);
      __privateMethod(this, _View_instances, emit_fn).call(this, "create-overlay", { index });
      return overlayer;
    };
    searchSection_fn = async function* (matcher, query, index) {
      const doc = await this.book.sections[index].createDocument();
      for (const { range, excerpt } of matcher(doc, query))
        yield { cfi: this.getCFI(index, range), excerpt };
    };
    searchBook_fn = async function* (matcher, query) {
      const { sections } = this.book;
      for (const [index, { createDocument }] of sections.entries()) {
        if (!createDocument) continue;
        const doc = await createDocument();
        const subitems = Array.from(matcher(doc, query), ({ range, excerpt }) => ({ cfi: this.getCFI(index, range), excerpt }));
        const progress = (index + 1) / sections.length;
        yield { progress };
        if (subitems.length) yield { index, subitems };
      }
    };
    customElements.define("foliate-view", View2);
  }
});

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => OverlayAnnotationsPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian23 = require("obsidian");

// src/anchor/fuzzyMatch.ts
function findBestFuzzyMatch(source, target, expectedStart) {
  const needle = normalize(target);
  if (!needle) {
    return null;
  }
  const exact = source.indexOf(target);
  if (exact >= 0) {
    return {
      startOffset: exact,
      endOffset: exact + target.length,
      confidence: 1
    };
  }
  const radius = Math.max(300, target.length * 8);
  const windowStart = Math.max(0, expectedStart - radius);
  const windowEnd = Math.min(source.length, expectedStart + radius + target.length);
  const local = scanWindow(source, target, windowStart, windowEnd);
  if (local && local.confidence >= 0.6) {
    return local;
  }
  return scanWindow(source, target, 0, source.length);
}
function scanWindow(source, target, windowStart, windowEnd) {
  const targetLength = target.length;
  const minLength = Math.max(1, Math.floor(targetLength * 0.75));
  const maxLength = Math.max(minLength, Math.ceil(targetLength * 1.35));
  let best = null;
  for (let start = windowStart; start < windowEnd; start += Math.max(1, Math.floor(targetLength / 8))) {
    for (let length = minLength; length <= maxLength; length += Math.max(1, Math.floor(targetLength / 6))) {
      const end = Math.min(source.length, start + length);
      if (end <= start) {
        continue;
      }
      const candidate = source.slice(start, end);
      const confidence = similarity(target, candidate);
      if (!best || confidence > best.confidence) {
        best = { startOffset: start, endOffset: end, confidence };
      }
    }
  }
  return best && best.confidence >= 0.55 ? best : null;
}
function similarity(a3, b3) {
  const left = normalize(a3);
  const right = normalize(b3);
  if (!left || !right) {
    return 0;
  }
  const distance = levenshtein(left, right);
  return 1 - distance / Math.max(left.length, right.length);
}
function normalize(value) {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}
function levenshtein(a3, b3) {
  const previous = Array.from({ length: b3.length + 1 }, (_2, index) => index);
  const current = Array.from({ length: b3.length + 1 }, () => 0);
  for (let i3 = 1; i3 <= a3.length; i3 += 1) {
    current[0] = i3;
    for (let j2 = 1; j2 <= b3.length; j2 += 1) {
      const substitution = previous[j2 - 1] + (a3[i3 - 1] === b3[j2 - 1] ? 0 : 1);
      current[j2] = Math.min(previous[j2] + 1, current[j2 - 1] + 1, substitution);
    }
    for (let j2 = 0; j2 <= b3.length; j2 += 1) {
      previous[j2] = current[j2];
    }
  }
  return previous[b3.length];
}

// src/anchor/textAnchor.ts
var CONTEXT_LENGTH = 20;
function createTextAnchor(source, startOffset, endOffset) {
  const normalizedSource = normalizeLineEndings(source);
  const start = Math.max(0, Math.min(startOffset, normalizedSource.length));
  const end = Math.max(start, Math.min(endOffset, normalizedSource.length));
  return {
    startOffset: start,
    endOffset: end,
    selectedText: normalizedSource.slice(start, end),
    prefix: normalizedSource.slice(Math.max(0, start - CONTEXT_LENGTH), start),
    suffix: normalizedSource.slice(end, Math.min(normalizedSource.length, end + CONTEXT_LENGTH)),
    isCode: isCodeSelection(normalizedSource, start, end)
  };
}
function resolveTextAnchor(source, anchor) {
  const normalizedSource = normalizeLineEndings(source);
  const normalizedAnchor = normalizeAnchor(anchor);
  const direct = normalizedSource.slice(normalizedAnchor.startOffset, normalizedAnchor.endOffset);
  if (direct === normalizedAnchor.selectedText) {
    return {
      anchor: normalizedAnchor,
      orphaned: false,
      confidence: 1
    };
  }
  const contextual = findContextualMatch(normalizedSource, normalizedAnchor);
  if (contextual) {
    return contextual;
  }
  const fuzzy = findBestFuzzyMatch(normalizedSource, normalizedAnchor.selectedText, normalizedAnchor.startOffset);
  if (fuzzy) {
    return {
      anchor: createTextAnchor(normalizedSource, fuzzy.startOffset, fuzzy.endOffset),
      orphaned: fuzzy.confidence < 0.55,
      confidence: fuzzy.confidence
    };
  }
  return {
    anchor: normalizedAnchor,
    orphaned: true,
    confidence: 0
  };
}
function relocateDocumentAnchors(source, document2) {
  return {
    ...document2,
    highlights: document2.highlights.map((highlight) => {
      const resolved = resolveTextAnchor(source, highlight.anchor);
      return {
        ...highlight,
        anchor: resolved.anchor,
        orphaned: resolved.orphaned
      };
    }),
    comments: document2.comments.map((comment) => {
      const resolved = resolveTextAnchor(source, comment.anchor);
      return {
        ...comment,
        anchor: resolved.anchor,
        orphaned: resolved.orphaned
      };
    })
  };
}
function findContextualMatch(source, anchor) {
  let cursor = source.indexOf(anchor.selectedText);
  let best = null;
  while (cursor >= 0) {
    const end = cursor + anchor.selectedText.length;
    const prefix = source.slice(Math.max(0, cursor - CONTEXT_LENGTH), cursor);
    const suffix = source.slice(end, Math.min(source.length, end + CONTEXT_LENGTH));
    const confidence = contextScore(anchor.prefix, prefix) * 0.45 + contextScore(anchor.suffix, suffix) * 0.45 + 0.1;
    if (!best || confidence > best.confidence) {
      best = {
        anchor: createTextAnchor(source, cursor, end),
        orphaned: confidence < 0.5,
        confidence
      };
    }
    cursor = source.indexOf(anchor.selectedText, cursor + 1);
  }
  return best && best.confidence >= 0.5 ? best : null;
}
function contextScore(expected, actual) {
  if (!expected && !actual) {
    return 1;
  }
  if (!expected || !actual) {
    return 0;
  }
  if (actual.endsWith(expected) || expected.endsWith(actual)) {
    return 1;
  }
  let shared = 0;
  const max = Math.min(expected.length, actual.length);
  for (let index = 1; index <= max; index += 1) {
    if (expected.slice(-index) === actual.slice(-index)) {
      shared = index;
    }
  }
  return shared / Math.max(expected.length, actual.length);
}
function normalizeAnchor(anchor) {
  return {
    ...anchor,
    selectedText: normalizeLineEndings(anchor.selectedText),
    prefix: normalizeLineEndings(anchor.prefix),
    suffix: normalizeLineEndings(anchor.suffix)
  };
}
function isCodeSelection(source, start, end) {
  const selectedText = source.slice(start, end);
  return isInsideFencedCode(source, start) || hasCodeIndent(selectedText);
}
function isInsideFencedCode(source, offset) {
  const before = source.slice(0, offset);
  const fenceMatches = before.match(/^```/gm);
  return Boolean(fenceMatches && fenceMatches.length % 2 === 1);
}
function hasCodeIndent(text) {
  return /^[ \t]{2,}/m.test(text) || /\n[ \t]{2,}\S/.test(text);
}
function normalizeLineEndings(content) {
  return content.replace(/\r\n/g, "\n");
}

// src/utils/diagLog.ts
var sink = null;
var seq = 0;
function setDiagSink(writer) {
  sink = writer;
}
function fmt(value) {
  if (typeof value === "string") {
    return value;
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
function diagLog(message, detail) {
  seq += 1;
  const ts = (/* @__PURE__ */ new Date()).toISOString().slice(11, 23);
  const line = `${ts} #${seq} ${message}${detail !== void 0 ? ` ${fmt(detail)}` : ""}`;
  console.log(line);
  if (!sink) {
    return;
  }
  try {
    sink(line);
  } catch {
  }
}
function diagLogStack(message) {
  const stack = new Error("diag").stack ?? "";
  diagLog(message, stack.split("\n").slice(2, 8).join(" | "));
}

// src/anchor/textStrip.ts
var MARKDOWN_DECORATION_CHARS = /* @__PURE__ */ new Set([
  "*",
  "_",
  "~",
  "=",
  "`",
  "[",
  "]",
  "(",
  ")",
  "#",
  ">",
  "|",
  "+",
  "-"
]);
function foldWhitespaceWithMap(value) {
  const map = [];
  let text = "";
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    if (/\s/.test(char)) {
      continue;
    }
    text += char.toLowerCase();
    map.push(index);
  }
  return { text, map };
}
function stripText(text) {
  return stripWithMap(text).text;
}
function stripWithMap(text) {
  const map = [];
  let stripped = "";
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (/\s/.test(char) || MARKDOWN_DECORATION_CHARS.has(char)) {
      continue;
    }
    stripped += char;
    map.push(index);
  }
  return { text: stripped, map };
}
function strippedScore(expected, actual, mode) {
  const left = stripText(expected);
  const right = stripText(actual);
  if (!left && !right) {
    return 1;
  }
  if (!left || !right) {
    return 0;
  }
  if (mode === "suffix") {
    if (right.endsWith(left) || left.endsWith(right)) {
      return 1;
    }
    let shared2 = 0;
    const max2 = Math.min(left.length, right.length);
    for (let index = 1; index <= max2; index += 1) {
      if (left.slice(-index) === right.slice(-index)) {
        shared2 = index;
      }
    }
    return shared2 / Math.max(left.length, right.length);
  }
  if (right.startsWith(left) || left.startsWith(right)) {
    return 1;
  }
  let shared = 0;
  const max = Math.min(left.length, right.length);
  for (let index = 1; index <= max; index += 1) {
    if (left.slice(0, index) === right.slice(0, index)) {
      shared = index;
    }
  }
  return shared / Math.max(left.length, right.length);
}

// src/editor/highlightExtension.ts
var import_state = require("@codemirror/state");
var import_view = require("@codemirror/view");
var import_obsidian = require("obsidian");

// src/editor/highlightColors.ts
var HIGHLIGHT_BACKGROUND = {
  yellow: "rgba(245, 197, 24, 0.42)",
  orange: "rgba(255, 140, 0, 0.36)",
  pink: "rgba(255, 105, 180, 0.32)",
  green: "rgba(82, 196, 26, 0.30)",
  blue: "rgba(22, 119, 255, 0.28)",
  purple: "rgba(114, 46, 209, 0.30)"
};
function highlightBackground(color) {
  return HIGHLIGHT_BACKGROUND[color] ?? HIGHLIGHT_BACKGROUND.yellow;
}

// src/editor/highlightExtension.ts
function createHighlightExtension(options) {
  return import_view.ViewPlugin.fromClass(
    class HighlightPlugin {
      constructor(view) {
        this.view = view;
        this.version = -1;
        this.decorations = this.buildDecorations();
        this.version = options.getVersion();
        this.captureSelection();
      }
      update(update) {
        const nextVersion = options.getVersion();
        if (update.docChanged || update.viewportChanged || update.selectionSet || this.version !== nextVersion) {
          this.version = nextVersion;
          this.decorations = this.buildDecorations();
        }
        if (update.selectionSet) {
          this.captureSelection();
        }
      }
      buildDecorations() {
        const filePath = this.filePath();
        if (!filePath) {
          return import_view.Decoration.none;
        }
        const document2 = options.getDocument(filePath);
        if (!document2) {
          return import_view.Decoration.none;
        }
        const builder = new import_state.RangeSetBuilder();
        const docLength = this.view.state.doc.length;
        const marks = [
          ...document2.highlights.map((highlight) => ({
            id: highlight.id,
            color: highlight.color,
            anchor: highlight.anchor,
            orphaned: highlight.orphaned
          })),
          ...document2.comments.map((comment) => ({
            id: comment.id,
            color: comment.color,
            anchor: comment.anchor,
            orphaned: comment.orphaned
          }))
        ].sort((a3, b3) => a3.anchor.startOffset - b3.anchor.startOffset);
        for (const mark of marks) {
          if (mark.orphaned) {
            continue;
          }
          const from = Math.max(0, Math.min(mark.anchor.startOffset, docLength));
          const to = Math.max(from, Math.min(mark.anchor.endOffset, docLength));
          if (from === to) {
            continue;
          }
          builder.add(
            from,
            to,
            import_view.Decoration.mark({
              class: `yh-highlight yh-highlight--${mark.color}`,
              attributes: {
                "data-yh-color": mark.color,
                "data-yh-id": mark.id,
                style: `background-color: ${highlightBackground(mark.color)} !important;`
              }
            })
          );
        }
        return builder.finish();
      }
      captureSelection() {
        const filePath = this.filePath();
        if (!filePath) {
          return;
        }
        const selection = this.view.state.selection.main;
        if (selection.empty) {
          return;
        }
        options.rememberSelection(
          filePath,
          selection.from,
          selection.to,
          this.view.state.sliceDoc(selection.from, selection.to)
        );
      }
      filePath() {
        return this.view.state.field(import_obsidian.editorInfoField).file?.path ?? null;
      }
    },
    {
      decorations: (plugin) => plugin.decorations
    }
  );
}

// src/editor/readingViewHighlight.ts
var import_obsidian2 = require("obsidian");
var MARK_SELECTOR = ".yh-reading-highlight, mark.yh-highlight";
var MOBILE_RENDER_DELAYS = [0, 80, 220, 520, 900];
var DESKTOP_RENDER_DELAYS = [0, 40, 160];
var installedRoots = /* @__PURE__ */ new WeakMap();
var refreshing = false;
function installReadingViewHighlights(options) {
  let installedKeys = installedRoots.get(options.root);
  if (!installedKeys) {
    installedKeys = /* @__PURE__ */ new Set();
    installedRoots.set(options.root, installedKeys);
  }
  if (installedKeys.has(options.installKey)) {
    return;
  }
  installedKeys.add(options.installKey);
  const component = new import_obsidian2.MarkdownRenderChild(options.root);
  let frame = null;
  let disposed = false;
  const render = () => {
    if (disposed) {
      return;
    }
    if (frame !== null) {
      cancelAnimationFrame(frame);
    }
    frame = requestAnimationFrame(() => {
      frame = null;
      refreshReadingViewHighlights(options.root, options.getMarks());
    });
  };
  const delays = import_obsidian2.Platform.isMobile ? MOBILE_RENDER_DELAYS : DESKTOP_RENDER_DELAYS;
  for (const delay of delays) {
    const timer = window.setTimeout(render, delay);
    component.register(() => window.clearTimeout(timer));
  }
  const observer = new MutationObserver((mutations) => {
    if (refreshing) {
      return;
    }
    if (mutations.every(isOwnHighlightMutation)) {
      return;
    }
    render();
  });
  observer.observe(options.root, { childList: true, subtree: true, characterData: true });
  component.register(() => {
    disposed = true;
    if (frame !== null) {
      cancelAnimationFrame(frame);
    }
    observer.disconnect();
    installedKeys?.delete(options.installKey);
  });
  options.context.addChild(component);
}
function refreshReadingViewHighlights(root, marks) {
  refreshing = true;
  try {
    unwrapReadingHighlights(root);
    renderReadingHighlights(root, marks);
    renderCalloutReadingHighlights(root, marks);
  } finally {
    queueMicrotask(() => {
      refreshing = false;
    });
  }
}
function renderReadingHighlights(root, marks) {
  const liveMarks = marks.filter((mark) => !mark.orphaned && mark.anchor.selectedText.trim()).sort((left, right) => right.anchor.selectedText.length - left.anchor.selectedText.length);
  for (const mark of liveMarks) {
    if (root.querySelector(highlightSelectorForId(mark.id))) {
      continue;
    }
    wrapRenderedAnchor(root, mark.anchor, mark.color, mark.id);
  }
}
function renderCalloutReadingHighlights(root, marks) {
  const callouts = calloutRoots(root);
  if (!callouts.length) {
    return;
  }
  const liveMarks = marks.filter((mark) => !mark.orphaned && mark.anchor.selectedText.trim()).sort((left, right) => right.anchor.selectedText.length - left.anchor.selectedText.length);
  for (const callout of callouts) {
    for (const mark of liveMarks) {
      if (root.querySelector(highlightSelectorForId(mark.id))) {
        continue;
      }
      wrapRenderedAnchor(callout, mark.anchor, mark.color, mark.id);
    }
  }
}
function calloutRoots(root) {
  const roots = /* @__PURE__ */ new Set();
  if (root.matches(".callout")) {
    roots.add(root);
  }
  const parentCallout = root.closest(".callout");
  if (parentCallout) {
    roots.add(parentCallout);
  }
  for (const callout of Array.from(root.querySelectorAll(".callout"))) {
    roots.add(callout);
  }
  return Array.from(roots);
}
function unwrapReadingHighlights(root) {
  for (const mark of Array.from(root.querySelectorAll(MARK_SELECTOR))) {
    const parent = mark.parentNode;
    if (!parent) {
      continue;
    }
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark);
    }
    parent.removeChild(mark);
    parent.normalize();
  }
}
function wrapRenderedAnchor(root, anchor, color, id) {
  const snapshot = collectText(root);
  if (!snapshot.text.trim()) {
    return false;
  }
  const range = locateRenderedRange(snapshot.text, anchor);
  if (!range || range.start === range.end) {
    return false;
  }
  return wrapRange(snapshot.segments, range, color, id);
}
function locateRenderedRange(renderedText, anchor) {
  const exact = locateBestTextRange(renderedText, anchor);
  if (exact) {
    return exact;
  }
  const normalized = locateNormalizedRange(renderedText, anchor);
  if (normalized) {
    return normalized;
  }
  const stripped = locateStrippedRange(renderedText, anchor);
  if (stripped) {
    return stripped;
  }
  const fuzzy = findBestFuzzyMatch(
    renderedText,
    anchor.selectedText,
    0
  );
  if (!fuzzy || fuzzy.confidence < 0.55) {
    return null;
  }
  return {
    start: fuzzy.startOffset,
    end: fuzzy.endOffset
  };
}
function locateBestTextRange(renderedText, anchor) {
  if (!anchor.selectedText) {
    return null;
  }
  let cursor = renderedText.indexOf(anchor.selectedText);
  let best = null;
  while (cursor >= 0) {
    const range = {
      start: cursor,
      end: cursor + anchor.selectedText.length
    };
    const score = rangeScore(renderedText, anchor, range);
    if (!best || score > best.score) {
      best = { range, score };
    }
    cursor = renderedText.indexOf(anchor.selectedText, cursor + 1);
  }
  return best?.range ?? null;
}
function locateNormalizedRange(renderedText, anchor) {
  const rendered = foldWhitespaceWithMap(renderedText);
  const selected = foldWhitespaceWithMap(anchor.selectedText);
  if (!rendered.text || !selected.text) {
    return null;
  }
  let normalizedStart = rendered.text.indexOf(selected.text);
  let best = null;
  while (normalizedStart >= 0) {
    const normalizedEnd = normalizedStart + selected.text.length - 1;
    const start = rendered.map[normalizedStart];
    const end = rendered.map[normalizedEnd] + 1;
    if (start !== void 0 && end !== void 0 && start < end) {
      const range = { start, end };
      const score = rangeScore(renderedText, anchor, range);
      if (!best || score > best.score) {
        best = { range, score };
      }
    }
    normalizedStart = rendered.text.indexOf(selected.text, normalizedStart + 1);
  }
  return best?.range ?? null;
}
function locateStrippedRange(renderedText, anchor) {
  if (!anchor.selectedText) {
    return null;
  }
  const rendered = stripWithMap(renderedText);
  const selected = stripWithMap(anchor.selectedText);
  if (rendered.text.length < 2 || !selected.text) {
    return null;
  }
  let strippedStart = rendered.text.indexOf(selected.text);
  let best = null;
  while (strippedStart >= 0) {
    const strippedEnd = strippedStart + selected.text.length - 1;
    const start = rendered.map[strippedStart];
    const end = rendered.map[strippedEnd] + 1;
    if (start !== void 0 && end !== void 0 && start < end) {
      const range = { start, end };
      const score = rangeScore(renderedText, anchor, range);
      if (!best || score > best.score) {
        best = { range, score };
      }
    }
    strippedStart = rendered.text.indexOf(selected.text, strippedStart + 1);
  }
  const threshold = stripText(anchor.selectedText).length < 8 ? 0.7 : 0.5;
  if (!best || best.score < threshold) {
    return null;
  }
  return best.range;
}
function rangeScore(renderedText, anchor, range) {
  const before = renderedText.slice(Math.max(0, range.start - anchor.prefix.length), range.start);
  const after = renderedText.slice(range.end, Math.min(renderedText.length, range.end + anchor.suffix.length));
  const context = strippedScore(anchor.prefix, before, "suffix") * 0.45 + strippedScore(anchor.suffix, after, "prefix") * 0.45;
  const distance = 1 - Math.min(1, Math.abs(range.start - anchor.startOffset) / Math.max(renderedText.length, 1));
  return context + distance * 0.1;
}
function collectText(root) {
  const segments = [];
  let text = "";
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node2) {
      const parent = node2.parentElement;
      if (!parent) {
        return NodeFilter.FILTER_REJECT;
      }
      const tag = parent.tagName.toLowerCase();
      if (["script", "style"].includes(tag)) {
        return NodeFilter.FILTER_REJECT;
      }
      if (parent.closest(`${MARK_SELECTOR}, mark.yh-highlight, pre, textarea, input`)) {
        return NodeFilter.FILTER_REJECT;
      }
      if (!node2.textContent) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  let node = walker.nextNode();
  while (node) {
    const start = text.length;
    text += node.textContent ?? "";
    segments.push({ node, start, end: text.length });
    node = walker.nextNode();
  }
  return { text, segments };
}
function wrapRange(segments, range, color, id) {
  const touched = segments.filter((segment) => segment.end > range.start && segment.start < range.end);
  if (!touched.length) {
    return false;
  }
  for (const segment of touched) {
    const localStart = Math.max(0, range.start - segment.start);
    const localEnd = Math.min(segment.node.length, range.end - segment.start);
    if (localStart >= localEnd || !segment.node.parentNode) {
      continue;
    }
    const selected = splitTextRange(segment.node, localStart, localEnd);
    const mark = document.createElement("mark");
    mark.className = `yh-reading-highlight yh-highlight yh-highlight--${color}`;
    mark.dataset.yhColor = color;
    mark.dataset.yhId = id;
    mark.style.setProperty("background-color", highlightBackground(color), "important");
    mark.tabIndex = 0;
    selected.parentNode?.insertBefore(mark, selected);
    mark.appendChild(selected);
  }
  return true;
}
function splitTextRange(node, start, end) {
  let selected = node;
  if (start > 0) {
    selected = selected.splitText(start);
  }
  const selectedLength = end - start;
  if (selectedLength < selected.length) {
    selected.splitText(selectedLength);
  }
  return selected;
}
function isOwnHighlightMutation(mutation) {
  const target = mutation.target;
  if (target instanceof HTMLElement && target.closest(MARK_SELECTOR)) {
    return true;
  }
  return Array.from(mutation.addedNodes).every((node) => {
    return node instanceof HTMLElement && Boolean(node.closest(MARK_SELECTOR));
  });
}
function cssEscape(value) {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(value);
  }
  return value.replace(/["\\]/g, "\\$&");
}
function highlightSelectorForId(id) {
  const escaped = cssEscape(id);
  return `.yh-reading-highlight[data-yh-id="${escaped}"], mark.yh-highlight[data-yh-id="${escaped}"]`;
}

// src/editor/selectionToolbar.ts
var import_obsidian3 = require("obsidian");

// src/storage/types.ts
var ANNOTATION_COLORS = [
  "yellow",
  "green",
  "blue",
  "pink",
  "orange",
  "purple"
];
var COLOR_LABELS = {
  yellow: "\u9EC4\u8272",
  green: "\u7EFF\u8272",
  blue: "\u84DD\u8272",
  pink: "\u7C89\u8272",
  orange: "\u6A59\u8272",
  purple: "\u7D2B\u8272"
};
var DEFAULT_SETTINGS = {
  defaultHighlightColor: "yellow",
  annotationViewLocation: "sidebar",
  stickyWidth: 280,
  stickySide: "right",
  stickyCollapseWidth: 800,
  showLeaderLines: true,
  defaultAuthor: "\u8BFB\u8005",
  migrateOnRename: true,
  stickyNotesVisible: true,
  // EPUB
  epubDefaultFlow: "scrolled",
  epubPageAnimation: true,
  epubTapMode: "single-zone",
  epubFontSize: 16,
  epubLineHeight: 1.72,
  epubUnifyBodyFontSize: false,
  epubFontFamily: "",
  epubFontFamilyCustom: "",
  epubReadingTheme: "obsidian",
  epubHighlightStyle: "fill",
  epubBookshelfSort: "name",
  // PDF 增强
  pdfProgressTracking: true,
  // Markdown 打开统计
  mdOpenTracking: true,
  // 与 Obsidian 标签互通（默认关，保持既有导出内容不变）
  obTagBridge: false,
  atomCardFolder: "\u539F\u5B50\u7B14\u8BB0",
  // 字面内容关联默认开：纯本地计算、零隐私成本，设置页可关
  contentRelations: true,
  // EPUB 手机端沉浸式导航栏
  epubHideMobileNavbar: true,
  epubMobileBottomInset: 32,
  // EPUB 标注锁定
  annotationLocked: false,
  // AI 助手
  aiProvider: "mimo",
  aiBaseUrl: "https://api.xiaomimimo.com/v1",
  aiApiKey: "",
  aiModel: "mimo-v2.6-flash",
  aiMaxTokens: 1024,
  aiTemperature: 0.4,
  aiSystemPrompt: ""
};
var EMPTY_INDEX = {
  version: 3,
  files: {},
  tagNames: {}
};
var EPUB_READING_THEMES = [
  { id: "obsidian", label: "\u8DDF\u968F Obsidian", background: "", text: "", swatch: "linear-gradient(135deg, #ffffff 50%, #1e1e1e 50%)" },
  { id: "white", label: "\u9ED8\u8BA4\u767D", background: "#FFFFFF", text: "#333333", swatch: "#FFFFFF" },
  { id: "warm", label: "\u6696\u5149", background: "#FAF9DE", text: "#333333", swatch: "#FAF9DE" },
  { id: "green", label: "\u62A4\u773C\u7EFF", background: "#E3EDCD", text: "#333333", swatch: "#E3EDCD" },
  { id: "sepia", label: "\u7F8A\u76AE\u7EB8", background: "#F4ECD8", text: "#5C4B37", swatch: "#F4ECD8" },
  { id: "dark", label: "\u591C\u95F4", background: "#1C1C1E", text: "#A8A8A8", swatch: "#1C1C1E" }
];
var EPUB_HIGHLIGHT_STYLES = [
  { id: "fill", label: "\u586B\u5145" },
  { id: "underline", label: "\u4E0B\u5212\u7EBF" },
  { id: "wavy", label: "\u6CE2\u6D6A\u7EBF" }
];
var EPUB_COLOR_MAP = {
  yellow: "rgba(245, 197, 24, 0.38)",
  green: "rgba(82, 196, 26, 0.38)",
  blue: "rgba(22, 119, 255, 0.38)",
  pink: "rgba(255, 105, 180, 0.38)",
  orange: "rgba(255, 140, 0, 0.38)",
  purple: "rgba(114, 46, 209, 0.38)"
};
var SUPPORTED_BOOK_EXTENSIONS = ["epub", "mobi", "azw3", "fb2", "fbz", "cbz", "txt"];

// src/editor/selectionToolbar.ts
var SelectionToolbar = class {
  constructor(options) {
    this.options = options;
    this.visible = false;
    this.shownStartContainer = null;
    this.shownStartOffset = 0;
    this.shownEndContainer = null;
    this.shownEndOffset = 0;
    this.handleMouseUp = () => {
      window.setTimeout(() => this.showForSelection(), 0);
    };
    // 用户重新开始拖动选区（手指按住手柄移动）时选区边界会连续变化：
    // 立即隐藏工具栏，使其完全退出命中测试，避免 Chrome 拖动手柄的实时
    // 命中测试砸到工具栏实体导致选区端点跳变（向下拖必经其下边缘路径）。
    this.handleSelectionChange = () => {
      if (!this.visible) {
        return;
      }
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) {
        this.hide();
        return;
      }
      const range = selection.getRangeAt(0);
      if (range.startContainer === this.shownStartContainer && range.startOffset === this.shownStartOffset && range.endContainer === this.shownEndContainer && range.endOffset === this.shownEndOffset) {
        return;
      }
      this.hide();
    };
    this.element = document.body.createDiv({ cls: "yh-toolbar yh-selection-toolbar" });
    this.render();
    this.hide();
    document.addEventListener("mouseup", this.handleMouseUp);
    document.addEventListener("selectionchange", this.handleSelectionChange);
  }
  destroy() {
    document.removeEventListener("mouseup", this.handleMouseUp);
    document.removeEventListener("selectionchange", this.handleSelectionChange);
    this.element.remove();
  }
  showForSelection() {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      this.hide();
      return;
    }
    const text = selection.toString().trim();
    const range = selection.getRangeAt(0);
    if (!text || !isSelectionInsideWorkspace(range)) {
      this.hide();
      return;
    }
    const rect = range.getBoundingClientRect();
    this.shownStartContainer = range.startContainer;
    this.shownStartOffset = range.startOffset;
    this.shownEndContainer = range.endContainer;
    this.shownEndOffset = range.endOffset;
    if (import_obsidian3.Platform.isMobile && isSelectionInsideMarkdown(range)) {
      const offset = 16;
      const height = this.element.offsetHeight || 44;
      let top = rect.bottom + offset;
      if (top + height > window.innerHeight - offset) {
        top = Math.max(offset, rect.top - height - offset);
      }
      this.element.style.bottom = "";
      this.element.style.top = `${top}px`;
      this.element.style.left = `${Math.min(Math.max(8, rect.left + rect.width / 2), window.innerWidth - 8)}px`;
      this.element.toggleClass("is-visible", true);
      this.visible = true;
      return;
    }
    this.element.style.bottom = "";
    this.element.style.left = `${Math.max(8, rect.left + rect.width / 2)}px`;
    this.element.style.top = `${Math.max(8, rect.top - 46)}px`;
    this.element.toggleClass("is-visible", true);
    this.visible = true;
  }
  hide() {
    this.element.toggleClass("is-visible", false);
    this.visible = false;
  }
  isVisible() {
    return this.visible;
  }
  render() {
    for (const color of ANNOTATION_COLORS) {
      const button = this.element.createEl("button", {
        cls: `yh-toolbar-color yh-toolbar-color--${color}`,
        attr: {
          type: "button",
          "aria-label": `\u9AD8\u4EAE ${COLOR_LABELS[color]}`,
          "data-yh-color": color
        }
      });
      button.addEventListener("click", () => this.options.onHighlight(color));
    }
    this.element.createDiv({ cls: "yh-toolbar-sep" });
    const commentButton = this.iconButton("\u6DFB\u52A0\u4FBF\u7B7E", NOTE_ICON);
    commentButton.addEventListener("click", () => this.options.onComment());
    const aiButton = this.iconButton("AI \u52A9\u624B", AI_ICON);
    aiButton.addEventListener("click", () => this.options.onAi());
    const sidebarButton = this.iconButton("\u6253\u5F00\u603B\u89C8", OVERVIEW_ICON);
    sidebarButton.addEventListener("click", () => this.options.onOpenSidebar());
  }
  iconButton(label, svg) {
    const button = this.element.createEl("button", {
      cls: "yh-toolbar-action",
      attr: {
        type: "button",
        "aria-label": label,
        title: label
      }
    });
    button.innerHTML = svg;
    return button;
  }
};
function isSelectionInsideWorkspace(range) {
  const container = range.commonAncestorContainer instanceof HTMLElement ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement;
  if (!container) {
    return false;
  }
  return Boolean(
    container.closest(".workspace") || container.closest(".callout-content") || container.closest(".markdown-preview-view")
  );
}
function isSelectionInsideMarkdown(range) {
  const container = range.commonAncestorContainer instanceof HTMLElement ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement;
  if (!container) {
    return false;
  }
  return Boolean(container.closest(".markdown-source-view") || container.closest(".markdown-preview-view"));
}
var NOTE_ICON = `
  <svg width="14" height="14" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5
      a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
`;
var AI_ICON = `
  <svg width="14" height="14" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>
    <path d="M19 15l.9 2.4L22 18l-2.1.6L19 21l-.9-2.4L16 18l2.1-.6z"/>
  </svg>
`;
var OVERVIEW_ICON = `
  <svg width="14" height="14" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round">
    <line x1="8" y1="6" x2="21" y2="6"/>
    <line x1="8" y1="12" x2="21" y2="12"/>
    <line x1="8" y1="18" x2="21" y2="18"/>
    <line x1="3" y1="6" x2="3.01" y2="6"/>
    <line x1="3" y1="12" x2="3.01" y2="12"/>
    <line x1="3" y1="18" x2="3.01" y2="18"/>
  </svg>
`;

// src/pdf/pdfAnnotationLayer.ts
var import_obsidian6 = require("obsidian");

// src/views/cardBody.ts
var import_obsidian4 = require("obsidian");

// src/storage/tags.ts
var MAX_TAG_LENGTH = 32;
var MAX_TAGS_PER_ANNOTATION = 12;
var MAX_VISIBLE_TAG_CHIPS = 4;
var ILLEGAL_CHARS = /[#[\]|\\:*?"<>]/g;
var WHITESPACE_RUN = /\s+/g;
function normalizeTag(raw) {
  if (typeof raw !== "string") {
    return null;
  }
  const stripped = raw.replace(/^#+/, "");
  const collapsed = stripped.replace(WHITESPACE_RUN, " ").replace(ILLEGAL_CHARS, "").trim();
  if (!collapsed) {
    return null;
  }
  const clipped = Array.from(collapsed).slice(0, MAX_TAG_LENGTH).join("").trim();
  return clipped || null;
}
function tagKey(tag) {
  return normalizeTag(tag)?.toLowerCase() ?? "";
}
function normalizeTags(input) {
  if (!Array.isArray(input)) {
    return [];
  }
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of input) {
    const tag = normalizeTag(item);
    if (!tag) {
      continue;
    }
    const key = tag.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(tag);
    if (result.length >= MAX_TAGS_PER_ANNOTATION) {
      break;
    }
  }
  return result;
}
function unionTags(...lists) {
  const merged = [];
  for (const list of lists) {
    if (Array.isArray(list)) {
      merged.push(...list);
    }
  }
  return normalizeTags(merged);
}
function hasTag(tags, key) {
  if (!key || !Array.isArray(tags)) {
    return false;
  }
  return tags.some((tag) => tagKey(tag) === key);
}
function sortTagKeys(keys) {
  return Array.from(new Set(keys.filter((key) => !!key))).sort((left, right) => left.localeCompare(right));
}
var OB_WHITESPACE = /\s+/g;
var OB_PUNCTUATION = /[^\p{L}\p{N}/_-]+/gu;
var OB_NUMERIC_PREFIX = "tag-";
function toObsidianTag(raw) {
  const base = normalizeTag(raw);
  if (!base) {
    return null;
  }
  const segments = base.split("/").map(
    (part) => part.replace(OB_WHITESPACE, "-").replace(OB_PUNCTUATION, "").replace(/-+/g, "-").replace(/^-+|-+$/g, "").toLowerCase()
  ).filter((part) => part.length > 0);
  const result = segments.join("/");
  if (!result) {
    return null;
  }
  return /^\d+$/.test(result.replace(/[/\-_]/g, "")) ? `${OB_NUMERIC_PREFIX}${result}` : result;
}
function toObsidianTags(input) {
  if (!Array.isArray(input)) {
    return [];
  }
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of input) {
    const tag = toObsidianTag(item);
    if (!tag || seen.has(tag)) {
      continue;
    }
    seen.add(tag);
    result.push(tag);
  }
  return result;
}

// src/views/tagInput.ts
var MAX_SUGGESTIONS = 8;
var MAX_COMPACT_OTHERS = 5;
var MAX_EXPANDED_OTHERS = 20;
var MAX_RECOMMENDATIONS = 3;
var MAX_AI_RECOMMENDATIONS = 1;
var KIND_LABELS = {
  current: "\u672C\u6587\u6863",
  used: "\u5DF2\u7528\u6807\u7B7E",
  ob: "OB \u6807\u7B7E",
  page: "\u6982\u5FF5\u9875",
  recommended: "\u6309\u5185\u5BB9\u63A8\u8350",
  ai: "AI \u63A8\u8350"
};
function renderTagChips(parent, tags, options = {}) {
  const list = normalizeTags(tags);
  if (list.length === 0) {
    return;
  }
  const max = Math.max(1, options.max ?? MAX_VISIBLE_TAG_CHIPS);
  const wrap2 = parent.createDiv({ cls: "yh-tag-chips" });
  for (const tag of list.slice(0, max)) {
    const chip = wrap2.createSpan({ cls: "yh-tag-chip", text: tag });
    if (options.onChipClick) {
      chip.addClass("is-clickable");
      chip.setAttribute("role", "button");
      chip.setAttribute("tabindex", "0");
      const activate = (event) => {
        event.stopPropagation();
        options.onChipClick?.(tag);
      };
      chip.addEventListener("click", activate);
      chip.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          activate(event);
        }
      });
    }
  }
  if (list.length > max) {
    const more = wrap2.createSpan({ cls: "yh-tag-chip yh-tag-chip-more", text: `+${list.length - max}` });
    if (options.onOverflowClick) {
      more.addClass("is-clickable");
      more.addEventListener("click", (event) => {
        event.stopPropagation();
        options.onOverflowClick?.(more);
      });
    }
  }
}
function renderTagInput(parent, options) {
  const wrap2 = parent.createDiv({ cls: "yh-tag-input" });
  const chipWrap = wrap2.createDiv({ cls: "yh-tag-input-chips" });
  const field = wrap2.createEl("input", {
    cls: "yh-tag-input-field",
    attr: { type: "text", placeholder: options.placeholder ?? "\u6DFB\u52A0\u6807\u7B7E\u2026", spellcheck: "false" }
  });
  const dropdown = wrap2.createDiv({ cls: "yh-tag-suggest" });
  dropdown.addClass("yh-hidden");
  if (options.initialQuery) {
    field.value = options.initialQuery;
  }
  let tags = normalizeTags(options.tags);
  let matches = [];
  let activeIndex = 0;
  let showAll = false;
  const showOnOpen = options.showSuggestionsOnOpen === true || options.suggestions.some((item) => item.kind === "recommended") || typeof options.onRequestAi === "function";
  const hasAi = typeof options.onRequestAi === "function";
  let aiState = "idle";
  let aiSuggestions = [];
  let aiRequestId = 0;
  let requestAi = async (_force) => {
  };
  let composing = false;
  const emit = (next) => {
    const normalized = normalizeTags(next);
    if (normalized.length === tags.length && normalized.every((tag, index) => tag === tags[index])) {
      return;
    }
    tags = normalized;
    renderChips();
    options.onChange([...tags]);
  };
  const renderChips = () => {
    chipWrap.empty();
    for (const tag of tags) {
      const chip = chipWrap.createSpan({ cls: "yh-tag-chip yh-tag-chip-editable", text: tag });
      const remove = chip.createSpan({ cls: "yh-tag-chip-x", text: "\xD7" });
      remove.setAttribute("role", "button");
      remove.setAttribute("aria-label", `\u79FB\u9664\u6807\u7B7E ${tag}`);
      remove.addEventListener("click", (event) => {
        event.stopPropagation();
        emit(tags.filter((item) => tagKey(item) !== tagKey(tag)));
      });
    }
    field.toggleClass("yh-hidden", tags.length >= MAX_TAGS_PER_ANNOTATION);
  };
  const closeDropdown = () => {
    aiRequestId += 1;
    dropdown.addClass("yh-hidden");
    dropdown.empty();
    matches = [];
    activeIndex = 0;
    showAll = false;
  };
  const renderDropdown = () => {
    const raw = field.value;
    const suggestion = normalizeTag(raw);
    const existing = new Set(tags.map((tag) => tagKey(tag)));
    const seen = /* @__PURE__ */ new Set();
    const query = (suggestion ?? "").toLowerCase();
    const compact = !query && !showAll;
    const othersLimit = compact ? MAX_COMPACT_OTHERS : showAll ? MAX_EXPANDED_OTHERS : MAX_SUGGESTIONS;
    const pool = [];
    let recommendedCount = 0;
    let aiCount = 0;
    let otherCount = 0;
    let hiddenCount = 0;
    for (const item of [...options.suggestions, ...aiSuggestions]) {
      const key = tagKey(item.name);
      if (!key || existing.has(key) || seen.has(key)) {
        continue;
      }
      if (query && !item.name.toLowerCase().includes(query)) {
        continue;
      }
      if (item.kind === "recommended") {
        if (recommendedCount >= MAX_RECOMMENDATIONS) {
          continue;
        }
        recommendedCount += 1;
      } else if (item.kind === "ai") {
        if (aiCount >= MAX_AI_RECOMMENDATIONS) {
          continue;
        }
        aiCount += 1;
      } else {
        if (otherCount >= othersLimit) {
          hiddenCount += 1;
          continue;
        }
        otherCount += 1;
      }
      seen.add(key);
      pool.push(item);
    }
    matches = pool;
    const canCreate = Boolean(suggestion) && !existing.has(tagKey(suggestion)) && !pool.some((item) => tagKey(item.name) === tagKey(suggestion));
    const showQuick = !query && Boolean(options.quickApply?.tags.length);
    const showAiTrigger = !query && hasAi;
    if (matches.length === 0 && !canCreate && !showQuick && !showAiTrigger) {
      closeDropdown();
      return;
    }
    dropdown.removeClass("yh-hidden");
    dropdown.empty();
    activeIndex = Math.min(activeIndex, Math.max(0, matches.length - 1));
    if (showQuick && options.quickApply) {
      const quick = dropdown.createDiv({ cls: "yh-tag-suggest-item yh-tag-suggest-quick" });
      quick.createSpan({ cls: "yh-tag-suggest-name", text: options.quickApply.label });
      quick.createSpan({ cls: "yh-tag-suggest-kind", text: "\u4E00\u952E\u6CBF\u7528" });
      quick.addEventListener("mousedown", (event) => {
        event.preventDefault();
        emit([...tags, ...options.quickApply.tags]);
        field.value = "";
        options.onQueryChange?.("");
        closeDropdown();
      });
    }
    matches.forEach((item, index) => {
      const row = dropdown.createDiv({ cls: "yh-tag-suggest-item" });
      if (item.kind === "recommended") {
        row.addClass("is-recommended");
      } else if (item.kind === "ai") {
        row.addClass("is-ai");
      }
      row.createSpan({ cls: "yh-tag-suggest-name", text: item.name });
      row.createSpan({ cls: "yh-tag-suggest-kind", text: KIND_LABELS[item.kind] });
      if (index === activeIndex) {
        row.addClass("is-active");
      }
      row.addEventListener("mousedown", (event) => {
        event.preventDefault();
        commitTag(item.name);
      });
    });
    if (showAiTrigger) {
      const row = dropdown.createDiv({ cls: "yh-tag-suggest-item yh-tag-suggest-ai" });
      const label = aiState === "loading" ? "AI \u63A8\u8350\u4E2D\u2026" : aiState === "error" ? "AI \u63A8\u8350\u5931\u8D25" : aiState === "empty" ? "AI \u6CA1\u627E\u5230\u5408\u9002\u7684\u6807\u7B7E" : aiSuggestions.length > 0 ? "\u91CD\u65B0\u83B7\u53D6 AI \u63A8\u8350" : "\u2728 AI \u63A8\u8350\u6807\u7B7E";
      const kind = aiState === "loading" ? "\u8BF7\u7A0D\u5019" : aiState === "error" || aiState === "empty" ? "\u70B9\u6B64\u91CD\u8BD5" : aiSuggestions.length > 0 ? "\u91CD\u65B0\u83B7\u53D6" : "\u70B9\u51FB\u83B7\u53D6";
      row.createSpan({ cls: "yh-tag-suggest-name", text: label });
      row.createSpan({ cls: "yh-tag-suggest-kind", text: kind });
      if (aiState === "loading") {
        row.addClass("is-loading");
      } else {
        row.addEventListener("mousedown", (event) => {
          event.preventDefault();
          void requestAi(aiState !== "idle" || aiSuggestions.length > 0);
        });
      }
    }
    if (hiddenCount > 0) {
      const more = dropdown.createDiv({ cls: "yh-tag-suggest-item yh-tag-suggest-more" });
      more.createSpan({ cls: "yh-tag-suggest-name", text: `\u8FD8\u6709 ${hiddenCount} \u4E2A\u5019\u9009\u2026` });
      more.createSpan({ cls: "yh-tag-suggest-kind", text: "\u5C55\u5F00" });
      more.addEventListener("mousedown", (event) => {
        event.preventDefault();
        showAll = true;
        renderDropdown();
      });
    }
    if (canCreate) {
      const item = dropdown.createDiv({ cls: "yh-tag-suggest-item yh-tag-suggest-create" });
      item.createSpan({ cls: "yh-tag-suggest-name", text: `\u65B0\u5EFA\u6807\u7B7E\u300C${suggestion}\u300D` });
      item.createSpan({ cls: "yh-tag-suggest-kind", text: "\u56DE\u8F66" });
      item.addEventListener("mousedown", (event) => {
        event.preventDefault();
        commitTag(suggestion);
      });
    }
  };
  requestAi = async (force) => {
    if (!options.onRequestAi || aiState === "loading") {
      return;
    }
    const token = ++aiRequestId;
    aiState = "loading";
    aiSuggestions = [];
    renderDropdown();
    try {
      const names = await options.onRequestAi(force);
      if (token !== aiRequestId) {
        return;
      }
      const current = new Set(tags.map((tag) => tagKey(tag)));
      aiSuggestions = names.filter((name) => {
        const key = tagKey(name);
        return !!key && !current.has(key);
      }).map((name) => ({ name, kind: "ai" }));
      aiState = aiSuggestions.length > 0 ? "idle" : "empty";
    } catch {
      if (token !== aiRequestId) {
        return;
      }
      aiState = "error";
    }
    if (wrap2.isConnected) {
      renderDropdown();
    }
  };
  const commitTag = (raw) => {
    const tag = normalizeTag(raw);
    field.value = "";
    options.onQueryChange?.("");
    if (!tag) {
      closeDropdown();
      return;
    }
    if (tags.length >= MAX_TAGS_PER_ANNOTATION) {
      closeDropdown();
      return;
    }
    if (!tags.some((item) => tagKey(item) === tagKey(tag))) {
      emit([...tags, tag]);
    }
    activeIndex = 0;
    renderDropdown();
  };
  field.addEventListener("compositionstart", () => {
    composing = true;
  });
  field.addEventListener("compositionend", () => {
    composing = false;
    activeIndex = 0;
    renderDropdown();
  });
  field.addEventListener("input", () => {
    options.onQueryChange?.(field.value);
    if (composing) {
      return;
    }
    activeIndex = 0;
    renderDropdown();
  });
  field.addEventListener("keydown", (event) => {
    if (composing || event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === "Enter" || event.key === "," || event.key === "\uFF0C") {
      event.preventDefault();
      const picked = !dropdown.hasClass("yh-hidden") ? matches[activeIndex] : void 0;
      commitTag(picked?.name ?? field.value);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (matches.length === 0) {
        return;
      }
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      activeIndex = (activeIndex + delta + matches.length) % matches.length;
      renderDropdown();
      return;
    }
    if (event.key === "Escape") {
      if (!dropdown.hasClass("yh-hidden")) {
        event.preventDefault();
        closeDropdown();
      }
      return;
    }
    if (event.key === "Backspace" && field.value === "" && tags.length > 0) {
      event.preventDefault();
      emit(tags.slice(0, -1));
    }
  });
  field.addEventListener("focus", () => {
    if (showOnOpen) {
      renderDropdown();
    }
  });
  field.addEventListener("blur", () => {
    if (composing) {
      return;
    }
    if (field.value.trim()) {
      commitTag(field.value);
    } else {
      closeDropdown();
    }
  });
  wrap2.addEventListener("click", (event) => {
    if (event.target === wrap2 || event.target === chipWrap) {
      field.focus();
    }
  });
  renderChips();
  if (showOnOpen) {
    renderDropdown();
  }
  return {
    flush: () => {
      if (!composing && field.value.trim()) {
        commitTag(field.value);
      }
    },
    focus: () => field.focus()
  };
}
function buildTagSuggestions(existingTags, markdownBasenames, obsidianTags = [], currentFileTags = []) {
  const seen = /* @__PURE__ */ new Set();
  const result = [];
  const pushGroup = (names, kind, sort = true) => {
    const group = [];
    for (const name of names) {
      const cleaned = normalizeTag(name);
      const key = tagKey(cleaned ?? "");
      if (!cleaned || !key || seen.has(key)) {
        continue;
      }
      seen.add(key);
      group.push({ name: cleaned, kind });
    }
    return sort ? group.sort((left, right) => left.name.localeCompare(right.name, "zh-Hans-CN")) : group;
  };
  result.push(...pushGroup(currentFileTags, "current"));
  result.push(...pushGroup(existingTags, "used", false));
  result.push(...pushGroup(obsidianTags, "ob"));
  result.push(...pushGroup(markdownBasenames, "page"));
  return result;
}

// src/views/relatedBlock.ts
function renderRelatedBlock(root, self, host) {
  const box = root.createEl("details", { cls: "yh-ov-related" });
  const summary = box.createEl("summary");
  const label = summary.createSpan({ cls: "yh-ov-related-summary-label", text: "\u76F8\u5173\u6761\u76EE" });
  if (host.onAddManual) {
    const add = summary.createSpan({
      cls: "yh-ov-related-add",
      text: "+ \u6DFB\u52A0\u76F8\u5173",
      attr: { role: "button", tabindex: "0", "aria-label": "\u624B\u52A8\u6DFB\u52A0\u76F8\u5173\u6279\u6CE8" }
    });
    const openPicker = (event) => {
      event.preventDefault();
      event.stopPropagation();
      host.onAddManual?.(add);
    };
    add.addEventListener("click", openPicker);
    add.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }
      openPicker(event);
    });
  }
  const list = box.createDiv({ cls: "yh-ov-related-list" });
  void host.load().then((hits) => {
    if (hits.length === 0 && !host.onAddManual) {
      box.remove();
      return;
    }
    label.setText(hits.length > 0 ? `\u76F8\u5173\u7684 ${hits.length} \u6761` : "\u76F8\u5173\u6761\u76EE");
    paint(box, list, self, hits, host);
  }).catch(() => {
    if (!host.onAddManual) {
      box.remove();
    }
  });
}
var RELATED_TEXT_COLLAPSE_LENGTH = 80;
function shouldCollapseRelatedText(text) {
  return text.trim().length > RELATED_TEXT_COLLAPSE_LENGTH;
}
function paint(box, list, self, hits, host) {
  let painted = false;
  const paintRows = () => {
    if (painted) {
      return;
    }
    painted = true;
    for (const hit of hits) {
      list.appendChild(renderHitRow(list, self, hit, host));
    }
  };
  box.open = host.isOpen(self.id);
  if (box.open) {
    paintRows();
  }
  box.addEventListener("toggle", () => {
    host.setOpen(self.id, box.open);
    if (box.open) {
      paintRows();
    }
  });
}
function renderHitRow(parent, self, hit, host) {
  const row = parent.createDiv({ cls: "yh-ov-related-row" });
  const excerpt = hit.card.text;
  const textEl = row.createDiv({ cls: "yh-ov-related-text", text: excerpt });
  if (shouldCollapseRelatedText(excerpt)) {
    textEl.addClass("is-collapsible");
    const toggle = row.createEl("span", {
      cls: "yh-ov-related-expand",
      text: "\u5C55\u5F00",
      attr: { role: "button", tabindex: "0", "aria-label": "\u5C55\u5F00\u8FD9\u6761\u76F8\u5173\u6458\u5F55" }
    });
    const flip = (event) => {
      event.stopPropagation();
      const expanded = !textEl.hasClass("is-expanded");
      textEl.toggleClass("is-expanded", expanded);
      toggle.setText(expanded ? "\u6536\u8D77" : "\u5C55\u5F00");
      toggle.setAttribute("aria-label", expanded ? "\u6536\u8D77\u8FD9\u6761\u76F8\u5173\u6458\u5F55" : "\u5C55\u5F00\u8FD9\u6761\u76F8\u5173\u6458\u5F55");
    };
    toggle.addEventListener("click", flip);
    toggle.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }
      event.preventDefault();
      flip(event);
    });
  }
  const meta = row.createDiv({ cls: "yh-ov-related-meta" });
  if (hit.manual) {
    meta.createSpan({ cls: "yh-ov-related-reason is-manual", text: "\u624B\u52A8\u5173\u8054" });
  } else if (hit.reasons.length > 0) {
    meta.createSpan({ cls: "yh-ov-related-reason", text: `\u90FD\u63D0\u5230\u300C${hit.reasons.join("\u300D\u300C")}\u300D` });
  }
  meta.createSpan({ cls: "yh-ov-related-file", text: host.fileName(hit.card) });
  if (hit.manual && host.onRemoveManual) {
    const remove = meta.createSpan({
      cls: "yh-ov-related-remove",
      text: "\u79FB\u9664",
      attr: { role: "button", tabindex: "0", "aria-label": "\u79FB\u9664\u8FD9\u6761\u624B\u52A8\u5173\u8054" }
    });
    const doRemove = (event) => {
      event.stopPropagation();
      runMutation(host.onRemoveManual?.(hit.manual), host);
    };
    remove.addEventListener("click", doRemove);
    remove.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }
      event.preventDefault();
      doRemove(event);
    });
  }
  for (const tag of sharedTags(self, hit.card)) {
    const chip = meta.createSpan({
      cls: "yh-ov-related-chip",
      text: `\u5DF2\u5173\u8054 ${tag}`,
      attr: { title: "\u70B9\u51FB\u65AD\u5F00\u8BE5\u5173\u8054\u6807\u7B7E\uFF08\u4E24\u4FA7\u540C\u65F6\u79FB\u9664\uFF09" }
    });
    chip.addEventListener("click", (event) => {
      event.stopPropagation();
      runMutation(host.onRemoveSharedTag(hit.card, tag), host);
    });
  }
  const linkable = host.canLink(hit.card);
  const link = meta.createSpan({
    cls: "yh-ov-related-link",
    text: "\u5173\u8054",
    attr: linkable ? { role: "button", tabindex: "0", "aria-label": "\u786E\u8BA4\u5173\u8054", title: "\u786E\u8BA4\u5173\u8054\uFF1A\u628A\u4E00\u4E2A\u5171\u4EAB\u6807\u7B7E\u5199\u5165\u4E24\u4FA7\u6279\u6CE8" } : { "aria-disabled": "true", title: "\u6E90\u6587\u4EF6\u7F3A\u5931\uFF0C\u65E0\u6CD5\u5EFA\u7ACB\u5173\u8054" }
  });
  if (!linkable) {
    link.addClass("is-disabled");
  }
  const openPicker = (event) => {
    event.stopPropagation();
    if (linkable) {
      mountPicker(row, self, hit.card, hit.reasons, host);
    }
  };
  link.addEventListener("click", openPicker);
  link.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (linkable) {
      mountPicker(row, self, hit.card, hit.reasons, host);
    }
  });
  if (host.canLink(hit.card)) {
    row.addClass("is-clickable");
    row.setAttribute("role", "button");
    row.addEventListener("click", () => host.onJump(hit.card));
  }
  return row;
}
function runMutation(result, host) {
  void Promise.resolve(result).then(() => host.afterMutate?.()).catch(() => void 0);
}
function sharedTags(a3, b3) {
  const keys = new Set(b3.tags.map(tagKey));
  const seen = /* @__PURE__ */ new Set();
  const shared = [];
  for (const tag of a3.tags) {
    const key = tagKey(tag);
    if (!key || !keys.has(key) || seen.has(key)) {
      continue;
    }
    seen.add(key);
    shared.push(tag);
  }
  return shared;
}
function mountPicker(row, self, other, reasons, host) {
  const picker = row.createDiv({ cls: "yh-ov-related-picker" });
  picker.addEventListener("click", (event) => event.stopPropagation());
  const listeners = new AbortController();
  const close = () => {
    listeners.abort();
    picker.remove();
  };
  const typeRow = picker.createDiv({ cls: "yh-ov-related-types" });
  let chosenType = null;
  for (const [type, label] of host.relationTypes) {
    const button = typeRow.createSpan({
      cls: "yh-ov-related-type",
      text: label,
      attr: {
        role: "button",
        tabindex: "0",
        "aria-pressed": "false",
        title: `\u6807\u8BB0\u4E3A\u300C${label}\u300D\uFF1A\u518D\u9009\u4E00\u4E2A\u6807\u7B7E\u5EFA\u7ACB\u6709\u5411\u5173\u8054`
      }
    });
    const toggle = () => {
      chosenType = chosenType === type ? null : type;
      typeRow.querySelectorAll(".yh-ov-related-type").forEach((node) => node.removeClass("is-active"));
      button.setAttribute("aria-pressed", chosenType ? "true" : "false");
      if (chosenType) {
        button.addClass("is-active");
      }
    };
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      toggle();
    });
    button.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      toggle();
    });
  }
  const chips = picker.createDiv({ cls: "yh-ov-related-picker-chips" });
  for (const name of host.candidates(other, reasons)) {
    const phrase = reasons[0];
    const chip = chips.createSpan({
      cls: "yh-ov-related-picker-chip",
      text: name,
      attr: { title: name === phrase ? "\u7528\u8FD9\u4E2A\u5171\u540C\u77ED\u8BED\u4F5C\u4E3A\u5173\u8054\u6807\u7B7E" : "\u7528\u8FD9\u4E2A\u5386\u53F2\u6807\u7B7E\u5EFA\u7ACB\u5173\u8054" }
    });
    chip.addEventListener("click", () => {
      close();
      runMutation(host.onConfirm(other, name, chosenType), host);
    });
  }
  const input = chips.createEl("input", {
    cls: "yh-ov-related-picker-input",
    attr: { type: "text", placeholder: "\u81EA\u5B9A\u4E49\u6807\u7B7E", "aria-label": "\u81EA\u5B9A\u4E49\u5173\u8054\u6807\u7B7E" }
  });
  let composing = false;
  input.addEventListener("compositionstart", () => {
    composing = true;
  });
  input.addEventListener("compositionend", () => {
    composing = false;
  });
  input.addEventListener("click", (event) => event.stopPropagation());
  input.addEventListener("keydown", (event) => {
    if (composing || event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key !== "Enter") {
      return;
    }
    event.preventDefault();
    const value = input.value.trim();
    if (!value) {
      return;
    }
    close();
    runMutation(host.onConfirm(other, value, chosenType), host);
  });
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!row.isConnected) {
        listeners.abort();
        return;
      }
      if (event.target instanceof Node && picker.contains(event.target)) {
        return;
      }
      close();
    },
    { capture: true, signal: listeners.signal }
  );
  picker.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        close();
      }
    },
    { signal: listeners.signal }
  );
}
function filterSharedCandidates(names, self, other, limit = 6) {
  const picked = [];
  for (const name of names) {
    if (picked.length >= limit) {
      break;
    }
    const key = tagKey(name);
    if (!key) {
      continue;
    }
    if (hasTag(self.tags, key) && hasTag(other.tags, key)) {
      continue;
    }
    if (!picked.some((item) => tagKey(item) === key)) {
      picked.push(name);
    }
  }
  return picked;
}

// src/views/cardBody.ts
var CARD_ACTIONS = [
  { id: "open-export", label: "\u6253\u5F00\u5BFC\u51FA\u7B14\u8BB0", inList: true, inPopover: true },
  { id: "atom-card", label: "\u63D0\u70BC\u6210\u5361\u7247", inList: true, inPopover: true },
  { id: "edit-note", label: "\u7F16\u8F91\u7B14\u8BB0", inList: true, inPopover: true },
  { id: "add-note", label: "\u6DFB\u52A0\u7B14\u8BB0", inList: true, inPopover: true },
  // 只有列表需要：浮层里点了等于不做任何事
  { id: "jump", label: "\u8DF3\u8F6C", inList: true, inPopover: false },
  { id: "delete", label: "\u5220\u9664", inList: true, inPopover: true }
];
var ICON_ACTIONS = {
  "open-export": "file-text",
  "atom-card": "file-plus",
  "edit-note": "pencil",
  "add-note": "message-square",
  "delete": "trash-2"
};
function renderCardBody(root, card, host) {
  root.empty();
  root.addClass("yh-ov-card");
  root.addClass(`yh-ov-card--${card.color}`);
  root.toggleClass("is-orphaned", Boolean(card.orphaned));
  renderHead(root, card, host);
  renderQuote(root, card);
  renderContent(root, card, host);
  renderTagRow(root, card, host);
  renderRelations(root, card, host);
  renderSource(root, card, host);
  renderActions(root, card, host);
  if (host.related) {
    renderRelatedBlock(root, card, host.related);
  }
}
function renderHead(root, card, host) {
  const head = root.createDiv({ cls: "yh-ov-card-head" });
  head.createSpan({ cls: `yh-ov-label yh-label--${card.color}`, text: COLOR_LABELS[card.color] });
  head.createSpan({ cls: "yh-ov-meta", text: modeLabel(card.mode) });
  head.createSpan({ cls: "yh-ov-dot", text: "\xB7" });
  const title = card.note && "title" in card.note ? card.note.title ?? "" : "";
  const kindLabel = card.kind === "highlight" ? "\u9AD8\u4EAE" : "\u7B14\u8BB0";
  const type = head.createSpan({ cls: "yh-ov-type", text: title ? getTitleLabel(title) : kindLabel });
  if (title) {
    type.dataset.title = title;
  }
  if (card.noteType) {
    head.createSpan({ cls: "yh-ov-note-type", text: noteTypeLabel(card.noteType) });
  }
  head.createSpan({ cls: "yh-ov-time", text: formatTime(card.createdAt) });
  if (host.onClose) {
    const close = head.createEl("button", {
      cls: "yh-ov-card-close",
      attr: { type: "button", title: "\u5173\u95ED", "aria-label": "\u5173\u95ED" },
      text: "\u2715"
    });
    close.addEventListener("click", () => host.onClose?.());
  }
}
function renderQuote(root, card) {
  const quote = root.createDiv({ cls: "yh-ov-quote" });
  quote.textContent = card.text;
  quote.toggleClass("is-code", card.isCode || isCodeLikeText(card.text));
  addExpandToggle(quote);
}
function renderContent(root, card, host) {
  if (!card.content) {
    return;
  }
  const content = root.createDiv({ cls: "yh-ov-content" });
  const paint2 = () => {
    if (!host.app || !host.component) {
      content.setText(card.content);
      addExpandToggle(content);
      return;
    }
    content.empty();
    void import_obsidian4.MarkdownRenderer.render(host.app, card.content, content, card.sourcePath, host.component).then(() => {
      addExpandToggle(content);
    });
  };
  if (host.deferContent && host.app && host.component) {
    content.setText(card.content);
    host.deferContent(content, paint2);
    return;
  }
  paint2();
}
function renderTagRow(root, card, host) {
  const row = root.createDiv({ cls: "yh-ov-tags" });
  const paint2 = () => renderTagRowContent(row, card, host, paint2);
  paint2();
}
function renderTagRowContent(row, card, host, repaint) {
  const tags = host.tags;
  row.empty();
  renderTagChips(row, card.tags, {
    ...tags.onChipClick ? { onChipClick: tags.onChipClick } : {},
    onOverflowClick: (anchor) => tags.onStartTagEdit(anchor, repaint)
  });
  const add = row.createSpan({
    cls: "yh-ov-tag-add",
    text: "+",
    attr: { role: "button", tabindex: "0", "aria-label": "\u6DFB\u52A0\u6807\u7B7E", title: "\u6DFB\u52A0\u6807\u7B7E" }
  });
  add.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });
  const open = (event) => {
    event.stopPropagation();
    tags.onStartTagEdit(add, repaint);
  };
  add.addEventListener("click", open);
  add.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      open(event);
    }
  });
}
function renderRelations(root, card, host) {
  const visible = card.relations.filter((relation) => relation.type !== "related");
  if (visible.length === 0) {
    return;
  }
  const box = root.createDiv({ cls: "yh-ov-relations" });
  for (const relation of visible) {
    const row = box.createDiv({ cls: `yh-ov-rel yh-ov-rel--${relation.type}` });
    const jump = host.onJumpRelation;
    if (jump) {
      row.setAttribute("role", "button");
      row.setAttribute("tabindex", "0");
      row.addEventListener("click", () => jump(relation));
      row.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          jump(relation);
        }
      });
    }
    row.createSpan({ cls: "yh-ov-rel-type", text: relationTypeLabel(relation.type) });
    const fallback = relation.targetPath.split("/").pop() ?? relation.targetPath;
    const quote = (relation.targetQuote?.trim() || fallback).replace(/\s+/g, " ");
    row.createSpan({
      cls: "yh-ov-rel-quote",
      text: quote.length > 30 ? `${quote.slice(0, 30)}\u2026` : quote,
      attr: { title: relation.targetPath }
    });
    const remove = host.onRemoveRelation;
    if (!remove) {
      continue;
    }
    const button = row.createSpan({
      cls: "yh-ov-rel-remove",
      text: "\xD7",
      attr: { role: "button", tabindex: "0", "aria-label": "\u89E3\u9664\u5173\u7CFB", title: "\u89E3\u9664\u5173\u7CFB\uFF08\u4E24\u4FA7\u4E00\u8D77\u65AD\u5F00\uFF09" }
    });
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      remove(relation);
    });
    button.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      remove(relation);
    });
  }
}
function renderSource(root, card, host) {
  const source = root.createDiv({ cls: "yh-ov-source" });
  source.createSpan({ cls: "yh-ov-file", text: host.fileName || card.sourcePath });
  source.createSpan({
    cls: "yh-ov-mode",
    text: card.mode === "epub" ? card.chapter ?? "EPUB" : card.pageNumber ? `p.${card.pageNumber}` : "Markdown"
  });
}
function renderActions(root, card, host) {
  const actions = root.createDiv({ cls: "yh-ov-actions" });
  const allowed = (spec) => host.host === "list" ? spec.inList : spec.inPopover;
  for (const spec of CARD_ACTIONS) {
    if (spec.id === "delete") {
      renderExtraActions(actions, host);
    }
    const run = host.actions[spec.id];
    if (!run || !allowed(spec)) {
      continue;
    }
    const icon = ICON_ACTIONS[spec.id];
    const button = actions.createEl("button", {
      cls: icon ? "yh-ov-btn yh-ov-btn--icon" : "yh-ov-btn",
      attr: { type: "button", title: actionTitle(spec, card), "data-action": spec.id },
      ...icon ? {} : { text: actionLabel(spec, card) }
    });
    if (icon) {
      (0, import_obsidian4.setIcon)(button, icon);
    }
    if (spec.id === "delete") {
      button.addClass("yh-ov-btn--danger");
    }
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      run(button);
    });
  }
}
function renderExtraActions(actions, host) {
  for (const extra of host.extraActions ?? []) {
    const button = actions.createEl("button", {
      cls: "yh-ov-btn",
      attr: { type: "button" },
      text: extra.label
    });
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      extra.onClick();
    });
  }
}
function actionLabel(spec, card) {
  if (spec.id === "edit-note" || spec.id === "add-note") {
    return card.note ? "\u7F16\u8F91\u7B14\u8BB0" : "\u6DFB\u52A0\u7B14\u8BB0";
  }
  return spec.label;
}
function actionTitle(spec, card) {
  switch (spec.id) {
    case "open-export":
      return "\u6253\u5F00\u8FD9\u6761\u6279\u6CE8\u6240\u5728\u7684\u5BFC\u51FA\u7B14\u8BB0";
    case "atom-card":
      return "\u628A\u8FD9\u6761\u6279\u6CE8\u7684\u60F3\u6CD5\u63D0\u70BC\u6210\u4E00\u5F20\u72EC\u7ACB\u7684\u539F\u5B50\u5361";
    case "edit-note":
      return "\u7F16\u8F91\u7B14\u8BB0";
    case "delete":
      return "\u5220\u9664\u8FD9\u6761\u6279\u6CE8";
    default:
      return actionLabel(spec, card);
  }
}
function modeLabel(mode) {
  if (mode === "pdf") {
    return "PDF";
  }
  return mode === "epub" ? "EPUB" : "Markdown";
}
function noteTypeLabel(noteType) {
  const labels = { insight: "\u{1F4A1}\u6D1E\u89C1", question: "\u2753\u7591\u95EE", reminder: "\u{1F514}\u63D0\u9192" };
  return labels[noteType] ?? noteType;
}
function relationTypeLabel(type) {
  const labels = {
    supports: "\u652F\u6301",
    refutes: "\u53CD\u9A73",
    example: "\u4E3E\u4F8B",
    extends: "\u5EF6\u4F38",
    related: "\u76F8\u5173"
  };
  return labels[type] ?? type;
}
function getTitleLabel(title) {
  const labels = {
    Insight: "\u6D1E\u5BDF",
    Question: "\u7591\u95EE",
    Reminder: "\u63D0\u9192"
  };
  return labels[title] ?? title;
}
var pendingExpandChecks = /* @__PURE__ */ new Set();
var expandChecked = /* @__PURE__ */ new WeakSet();
var expandCheckScheduled = false;
function addExpandToggle(contentEl) {
  if (expandChecked.has(contentEl)) {
    return;
  }
  pendingExpandChecks.add(contentEl);
  if (expandCheckScheduled) {
    return;
  }
  expandCheckScheduled = true;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      expandCheckScheduled = false;
      const elements = Array.from(pendingExpandChecks);
      pendingExpandChecks.clear();
      const needing = [];
      for (const element of elements) {
        if (!element.isConnected) {
          continue;
        }
        const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
        const threshold = lineHeight * 3 + 10;
        if (element.scrollHeight > threshold + 2) {
          needing.push(element);
        } else {
          expandChecked.add(element);
        }
      }
      for (const element of needing) {
        expandChecked.add(element);
        const button = document.createElement("span");
        button.className = "yh-ov-expand-btn";
        button.textContent = "\u5C55\u5F00";
        button.tabIndex = 0;
        button.setAttribute("role", "button");
        element.insertAdjacentElement("afterend", button);
        const toggle = () => {
          const expanded = element.hasClass("expanded");
          element.toggleClass("expanded", !expanded);
          button.setText(expanded ? "\u5C55\u5F00" : "\u6536\u8D77");
        };
        button.addEventListener("click", toggle);
        button.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggle();
          }
        });
      }
    });
  });
}
function isCodeLikeText(text) {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 400) {
    return false;
  }
  const codeSignals = [
    /^[{}[\]]/,
    /=>/,
    /;\s*$/,
    /^(const|let|var|function|class|import|export|def|public|private)\b/,
    /[<>]=?|==={0,1}|!==?/,
    /\breturn\b/
  ];
  return codeSignals.filter((pattern) => pattern.test(trimmed)).length >= 2;
}
function formatTime(iso) {
  if (!iso) {
    return "";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// src/views/editPanel.ts
var import_obsidian5 = require("obsidian");

// src/views/popoverPlacement.ts
var GAP = 10;
var EDGE = 8;
var MIN_WIDTH = 200;
var MIN_HEIGHT = 120;
var DEFAULT_MOBILE_SHEET_GUTTERS = {
  side: 20,
  top: 40,
  bottom: 40,
  /** 键盘弹起（可视区被压矮）时的紧凑边距 */
  compact: 12
};
function toPx(raw, fallback) {
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) ? value : fallback;
}
function readSafeInsets() {
  if (typeof document === "undefined" || !document.body) {
    return { top: 0, bottom: 0 };
  }
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:var(--yh-safe-top,0px);padding-bottom:var(--yh-safe-bottom,0px);";
  document.body.appendChild(probe);
  const style2 = getComputedStyle(probe);
  const insets = {
    top: toPx(style2.paddingTop, 0),
    bottom: toPx(style2.paddingBottom, 0)
  };
  probe.remove();
  return insets;
}
function readMobileSheetGutters(el) {
  const style2 = getComputedStyle(el);
  const side = toPx(style2.getPropertyValue("--yh-sheet-gutter-x"), DEFAULT_MOBILE_SHEET_GUTTERS.side);
  const top = toPx(style2.getPropertyValue("--yh-sheet-gutter-y"), DEFAULT_MOBILE_SHEET_GUTTERS.top);
  const bottom = toPx(style2.getPropertyValue("--yh-sheet-gutter-y"), DEFAULT_MOBILE_SHEET_GUTTERS.bottom);
  const compact = toPx(
    style2.getPropertyValue("--yh-sheet-gutter-compact"),
    DEFAULT_MOBILE_SHEET_GUTTERS.compact
  );
  const safe = readSafeInsets();
  return { side, top: top + safe.top, bottom: bottom + safe.bottom, compact };
}
function computeMobileSheet(input) {
  const { viewportHeight, visualOffsetTop, bottomInset, compact } = input;
  const gutters = input.gutters ?? DEFAULT_MOBILE_SHEET_GUTTERS;
  const tightViewport = viewportHeight > 0 && viewportHeight < 480;
  const verticalGutter = (value) => compact ? gutters.compact : tightViewport ? Math.min(value, 16) : value;
  const top = Math.max(0, visualOffsetTop) + verticalGutter(gutters.top);
  const bottomLimit = viewportHeight - Math.max(0, bottomInset) - verticalGutter(gutters.bottom);
  const height = Math.max(0, bottomLimit - top);
  return { top, height };
}
function clamp(value, min, max) {
  const hi = Math.max(min, max);
  return Math.max(min, Math.min(value, hi));
}
function viewportRect() {
  return { left: 8, top: 8, right: window.innerWidth - 8, bottom: window.innerHeight - 8 };
}
function toPopoverRect(rect) {
  return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
}
function computePopoverPlacement(avoid, size, bounds) {
  const boundsWidth = Math.max(MIN_WIDTH + 2 * EDGE, bounds.right - bounds.left);
  const width = clamp(size.width, MIN_WIDTH, boundsWidth - 2 * EDGE);
  const availableHeight = Math.max(MIN_HEIGHT, bounds.bottom - bounds.top - 2 * EDGE);
  const height = Math.min(Math.max(MIN_HEIGHT, size.height), availableHeight);
  const minLeft = bounds.left + EDGE;
  const maxLeft = Math.max(minLeft, bounds.right - EDGE - width);
  const minTop = bounds.top + EDGE;
  const maxTop = Math.max(minTop, bounds.bottom - EDGE - height);
  const a3 = {
    left: clamp(avoid.left, bounds.left, bounds.right),
    top: clamp(avoid.top, bounds.top, bounds.bottom),
    right: clamp(avoid.right, bounds.left, bounds.right),
    bottom: clamp(avoid.bottom, bounds.top, bounds.bottom)
  };
  if (a3.right <= a3.left) a3.right = a3.left + 1;
  if (a3.bottom <= a3.top) a3.bottom = a3.top + 1;
  const centerLeft = clamp((a3.left + a3.right) / 2 - width / 2, minLeft, maxLeft);
  const belowIdeal = a3.bottom + GAP;
  const aboveIdeal = a3.top - GAP - height;
  const clean = [];
  if (belowIdeal >= minTop && belowIdeal + height <= bounds.bottom - EDGE) {
    clean.push({ side: "below", left: centerLeft, top: belowIdeal });
  }
  if (aboveIdeal >= minTop && aboveIdeal + height <= bounds.bottom - EDGE) {
    clean.push({ side: "above", left: centerLeft, top: aboveIdeal });
  }
  const sideTop = clamp(a3.top, minTop, maxTop);
  if (a3.right + GAP + width <= bounds.right - EDGE) {
    clean.push({ side: "end", left: a3.right + GAP, top: sideTop });
  }
  if (a3.left - GAP - width >= minLeft) {
    clean.push({ side: "start", left: a3.left - GAP - width, top: sideTop });
  }
  const chosen = clean[0];
  if (chosen) {
    return { left: chosen.left, top: chosen.top, width, maxHeight: height, side: chosen.side };
  }
  const belowTop = clamp(belowIdeal, minTop, maxTop);
  const aboveTop = clamp(aboveIdeal, minTop, maxTop);
  const belowShift = Math.abs(belowTop - belowIdeal);
  const aboveShift = Math.abs(aboveTop - aboveIdeal);
  const useBelow = belowShift <= aboveShift;
  const top = useBelow ? belowTop : aboveTop;
  if (minTop === maxTop) {
    return { left: centerLeft, top: minTop, width, maxHeight: availableHeight, side: "overlay" };
  }
  return {
    left: centerLeft,
    top,
    width,
    maxHeight: height,
    side: useBelow ? "below" : "above"
  };
}

// src/views/editPanel.ts
var EDGE2 = 12;
var IME_CANDIDATE_INSET = 48;
var OPEN_GRACE_MS = 700;
function virtualKeyboardOf() {
  return navigator.virtualKeyboard;
}
var FloatingPanel = class {
  constructor(options) {
    this.closed = false;
    this.openedAt = 0;
    this.rafId = 0;
    this.resizeObserver = null;
    this.outsideHandler = null;
    this.keydownHandler = null;
    /** 键盘动画期间的延迟重测 timer，关闭面板时一并清掉 */
    this.keyboardTimers = [];
    /** 移动端输入框聚焦后为输入法候选栏预留的底部空间；收键盘后归零 */
    this.imeInset = 0;
    this.handleViewportChange = (event) => {
      if (event?.target instanceof Node && this.el.contains(event.target)) {
        return;
      }
      this.schedulePlace();
    };
    /** 聚焦输入框时键盘才开始弹起；延迟重测兜底 vv/vk 事件过早或漏发 */
    this.handleFocusIn = (event) => {
      if (!(event.target instanceof Node) || !this.el.contains(event.target)) {
        return;
      }
      if (import_obsidian5.Platform.isMobile) {
        this.imeInset = IME_CANDIDATE_INSET;
      }
      this.keyboardTimers.push(window.setTimeout(() => this.schedulePlace(), 120));
      this.keyboardTimers.push(window.setTimeout(() => this.schedulePlace(), 450));
      this.keyboardTimers.push(window.setTimeout(() => this.schedulePlace(), 700));
    };
    /** 焦点离开面板（收键盘）后撤销预留，面板回到正常可视区底边 */
    this.handleFocusOut = (event) => {
      if (event.relatedTarget instanceof Node && this.el.contains(event.relatedTarget)) {
        return;
      }
      if (this.imeInset === 0) {
        return;
      }
      this.imeInset = 0;
      this.schedulePlace();
    };
    this.options = options;
    this.el = document.body.createDiv({ cls: `yh-float-panel ${options.className ?? ""}`.trim() });
  }
  isOpen() {
    return !this.closed;
  }
  open() {
    this.openedAt = Date.now();
    if (import_obsidian5.Platform.isMobile) {
      this.el.addClass("is-mobile");
    }
    const mount = this.options.build(this.el);
    this.place();
    if (this.closed) {
      return;
    }
    this.el.addClass("is-visible");
    this.watchLayout();
    this.listenOutside();
    window.requestAnimationFrame(() => {
      if (!this.closed) {
        mount?.();
      }
    });
  }
  dismiss(reason = "programmatic") {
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
  schedulePlace() {
    if (this.closed || this.rafId) {
      return;
    }
    this.rafId = window.requestAnimationFrame(() => {
      this.rafId = 0;
      this.place();
    });
  }
  place() {
    if (this.closed || !this.el.isConnected) {
      return;
    }
    if (import_obsidian5.Platform.isMobile) {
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
  placeMobile() {
    const el = this.el;
    const viewportH = window.innerHeight;
    const vv = window.visualViewport;
    const vkH = virtualKeyboardOf()?.boundingRect?.height ?? 0;
    let vvH = vv?.height ?? viewportH;
    if (vkH > 0 && vvH >= viewportH - 4) {
      vvH = Math.max(120, viewportH - vkH);
    }
    const visualOffsetTop = vv?.offsetTop ?? 0;
    const visualOffsetLeft = vv?.offsetLeft ?? 0;
    const keyboardInset = Math.max(0, viewportH - vvH - visualOffsetTop);
    const visualBottom = viewportH - keyboardInset;
    const bottomInset = Math.min(
      viewportH,
      keyboardInset + this.imeInset + this.measureMobileBarInset(visualBottom)
    );
    const gutters = readMobileSheetGutters(el);
    const sheet = computeMobileSheet({
      viewportHeight: viewportH,
      visualOffsetTop,
      bottomInset,
      // 只有真键盘弹起才收紧四边；候选栏只从底部扣，不把 top 顶上去让输入框跳
      compact: keyboardInset > 0,
      gutters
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
  measureMobileBarInset(visualBottom) {
    let inset = 0;
    document.querySelectorAll(".mobile-navbar, .mobile-toolbar").forEach((bar) => {
      const rect = bar.getBoundingClientRect();
      if (rect.height <= 0) return;
      const style2 = getComputedStyle(bar);
      if (style2.display === "none" || style2.visibility === "hidden" || style2.pointerEvents === "none") {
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
  placeAnchored(bounds) {
    const anchorRect = this.options.anchor.getBoundingClientRect();
    const inView = anchorRect.bottom >= bounds.top && anchorRect.top <= bounds.bottom;
    if (!inView) {
      this.dismiss("anchor-gone");
      return;
    }
    const avoid = anchorRect;
    const availableWidth = Math.max(160, bounds.right - bounds.left - 2 * EDGE2);
    this.el.style.maxWidth = "";
    this.el.style.maxHeight = "";
    this.el.style.width = `${Math.min(this.options.width, availableWidth)}px`;
    this.el.style.left = "0px";
    this.el.style.top = "0px";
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
  watchLayout() {
    window.addEventListener("resize", this.handleViewportChange);
    window.visualViewport?.addEventListener("resize", this.handleViewportChange);
    window.visualViewport?.addEventListener("scroll", this.handleViewportChange);
    virtualKeyboardOf()?.addEventListener?.("geometrychange", this.handleViewportChange);
    document.addEventListener("focusin", this.handleFocusIn);
    document.addEventListener("focusout", this.handleFocusOut);
    document.addEventListener("scroll", this.handleViewportChange, true);
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.schedulePlace());
      this.resizeObserver.observe(this.el);
    }
  }
  unwatchLayout() {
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
  listenOutside() {
    const openedAt = this.openedAt;
    this.outsideHandler = (event) => {
      if (this.closed || !this.el.isConnected) {
        return;
      }
      if (event.target instanceof Node && this.el.contains(event.target)) {
        return;
      }
      if (Date.now() - openedAt < OPEN_GRACE_MS) {
        return;
      }
      this.dismiss("outside");
    };
    document.addEventListener("pointerdown", this.outsideHandler, true);
    this.keydownHandler = (event) => {
      if (this.closed || event.key !== "Escape" || event.defaultPrevented) {
        return;
      }
      if (import_obsidian5.Platform.isMobile) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      this.dismiss("escape");
    };
    document.addEventListener("keydown", this.keydownHandler, true);
  }
};
var activePanel = null;
function adopt(panel) {
  activePanel = panel;
  return panel;
}
function dismissFloatingPanel() {
  activePanel?.dismiss("programmatic");
  activePanel = null;
}
function openTagEditorPanel(options) {
  activePanel?.dismiss("programmatic");
  let handle = null;
  const panel = new FloatingPanel({
    anchor: options.anchor,
    width: 320,
    className: "yh-float-panel--tags",
    build: (host) => {
      handle = renderTagInput(host, {
        tags: [...options.tags],
        suggestions: options.suggestions,
        showSuggestionsOnOpen: true,
        ...options.quickApply ? { quickApply: options.quickApply } : {},
        ...options.requestAi ? { onRequestAi: options.requestAi } : {},
        onChange: options.onChange,
        placeholder: "\u6DFB\u52A0\u6807\u7B7E\u2026"
      });
      return () => handle?.focus();
    },
    onClose: (reason) => {
      if (activePanel === panel) {
        activePanel = null;
      }
      if (reason !== "escape") {
        handle?.flush();
      }
      options.onClose?.(reason);
    }
  });
  adopt(panel);
  panel.open();
  return panel;
}
function openAnnotationPickerPanel(options) {
  activePanel?.dismiss("programmatic");
  let panel;
  let search2 = null;
  let list = null;
  const paint2 = (query) => {
    if (!list) {
      return;
    }
    list.empty();
    const q2 = query.trim().toLowerCase();
    const matches = options.items.filter(
      (item) => !q2 || item.text.toLowerCase().includes(q2) || item.fileName.toLowerCase().includes(q2)
    );
    for (const item of matches.slice(0, 50)) {
      const row = list.createDiv({ cls: "yh-float-picker-item", attr: { role: "button", tabindex: "0" } });
      row.createSpan({ cls: "yh-float-picker-text", text: item.text });
      row.createSpan({ cls: "yh-float-picker-file", text: item.fileName });
      const pick = () => {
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
      list.createDiv({ cls: "yh-float-picker-empty", text: q2 ? "\u6CA1\u6709\u5339\u914D\u7684\u6279\u6CE8" : "\u6682\u65E0\u53EF\u9009\u6279\u6CE8" });
    }
  };
  panel = new FloatingPanel({
    anchor: options.anchor,
    width: 360,
    className: "yh-float-panel--picker",
    build: (host) => {
      search2 = host.createEl("input", {
        cls: "yh-float-picker-search",
        attr: { type: "search", placeholder: "\u641C\u7D22\u6279\u6CE8\u5185\u5BB9\u6216\u6587\u4EF6\u540D\u2026", "aria-label": "\u641C\u7D22\u8981\u5173\u8054\u7684\u6279\u6CE8" }
      });
      list = host.createDiv({ cls: "yh-float-picker-list" });
      paint2("");
      search2.addEventListener("input", () => paint2(search2.value));
      search2.addEventListener("keydown", (event) => {
        if (event.isComposing || event.keyCode === 229) {
          return;
        }
        if (event.key === "Enter") {
          event.preventDefault();
          const first = list?.querySelector(".yh-float-picker-item");
          first?.click();
        }
      });
      return () => search2?.focus();
    },
    onClose: (reason) => {
      if (activePanel === panel) {
        activePanel = null;
      }
      options.onClose?.(reason);
    }
  });
  adopt(panel);
  panel.open();
  return panel;
}
function openNoteEditorPanel(options) {
  activePanel?.dismiss("programmatic");
  let textarea = null;
  let panel;
  const runSave = async () => {
    if (!textarea) {
      return;
    }
    const value = textarea.value;
    const saveButton = panel.el.querySelector(".yh-ov-save");
    saveButton?.setAttribute("disabled", "true");
    try {
      await options.onSave(value);
    } catch (error) {
      console.warn("yh-inklight: \u4FDD\u5B58\u60F3\u6CD5\u5931\u8D25", error);
      saveButton?.removeAttribute("disabled");
      textarea.focus();
      return;
    }
    panel.dismiss("programmatic");
  };
  panel = new FloatingPanel({
    anchor: options.anchor,
    width: 380,
    className: "yh-float-panel--note",
    build: (host) => {
      const title = host.createDiv({ cls: "yh-float-panel-title" });
      title.createSpan({ text: "\u60F3\u6CD5" });
      const close = title.createSpan({ cls: "yh-float-panel-close", text: "\u2715" });
      close.setAttribute("role", "button");
      close.setAttribute("aria-label", "\u5173\u95ED");
      close.addEventListener("click", () => panel.dismiss("programmatic"));
      const field = host.createEl("textarea", {
        cls: "yh-float-panel-textarea",
        attr: { placeholder: options.placeholder ?? "\u5199\u4E0B\u4F60\u7684\u60F3\u6CD5\u2026", rows: "4" }
      });
      field.value = options.value;
      textarea = field;
      const actions = host.createDiv({ cls: "yh-float-panel-actions" });
      const cancel = actions.createEl("button", { cls: "yh-ov-cancel", attr: { type: "button" }, text: "\u53D6\u6D88" });
      const save = actions.createEl("button", { cls: "yh-ov-save", attr: { type: "button" }, text: "\u4FDD\u5B58" });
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
    }
  });
  adopt(panel);
  panel.open();
  return panel;
}

// src/views/annotationCard.ts
var AnnotationCard = class {
  constructor(card, options) {
    // 视图状态一律存类字段，任何重绘都不丢编辑态
    this.dismissed = false;
    this.anchor = null;
    this.outsideHandler = null;
    this.keydownHandler = null;
    this.rafId = 0;
    this.handleViewportChange = () => this.schedulePlace();
    this.card = card;
    this.options = options;
    this.el = document.body.createDiv({ cls: "yh-annotation-card yh-epub-annotation-popover" });
    this.bodyEl = this.el.createDiv();
    this.renderBody();
  }
  renderBody() {
    renderCardBody(this.bodyEl, this.card, {
      host: "popover",
      fileName: this.options.fileName,
      ...this.options.app ? { app: this.options.app } : {},
      ...this.options.component ? { component: this.options.component } : {},
      tags: {
        // 与侧栏同一套浮动面板：编辑时不改卡片高度，这张浮层也就不会跳位置
        onStartTagEdit: (anchor) => {
          openTagEditorPanel({
            anchor,
            tags: this.card.tags,
            suggestions: this.options.tagSuggestions?.() ?? [],
            ...this.options.onRequestAiTag ? { requestAi: this.options.onRequestAiTag } : {},
            onChange: (next) => {
              this.card.tags = next;
              void Promise.resolve(this.options.onTagsChange?.(next)).catch(() => void 0);
            },
            onClose: () => this.refreshBody()
          });
        }
      },
      actions: {
        "open-export": this.wrap(this.options.onOpenExport),
        "atom-card": this.wrap(this.options.onAtomCard),
        "edit-note": this.card.note ? this.wrap(this.options.onEdit) : void 0,
        "add-note": this.card.note ? void 0 : this.wrap(this.options.onAddNote),
        delete: this.wrap(this.options.onDelete)
      },
      ...this.options.extraActions ? { extraActions: this.options.extraActions } : {},
      // 浮层是游离节点，不会跟着侧栏整表重绘，写入后自己重画一次
      ...this.options.related ? { related: { ...this.options.related, afterMutate: () => this.refreshBody() } } : {},
      ...this.options.onJumpRelation ? { onJumpRelation: this.options.onJumpRelation } : {},
      ...this.options.onRemoveRelation ? { onRemoveRelation: this.options.onRemoveRelation } : {},
      onClose: () => this.dismiss()
    });
  }
  /** 标签/关联写入落地后重画卡片：不改动定位，只重排内容 */
  refreshBody() {
    if (this.dismissed) {
      return;
    }
    this.renderBody();
    this.schedulePlace();
  }
  /**
   * 浮层里的动作跳转前先收掉自己：编辑会开弹窗、删除会重绘阅读区，
   * 卡片留在原地会盖住刚打开的内容。
   */
  wrap(action) {
    if (!action) {
      return void 0;
    }
    return () => {
      this.dismiss();
      action();
    };
  }
  show(anchor) {
    this.anchor = anchor;
    if (anchor.isMobile) {
      this.el.addClass("is-mobile");
    }
    document.body.appendChild(this.el);
    this.place();
    this.registerListeners();
  }
  /** 实测尺寸后再定位，不用估算高度；视口/软键盘变化会重新计算 */
  place() {
    if (this.dismissed || !this.anchor) return;
    if (this.anchor.isMobile) {
      this.placeMobile();
      return;
    }
    this.el.style.visibility = "hidden";
    this.el.style.maxHeight = "";
    this.el.style.width = "";
    const rect = this.el.getBoundingClientRect();
    const bounds = this.anchor.bounds ?? viewportRect();
    const placement = computePopoverPlacement(this.anchor.avoid, { width: rect.width, height: rect.height }, bounds);
    this.el.style.width = `${placement.width}px`;
    this.el.style.left = `${placement.left}px`;
    this.el.style.top = `${placement.top}px`;
    this.el.style.maxHeight = `${placement.maxHeight}px`;
    this.el.dataset.side = placement.side;
    this.el.style.visibility = "";
  }
  /**
   * 移动端定位：**固定占满屏幕，四边留白，不再按内容高度测量**。
   *
   * 演进：v0.19.8 之前贴屏幕底（留 10px），最后一行落在手势区点不中；
   * v0.19.8 贴着高亮且坚持不遮挡，单侧空间只有一小条，卡片被压成一条缝；
   * v0.19.9 允许压住高亮，但高度仍取 `min(自然高度, 可用高度)`——依赖一次 DOM 测量，
   * 而卡片里的想法是 Markdown 异步渲染的，show() 当场测量时内容还没落地，
   * 量出来的高度偏小，卡片就只剩一小块（v0.19.10 修的就是这个）。
   *
   * 现在：高度只由视口决定——左右各 20px、上下各 40px，中间全部给卡片。
   * 内容少时是一张大卡片，内容多时内部滚动；键盘弹起时边距收紧到 12px 贴住键盘上方。
   * 位置与高亮无关，固定可预期，不会「点不同高亮弹到不同地方」。
   */
  placeMobile() {
    const el = this.el;
    const viewportH = window.innerHeight;
    const vv = window.visualViewport;
    const keyboardInset = vv ? Math.max(0, viewportH - vv.height - (vv.offsetTop ?? 0)) : 0;
    const visualBottom = viewportH - keyboardInset;
    const bottomInset = Math.min(
      viewportH,
      keyboardInset + this.measureMobileBarInset(visualBottom)
    );
    const sheet = computeMobileSheet({
      viewportHeight: viewportH,
      visualOffsetTop: vv?.offsetTop ?? 0,
      bottomInset,
      compact: keyboardInset > 0,
      // 留白与安全区都来自样式/浏览器（--yh-sheet-gutter-* + env(safe-area-inset-*)），
      // 代码不假设任何机型；换手机、横竖屏、手势条高度都会自动跟着变
      gutters: readMobileSheetGutters(el)
    });
    el.style.top = `${sheet.top}px`;
    el.style.bottom = "auto";
    el.style.height = `${sheet.height}px`;
    el.style.maxHeight = `${sheet.height}px`;
  }
  /**
   * 移动端底部固定栏（Obsidian 导航栏/工具栏）在可视区内实际占用的高度。
   *
   * 只认「压在可视区底部」的栏：沉浸式隐藏时导航栏被 translateY 推出屏外
   * （rect.top ≥ 可视区底边）或 pointer-events:none，此时返回 0，卡片照常贴底。
   */
  measureMobileBarInset(visualBottom) {
    let inset = 0;
    document.querySelectorAll(".mobile-navbar, .mobile-toolbar").forEach((bar) => {
      const rect = bar.getBoundingClientRect();
      if (rect.height <= 0) return;
      const style2 = getComputedStyle(bar);
      if (style2.display === "none" || style2.visibility === "hidden" || style2.pointerEvents === "none") {
        return;
      }
      if (rect.top >= visualBottom - 1) return;
      inset = Math.max(inset, visualBottom - Math.max(0, rect.top));
    });
    return Math.ceil(inset);
  }
  schedulePlace() {
    if (this.rafId || this.dismissed) return;
    this.rafId = window.requestAnimationFrame(() => {
      this.rafId = 0;
      this.place();
    });
  }
  registerListeners() {
    this.outsideHandler = (ev) => {
      if (this.dismissed || !this.el.isConnected) return;
      if (ev.target instanceof Node && this.el.contains(ev.target)) return;
      this.dismiss();
    };
    window.setTimeout(() => {
      if (!this.dismissed && this.outsideHandler) {
        document.addEventListener("pointerdown", this.outsideHandler, true);
      }
    }, 0);
    this.keydownHandler = (ev) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopPropagation();
      this.dismiss();
    };
    document.addEventListener("keydown", this.keydownHandler, true);
    window.addEventListener("resize", this.handleViewportChange);
    window.visualViewport?.addEventListener("resize", this.handleViewportChange);
    window.visualViewport?.addEventListener("scroll", this.handleViewportChange);
  }
  dismiss() {
    if (this.dismissed) return;
    this.dismissed = true;
    dismissFloatingPanel();
    if (this.outsideHandler) document.removeEventListener("pointerdown", this.outsideHandler, true);
    if (this.keydownHandler) document.removeEventListener("keydown", this.keydownHandler, true);
    window.removeEventListener("resize", this.handleViewportChange);
    window.visualViewport?.removeEventListener("resize", this.handleViewportChange);
    window.visualViewport?.removeEventListener("scroll", this.handleViewportChange);
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.el.remove();
    this.options.onDismiss?.();
  }
};

// src/views/cardModel.ts
function collectTags(highlight, note) {
  return unionTags(highlight?.tags, note?.tags);
}
function collectRelations(highlight, note) {
  const seen = /* @__PURE__ */ new Set();
  const merged = [];
  for (const relation of [...highlight?.relations ?? [], ...note?.relations ?? []]) {
    const key = `${relation.type}|${relation.targetPath}|${relation.targetId}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    merged.push(relation);
  }
  return merged;
}
function buildCards(document2) {
  const usedNotes = /* @__PURE__ */ new Set();
  const cards = [];
  for (const highlight of document2.highlights) {
    const note = findAttachedMarkdownNote(highlight, document2.comments, usedNotes);
    if (note) {
      usedNotes.add(note.id);
    }
    cards.push({
      id: highlight.id,
      kind: "highlight",
      mode: "md",
      sourcePath: document2.filePath,
      color: highlight.color,
      text: highlight.anchor.selectedText,
      content: note?.content ?? "",
      createdAt: highlight.createdAt,
      startOffset: highlight.anchor.startOffset,
      pageNumber: null,
      orphaned: highlight.orphaned || note?.orphaned,
      isCode: isCodeAnchor(highlight.anchor),
      tags: collectTags(highlight, note),
      noteType: note?.noteType ?? highlight.noteType,
      relations: collectRelations(highlight, note),
      highlight,
      note
    });
  }
  for (const highlight of document2.pdfHighlights) {
    const note = findAttachedPdfNote(highlight, document2.pdfComments, usedNotes);
    if (note) {
      usedNotes.add(note.id);
    }
    cards.push({
      id: highlight.id,
      kind: "highlight",
      mode: "pdf",
      sourcePath: document2.filePath,
      color: highlight.color,
      text: highlight.anchor.selectedText,
      content: note?.content ?? "",
      createdAt: highlight.createdAt,
      startOffset: Number.MAX_SAFE_INTEGER,
      pageNumber: highlight.anchor.pageNumber,
      orphaned: highlight.orphaned || note?.orphaned,
      isCode: false,
      tags: collectTags(highlight, note),
      noteType: note?.noteType ?? highlight.noteType,
      relations: collectRelations(highlight, note),
      highlight,
      note
    });
  }
  for (const highlight of document2.epubHighlights) {
    const note = findAttachedEpubNote(highlight, document2.epubComments, usedNotes);
    if (note) {
      usedNotes.add(note.id);
    }
    cards.push({
      id: highlight.id,
      kind: "highlight",
      mode: "epub",
      sourcePath: document2.filePath,
      color: highlight.color,
      text: highlight.anchor.selectedText,
      content: note?.note ?? "",
      createdAt: highlight.createdAt,
      startOffset: Number.MAX_SAFE_INTEGER,
      pageNumber: null,
      cfiRange: highlight.anchor.cfiRange,
      chapter: highlight.anchor.chapter,
      orphaned: highlight.orphaned || note?.orphaned,
      isCode: false,
      tags: collectTags(highlight, note),
      noteType: note?.noteType ?? highlight.noteType,
      relations: collectRelations(highlight, note),
      highlight,
      note
    });
  }
  for (const note of document2.comments.filter((item) => !usedNotes.has(item.id))) {
    cards.push({
      id: note.id,
      kind: "note",
      mode: "md",
      sourcePath: document2.filePath,
      color: note.color,
      text: note.anchor.selectedText,
      content: note.content,
      createdAt: note.createdAt,
      startOffset: note.anchor.startOffset,
      pageNumber: null,
      orphaned: note.orphaned,
      isCode: isCodeAnchor(note.anchor),
      tags: collectTags(null, note),
      noteType: note.noteType,
      relations: collectRelations(null, note),
      highlight: null,
      note
    });
  }
  for (const note of document2.pdfComments.filter((item) => !usedNotes.has(item.id))) {
    cards.push({
      id: note.id,
      kind: "note",
      mode: "pdf",
      sourcePath: document2.filePath,
      color: note.color,
      text: note.anchor.selectedText,
      content: note.content,
      createdAt: note.createdAt,
      startOffset: Number.MAX_SAFE_INTEGER,
      pageNumber: note.anchor.pageNumber,
      orphaned: note.orphaned,
      isCode: false,
      tags: collectTags(null, note),
      noteType: note.noteType,
      relations: collectRelations(null, note),
      highlight: null,
      note
    });
  }
  for (const note of document2.epubComments.filter((item) => !usedNotes.has(item.id))) {
    cards.push({
      id: note.id,
      kind: "note",
      mode: "epub",
      sourcePath: document2.filePath,
      color: note.color,
      text: note.anchor.selectedText,
      content: note.note,
      createdAt: note.createdAt,
      startOffset: Number.MAX_SAFE_INTEGER,
      pageNumber: null,
      cfiRange: note.anchor.cfiRange,
      chapter: note.anchor.chapter,
      orphaned: note.orphaned,
      isCode: false,
      tags: collectTags(null, note),
      noteType: note.noteType,
      relations: collectRelations(null, note),
      highlight: null,
      note
    });
  }
  return cards;
}
function findAttachedMarkdownNote(highlight, comments, usedNotes) {
  return comments.find((note) => !usedNotes.has(note.id) && note.highlightId === highlight.id) ?? comments.find((note) => {
    return !usedNotes.has(note.id) && !note.highlightId && note.anchor.startOffset === highlight.anchor.startOffset && note.anchor.selectedText === highlight.anchor.selectedText;
  }) ?? null;
}
function findAttachedPdfNote(highlight, comments, usedNotes) {
  return comments.find((note) => !usedNotes.has(note.id) && note.highlightId === highlight.id) ?? comments.find((note) => {
    return !usedNotes.has(note.id) && !note.highlightId && note.anchor.pageNumber === highlight.anchor.pageNumber && note.anchor.selectedText === highlight.anchor.selectedText;
  }) ?? null;
}
function findAttachedEpubNote(highlight, comments, usedNotes) {
  return comments.find((note) => !usedNotes.has(note.id) && note.anchor.cfiRange === highlight.anchor.cfiRange) ?? null;
}
function relationAnchorOf(card) {
  return {
    ...card.mode === "md" ? { targetOffset: card.startOffset } : {},
    ...card.mode === "pdf" ? { targetPage: card.pageNumber } : {},
    ...card.mode === "epub" && card.cfiRange ? { targetCfi: card.cfiRange } : {},
    targetQuote: card.text.replace(/\s+/g, " ").trim().slice(0, 80)
  };
}
function findAnnotationById(document2, annotationId) {
  const all = [
    ...document2.highlights,
    ...document2.comments,
    ...document2.pdfHighlights,
    ...document2.pdfComments,
    ...document2.epubHighlights,
    ...document2.epubComments
  ];
  return all.find((item) => item.id === annotationId) ?? null;
}
function canExtractAtomCard(card) {
  return card.content.trim().length > 0;
}
function isCodeAnchor(anchor) {
  return "isCode" in anchor && Boolean(anchor.isCode);
}

// src/pdf/pdfAnnotationLayer.ts
var PDF_VIEWER_SELECTOR = ".pdf-container, .pdf-viewer, .pdf-embed, .workspace-leaf-content[data-type='pdf']";
var PdfAnnotationLayer = class {
  constructor(options) {
    this.options = options;
    this.root = null;
    this.card = null;
    this.observer = null;
    this.frame = null;
    this.lastSelection = null;
    this.currentPage = 0;
    this.totalPages = 0;
    this.progressSaveTimer = null;
    this.sessionFilePath = "";
    this.lifecycleHost = null;
    this.scheduleRender = () => {
      if (this.frame !== null) {
        return;
      }
      this.frame = requestAnimationFrame(() => {
        this.frame = null;
        void this.render();
      });
    };
  }
  get viewerAdapter() {
    return this.options.viewerAdapter;
  }
  register() {
    this.options.component.registerDomEvent(document, "selectionchange", () => this.captureSelection());
    this.options.component.registerDomEvent(document, "mouseup", () => {
      window.setTimeout(() => this.captureSelection(), 10);
    });
    this.options.component.registerDomEvent(document, "click", (event) => {
      void this.handleClick(event);
    });
    this.options.component.registerEvent(
      this.options.app.workspace.on("active-leaf-change", () => {
        this.scheduleRender();
      })
    );
    this.options.component.registerEvent(
      this.options.app.workspace.on("layout-change", () => this.scheduleRender())
    );
    this.options.component.registerDomEvent(document, "scroll", () => this.updateCurrentPage(), { passive: true, capture: true });
    this.observer = new MutationObserver(() => this.scheduleRender());
    this.observer.observe(document.body, { childList: true, subtree: true });
    this.options.component.register(() => this.destroy());
    this.scheduleRender();
  }
  async createHighlight(color) {
    const snapshot = this.resolveSelection();
    if (!snapshot) {
      new import_obsidian6.Notice("\u8BF7\u5148\u5728 PDF \u4E2D\u9009\u4E2D\u6587\u672C\u3002");
      return true;
    }
    await this.options.addHighlight(snapshot.file, {
      id: crypto.randomUUID(),
      color,
      anchor: snapshot.anchor,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    this.clearSelection();
    this.scheduleRender();
    return true;
  }
  async createComment(color, content, author, title = "", tags = []) {
    const snapshot = this.resolveSelection();
    if (!snapshot) {
      new import_obsidian6.Notice("\u8BF7\u5148\u5728 PDF \u4E2D\u9009\u4E2D\u6587\u672C\u3002");
      return true;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await this.options.addComment(snapshot.file, {
      id: crypto.randomUUID(),
      anchor: snapshot.anchor,
      title,
      content,
      color,
      position: { offsetX: 0, offsetY: 0 },
      collapsed: false,
      author,
      createdAt: now,
      updatedAt: now,
      replies: [],
      resolved: false,
      ...tags.length > 0 ? { tags } : {}
    });
    this.clearSelection();
    this.scheduleRender();
    return true;
  }
  isPdfActive() {
    return this.viewerAdapter.isPdfActive();
  }
  /** 实时计算当前视口中心的页码（不依赖缓存的 currentPage）。 */
  computeCurrentPage() {
    return this.viewerAdapter.getCurrentPageNumber();
  }
  /** 当前正在阅读的页码（供主命令调用）。 */
  getCurrentPageNumber() {
    const live = this.computeCurrentPage();
    if (live >= 1) {
      this.currentPage = live;
    }
    return this.currentPage;
  }
  /** 当前打开的 PDF 文件（供主命令调用）。 */
  getActiveFile() {
    return this.viewerAdapter.getActiveFile();
  }
  // ===== PDF 目录（Phase 5 P3） =====
  /** 获取 PDF 大纲/目录（来自 pdf.js）。 */
  async getOutline() {
    const result = [];
    try {
      const pdfViewerApp = window.PDFViewerApp;
      const pdfViewer = pdfViewerApp?.pdfViewer;
      const pdfDocument = pdfViewer?.pdfDocument;
      if (!pdfDocument?.getOutline) return result;
      const outline = await pdfDocument.getOutline();
      if (!Array.isArray(outline)) return result;
      for (const item of outline) {
        const title = String(item.title ?? "");
        if (!title) continue;
        const pageNum = await this.outlineDestToPage(item);
        const children = [];
        if (Array.isArray(item.items)) {
          for (const child of item.items) {
            const childTitle = String(child.title ?? "");
            if (!childTitle) continue;
            children.push({ title: childTitle, pageNumber: await this.outlineDestToPage(child) });
          }
        }
        result.push({ title, pageNumber: pageNum, children });
      }
    } catch (e3) {
      console.warn("yh-inklight: PDF getOutline failed", e3);
    }
    return result;
  }
  /** 解析 pdf.js outline item 的目标页码。 */
  async outlineDestToPage(item) {
    try {
      const dest = item.dest;
      if (typeof dest === "string") {
        const pdfViewerApp = window.PDFViewerApp;
        const pdfViewer = pdfViewerApp?.pdfViewer;
        const pdfDocument = pdfViewer?.pdfDocument;
        if (pdfDocument?.getPageIndex) {
          const idx = await pdfDocument.getPageIndex(dest);
          return idx >= 0 ? idx + 1 : 0;
        }
      }
      if (Array.isArray(dest) && dest.length > 0) {
        const ref = dest[0];
        if (ref?.num !== void 0) {
          const pdfViewerApp = window.PDFViewerApp;
          const pdfViewer = pdfViewerApp?.pdfViewer;
          const pdfDocument = pdfViewer?.pdfDocument;
          if (pdfDocument?.getPageIndex) {
            const idx = await pdfDocument.getPageIndex(ref);
            return idx >= 0 ? idx + 1 : 0;
          }
        }
      }
    } catch {
    }
    return 0;
  }
  // ===== PDF 阅读进度（Phase 5 P1） =====
  /** 从 sidecar 恢复上次阅读位置并跳转到对应页面。 */
  async restoreProgress() {
    const file = this.activePdfFile();
    if (!file) return;
    const progress = await this.options.getProgress(file);
    if (!progress || progress.pageNumber < 1) return;
    await this.viewerAdapter.goToPage(progress.pageNumber, { flash: true, block: "center" });
    this.currentPage = progress.pageNumber;
  }
  /** 保存当前阅读进度到 sidecar（防抖 2 秒）。 */
  debouncedSaveProgress() {
    if (!this.options.getSettings().pdfProgressTracking) {
      return;
    }
    if (this.progressSaveTimer !== null) {
      window.clearTimeout(this.progressSaveTimer);
    }
    this.progressSaveTimer = window.setTimeout(async () => {
      this.progressSaveTimer = null;
      const file = this.activePdfFile();
      if (!file || this.currentPage < 1) return;
      const allPages = this.pages();
      await this.options.saveProgress(file, {
        pageNumber: this.currentPage,
        totalPages: allPages.length,
        percent: allPages.length > 0 ? this.currentPage / allPages.length : 0,
        lastRead: (/* @__PURE__ */ new Date()).toISOString()
      });
    }, 2e3);
  }
  /** 在 active-leaf-change 或 scroll 时更新 currentPage 并触发保存。 */
  updateCurrentPage() {
    const viewer = this.activeViewer();
    if (!viewer) return;
    const state = this.viewerAdapter.getViewState();
    if (!state || state.page < 1) return;
    this.totalPages = state.totalPages;
    const closestPage = state.page;
    if (closestPage !== this.currentPage && closestPage >= 1) {
      this.currentPage = closestPage;
      this.debouncedSaveProgress();
    }
  }
  destroy() {
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
    }
    if (this.progressSaveTimer !== null) {
      window.clearTimeout(this.progressSaveTimer);
    }
    this.observer?.disconnect();
    this.root?.remove();
    this.card?.dismiss();
    this.card = null;
  }
  async render() {
    const context = this.viewerAdapter.getContext();
    if (!context) {
      this.root?.remove();
      this.root = null;
      return;
    }
    const { file, viewerEl: viewer } = context;
    this.attachViewerLifecycle(context.viewerEl);
    const document2 = await this.options.getDocument(file);
    const settings = this.options.getSettings();
    const host = viewer.closest(".workspace-leaf-content") ?? viewer;
    host.addClass("yh-pdf-host");
    host.style.setProperty("--yh-sticky-width", `${settings.stickyWidth}px`);
    if (!this.root || this.root.parentElement !== host) {
      this.root?.remove();
      this.root = host.createDiv({ cls: "yh-pdf-layer" });
    }
    this.renderHighlights(host, document2);
    this.totalPages = this.pages().length;
    if (this.sessionFilePath !== (file?.path ?? "")) {
      this.sessionFilePath = file?.path ?? "";
      void this.restoreProgress();
    }
  }
  renderHighlights(host, document2) {
    if (!this.root) {
      return;
    }
    this.root.querySelectorAll(".yh-pdf-highlight").forEach((item) => item.remove());
    const hostRect = host.getBoundingClientRect();
    const annotations = [...document2.pdfHighlights, ...document2.pdfComments].filter((item) => !item.orphaned);
    for (const annotation of annotations) {
      for (const rect of annotation.anchor.rects) {
        const page = this.pageElement(rect.pageNumber);
        if (!page) {
          continue;
        }
        const pageRect = page.getBoundingClientRect();
        const highlight = this.root.createDiv({
          cls: `yh-pdf-highlight yh-pdf-highlight--${annotation.color}`,
          attr: {
            "data-yh-id": annotation.id,
            "data-yh-color": annotation.color
          }
        });
        highlight.style.left = `${pageRect.left - hostRect.left + rect.left * pageRect.width}px`;
        highlight.style.top = `${pageRect.top - hostRect.top + rect.top * pageRect.height}px`;
        highlight.style.width = `${rect.width * pageRect.width}px`;
        highlight.style.height = `${rect.height * pageRect.height}px`;
        highlight.style.setProperty("background-color", pdfHighlightBackground(annotation.color), "important");
      }
    }
  }
  attachViewerLifecycle(host) {
    if (this.lifecycleHost === host) {
      return;
    }
    const pageEventsAttached = this.viewerAdapter.onPageReady(() => this.scheduleRender());
    const textEventsAttached = this.viewerAdapter.onTextLayerReady(() => this.scheduleRender());
    if (pageEventsAttached || textEventsAttached) {
      this.lifecycleHost = host;
    }
  }
  captureSelection() {
    const file = this.activePdfFile();
    if (!file) {
      return;
    }
    const selection = window.getSelection();
    const selectedText = selection?.toString().trim() ?? "";
    if (!selection || selection.rangeCount === 0 || !selectedText) {
      return;
    }
    const container = selectionContainer(selection);
    if (!container?.closest(PDF_VIEWER_SELECTOR)) {
      return;
    }
    const anchor = this.anchorFromSelection(selection, selectedText);
    if (anchor) {
      this.lastSelection = { file, anchor };
    }
  }
  anchorFromSelection(selection, selectedText) {
    const rects = [];
    for (let index = 0; index < selection.rangeCount; index += 1) {
      const range = selection.getRangeAt(index);
      for (const rect of Array.from(range.getClientRects())) {
        if (rect.width < 1 || rect.height < 1) {
          continue;
        }
        const page = this.pageElementFromRect(rect);
        if (!page) {
          continue;
        }
        const pageRect = page.getBoundingClientRect();
        rects.push({
          pageNumber: this.pageNumber(page),
          left: (rect.left - pageRect.left) / pageRect.width,
          top: (rect.top - pageRect.top) / pageRect.height,
          width: rect.width / pageRect.width,
          height: rect.height / pageRect.height
        });
      }
    }
    if (rects.length === 0) {
      return null;
    }
    return {
      pageNumber: rects[0].pageNumber,
      selectedText,
      rects
    };
  }
  async handleClick(event) {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    const highlight = target.closest(".yh-pdf-highlight");
    if (!highlight) {
      return;
    }
    const file = this.activePdfFile();
    const id = highlight.dataset.yhId;
    if (!file || !id) {
      return;
    }
    const document2 = this.options.getCachedDocument(file.path) ?? await this.options.getDocument(file);
    const annotation = document2.pdfComments.find((item) => item.id === id) ?? document2.pdfHighlights.find((item) => item.id === id);
    if (!annotation) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.showCard(file, document2, highlight.getBoundingClientRect(), annotation);
  }
  /**
   * 点击划线弹出的详情卡片：卡片数据取 buildCards（与侧栏同源），
   * 内容与动作行由 views/cardBody 统一产出，本方法只给回调。
   */
  showCard(file, document2, rect, annotation) {
    this.card?.dismiss();
    const comment = "content" in annotation ? annotation : null;
    const highlight = comment ? null : annotation;
    const cards = buildCards(document2);
    const cardData = cards.find((item) => item.id === annotation.id) ?? cards.find(
      (item) => item.pageNumber === annotation.anchor.pageNumber && item.text === annotation.anchor.selectedText
    );
    if (!cardData) {
      return;
    }
    const actions = this.options.cardActions ?? {};
    const card = new AnnotationCard(cardData, {
      fileName: file.name,
      app: this.options.app,
      component: this.options.component,
      onEdit: comment && this.options.editPdfComment ? () => void this.options.editPdfComment?.(file, comment) : void 0,
      onAddNote: highlight && this.options.addNoteToPdfHighlight ? () => void this.options.addNoteToPdfHighlight?.(file, highlight) : void 0,
      onDelete: () => void this.removeAnnotation(file, annotation.id),
      onTagsChange: this.options.setTags ? (next) => this.options.setTags?.(file, annotation.id, next) : void 0,
      tagSuggestions: () => this.options.getTagSuggestions?.() ?? [],
      ...this.options.requestAiTagSuggestions ? { onRequestAiTag: (force) => this.options.requestAiTagSuggestions?.(cardData, force) ?? Promise.resolve([]) } : {},
      ...actions.openDerivedNote ? { onOpenExport: () => void actions.openDerivedNote?.(cardData.sourcePath) } : {},
      ...actions.createAtomCard && canExtractAtomCard(cardData) ? { onAtomCard: () => void actions.createAtomCard?.(cardData) } : {},
      ...actions.jumpToRelation ? { onJumpRelation: actions.jumpToRelation } : {},
      ...actions.relatedHost ? { related: actions.relatedHost(cardData) } : {},
      ...actions.removeRelation ? {
        onRemoveRelation: (relation) => void actions.removeRelation?.(cardData.sourcePath, cardData.id, relation)
      } : {},
      onDismiss: () => {
        if (this.card === card) {
          this.card = null;
        }
      }
    });
    card.show({ avoid: toPopoverRect(rect), isMobile: import_obsidian6.Platform.isMobile });
    this.card = card;
  }
  /** 删除失败必须让用户看见，绝不静默吞掉 */
  async removeAnnotation(file, annotationId) {
    try {
      await this.options.deleteAnnotation(file, annotationId);
    } catch (error) {
      console.error("yh-inklight: PDF annotation deletion failed", error);
      new import_obsidian6.Notice("\u6807\u6CE8\u5220\u9664\u5931\u8D25");
    }
  }
  resolveSelection() {
    this.captureSelection();
    return this.lastSelection;
  }
  clearSelection() {
    window.getSelection()?.removeAllRanges();
    this.lastSelection = null;
  }
  pageElementFromRect(rect) {
    return this.viewerAdapter.pageElementFromRect(rect);
  }
  pageElement(pageNumber) {
    return this.viewerAdapter.pageElement(pageNumber);
  }
  pages() {
    return this.viewerAdapter.pages();
  }
  pageNumber(page) {
    return this.viewerAdapter.pageNumber(page);
  }
  activeViewer() {
    return this.viewerAdapter.getContext()?.viewerEl ?? null;
  }
  activePdfFile() {
    return this.viewerAdapter.getActiveFile();
  }
};
function selectionContainer(selection) {
  if (selection.rangeCount === 0) {
    return null;
  }
  const node = selection.getRangeAt(0).commonAncestorContainer;
  return node instanceof Element ? node : node.parentElement;
}
function pdfHighlightBackground(color) {
  const colors = {
    yellow: "rgba(255, 213, 0, 0.35)",
    orange: "rgba(255, 140, 0, 0.35)",
    pink: "rgba(255, 105, 180, 0.35)",
    green: "rgba(82, 196, 26, 0.35)",
    blue: "rgba(22, 119, 255, 0.35)",
    purple: "rgba(114, 46, 209, 0.35)"
  };
  return colors[color] ?? colors.yellow;
}

// src/pdf/pdfViewerAdapter.ts
var import_obsidian7 = require("obsidian");
var PDF_PAGE_SELECTOR = ".pdf-page, .page[data-page-number], .page";
var PDF_VIEWER_SELECTOR2 = ".pdf-container, .pdf-viewer, .pdf-embed, .workspace-leaf-content[data-type='pdf']";
var PdfViewerAdapter = class {
  constructor(app, component) {
    this.app = app;
    this.component = component;
  }
  getContext() {
    const file = this.app.workspace.getActiveFile();
    if (!(file instanceof import_obsidian7.TFile) || file.extension.toLowerCase() !== "pdf") {
      return null;
    }
    const activeView = this.app.workspace.activeLeaf?.view;
    const viewRoot = activeView?.containerEl ?? document.querySelector(".workspace-leaf.mod-active");
    if (!viewRoot) {
      return null;
    }
    const viewerEl = viewRoot.matches(PDF_VIEWER_SELECTOR2) ? viewRoot : viewRoot.querySelector(PDF_VIEWER_SELECTOR2);
    if (!viewerEl) {
      return null;
    }
    const child = activeView?.viewer?.child ?? null;
    const obsidianViewer = child?.pdfViewer ?? this.getGlobalObsidianViewer();
    const pdfViewer = obsidianViewer?.pdfViewer ?? this.getGlobalPdfViewer();
    const eventBus = obsidianViewer?.eventBus ?? pdfViewer?.eventBus ?? null;
    return {
      file,
      viewRoot,
      viewerEl,
      child,
      obsidianViewer: obsidianViewer ?? null,
      pdfViewer: pdfViewer ?? null,
      eventBus
    };
  }
  isPdfActive() {
    return this.getContext() !== null;
  }
  getActiveFile() {
    return this.getContext()?.file ?? null;
  }
  getViewState() {
    const context = this.getContext();
    if (!context) {
      return null;
    }
    const pdfViewer = context.pdfViewer;
    const location = pdfViewer?._location;
    const page = this.validPage(location?.pageNumber) ?? this.validPage(pdfViewer?.currentPageNumber) ?? this.validPage(this.getGlobalPdfViewerAppPage()) ?? this.validPage(this.readActivePageInput()) ?? this.validPage(this.computePageFromViewport(context)) ?? 0;
    const totalPages = this.validPage(pdfViewer?.pagesCount) ?? this.pages(context).length;
    return {
      page,
      left: location?.left,
      top: location?.top,
      zoom: typeof pdfViewer?.currentScale === "number" ? pdfViewer.currentScale : void 0,
      totalPages
    };
  }
  getCurrentPageNumber() {
    return this.getViewState()?.page ?? 0;
  }
  getTotalPages() {
    return this.getViewState()?.totalPages ?? 0;
  }
  pages(context = this.getContext()) {
    if (!context) {
      return [];
    }
    const viewerPages = context.pdfViewer?._pages?.map((page) => page.div).filter((page) => page instanceof HTMLElement);
    if (viewerPages?.length) {
      return viewerPages;
    }
    return Array.from(context.viewerEl.querySelectorAll(PDF_PAGE_SELECTOR));
  }
  pageElement(pageNumber, context = this.getContext()) {
    if (!context || pageNumber < 1) {
      return null;
    }
    const childPage = context.child?.getPage?.(pageNumber)?.div;
    if (childPage instanceof HTMLElement) {
      return childPage;
    }
    return this.pages(context).find((page) => this.pageNumber(page, context) === pageNumber) ?? null;
  }
  pageNumber(page, context = this.getContext()) {
    const attr = page.dataset.pageNumber ?? page.getAttr("data-page-number");
    const parsed = attr ? Number.parseInt(attr, 10) : NaN;
    if (Number.isFinite(parsed) && parsed >= 1) {
      return parsed;
    }
    return Math.max(1, this.pages(context).indexOf(page) + 1);
  }
  pageElementFromRect(rect, context = this.getContext()) {
    if (!context) {
      return null;
    }
    const element = context.viewRoot.doc.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return element?.closest(PDF_PAGE_SELECTOR) ?? null;
  }
  async goToPage(pageNumber, options = {}) {
    const context = this.getContext();
    if (!context || pageNumber < 1) {
      return false;
    }
    const total = this.getTotalPages();
    if (total > 0 && pageNumber > total) {
      return false;
    }
    const pdfViewer = context.pdfViewer;
    if (pdfViewer) {
      try {
        if (typeof pdfViewer.scrollPageIntoView === "function") {
          pdfViewer.scrollPageIntoView({ pageNumber });
        } else {
          pdfViewer.currentPageNumber = pageNumber;
        }
      } catch (error) {
        console.warn("yh-inklight: pdf viewer navigation failed, falling back to DOM scroll", error);
      }
    }
    const page = await this.waitForPage(pageNumber, context);
    if (!page) {
      return false;
    }
    page.scrollIntoView({ block: options.block ?? "center" });
    if (options.flash ?? true) {
      this.flashPage(page);
    }
    return true;
  }
  onPageReady(callback) {
    const context = this.getContext();
    if (!context) {
      return false;
    }
    for (const page of this.pages(context)) {
      callback(this.pageNumber(page, context), page, false);
    }
    return this.registerPdfEvent(context, "pagerendered", (data) => {
      const payload = data;
      const pageNumber = this.validPage(payload.pageNumber);
      const page = payload.source?.div ?? (pageNumber ? this.pageElement(pageNumber, context) : null);
      if (pageNumber && page) {
        callback(pageNumber, page, true);
      }
    });
  }
  onTextLayerReady(callback) {
    const context = this.getContext();
    if (!context) {
      return false;
    }
    context.pdfViewer?._pages?.forEach((pageView, index) => {
      if (pageView.textLayer && pageView.div) {
        callback(index + 1, pageView.div, false);
      }
    });
    return this.registerPdfEvent(context, "textlayerrendered", (data) => {
      const payload = data;
      const pageNumber = this.validPage(payload.pageNumber);
      const page = payload.source?.div ?? (pageNumber ? this.pageElement(pageNumber, context) : null);
      if (pageNumber && page) {
        callback(pageNumber, page, true);
      }
    });
  }
  flashPage(page) {
    page.addClass("yh-flash-target");
    window.setTimeout(() => page.removeClass("yh-flash-target"), 850);
  }
  async waitForPage(pageNumber, context) {
    const immediate = this.pageElement(pageNumber, context);
    if (immediate) {
      return immediate;
    }
    return new Promise((resolve) => {
      let attempts = 0;
      const tick = () => {
        const page = this.pageElement(pageNumber, context);
        if (page || attempts >= 20) {
          resolve(page);
          return;
        }
        attempts += 1;
        window.setTimeout(tick, 50);
      };
      tick();
    });
  }
  registerPdfEvent(context, name, callback) {
    const eventBus = context.eventBus;
    if (typeof eventBus?.on !== "function") {
      return false;
    }
    eventBus.on(name, callback);
    this.component.register(() => eventBus.off?.(name, callback));
    return true;
  }
  computePageFromViewport(context) {
    const pages = this.pages(context);
    if (pages.length === 0) {
      return 0;
    }
    const viewport = context.viewerEl.getBoundingClientRect();
    const centerY = viewport.top + viewport.height / 2;
    let closestPage = 1;
    let closestDist = Infinity;
    for (const page of pages) {
      const rect = page.getBoundingClientRect();
      const dist = Math.abs(rect.top + rect.height / 2 - centerY);
      if (dist < closestDist) {
        closestDist = dist;
        closestPage = this.pageNumber(page, context);
      }
    }
    return closestPage;
  }
  readActivePageInput() {
    const active = this.app.workspace.activeLeaf?.view;
    const root = active?.containerEl ?? document.querySelector(".workspace-leaf.mod-active");
    const input = root?.querySelector("input[data-page], input.pdf-page-input");
    const parsed = input?.value ? Number.parseInt(input.value, 10) : NaN;
    return Number.isFinite(parsed) ? parsed : 0;
  }
  getGlobalPdfViewerAppPage() {
    const pdfViewerApp = window.PDFViewerApp;
    return pdfViewerApp?.page ?? pdfViewerApp?.pdfViewer?.currentPageNumber ?? 0;
  }
  getGlobalObsidianViewer() {
    const pdfViewerApp = window.PDFViewerApp;
    return pdfViewerApp ?? null;
  }
  getGlobalPdfViewer() {
    const pdfViewerApp = window.PDFViewerApp;
    return pdfViewerApp?.pdfViewer ?? null;
  }
  validPage(value) {
    return typeof value === "number" && Number.isFinite(value) && value >= 1 ? Math.floor(value) : null;
  }
};

// src/settings/settingsTab.ts
var import_obsidian9 = require("obsidian");

// src/ai/EpubAiClient.ts
var import_obsidian8 = require("obsidian");
var REQUEST_TIMEOUT_MS = 3e4;
var MAX_SELECTED_CHARS = 3e3;
var AI_PROVIDER_PRESETS = [
  {
    id: "mimo",
    label: "\u5C0F\u7C73 MiMo",
    baseUrl: "https://api.xiaomimimo.com/v1",
    model: "mimo-v2.6-flash"
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat"
  },
  {
    id: "tongyi",
    label: "\u901A\u4E49\u5343\u95EE",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    model: "qwen-plus"
  },
  {
    id: "kimi",
    label: "Moonshot Kimi",
    baseUrl: "https://api.moonshot.cn/v1",
    model: "moonshot-v1-8k"
  },
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini"
  },
  { id: "custom", label: "\u81EA\u5B9A\u4E49", baseUrl: "", model: "" }
];
var AI_ACTION_PRESETS = [
  {
    id: "explain",
    label: "\u89E3\u91CA",
    systemPrompt: "\u4F60\u662F\u4E2D\u6587\u8BFB\u4E66\u52A9\u624B\u3002\u7528\u7B80\u4F53\u4E2D\u6587\uFF0C\u6700\u591A 3 \u53E5\u8BDD\u8BF4\u6E05\u8FD9\u6BB5\u8BDD\u7684\u6838\u5FC3\u542B\u4E49\u3002\u4E0D\u8981\u590D\u8FF0\u539F\u6587\uFF0C\u4E0D\u8981\u5BA2\u5957\uFF0C\u4E0D\u8981\u7528\u201C\u603B\u7684\u6765\u8BF4\u201D\u8FD9\u7C7B\u603B\u7ED3\u8BCD\u3002",
    buildUserText: (text) => text
  },
  {
    id: "translate",
    label: "\u7FFB\u8BD1",
    systemPrompt: "\u628A\u4E0B\u9762\u8FD9\u6BB5\u6587\u5B57\u8BD1\u6210\u4E2D\u6587\uFF1B\u82E5\u539F\u6587\u5DF2\u662F\u4E2D\u6587\u5219\u8BD1\u6210\u82F1\u6587\u3002\u53EA\u8F93\u51FA\u8BD1\u6587\uFF0C\u4E0D\u8981\u89E3\u91CA\u3001\u4E0D\u8981\u52A0\u5F15\u53F7\u3001\u4E0D\u8981\u52A0\u201C\u7FFB\u8BD1\uFF1A\u201D\u524D\u7F00\u3002",
    buildUserText: (text) => text
  },
  {
    id: "rewrite",
    label: "\u6539\u5199",
    systemPrompt: "\u628A\u4E0B\u9762\u8FD9\u6BB5\u6587\u5B57\u6539\u5199\u6210\u901A\u4FD7\u5927\u767D\u8BDD\uFF0C\u4FDD\u7559\u539F\u610F\u3002\u7528\u7B80\u4F53\u4E2D\u6587\uFF0C\u7BC7\u5E45\u4E0D\u8D85\u8FC7\u539F\u6587\u7684 1.2 \u500D\u3002\u53EA\u8F93\u51FA\u6539\u5199\u7ED3\u679C\u3002",
    buildUserText: (text) => text
  },
  {
    id: "ask",
    label: "\u81EA\u5B9A\u4E49",
    systemPrompt: "\u4F60\u662F\u4E2D\u6587\u8BFB\u4E66\u52A9\u624B\u3002\u7528\u7B80\u4F53\u4E2D\u6587\uFF0C\u50CF\u8010\u5FC3\u7684\u670B\u53CB\u90A3\u6837\u628A\u95EE\u9898\u8BB2\u6E05\u695A\u3002\u5148\u76F4\u63A5\u7ED9\u51FA\u7ED3\u8BBA\uFF0C\u518D\u5C55\u5F00\u8BF4\u660E\uFF0C\u63A7\u5236\u5728 200-300 \u5B57\u5DE6\u53F3\uFF1B\u5185\u5BB9\u591A\u65F6\u7528 1. 2. 3. \u5E8F\u53F7\u6216\u77ED\u6BB5\u843D\u7EC4\u7EC7\uFF0C\u4E0D\u8981\u4F7F\u7528 markdown \u7B26\u53F7\uFF08\u5982 #\u3001-\u3001**\uFF09\u3002\u5B57\u8BCD\u91CA\u4E49\u3001\u8BFB\u97F3\u3001\u7528\u6CD5\u3001\u5E38\u8BC6\u6216\u80CC\u666F\u77E5\u8BC6\u8981\u8BB2\u900F\uFF0C\u95EE\u8BFB\u97F3\u65F6\u591A\u97F3\u5B57\u8981\u4E00\u5E76\u5217\u51FA\u3002\u95EE\u9898\u6D89\u53CA\u6240\u7ED9\u539F\u6587\u65F6\uFF0C\u7ED3\u5408\u539F\u6587\u5B57\u53E5\u5177\u4F53\u5206\u6790\uFF1B\u9700\u8981\u8D85\u51FA\u539F\u6587\u624D\u80FD\u56DE\u7B54\u7684\u90E8\u5206\uFF0C\u660E\u786E\u8BF4\u660E\u8FD9\u662F\u4F60\u7684\u8865\u5145\u77E5\u8BC6\uFF0C\u4E0D\u8981\u7F16\u9020\u3002",
    buildUserText: (text, question) => `\u6211\u7684\u95EE\u9898\uFF1A${(question ?? "").trim()}

---

${text}`
  }
];
var TEST_SYSTEM_PROMPT = "\u53EA\u6309\u8981\u6C42\u56DE\u590D\uFF0C\u4E0D\u8981\u8F93\u51FA\u4EFB\u4F55\u5176\u4ED6\u5185\u5BB9\u3002";
var AiRequestError = class extends Error {
  constructor(message, status) {
    super(message);
    this.name = "AiRequestError";
    this.status = status;
  }
};
function resolveAiConfig(settings) {
  return {
    baseUrl: settings.aiBaseUrl,
    apiKey: settings.aiApiKey,
    model: settings.aiModel,
    maxTokens: settings.aiMaxTokens,
    temperature: settings.aiTemperature,
    systemPrompt: settings.aiSystemPrompt
  };
}
function isAiConfigured(cfg) {
  return !!(cfg.baseUrl.trim() && cfg.apiKey.trim() && cfg.model.trim());
}
function buildEndpoint(baseUrl) {
  const base = baseUrl.trim().replace(/\/+$/, "");
  if (!base) {
    throw new AiRequestError("\u63A5\u53E3\u5730\u5740\u4E3A\u7A7A\uFF0C\u8BF7\u5148\u5728\u8BBE\u7F6E\u91CC\u586B\u5199\u3002");
  }
  if (/\/chat\/completions$/i.test(base)) {
    return base;
  }
  return `${base}/chat/completions`;
}
function truncateSelectedText(text) {
  if (text.length <= MAX_SELECTED_CHARS) {
    return text;
  }
  return `${text.slice(0, MAX_SELECTED_CHARS)}
\u2026\uFF08\u539F\u6587\u8FC7\u957F\uFF0C\u5DF2\u622A\u65AD\uFF09`;
}
function composeSystemPrompt(action, extra) {
  const suffix = (extra ?? "").trim();
  return suffix ? `${action.systemPrompt}
${suffix}` : action.systemPrompt;
}
function describeError(error) {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return String(error);
}
function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new AiRequestError(`\u8BF7\u6C42\u8D85\u65F6\uFF08${Math.round(ms / 1e3)} \u79D2\uFF09`));
    }, ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      }
    );
  });
}
function describeHttpError(response) {
  const snippet = (response.text ?? "").slice(0, 200).replace(/\s+/g, " ").trim();
  if (response.status === 401 || response.status === 403) {
    return `API Key \u65E0\u6548\u6216\u65E0\u6743\u9650\uFF08HTTP ${response.status}\uFF09`;
  }
  if (response.status === 404) {
    return `\u63A5\u53E3\u5730\u5740\u4E0D\u5B58\u5728\uFF08HTTP 404\uFF09\uFF0C\u8BF7\u68C0\u67E5 Base URL \u662F\u5426\u5B8C\u6574\uFF0C\u901A\u5E38\u4EE5 /v1 \u7ED3\u5C3E`;
  }
  if (response.status === 429) {
    return `\u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41\u6216\u8D26\u6237\u4F59\u989D\u4E0D\u8DB3\uFF08HTTP 429\uFF09`;
  }
  if (response.status >= 500) {
    return `\u670D\u52A1\u5546\u670D\u52A1\u5668\u9519\u8BEF\uFF08HTTP ${response.status}\uFF09`;
  }
  return `\u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${response.status}\uFF09${snippet ? `\uFF1A${snippet}` : ""}`;
}
function readJson(response) {
  try {
    const parsed = response.json;
    if (parsed !== null && parsed !== void 0) {
      return parsed;
    }
  } catch {
  }
  try {
    return JSON.parse(response.text ?? "");
  } catch {
    return null;
  }
}
function parseChatResponse(data, model) {
  const payload = data;
  const message = payload?.choices?.[0]?.message;
  const raw = message?.content;
  const content = typeof raw === "string" ? raw.trim() : "";
  if (!content) {
    const reasoningTokens = payload?.usage?.completion_tokens_details?.reasoning_tokens ?? 0;
    if (reasoningTokens > 0 || (message?.reasoning_content ?? "").trim()) {
      throw new AiRequestError("\u601D\u8003\u8FC7\u7A0B\u6D88\u8017\u4E86\u5168\u90E8 Token\uFF0C\u56DE\u590D\u4E3A\u7A7A\u3002\u8BF7\u8C03\u5927\u300C\u6700\u5927 Token\u300D\u3002");
    }
    if (!payload?.choices?.length) {
      throw new AiRequestError("\u63A5\u53E3\u6CA1\u6709\u8FD4\u56DE\u4EFB\u4F55\u5185\u5BB9\uFF0C\u8BF7\u68C0\u67E5 Base URL \u4E0E\u6A21\u578B\u540D\u3002");
    }
    throw new AiRequestError(`\u63A5\u53E3\u8FD4\u56DE\u5185\u5BB9\u4E3A\u7A7A\uFF0C\u8BF7\u68C0\u67E5\u300C\u6A21\u578B\u540D\u300D\u662F\u5426\u6B63\u786E\uFF08\u5F53\u524D\uFF1A${model}\uFF09\u3002`);
  }
  return { content, truncated: payload?.choices?.[0]?.finish_reason === "length" };
}
async function chatWithAi(cfg, systemPrompt, userText) {
  const endpoint = buildEndpoint(cfg.baseUrl);
  if (!cfg.apiKey.trim()) {
    throw new AiRequestError("API Key \u4E3A\u7A7A\uFF0C\u8BF7\u5148\u5728\u8BBE\u7F6E\u91CC\u586B\u5199\u3002");
  }
  const body = JSON.stringify({
    model: cfg.model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userText }
    ],
    max_tokens: cfg.maxTokens,
    temperature: cfg.temperature,
    stream: false,
    // 关闭推理模型的思考过程：思考 token 计入输出（单价是输入的 2 倍），
    // 且会吃光 max_tokens 导致 content 为空。
    thinking: { type: "disabled" }
  });
  let response;
  try {
    response = await withTimeout(
      (0, import_obsidian8.requestUrl)({
        url: endpoint,
        method: "POST",
        contentType: "application/json",
        headers: { Authorization: `Bearer ${cfg.apiKey.trim()}` },
        body,
        throw: false
      }),
      REQUEST_TIMEOUT_MS
    );
  } catch (error) {
    if (error instanceof AiRequestError) {
      throw error;
    }
    throw new AiRequestError(`\u7F51\u7EDC\u8BF7\u6C42\u5931\u8D25\uFF1A${describeError(error)}`);
  }
  if (response.status < 200 || response.status >= 300) {
    throw new AiRequestError(describeHttpError(response), response.status);
  }
  return parseChatResponse(readJson(response), cfg.model);
}
async function testAiConnection(cfg) {
  const result = await chatWithAi(cfg, TEST_SYSTEM_PROMPT, "\u8BF7\u53EA\u56DE\u590D\u4E24\u4E2A\u5B57\uFF1A\u6B63\u5E38");
  return result.content;
}
var MAX_TAG_SUGGEST_TEXT_CHARS = 600;
var TAG_SUGGEST_SYSTEM_PROMPT = [
  "\u4F60\u662F\u9605\u8BFB\u6279\u6CE8\u7684\u6807\u7B7E\u52A9\u624B\u3002\u53EA\u80FD\u4ECE\u7528\u6237\u7ED9\u51FA\u7684\u5019\u9009\u6807\u7B7E\u5217\u8868\u4E2D\u6311\u9009\u6700\u8D34\u5408\u5212\u7EBF\u5185\u5BB9\u7684\u4E00\u4E2A\u6807\u7B7E\u3002",
  "\u89C4\u5219\uFF1A",
  "1. \u53EA\u80FD\u8F93\u51FA\u5019\u9009\u5217\u8868\u91CC\u5DF2\u6709\u7684\u6807\u7B7E\u539F\u6587\uFF0C\u4E0D\u5F97\u6539\u5199\u3001\u4E0D\u5F97\u53D1\u660E\u65B0\u6807\u7B7E\u3002",
  "2. \u53EA\u8F93\u51FA\u4E00\u4E2A\u6807\u7B7E\u540D\uFF0C\u4E0D\u8981\u89E3\u91CA\u3001\u4E0D\u8981\u6807\u70B9\u3001\u4E0D\u8981\u52A0\u5F15\u53F7\u6216\u524D\u7F00\u3002",
  "3. \u5982\u679C\u6CA1\u6709\u5408\u9002\u7684\u6807\u7B7E\uFF0C\u53EA\u8F93\u51FA\uFF1A\u65E0"
].join("\n");
function buildTagSuggestUserText(text, candidates) {
  const clipped = text.length > MAX_TAG_SUGGEST_TEXT_CHARS ? text.slice(0, MAX_TAG_SUGGEST_TEXT_CHARS) : text;
  return `\u5019\u9009\u6807\u7B7E\uFF1A${candidates.join("\u3001")}

\u5212\u7EBF\u5185\u5BB9\uFF1A${clipped}`;
}
async function suggestTagWithAi(cfg, text, candidates) {
  if (candidates.length === 0) {
    return "\u65E0";
  }
  const result = await chatWithAi(
    { ...cfg, maxTokens: 64, temperature: 0.2 },
    TAG_SUGGEST_SYSTEM_PROMPT,
    buildTagSuggestUserText(text, candidates)
  );
  return result.content;
}
function parseSuggestedTag(raw, candidates) {
  const cleaned = raw.replace(/```[\s\S]*?```/g, " ").replace(/^[\s"'“”‘’`]+|[\s"'“”‘’`]+$/g, "").trim();
  const firstLine = cleaned.split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? "";
  if (!firstLine) {
    return null;
  }
  const withoutPrefix = firstLine.replace(/^(?:标签|tag|答案|结果)\s*[:：]\s*/i, "").replace(/[（(].*$/, "").replace(/[。.!！?？]+$/g, "").trim();
  if (!withoutPrefix) {
    return null;
  }
  const byKey = /* @__PURE__ */ new Map();
  for (const name of candidates) {
    const key = tagKey(name);
    if (key && !byKey.has(key)) {
      byKey.set(key, name);
    }
  }
  if (withoutPrefix === "\u65E0" && !byKey.has(tagKey("\u65E0"))) {
    return null;
  }
  const exact = byKey.get(tagKey(withoutPrefix));
  if (exact) {
    return exact;
  }
  for (const token of withoutPrefix.split(/[\n,，、;；|]+/)) {
    const value = normalizeTag(token.replace(/^[\s"'“”‘’`]+|[\s"'“”‘’`]+$/g, ""));
    if (!value) {
      continue;
    }
    const hit = byKey.get(tagKey(value));
    if (hit) {
      return hit;
    }
  }
  return null;
}

// src/epub/EpubFontCatalog.ts
var FONT_VALUE_OBSIDIAN = "obsidian";
var FIXED_FONT_OPTIONS = [
  { value: "", label: "\u8DDF\u968F\u7535\u5B50\u4E66" },
  { value: FONT_VALUE_OBSIDIAN, label: "\u8DDF\u968F Obsidian" },
  { value: "serif", label: "\u7CFB\u7EDF\u886C\u7EBF serif" },
  { value: "sans-serif", label: "\u7CFB\u7EDF\u65E0\u886C\u7EBF sans-serif" },
  { value: "monospace", label: "\u7B49\u5BBD monospace" }
];
var GENERIC_KEYWORDS = /* @__PURE__ */ new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace"
]);
var FONT_CANDIDATES = [
  // —— 开源中文字体（含霞鹜文楷各版本与名称变体）——
  { label: "\u971E\u9E5C\u6587\u6977", names: ["LXGW WenKai", "\u971E\u9E5C\u6587\u6977", "LXGW WenKai TC", "\u971E\u9E5C\u6587\u6977\u7E41"] },
  { label: "\u971E\u9E5C\u6587\u6977 GB \u5C4F\u5E55\u7248", names: ["LXGW WenKai GB Screen", "\u971E\u9E5C\u6587\u6977 GB \u5C4F\u5E55\u7248", "LXGW WenKai GB"] },
  { label: "\u971E\u9E5C\u6587\u6977 Bright", names: ["LXGW Bright", "\u971E\u9E5C\u6587\u6977 Bright"] },
  { label: "\u971E\u9E5C\u65B0\u6670\u9ED1", names: ["LXGW Neo XiHei", "\u971E\u9E5C\u65B0\u6670\u9ED1"] },
  { label: "\u601D\u6E90\u5B8B\u4F53", names: ["Source Han Serif SC", "Noto Serif CJK SC", "Source Han Serif CN", "Noto Serif SC", "\u601D\u6E90\u5B8B\u4F53"] },
  { label: "\u601D\u6E90\u9ED1\u4F53", names: ["Source Han Sans SC", "Noto Sans CJK SC", "Source Han Sans CN", "Noto Sans SC", "\u601D\u6E90\u9ED1\u4F53"] },
  { label: "\u66F4\u7EB1\u9ED1\u4F53", names: ["Sarasa Gothic SC", "Sarasa UI SC", "\u66F4\u7EB1\u9ED1\u4F53"] },
  { label: "\u963F\u91CC\u5DF4\u5DF4\u666E\u60E0\u4F53", names: ["Alibaba PuHuiTi 3.0", "Alibaba PuHuiTi", "\u963F\u91CC\u5DF4\u5DF4\u666E\u60E0\u4F53"] },
  { label: "\u7AD9\u9177\u5FEB\u4E50\u4F53", names: ["ZCOOL KuaiLe", "\u7AD9\u9177\u5FEB\u4E50\u4F53"] },
  // —— 系统 / 平台中文字体 ——
  { label: "\u5B8B\u4F53", names: ["SimSun", "\u5B8B\u4F53", "NSimSun", "Songti SC", "Songti"] },
  { label: "\u9ED1\u4F53", names: ["SimHei", "\u9ED1\u4F53", "Heiti SC", "STHeiti"] },
  { label: "\u6977\u4F53", names: ["KaiTi", "\u6977\u4F53", "Kaiti SC", "STKaiti", "Kaiti_GB2312"] },
  { label: "\u4EFF\u5B8B", names: ["FangSong", "\u4EFF\u5B8B", "FangSong_GB2312", "STFangsong"] },
  { label: "\u5FAE\u8F6F\u96C5\u9ED1", names: ["Microsoft YaHei", "\u5FAE\u8F6F\u96C5\u9ED1", "Microsoft YaHei UI"] },
  { label: "\u7B49\u7EBF", names: ["DengXian", "\u7B49\u7EBF"] },
  { label: "\u82F9\u65B9", names: ["PingFang SC", "\u82F9\u65B9"] },
  { label: "MiSans", names: ["MiSans", "\u5C0F\u7C73\u5B57\u4F53"] },
  { label: "HarmonyOS Sans", names: ["HarmonyOS Sans SC", "HarmonyOS Sans"] },
  { label: "OPPO Sans", names: ["OPPO Sans"] },
  { label: "vivo Sans", names: ["vivo Sans"] },
  { label: "HONOR Sans", names: ["HONOR Sans"] },
  { label: "\u65B9\u6B63\u4E66\u5B8B", names: ["FZShuSong-Z01", "\u65B9\u6B63\u4E66\u5B8B"] },
  { label: "\u65B9\u6B63\u6977\u4F53", names: ["FZKai-Z03", "\u65B9\u6B63\u6977\u4F53"] },
  { label: "\u65B9\u6B63\u4EFF\u5B8B", names: ["FZFangSong-Z02", "\u65B9\u6B63\u4EFF\u5B8B"] },
  // —— 西文 ——
  { label: "Georgia", names: ["Georgia"] },
  { label: "Times New Roman", names: ["Times New Roman"] },
  { label: "Cambria", names: ["Cambria"] },
  { label: "Garamond", names: ["EB Garamond", "Garamond", "Garamond Premier Pro"] },
  { label: "Palatino", names: ["Palatino Linotype", "Palatino", "Book Antiqua"] },
  { label: "Charter", names: ["Charter", "Bitstream Charter"] },
  { label: "Constantia", names: ["Constantia"] },
  { label: "Literata", names: ["Literata"] },
  { label: "Merriweather", names: ["Merriweather"] },
  { label: "Lora", names: ["Lora"] },
  { label: "Inter", names: ["Inter"] },
  { label: "Roboto", names: ["Roboto"] },
  { label: "Open Sans", names: ["Open Sans"] },
  { label: "Lato", names: ["Lato"] },
  { label: "Segoe UI", names: ["Segoe UI"] },
  { label: "Helvetica", names: ["Helvetica Neue", "Helvetica"] },
  { label: "Verdana", names: ["Verdana"] },
  { label: "Tahoma", names: ["Tahoma"] }
];
var PROBE_TEXT = "mmmmmmmmmmlli \u6C38\u5B57\u4F53\u6D4B\u8BD5 0123456789";
var PROBE_BASELINES = ["monospace", "sans-serif", "serif"];
function sanitizeFamily(raw) {
  return raw.replace(/[\u0000-\u001f\u007f;{}"'\\]/g, "").trim();
}
function isSafeStack(value) {
  return !!value && !/[;{}]/.test(value);
}
function probeFontFamily(name) {
  const clean = sanitizeFamily(name);
  if (!clean || GENERIC_KEYWORDS.has(clean)) {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return false;
    }
    const measure = (stack) => {
      ctx.font = `72px ${stack}`;
      return ctx.measureText(PROBE_TEXT).width;
    };
    for (const base of PROBE_BASELINES) {
      if (measure(`"${clean}", ${base}`) !== measure(base)) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}
var detectedCache = null;
function detectAvailableFonts() {
  if (detectedCache) {
    return detectedCache;
  }
  const options = [];
  for (const candidate of FONT_CANDIDATES) {
    const hit = candidate.names.find((n3) => probeFontFamily(n3));
    if (hit) {
      options.push({ label: candidate.label, name: sanitizeFamily(hit) });
    }
  }
  detectedCache = options;
  return options;
}
function resolveObsidianTextFontStack() {
  try {
    const rawVar = getComputedStyle(document.body).getPropertyValue("--font-text").trim();
    if (!rawVar) {
      return "";
    }
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;font-family:var(--font-text)";
    probe.textContent = "x";
    document.body.appendChild(probe);
    const stack = getComputedStyle(probe).fontFamily.trim();
    probe.remove();
    return stack;
  } catch {
    return "";
  }
}
function resolveFontFamily(fontFamily, custom) {
  const raw = sanitizeFamily(custom ?? "") || sanitizeFamily(fontFamily ?? "");
  if (!raw) {
    return "";
  }
  if (raw === FONT_VALUE_OBSIDIAN) {
    const stack = resolveObsidianTextFontStack();
    return isSafeStack(stack) ? stack : "";
  }
  if (GENERIC_KEYWORDS.has(raw)) {
    return raw;
  }
  return `"${raw}", serif, sans-serif`;
}

// src/settings/settingsTab.ts
var AnnotationSettingsTab = class extends import_obsidian9.PluginSettingTab {
  constructor(plugin) {
    super(plugin.app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "\u58A8\u5149\u6279\u6CE8" });
    new import_obsidian9.Setting(containerEl).setName("\u9ED8\u8BA4\u9AD8\u4EAE\u989C\u8272").addDropdown((dropdown) => {
      for (const color of ANNOTATION_COLORS) {
        dropdown.addOption(color, COLOR_LABELS[color]);
      }
      dropdown.setValue(this.plugin.settings.defaultHighlightColor).onChange(async (value) => {
        this.plugin.settings.defaultHighlightColor = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u6279\u6CE8\u603B\u89C8\u6253\u5F00\u4F4D\u7F6E").setDesc("\u300C\u53F3\u4FA7\u680F\u300D\u4E0E\u539F\u6765\u4E00\u81F4\uFF1B\u300C\u4E3B\u533A\u57DF\u300D\u4F1A\u5728\u7F16\u8F91\u533A\u5F00\u4E00\u4E2A\u5168\u5BBD\u6807\u7B7E\u9875\uFF0C\u9002\u5408\u624B\u673A\u4E0A\u957F\u65F6\u95F4\u8BFB\u5212\u7EBF\u5185\u5BB9\u3002\u4E24\u79CD\u843D\u70B9\u968F\u65F6\u53EF\u7528\u547D\u4EE4\u5207\u6362\u3002").addDropdown((dropdown) => {
      dropdown.addOption("sidebar", "\u53F3\u4FA7\u680F\uFF08\u9ED8\u8BA4\uFF09").addOption("main", "\u4E3B\u533A\u57DF\uFF08\u5168\u5BBD\uFF09").setValue(this.plugin.settings.annotationViewLocation).onChange(async (value) => {
        this.plugin.settings.annotationViewLocation = value === "main" ? "main" : "sidebar";
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u4FBF\u7B7E\u5BBD\u5EA6").addSlider((slider) => {
      slider.setLimits(220, 420, 10).setValue(this.plugin.settings.stickyWidth).setDynamicTooltip().onChange(async (value) => {
        this.plugin.settings.stickyWidth = value;
        await this.plugin.saveSettings();
        this.plugin.refreshAnnotations();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u4FBF\u7B7E\u663E\u793A\u4F4D\u7F6E").setDesc("\u53F3\u4FA7\u4E3A\u9605\u8BFB\u5E03\u5C40\u9996\u9009\uFF1B\u5DE6\u4FA7\u4E3A\u9AD8\u7EA7\u504F\u597D\u3002").addDropdown((dropdown) => {
      dropdown.addOption("right", "\u53F3\u4FA7");
      dropdown.addOption("left", "\u5DE6\u4FA7");
      dropdown.setValue(this.plugin.settings.stickySide).onChange(async (value) => {
        this.plugin.settings.stickySide = value;
        await this.plugin.saveSettings();
        this.plugin.refreshAnnotations();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u7A84\u5C4F\u6298\u53E0\u9608\u503C").setDesc("\u5F53\u7F16\u8F91\u9762\u677F\u5BBD\u5EA6\u4F4E\u4E8E\u6B64\u503C\u65F6\uFF0C\u4FBF\u7B7E\u4EE5\u5F39\u5C42\u5F62\u5F0F\u663E\u793A\u3002").addSlider((slider) => {
      slider.setLimits(640, 1200, 20).setValue(this.plugin.settings.stickyCollapseWidth).setDynamicTooltip().onChange(async (value) => {
        this.plugin.settings.stickyCollapseWidth = value;
        await this.plugin.saveSettings();
        this.plugin.refreshAnnotations();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u663E\u793A\u8FDE\u63A5\u7EBF").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.showLeaderLines).onChange(async (value) => {
        this.plugin.settings.showLeaderLines = value;
        await this.plugin.saveSettings();
        this.plugin.refreshAnnotations();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u9ED8\u8BA4\u4F5C\u8005").addText((text) => {
      text.setValue(this.plugin.settings.defaultAuthor).onChange(async (value) => {
        this.plugin.settings.defaultAuthor = value.trim() || "\u8BFB\u8005";
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u91CD\u547D\u540D\u65F6\u8FC1\u79FB\u6279\u6CE8").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.migrateOnRename).onChange(async (value) => {
        this.plugin.settings.migrateOnRename = value;
        await this.plugin.saveSettings();
      });
    });
    this.renderEpubSettings();
    this.renderAiSettings();
    this.renderMarkdownStatsSettings();
    this.renderTagBridgeSettings();
    this.renderContentRelationSettings();
    this.renderDataMaintenanceSettings();
  }
  /** 与 Obsidian 标签互通：默认关闭，保持既有导出内容逐字不变 */
  renderTagBridgeSettings() {
    const { containerEl } = this;
    containerEl.createEl("h3", { text: "\u6807\u7B7E\u4E92\u901A" });
    new import_obsidian9.Setting(containerEl).setName("\u4E0E Obsidian \u6807\u7B7E\u4E92\u901A").setDesc("\u5F00\u542F\u540E\uFF1A\u6807\u7B7E\u8865\u5168\u5019\u9009\u5E76\u5165 Obsidian \u6807\u7B7E\uFF08\u5F53\u524D\u6587\u6863\u6807\u7B7E\u7F6E\u9876\uFF09\uFF1B\u5BFC\u51FA\u7684\u6279\u6CE8\u7B14\u8BB0\u5199\u5165 frontmatter tags \u4E0E\u6B63\u6587 #\u6807\u7B7E\uFF0C\u53EF\u88AB\u6807\u7B7E\u9762\u677F\u3001\u641C\u7D22\u548C Dataview \u68C0\u7D22\u3002\u53EA\u5199\u63D2\u4EF6\u81EA\u5DF1\u751F\u6210\u7684\u5BFC\u51FA\u7B14\u8BB0\uFF0C\u4E0D\u4FEE\u6539\u539F\u6587\u6863\u3002").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.obTagBridge).onChange(async (value) => {
        this.plugin.settings.obTagBridge = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u539F\u5B50\u5361\u5B58\u653E\u76EE\u5F55").setDesc(
      "\u628A\u6279\u6CE8\u91CC\u81EA\u5DF1\u5199\u7684\u60F3\u6CD5\u63D0\u70BC\u6210\u72EC\u7ACB\u5361\u7247\u65F6\u5199\u5230\u8FD9\u4E2A\u76EE\u5F55\uFF08\u76F8\u5BF9 vault \u6839\uFF0C\u7559\u7A7A\u7528\u300C\u5361\u7247\u300D\uFF09\u3002\u5361\u7247\u662F\u72EC\u7ACB\u8D44\u4EA7\uFF1A\u63D0\u70BC\u540E\u4E0E\u6279\u6CE8\u5206\u53C9\uFF0C\u5361\u4E0A\u5199\u7684\u5185\u5BB9\u4E0D\u4F1A\u88AB\u518D\u6B21\u63D0\u70BC\u6216\u5BFC\u51FA\u8986\u76D6\uFF0C\u5220\u6389\u6279\u6CE8\u4E5F\u4E0D\u5F71\u54CD\u5DF2\u751F\u6210\u7684\u5361\u7247\uFF1B\u53CD\u8FC7\u6765\u8BF4\uFF0C\u63D2\u4EF6\u7684\u6E05\u7406\u903B\u8F91\u6C38\u8FDC\u4E0D\u4F1A\u52A8\u8FD9\u4E2A\u76EE\u5F55\uFF0C\u4E0D\u9700\u8981\u65F6\u8BF7\u624B\u52A8\u5220\u9664\u3002"
    ).addText((text) => {
      text.setPlaceholder("\u539F\u5B50\u7B14\u8BB0").setValue(this.plugin.settings.atomCardFolder).onChange(async (value) => {
        this.plugin.settings.atomCardFolder = value.trim();
        await this.plugin.saveSettings();
      });
    });
  }
  /** 字面内容关联：按内容推荐标签 + 相关批注，纯本地计算，不联网不调用 AI */
  renderContentRelationSettings() {
    const { containerEl } = this;
    containerEl.createEl("h3", { text: "\u5185\u5BB9\u5173\u8054" });
    new import_obsidian9.Setting(containerEl).setName("\u6309\u5185\u5BB9\u63A8\u8350\u6807\u7B7E\u4E0E\u76F8\u5173\u6279\u6CE8").setDesc("\u7EAF\u672C\u5730\u7684\u5B57\u9762\u5339\u914D\uFF08\u4E0D\u8054\u7F51\u3001\u4E0D\u8C03\u7528 AI\uFF09\uFF1A\u6253\u6807\u7B7E\u65F6\u6309\u5212\u7EBF\u5185\u5BB9\u63A8\u8350\u4F60\u7528\u8FC7\u7684\u6807\u7B7E\uFF1B\u5361\u7247\u5E95\u90E8\u6298\u53E0\u5217\u51FA\u5F15\u7528\u4E86\u76F8\u540C\u8BCD\u8BED\u7684\u5176\u4ED6\u6279\u6CE8\uFF0C\u5E76\u6807\u51FA\u547D\u4E2D\u8BCD\u3002\u6362\u4E2A\u8BF4\u6CD5\u5C31\u8BA4\u4E0D\u51FA\u5C5E\u6B63\u5E38\u73B0\u8C61\u3002\u5173\u95ED\u540E\u5B8C\u5168\u56DE\u5230\u539F\u6709\u884C\u4E3A\u3002").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.contentRelations).onChange(async (value) => {
        this.plugin.settings.contentRelations = value;
        await this.plugin.saveSettings();
        void this.plugin.refreshAnnotations();
      });
    });
  }
  /** EPUB 阅读相关设置：字号 / 正文字体 / 主题 / 翻页 / 高亮样式 / 摘录目录 / 段落模式 / 脚注 / 回显 */
  renderEpubSettings() {
    const { containerEl } = this;
    containerEl.createEl("h3", { text: "EPUB \u9605\u8BFB" });
    new import_obsidian9.Setting(containerEl).setName("\u9605\u8BFB\u5B57\u53F7").setDesc("EPUB \u6B63\u6587\u57FA\u7840\u5B57\u53F7\uFF08px\uFF09\u3002\u6539\u5B8C\u7ACB\u5373\u751F\u6548\u3002").addSlider((slider) => {
      slider.setLimits(12, 28, 1).setValue(this.plugin.settings.epubFontSize).setDynamicTooltip().onChange(async (value) => {
        this.plugin.settings.epubFontSize = value;
        await this.plugin.saveSettings();
        this.plugin.refreshEpubReaderAppearance();
      });
    });
    let fontSampleEl = null;
    const refreshFontPreview = () => {
      if (!fontSampleEl) {
        return;
      }
      fontSampleEl.style.fontFamily = resolveFontFamily(this.plugin.settings.epubFontFamily, this.plugin.settings.epubFontFamilyCustom) || "inherit";
    };
    const fontSetting = new import_obsidian9.Setting(containerEl).setName("\u6B63\u6587\u5B57\u4F53").setDesc(
      "\u63A7\u5236 EPUB \u6B63\u6587\u6BB5\u843D\u4F7F\u7528\u7684\u5B57\u4F53\u3002\u4E0B\u62C9\u53EA\u5217\u51FA\u672C\u673A\u5DF2\u5B89\u88C5\u7684\u5E38\u89C1\u5B57\u4F53\uFF1B\u5217\u8868\u91CC\u6CA1\u6709\u7684\u53EF\u5728\u4E0B\u65B9\u624B\u586B\uFF0C\u624B\u586B\u4F18\u5148\u3002\u4E66\u81EA\u5E26\u7684\u6807\u9898\u3001\u5F15\u6587\u3001\u4EE3\u7801\u5B57\u4F53\u4E0D\u53D7\u5F71\u54CD\u3002\u6539\u5B8C\u7ACB\u5373\u751F\u6548\u3002"
    ).addDropdown((dropdown) => {
      for (const option of FIXED_FONT_OPTIONS) {
        dropdown.addOption(option.value, option.label);
      }
      for (const font of detectAvailableFonts()) {
        dropdown.addOption(font.name, font.label);
      }
      dropdown.setValue(this.plugin.settings.epubFontFamily).onChange(async (value) => {
        this.plugin.settings.epubFontFamily = value;
        await this.plugin.saveSettings();
        refreshFontPreview();
        this.plugin.refreshEpubReaderAppearance();
      });
    }).addText((text) => {
      text.setPlaceholder("\u624B\u586B\u5B57\u4F53\u540D\uFF08\u53EF\u9009\uFF0C\u8986\u76D6\u4E0A\u65B9\u4E0B\u62C9\uFF09");
      text.setValue(this.plugin.settings.epubFontFamilyCustom);
      text.onChange(async (value) => {
        this.plugin.settings.epubFontFamilyCustom = value;
        await this.plugin.saveSettings();
        refreshFontPreview();
        this.plugin.refreshEpubReaderAppearance();
      });
    });
    const previewEl = fontSetting.settingEl.createDiv();
    previewEl.style.cssText = "flex-basis:100%;margin-top:8px;padding:8px 10px;border:1px solid var(--background-modifier-border);border-radius:6px;background:var(--background-secondary);";
    const previewLabel = previewEl.createDiv({ text: "\u9884\u89C8" });
    previewLabel.style.cssText = "font-size:11px;color:var(--text-muted);margin-bottom:4px;";
    fontSampleEl = previewEl.createDiv({
      text: "\u6C38\u548C\u4E5D\u5E74\uFF0C\u5C81\u5728\u7678\u4E11\uFF0C\u66AE\u6625\u4E4B\u521D\uFF0C\u4F1A\u4E8E\u4F1A\u7A3D\u5C71\u9634\u4E4B\u5170\u4EAD AaBbCc 0123456789"
    });
    fontSampleEl.style.cssText = "font-size:15px;line-height:1.7;color:var(--text-normal);word-break:break-word;";
    refreshFontPreview();
    new import_obsidian9.Setting(containerEl).setName("\u9605\u8BFB\u884C\u8DDD").setDesc("EPUB \u6B63\u6587\u884C\u8DDD\uFF08\u500D\uFF09\u3002\u6539\u5B8C\u7ACB\u5373\u751F\u6548\u3002").addSlider((slider) => {
      slider.setLimits(1, 2.5, 0.05).setValue(this.plugin.settings.epubLineHeight).setDynamicTooltip().onChange(async (value) => {
        this.plugin.settings.epubLineHeight = value;
        await this.plugin.saveSettings();
        this.plugin.refreshEpubReaderAppearance();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u7EDF\u4E00\u6B63\u6587\u5B57\u53F7").setDesc("\u5FFD\u7565\u7535\u5B50\u4E66\u81EA\u5E26\u7684\u6B63\u6587\u7F29\u653E\u500D\u6570\uFF0C\u6240\u6709\u4E66\u6B63\u6587\u6309\u300C\u9605\u8BFB\u5B57\u53F7\u300D\u663E\u793A\uFF1B\u4EC5\u5BF9\u6B63\u6587\u786E\u5B9E\u88AB\u4E66\u5185 CSS \u7F29\u653E\u7684\u4E66\u751F\u6548\uFF0C\u811A\u6CE8/\u56FE\u6CE8\u4E0D\u53D7\u5F71\u54CD\u3002\u6539\u5B8C\u7ACB\u5373\u751F\u6548\u3002").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.epubUnifyBodyFontSize).onChange(async (value) => {
        this.plugin.settings.epubUnifyBodyFontSize = value;
        await this.plugin.saveSettings();
        this.plugin.refreshEpubReaderAppearance(true);
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u9605\u8BFB\u4E3B\u9898").setDesc("EPUB \u9605\u8BFB\u533A\u80CC\u666F\u4E0E\u6587\u5B57\u914D\u8272\u3002").addDropdown((dropdown) => {
      for (const theme of EPUB_READING_THEMES) {
        dropdown.addOption(theme.id, theme.label);
      }
      dropdown.setValue(this.plugin.settings.epubReadingTheme).onChange(async (value) => {
        this.plugin.settings.epubReadingTheme = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u7FFB\u9875\u6A21\u5F0F").setDesc("\u7FFB\u9875\u4E3A\u5206\u9875\u5E03\u5C40\uFF1B\u6EDA\u52A8\u4E3A\u8FDE\u7EED\u6EDA\u52A8\u9605\u8BFB\u3002").addDropdown((dropdown) => {
      dropdown.addOption("paginated", "\u7FFB\u9875");
      dropdown.addOption("scrolled", "\u6EDA\u52A8");
      dropdown.setValue(this.plugin.settings.epubDefaultFlow).onChange(async (value) => {
        this.plugin.settings.epubDefaultFlow = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u7FFB\u9875\u52A8\u753B").setDesc("\u7FFB\u9875\u6A21\u5F0F\u4E0B\u5207\u6362\u9875\u9762\u65F6\u7684 300ms \u6ED1\u52A8\u8FC7\u6E21\u3002\u8FDE\u6309\u65B9\u5411\u952E\u7FFB\u9875\u4F1A\u53D8\u6162\uFF0C\u5ACC\u949D\u53EF\u5173\u95ED\u3002\u6EDA\u52A8\u6A21\u5F0F\u4E0D\u53D7\u5F71\u54CD\uFF1B\u6539\u8BBE\u7F6E\u540E\u91CD\u5F00\u4E66\u751F\u6548\u3002").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.epubPageAnimation).onChange(async (value) => {
        this.plugin.settings.epubPageAnimation = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u70B9\u51FB\u7FFB\u9875").setDesc("\u624B\u673A\u4E0A\u70B9\u51FB\u4E66\u9875\u5982\u4F55\u7FFB\u9875\uFF0C\u4EC5\u7FFB\u9875\u6A21\u5F0F\u751F\u6548\u3002\u5206\u533A\uFF1A\u9876\u90E8 1/3 \u5168\u5BBD\u5F80\u540E\u7FFB\uFF08\u5DE6\u624B\u6301\u673A\u65F6\u4E0A\u7F18\u6700\u597D\u591F\uFF09\uFF0C\u5176\u4E0B\u5DE6 1/3 \u4E0A\u4E00\u9875\u3001\u53F3 1/3 \u4E0B\u4E00\u9875\uFF0C\u4E2D\u95F4\u4E0D\u7FFB\uFF1B\u5355\u51FB\u4E00\u5F8B\u540E\u7FFB\u65E0\u6CD5\u7528\u89E6\u6478\u5F80\u56DE\u7FFB\uFF1B\u53CC\u51FB\u5219\u53EA\u6709\u53CC\u51FB\u4F1A\u7FFB\u3002\u70B9\u5230\u9009\u533A\u3001\u9AD8\u4EAE\u3001\u94FE\u63A5\u3001\u56FE\u7247\uFF0C\u6216\u957F\u6309\u9009\u5B57\u65F6\u90FD\u4E0D\u4F1A\u89E6\u53D1\u3002\u5DE6\u53F3\u6ED1\u52A8\u624B\u52BF\u7531\u9605\u8BFB\u5668\u81EA\u5E26\uFF0C\u4E0E\u672C\u6863\u4F4D\u65E0\u5173\uFF0C\u59CB\u7EC8\u53EF\u7528\u3002\u6539\u8BBE\u7F6E\u540E\u91CD\u5F00\u4E66\u751F\u6548\u3002").addDropdown((dropdown) => {
      dropdown.addOption("single-zone", "\u5355\u51FB\u5206\u533A\uFF08\u9876\u90E8\u5168\u5BBD\u4E0E\u53F3\u4FA7\u540E\u7FFB\uFF0C\u4E0B\u65B9\u5DE6\u4FA7\u524D\u7FFB\uFF09");
      dropdown.addOption("single-next", "\u5355\u51FB\u4E00\u5F8B\u5F80\u540E\u7FFB");
      dropdown.addOption("double", "\u53CC\u51FB\u5F80\u540E\u7FFB");
      dropdown.addOption("off", "\u5173\u95ED");
      dropdown.setValue(this.plugin.settings.epubTapMode).onChange(async (value) => {
        this.plugin.settings.epubTapMode = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u624B\u673A\u7AEF\u6C89\u6D78\u5F0F\u5BFC\u822A\u680F").setDesc("\u624B\u673A\u4E0A\u9605\u8BFB EPUB \u65F6\uFF0C\u5411\u4E0B\u6EDA\u52A8\u81EA\u52A8\u9690\u85CF Obsidian \u5E95\u90E8\u5BFC\u822A\u680F\uFF0C\u5411\u4E0A\u6EDA\u52A8\u6062\u590D\u3002").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.epubHideMobileNavbar).onChange(async (value) => {
        this.plugin.settings.epubHideMobileNavbar = value;
        await this.plugin.saveSettings();
      });
    });
    if (import_obsidian9.Platform.isAndroidApp) {
      new import_obsidian9.Setting(containerEl).setName("\u5E95\u90E8\u5B89\u5168\u95F4\u8DDD").setDesc("EPUB \u8FDB\u5EA6\u6761\u4E0E\u624B\u673A\u7CFB\u7EDF\u5BFC\u822A\u6761\u4E4B\u95F4\u7684\u8DDD\u79BB\uFF08px\uFF09\u3002\u8FDB\u5EA6\u6761\u88AB\u7CFB\u7EDF\u5BFC\u822A\u6761\u6321\u4F4F\u65F6\u8C03\u5927\uFF0C\u8C03\u5230\u8FDB\u5EA6\u6761\u5B8C\u6574\u9732\u51FA\u4E3A\u6B62\u3002").addSlider((slider) => {
        slider.setLimits(0, 64, 2).setValue(this.plugin.settings.epubMobileBottomInset).setDynamicTooltip().onChange(async (value) => {
          this.plugin.settings.epubMobileBottomInset = value;
          await this.plugin.saveSettings();
          this.plugin.refreshEpubReaderAppearance();
        });
      });
    }
    new import_obsidian9.Setting(containerEl).setName("\u9AD8\u4EAE\u6837\u5F0F").setDesc("EPUB \u6587\u672C\u6807\u6CE8\u7684\u9ED8\u8BA4\u5448\u73B0\u6837\u5F0F\u3002").addDropdown((dropdown) => {
      for (const style2 of EPUB_HIGHLIGHT_STYLES) {
        dropdown.addOption(style2.id, style2.label);
      }
      dropdown.setValue(this.plugin.settings.epubHighlightStyle).onChange(async (value) => {
        this.plugin.settings.epubHighlightStyle = value;
        await this.plugin.saveSettings();
      });
    });
  }
  /** AI 助手设置：服务商预设 / 接口地址 / Key / 模型 / 上限 / 附加提示词 / 连接测试 */
  renderAiSettings() {
    const { containerEl } = this;
    containerEl.createEl("h3", { text: "AI \u52A9\u624B" });
    new import_obsidian9.Setting(containerEl).setName("\u670D\u52A1\u5546").setDesc("\u9009\u4E2D\u540E\u81EA\u52A8\u586B\u5165\u63A5\u53E3\u5730\u5740\u4E0E\u63A8\u8350\u6A21\u578B\u540D\uFF0C\u4F60\u53EA\u9700\u586B API Key\u3002\u9009\u300C\u81EA\u5B9A\u4E49\u300D\u5219\u4E09\u9879\u90FD\u81EA\u5DF1\u586B\u3002").addDropdown((dropdown) => {
      for (const preset of AI_PROVIDER_PRESETS) {
        dropdown.addOption(preset.id, preset.label);
      }
      dropdown.setValue(this.plugin.settings.aiProvider).onChange(async (value) => {
        const preset = AI_PROVIDER_PRESETS.find((p3) => p3.id === value);
        this.plugin.settings.aiProvider = value;
        if (preset && preset.id !== "custom") {
          this.plugin.settings.aiBaseUrl = preset.baseUrl;
          this.plugin.settings.aiModel = preset.model;
        }
        await this.plugin.saveSettings();
        this.display();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u63A5\u53E3\u5730\u5740").setDesc("OpenAI \u517C\u5BB9\u7684 Base URL\uFF0C\u901A\u5E38\u4EE5 /v1 \u7ED3\u5C3E\u3002").addText((text) => {
      text.setValue(this.plugin.settings.aiBaseUrl).onChange(async (value) => {
        this.plugin.settings.aiBaseUrl = value.trim();
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("API Key").setDesc("\u660E\u6587\u4FDD\u5B58\u5728\u672C\u673A\u63D2\u4EF6 data.json\uFF0C\u8BF7\u52FF\u628A\u5E93\u76EE\u5F55\u5916\u4F20\u3002\u586B\u5B8C\u5EFA\u8BAE\u70B9\u4E0B\u65B9\u300C\u6D4B\u8BD5\u8FDE\u63A5\u300D\u3002").addText((text) => {
      text.inputEl.type = "password";
      text.setValue(this.plugin.settings.aiApiKey).onChange(async (value) => {
        this.plugin.settings.aiApiKey = value.trim();
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u6A21\u578B\u540D").setDesc("\u4F8B\u5982 mimo-v2.6-flash\u3001deepseek-chat\u3002").addText((text) => {
      text.setValue(this.plugin.settings.aiModel).onChange(async (value) => {
        this.plugin.settings.aiModel = value.trim();
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u6700\u5927 Token").setDesc("\u5355\u6B21\u56DE\u590D\u7684\u8F93\u51FA\u4E0A\u9650\u3002\u9ED8\u8BA4 1024\uFF1B\u300C\u81EA\u5B9A\u4E49\u300D\u63D0\u95EE\u8981 200-300 \u5B57\uFF0C\u8C03\u5C0F\u5BB9\u6613\u88AB\u622A\u65AD\u3002\u56DE\u590D\u88AB\u622A\u65AD\u65F6\u4F1A\u5728\u672B\u5C3E\u63D0\u793A\u3002").addSlider((slider) => {
      slider.setLimits(256, 4096, 256).setValue(this.plugin.settings.aiMaxTokens).setDynamicTooltip().onChange(async (value) => {
        this.plugin.settings.aiMaxTokens = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u9644\u52A0\u7CFB\u7EDF\u63D0\u793A\u8BCD").setDesc("\u53EF\u7559\u7A7A\u3002\u586B\u4E86\u4F1A\u8FFD\u52A0\u5728\u5185\u7F6E\u63D0\u793A\u8BCD\u4E4B\u540E\uFF0C\u7528\u6765\u8C03\u6574\u98CE\u683C\uFF0C\u4F8B\u5982\u300C\u56DE\u7B54\u8981\u50CF\u7ED9\u9AD8\u4E2D\u751F\u8BB2\u8BFE\u300D\u3002").addTextArea((area) => {
      area.setValue(this.plugin.settings.aiSystemPrompt).onChange(async (value) => {
        this.plugin.settings.aiSystemPrompt = value.trim();
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u8FDE\u63A5\u6D4B\u8BD5").setDesc("\u7528\u5F53\u524D\u914D\u7F6E\u53D1\u4E00\u6761\u6781\u5C0F\u8BF7\u6C42\uFF0C\u9A8C\u8BC1\u5730\u5740\u3001Key \u4E0E\u6A21\u578B\u662F\u5426\u53EF\u7528\u3002").addButton((button) => {
      button.setButtonText("\u6D4B\u8BD5\u8FDE\u63A5").setCta().onClick(async () => {
        const cfg = resolveAiConfig(this.plugin.settings);
        if (!isAiConfigured(cfg)) {
          new import_obsidian9.Notice("AI \u52A9\u624B\uFF1A\u8BF7\u5148\u628A\u63A5\u53E3\u5730\u5740\u3001API Key\u3001\u6A21\u578B\u540D\u90FD\u586B\u4E0A");
          return;
        }
        const originalLabel = button.buttonEl.textContent ?? "\u6D4B\u8BD5\u8FDE\u63A5";
        button.setDisabled(true);
        button.setButtonText("\u6D4B\u8BD5\u4E2D\u2026");
        try {
          const reply = await testAiConnection(cfg);
          new import_obsidian9.Notice(`AI \u52A9\u624B\u8FDE\u63A5\u6210\u529F\uFF1A${reply.slice(0, 80)}`, 8e3);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          new import_obsidian9.Notice(`AI \u52A9\u624B\u6D4B\u8BD5\u5931\u8D25\uFF1A${message}`, 12e3);
        } finally {
          button.setDisabled(false);
          button.setButtonText(originalLabel);
        }
      });
    });
  }
  /** Markdown 打开次数统计设置：开关 + 清空 */
  renderMarkdownStatsSettings() {
    const { containerEl } = this;
    containerEl.createEl("h3", { text: "Markdown \u7EDF\u8BA1" });
    new import_obsidian9.Setting(containerEl).setName("\u7EDF\u8BA1 Markdown \u6253\u5F00\u6B21\u6570").setDesc("\u8BB0\u5F55\u6BCF\u4E2A Markdown \u7B14\u8BB0\u88AB\u6253\u5F00\u7684\u6B21\u6570\uFF0C\u7528\u4E8E\u300C\u7B14\u8BB0\u4F7F\u7528\u7EDF\u8BA1\u300D\u89C6\u56FE\u3002\u53EA\u8BB0\u5F55\u542F\u7528\u540E\u7684\u6253\u5F00\u884C\u4E3A\u3002").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.mdOpenTracking).onChange(async (value) => {
        this.plugin.settings.mdOpenTracking = value;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u6E05\u7A7A\u6253\u5F00\u6B21\u6570\u7EDF\u8BA1").setDesc("\u5C06\u5168\u90E8 Markdown \u7B14\u8BB0\u7684\u6253\u5F00\u6B21\u6570\u6E05\u96F6\uFF08\u4E0D\u5F71\u54CD\u6279\u6CE8\u6570\u636E\uFF09\u3002").addButton((button) => {
      button.setButtonText("\u6E05\u7A7A\u7EDF\u8BA1").setWarning().onClick(async () => {
        this.plugin.mdOpenStats = {};
        await this.plugin.saveMdOpenStats();
        this.plugin.refreshMarkdownStatsViews();
      });
    });
  }
  /** 批注数据维护：源文件删除后 sidecar 不会自动删，提供手动清理入口 */
  renderDataMaintenanceSettings() {
    const { containerEl } = this;
    containerEl.createEl("h3", { text: "\u6279\u6CE8\u6570\u636E" });
    const relocatable = this.plugin.store.findRelocatablePaths();
    const orphanCount = this.plugin.store.countOrphanedDocuments();
    new import_obsidian9.Setting(containerEl).setName("\u4FEE\u590D\u6279\u6CE8\u7D22\u5F15").setDesc(
      relocatable.length > 0 || orphanCount > 0 || this.plugin.store.indexNeedsRebuild ? `\u68C0\u6D4B\u5230 ${relocatable.length} \u4E2A\u6587\u4EF6\u7684\u8DEF\u5F84\u5DF2\u53D8\u5316\u3001${orphanCount} \u4E2A\u6761\u76EE\u7684\u6E90\u6587\u4EF6\u627E\u4E0D\u5230\u3002\u4F1A\u5148\u6309\u6279\u6CE8 sidecar \u91CD\u5EFA\u7D22\u5F15\uFF0C\u518D\u6309\u552F\u4E00\u540C\u540D\u6587\u4EF6\u6062\u590D\u79FB\u52A8\u8FC7\u7684\u6587\u4EF6\uFF1B\u627E\u4E0D\u5230\u552F\u4E00\u540C\u540D\u6587\u4EF6\u7684\u6761\u76EE\u4FDD\u6301\u4E0D\u52A8\uFF08\u6570\u636E\u4E0D\u5220\uFF09\u3002` : "\u7D22\u5F15\u4E0E\u6279\u6CE8 sidecar \u4E00\u81F4\uFF0C\u65E0\u9700\u4FEE\u590D\u3002"
    ).addButton((button) => {
      button.setButtonText("\u4FEE\u590D").onClick(async () => {
        button.setDisabled(true);
        button.setButtonText("\u4FEE\u590D\u4E2D\u2026");
        try {
          await this.plugin.recoverAnnotationIndex();
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          new import_obsidian9.Notice(`\u4FEE\u590D\u5931\u8D25\uFF1A${message}`, 8e3);
        } finally {
          this.display();
        }
      });
    });
    new import_obsidian9.Setting(containerEl).setName("\u6E05\u7406\u5DF2\u5220\u9664\u6587\u4EF6\u7684\u6279\u6CE8").setDesc(
      orphanCount > 0 ? `\u5DF2\u5220\u9664\u7684 Markdown / PDF / EPUB \u6587\u4EF6\uFF0C\u5176\u6279\u6CE8\u4ECD\u4FDD\u5B58\u5728 .obsidian-annotations \u4E2D\uFF0C\u5F53\u524D\u6709 ${orphanCount} \u4E2A\u53EF\u6E05\u7406\u3002\u53EA\u5220\u9664\u8FD9\u4E9B\u5B64\u7ACB\u6279\u6CE8\uFF0C\u4E0D\u5F71\u54CD\u73B0\u5B58\u6587\u4EF6\u3002` : "\u6CA1\u6709\u53EF\u6E05\u7406\u7684\u6761\u76EE\u3002\u5220\u9664\u6E90\u6587\u4EF6\u540E\u5176\u6279\u6CE8\u4E0D\u4F1A\u81EA\u52A8\u5220\u9664\uFF0C\u7559\u5728\u6B64\u5904\u624B\u52A8\u6E05\u7406\uFF08\u9632\u6B62\u8BEF\u5220\u6E90\u6587\u4EF6\u540E\u6279\u6CE8\u8DDF\u7740\u4E22\u5931\uFF09\u3002"
    ).addButton((button) => {
      button.setButtonText("\u6E05\u7406").setWarning().setDisabled(orphanCount === 0).onClick(async () => {
        button.setDisabled(true);
        button.setButtonText("\u6E05\u7406\u4E2D\u2026");
        try {
          const removed = await this.plugin.store.cleanupOrphanedDocuments();
          new import_obsidian9.Notice(removed > 0 ? `\u5DF2\u6E05\u7406 ${removed} \u4E2A\u5DF2\u5220\u9664\u6587\u4EF6\u7684\u6279\u6CE8` : "\u6CA1\u6709\u53EF\u6E05\u7406\u7684\u6279\u6CE8");
          void this.plugin.refreshAnnotations();
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          new import_obsidian9.Notice(`\u6E05\u7406\u5931\u8D25\uFF1A${message}`, 8e3);
        } finally {
          this.display();
        }
      });
    });
  }
};

// src/storage/annotationStore.ts
var import_obsidian10 = require("obsidian");

// src/storage/sourceLink.ts
var SOURCE_LINK_URL = "obsidian://inklight";
var QUOTE_MAX_LENGTH = 80;
var QUOTE_MIN_LENGTH = 4;
function encodeLinkValue(value) {
  return encodeURIComponent(value).replace(/[()'!*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}
function buildSourceLinkUrl(input) {
  const params = [`file=${encodeLinkValue(input.sourcePath)}`, `mode=${input.mode}`];
  if (typeof input.offset === "number" && Number.isFinite(input.offset) && input.offset >= 0) {
    params.push(`offset=${Math.floor(input.offset)}`);
  }
  if (input.pageNumber && input.pageNumber > 0) {
    params.push(`page=${Math.floor(input.pageNumber)}`);
  }
  if (input.cfiRange) {
    params.push(`cfi=${encodeLinkValue(input.cfiRange)}`);
  }
  const quote = (input.quote ?? "").replace(/\s+/g, " ").trim();
  if (quote) {
    params.push(`text=${encodeLinkValue(quote.slice(0, QUOTE_MAX_LENGTH))}`);
  }
  return `${SOURCE_LINK_URL}?${params.join("&")}`;
}
function parseSourceLinkParams(params) {
  const file = decodeParam(params.file);
  if (!file) {
    return null;
  }
  const rawMode = decodeParam(params.mode).toLowerCase();
  const mode = rawMode === "pdf" || rawMode === "epub" || rawMode === "md" ? rawMode : inferMode(file);
  return {
    file,
    mode,
    offset: toPosition(decodeParam(params.offset)),
    page: toPosition(decodeParam(params.page)),
    cfi: decodeParam(params.cfi) || null,
    quote: decodeParam(params.text)
  };
}
function refineOffset(content, offset, quote) {
  const limit = Math.max(content.length - 1, 0);
  const clamped = Math.min(Math.max(Math.floor(offset) || 0, 0), limit);
  const needle = normalizeFragment(quote);
  if (needle.length < QUOTE_MIN_LENGTH) {
    return clamped;
  }
  const { normalized, map } = normalizeWithMap(content);
  if (normalized.length < needle.length) {
    return clamped;
  }
  let best = -1;
  let bestDistance = Number.POSITIVE_INFINITY;
  let cursor = 0;
  while (cursor <= normalized.length - needle.length) {
    const hit = normalized.indexOf(needle, cursor);
    if (hit < 0) {
      break;
    }
    const originalIndex = map[hit];
    const distance = Math.abs(originalIndex - clamped);
    if (distance < bestDistance) {
      best = originalIndex;
      bestDistance = distance;
    }
    if (distance === 0) {
      break;
    }
    cursor = hit + 1;
  }
  return best >= 0 ? best : clamped;
}
function decodeParam(value) {
  if (typeof value !== "string") {
    return "";
  }
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
function toPosition(value) {
  if (!/^\d+$/.test(value)) {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}
function inferMode(filePath) {
  const extension = filePath.split(".").pop()?.toLowerCase() ?? "";
  if (extension === "pdf") {
    return "pdf";
  }
  if (extension === "epub" || extension === "mobi" || extension === "azw3" || extension === "fb2" || extension === "txt") {
    return "epub";
  }
  return "md";
}
function normalizeFragment(value) {
  return value.replace(/\s+/g, "").toLowerCase();
}
function normalizeWithMap(content) {
  const chars = [];
  const map = [];
  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    if (/\s/.test(char)) {
      continue;
    }
    chars.push(char.toLowerCase());
    map.push(index);
  }
  return { normalized: chars.join(""), map };
}

// src/storage/annotationStore.ts
var STORE_DIR = ".obsidian-annotations";
var INDEX_PATH = (0, import_obsidian10.normalizePath)(`${STORE_DIR}/index.json`);
var MAX_LEGACY_SIDECAR_NAME_LENGTH = 180;
var MAX_COMPACT_SIDECAR_PREFIX_LENGTH = 96;
var TAG_BLOCK_START = "  # inklight:tags:start";
var TAG_BLOCK_END = "  # inklight:tags:end";
var MOC_DIR = "MOC";
function blockStartMarker(blockId) {
  return `<!-- inklight:block:${blockId}:start -->`;
}
function blockEndMarker(blockId) {
  return `<!-- inklight:block:${blockId}:end -->`;
}
var EXPORT_CALLOUT_HEAD = /^> \[!inklight-(?:md|pdf|epub)\|/;
var EXPORT_SECTION_HEAD = /^#{1,6}\s/;
var EXPORT_BLOCK_ID = /\^((?:md|pdf|epub)-[A-Za-z0-9_-]+)\s*$/;
var AnnotationStoreReadError = class extends Error {
  constructor(path, originalError) {
    super(`Failed to read annotation sidecar JSON: ${path}`);
    this.path = path;
    this.originalError = originalError;
    this.name = "AnnotationStoreReadError";
  }
};
var AnnotationStoreWriteError = class extends Error {
  constructor(path, originalError) {
    super(`Failed to write annotation sidecar JSON: ${path}`);
    this.path = path;
    this.originalError = originalError;
    this.name = "AnnotationStoreWriteError";
  }
};
var AnnotationStore = class {
  constructor(app) {
    this.app = app;
    this.documents = /* @__PURE__ */ new Map();
    this.index = EMPTY_INDEX;
    this.changeVersion = 0;
    /** 索引文件损坏/读不出来；下次自愈时整体从 sidecar 重建 */
    this.needsIndexRebuild = false;
    /** 卡片目录扫描缓存（目录 → inklightId → 路径）。卡片被改名/搬走时靠「路径还在不在」自校验重扫 */
    this.atomCardScan = null;
    /** 关系渲染用：目标源文件 → 它的导出笔记路径；没有导出过就返回 null（走协议链接兜底） */
    this.resolveTargetNote = (sourcePath) => this.index.files[this.normalizeVaultPath(sourcePath)]?.derivedNotePath ?? null;
  }
  get version() {
    return this.changeVersion;
  }
  async initialize() {
    await this.ensureStoreDir();
    this.index = await this.loadIndexWithRecovery();
  }
  /** 索引读坏/结构不对时为 true，调用方据此触发「从 sidecar 重建」 */
  get indexNeedsRebuild() {
    return this.needsIndexRebuild;
  }
  /**
   * 读索引：损坏时先把原文备份，再退回空索引并置位重建标记。
   * 不能像以前那样静默 fallback 空索引——那会让「全库」看起来批注全丢
   * （移动几百个文件时进程被杀，index.json 可能只写了一半），而 sidecar 其实完好。
   */
  async loadIndexWithRecovery() {
    const indexPath = (0, import_obsidian10.normalizePath)(INDEX_PATH);
    if (!await this.app.vault.adapter.exists(indexPath)) {
      return EMPTY_INDEX;
    }
    let raw = "";
    try {
      raw = await this.app.vault.adapter.read(indexPath);
    } catch (error) {
      this.needsIndexRebuild = true;
      console.warn("yh-inklight: \u7D22\u5F15\u8BFB\u53D6\u5931\u8D25\uFF0C\u51C6\u5907\u4ECE sidecar \u91CD\u5EFA", error);
      return EMPTY_INDEX;
    }
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || typeof parsed.files !== "object" || parsed.files === null) {
        throw new Error("index shape invalid");
      }
      return parsed;
    } catch (error) {
      this.needsIndexRebuild = true;
      const backupPath = (0, import_obsidian10.normalizePath)(`${STORE_DIR}/index.corrupt-${Date.now()}.json`);
      try {
        await this.app.vault.adapter.write(backupPath, raw);
      } catch {
      }
      console.warn(`yh-inklight: \u7D22\u5F15\u635F\u574F\uFF08\u5DF2\u5907\u4EFD\u5230 ${backupPath}\uFF09\uFF0C\u51C6\u5907\u4ECE sidecar \u91CD\u5EFA`, error);
      return EMPTY_INDEX;
    }
  }
  getCachedDocument(filePath) {
    return this.documents.get(this.toCacheKey(filePath)) ?? null;
  }
  async getIndexedDocuments() {
    const documents = [];
    const filePaths = Object.keys(this.index.files).sort((left, right) => left.localeCompare(right));
    for (const filePath of filePaths) {
      const file = this.app.vault.getAbstractFileByPath(filePath);
      if (!(file instanceof import_obsidian10.TFile)) {
        continue;
      }
      documents.push(await this.getDocument(file));
    }
    return documents;
  }
  /** 统计「源文件已删除、批注 sidecar 仍残留」的条目数（只读，不修改数据） */
  countOrphanedDocuments() {
    let count = 0;
    for (const filePath of Object.keys(this.index.files)) {
      if (!(this.app.vault.getAbstractFileByPath(filePath) instanceof import_obsidian10.TFile)) {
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
  async cleanupOrphanedDocuments() {
    const nextFiles = { ...this.index.files };
    let removed = 0;
    for (const [filePath, entry] of Object.entries(this.index.files)) {
      if (this.app.vault.getAbstractFileByPath(filePath) instanceof import_obsidian10.TFile) {
        continue;
      }
      try {
        const candidates = /* @__PURE__ */ new Set([
          entry?.sidecarPath,
          this.toSidecarPath(filePath),
          this.toLegacySidecarPath(filePath)
        ]);
        for (const candidate of candidates) {
          if (candidate) {
            await this.deleteIfExists(candidate);
          }
        }
      } catch (error) {
        console.warn("yh-inklight: \u5220\u9664\u5B64\u513F\u6279\u6CE8 sidecar \u5931\u8D25", filePath, error);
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
  async getDocument(file) {
    const filePath = this.normalizeVaultPath(file.path);
    const cacheKey = this.toCacheKey(filePath);
    const cached = this.documents.get(cacheKey);
    if (cached) {
      return cached;
    }
    const sidecarPath = this.toSidecarPath(filePath);
    const fallback = await this.createEmptyDocument(file);
    const document2 = await this.readJson(sidecarPath, fallback);
    const normalized = await this.reconcileDocumentHash(file, this.normalizeDocument(document2, filePath));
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
  async reconcileDocumentHash(file, document2) {
    if (file.extension.toLowerCase() !== "md" || !document2.fileHash) {
      return document2;
    }
    const hasAnnotations = document2.highlights.length > 0 || document2.comments.length > 0;
    if (!hasAnnotations) {
      return document2;
    }
    const savedAt = Date.parse(document2.lastModified);
    const fileChanged = Number.isFinite(savedAt) ? file.stat.mtime > savedAt + 2e3 : true;
    if (!fileChanged) {
      return document2;
    }
    const fileHash = await this.hashFile(file);
    if (fileHash === document2.fileHash) {
      return document2;
    }
    const source = await this.app.vault.cachedRead(file);
    const relocated = {
      ...relocateDocumentAnchors(source, document2),
      fileHash,
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    const orphanedCount = [...relocated.highlights, ...relocated.comments].filter((item) => item.orphaned).length;
    if (orphanedCount > 0) {
      console.warn(`yh-inklight: ${file.path} \u5185\u5BB9\u5DF2\u53D8\u5316\uFF0C${orphanedCount} \u6761\u6279\u6CE8\u65E0\u6CD5\u5B9A\u4F4D\uFF08\u5DF2\u6807\u8BB0\u5931\u6548\uFF0C\u6570\u636E\u4FDD\u7559\uFF09`);
    }
    try {
      await this.saveDocument(relocated);
    } catch (error) {
      console.warn("yh-inklight: \u4FDD\u5B58\u8FC1\u79FB\u540E\u7684\u6279\u6CE8\u5931\u8D25", error);
    }
    return relocated;
  }
  async saveDocument(document2, options = {}) {
    const filePath = this.normalizeVaultPath(document2.filePath);
    const sidecarPath = this.toSidecarPath(filePath);
    const normalized = this.normalizeDocument(document2, filePath);
    const exportSource = this.index.files[normalized.filePath] ?? (options.carryExportFrom ? this.index.files[options.carryExportFrom] : void 0);
    const entry = {
      ...this.toIndexEntry(normalized, sidecarPath),
      // 反查指针不在 sidecar 里，只活在索引：保存批注时必须原样带过去，否则每改一次就丢一次
      ...pickExportFields(exportSource)
    };
    const nextIndex = {
      version: 3,
      files: {
        ...this.index.files,
        [normalized.filePath]: entry
      },
      tagNames: this.mergeTagNames(normalized, entry)
    };
    try {
      await this.ensureStoreDir();
      await this.app.vault.adapter.write(sidecarPath, JSON.stringify(normalized, null, 2));
      const persisted = await this.readExistingJson(sidecarPath);
      this.verifyPersistedDocument(normalized, persisted, sidecarPath);
      if (options.writeIndex !== false) {
        await this.writeIndex(nextIndex);
      }
    } catch (error) {
      new import_obsidian10.Notice(`\u58A8\u5149\u6279\u6CE8\u672A\u4FDD\u5B58\uFF0C\u8BF7\u68C0\u67E5\u5199\u5165\u6743\u9650\u6216\u540C\u6B65\u72B6\u6001\uFF1A${sidecarPath}`);
      throw new AnnotationStoreWriteError(sidecarPath, error);
    }
    this.documents.set(this.toCacheKey(normalized.filePath), normalized);
    this.index = nextIndex;
    if (options.bumpVersion !== false) {
      diagLogStack(`[inklight/ver] +1 ${normalized.filePath}`);
      this.changeVersion += 1;
    }
  }
  async addHighlight(file, highlight) {
    const document2 = await this.getDocument(file);
    const nextDocument = {
      ...document2,
      highlights: [...document2.highlights, highlight].sort((a3, b3) => a3.anchor.startOffset - b3.anchor.startOffset),
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  async addComment(file, comment) {
    const document2 = await this.getDocument(file);
    const nextDocument = {
      ...document2,
      comments: [...document2.comments, comment].sort((a3, b3) => a3.anchor.startOffset - b3.anchor.startOffset),
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  async addPdfHighlight(file, highlight) {
    const document2 = await this.getDocument(file);
    const nextDocument = {
      ...document2,
      pdfHighlights: [...document2.pdfHighlights, highlight].sort((a3, b3) => a3.anchor.pageNumber - b3.anchor.pageNumber),
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  async addPdfComment(file, comment) {
    const document2 = await this.getDocument(file);
    const nextDocument = {
      ...document2,
      pdfComments: [...document2.pdfComments, comment].sort((a3, b3) => a3.anchor.pageNumber - b3.anchor.pageNumber),
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  async updatePdfComment(file, comment) {
    const document2 = await this.getDocument(file);
    const nextDocument = {
      ...document2,
      pdfComments: document2.pdfComments.map((item) => item.id === comment.id ? comment : item),
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  async updateComment(file, comment) {
    const document2 = await this.getDocument(file);
    const nextDocument = {
      ...document2,
      comments: document2.comments.map((item) => item.id === comment.id ? comment : item),
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  async updateCommentContent(file, commentId, content, title) {
    const document2 = await this.getDocument(file);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const nextDocument = {
      ...document2,
      comments: document2.comments.map((item) => {
        if (item.id !== commentId) {
          return item;
        }
        return {
          ...item,
          title,
          content,
          updatedAt: now
        };
      }),
      lastModified: now
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  async updatePdfCommentContent(file, commentId, content, title) {
    const document2 = await this.getDocument(file);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const nextDocument = {
      ...document2,
      pdfComments: document2.pdfComments.map((item) => {
        if (item.id !== commentId) {
          return item;
        }
        return {
          ...item,
          title,
          content,
          updatedAt: now
        };
      }),
      lastModified: now
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  async removeAnnotation(file, annotationId) {
    const document2 = await this.getDocument(file);
    const nextDocument = {
      ...document2,
      highlights: document2.highlights.filter((item) => item.id !== annotationId),
      comments: document2.comments.filter((item) => item.id !== annotationId),
      pdfHighlights: document2.pdfHighlights.filter((item) => item.id !== annotationId),
      pdfComments: document2.pdfComments.filter((item) => item.id !== annotationId),
      epubHighlights: document2.epubHighlights.filter((item) => item.id !== annotationId),
      epubComments: document2.epubComments.filter((item) => item.id !== annotationId),
      bookmarks: document2.bookmarks.filter((item) => item.id !== annotationId),
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  /**
   * 写入某条批注的关系（空数组即清除）。id 可能落在任一数组里，故按数组类型统一 patch。
   * 关系只存「指向」不存对方内容：对方被删后这条数据仍然可读，不会级联失效。
   */
  async setRelations(file, annotationId, relations) {
    const document2 = await this.getDocument(file);
    const next = relations.length > 0 ? relations : void 0;
    const patch = (item) => item.id === annotationId ? { ...item, relations: next } : item;
    const nextDocument = {
      ...document2,
      highlights: document2.highlights.map(patch),
      comments: document2.comments.map(patch),
      pdfHighlights: document2.pdfHighlights.map(patch),
      pdfComments: document2.pdfComments.map(patch),
      epubHighlights: document2.epubHighlights.map(patch),
      epubComments: document2.epubComments.map(patch),
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  /** 追加一条有向关系；同一目标同一类型重复确认不会产生重复行 */
  async addRelation(file, annotationId, relation) {
    return this.patchRelations(file, annotationId, (existing) => [
      ...existing.filter(
        (item) => !(item.targetPath === relation.targetPath && item.targetId === relation.targetId && item.type === relation.type)
      ),
      relation
    ]);
  }
  /** 移除指向某条批注的全部关系；断开关联时与标签一起清理，避免导出后残留死链接 */
  async removeRelation(file, annotationId, targetPath, targetId) {
    return this.patchRelations(
      file,
      annotationId,
      (existing) => existing.filter((item) => !(item.targetPath === targetPath && item.targetId === targetId))
    );
  }
  async patchRelations(file, annotationId, update) {
    const document2 = await this.getDocument(file);
    const patchRelationsOf = (item) => {
      if (item.id !== annotationId) {
        return item;
      }
      const next = update(item.relations ?? []);
      return { ...item, relations: next.length > 0 ? next : void 0 };
    };
    const nextDocument = {
      ...document2,
      highlights: document2.highlights.map(patchRelationsOf),
      comments: document2.comments.map(patchRelationsOf),
      pdfHighlights: document2.pdfHighlights.map(patchRelationsOf),
      pdfComments: document2.pdfComments.map(patchRelationsOf),
      epubHighlights: document2.epubHighlights.map(patchRelationsOf),
      epubComments: document2.epubComments.map(patchRelationsOf),
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  /**
   * 给一组批注写入同一份标签（覆盖式）。
   * 按 filePath 分组，每个文件只 saveDocument 一次，避免重复落盘。
   * tags 为空数组时删除字段，使数据回到「无标签」状态。
   */
  async setTags(refs, tags) {
    if (refs.length === 0) {
      return;
    }
    const nextTags = normalizeTags(tags);
    const grouped = /* @__PURE__ */ new Map();
    for (const ref of refs) {
      const path = this.normalizeVaultPath(ref.filePath);
      const ids = grouped.get(path) ?? /* @__PURE__ */ new Set();
      ids.add(ref.annotationId);
      grouped.set(path, ids);
    }
    for (const [path, ids] of grouped) {
      const file = this.app.vault.getAbstractFileByPath(path);
      if (!(file instanceof import_obsidian10.TFile)) {
        continue;
      }
      const document2 = await this.getDocument(file);
      const applyTags = (item) => {
        if (!ids.has(item.id)) {
          return item;
        }
        const clone = { ...item };
        if (nextTags.length > 0) {
          clone.tags = [...nextTags];
        } else {
          delete clone.tags;
        }
        return clone;
      };
      const nextDocument = {
        ...document2,
        highlights: document2.highlights.map(applyTags),
        comments: document2.comments.map(applyTags),
        pdfHighlights: document2.pdfHighlights.map(applyTags),
        pdfComments: document2.pdfComments.map(applyTags),
        epubHighlights: document2.epubHighlights.map(applyTags),
        epubComments: document2.epubComments.map(applyTags),
        lastModified: (/* @__PURE__ */ new Date()).toISOString()
      };
      await this.saveDocument(nextDocument);
    }
  }
  /**
   * 统计某个标签实际影响的范围。索引给出候选文件，最终以 sidecar 里的批注为准：
   * 索引可能比 sidecar 旧（历史版本、手工改动），确认框不能拿过期数字吓用户。
   */
  async getTagUsage(key) {
    const target = tagKey(key);
    let fileCount = 0;
    let annotationCount = 0;
    for (const [filePath, entry] of Object.entries(this.index.files)) {
      if (!(entry.tags ?? []).includes(target)) {
        continue;
      }
      const file = this.app.vault.getAbstractFileByPath(filePath);
      if (!(file instanceof import_obsidian10.TFile)) {
        continue;
      }
      const document2 = await this.getDocument(file);
      const count = this.countTagInDocument(document2, target);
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
  async renameTag(oldKeyRaw, newNameRaw) {
    const oldKey = tagKey(oldKeyRaw);
    const display = normalizeTag(newNameRaw);
    if (!oldKey || !display) {
      throw new Error("\u6807\u7B7E\u540D\u4E3A\u7A7A\u6216\u65E0\u6548");
    }
    const newKey = tagKey(display);
    const result = {
      changedFiles: 0,
      changedAnnotations: 0,
      failed: [],
      newKey
    };
    if (newKey === oldKey && display === this.getTagDisplayName(oldKey)) {
      return result;
    }
    const paths = Object.keys(this.index.files).filter(
      (filePath) => (this.index.files[filePath].tags ?? []).includes(oldKey)
    );
    this.index = {
      ...this.index,
      tagNames: { ...this.index.tagNames ?? {}, [newKey]: display }
    };
    for (const filePath of paths) {
      const file = this.app.vault.getAbstractFileByPath(filePath);
      if (!(file instanceof import_obsidian10.TFile)) {
        result.failed.push({ filePath, message: "\u6E90\u6587\u4EF6\u4E0D\u5B58\u5728" });
        continue;
      }
      try {
        const document2 = await this.getDocument(file);
        const { document: nextDocument, changed } = this.rewriteDocumentTags(document2, (tags) => {
          const next = [];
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
          message: error instanceof Error ? error.message : String(error)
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
  async deleteTag(keyRaw) {
    const target = tagKey(keyRaw);
    const result = {
      changedFiles: 0,
      changedAnnotations: 0,
      failed: []
    };
    if (!target) {
      return result;
    }
    const paths = Object.keys(this.index.files).filter(
      (filePath) => (this.index.files[filePath].tags ?? []).includes(target)
    );
    for (const filePath of paths) {
      const file = this.app.vault.getAbstractFileByPath(filePath);
      if (!(file instanceof import_obsidian10.TFile)) {
        result.failed.push({ filePath, message: "\u6E90\u6587\u4EF6\u4E0D\u5B58\u5728" });
        continue;
      }
      try {
        const document2 = await this.getDocument(file);
        const { document: nextDocument, changed } = this.rewriteDocumentTags(
          document2,
          (tags) => tags.filter((tag) => tagKey(tag) !== target)
        );
        if (changed > 0) {
          await this.saveDocument(nextDocument);
          result.changedFiles += 1;
          result.changedAnnotations += changed;
        }
      } catch (error) {
        result.failed.push({
          filePath,
          message: error instanceof Error ? error.message : String(error)
        });
      }
    }
    await this.persistTagNames();
    return result;
  }
  /** 只改写有标签的批注；返回新文档与被改动的批注条数 */
  rewriteDocumentTags(document2, rewrite) {
    let changed = 0;
    const apply = (item) => {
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
        ...document2,
        highlights: document2.highlights.map(apply),
        comments: document2.comments.map(apply),
        pdfHighlights: document2.pdfHighlights.map(apply),
        pdfComments: document2.pdfComments.map(apply),
        epubHighlights: document2.epubHighlights.map(apply),
        epubComments: document2.epubComments.map(apply)
      },
      changed
    };
  }
  /** 批注里出现某标签的次数（高亮与其笔记各算一条） */
  countTagInDocument(document2, target) {
    const items = [
      ...document2.highlights,
      ...document2.comments,
      ...document2.pdfHighlights,
      ...document2.pdfComments,
      ...document2.epubHighlights,
      ...document2.epubComments
    ];
    return items.reduce(
      (count, item) => count + ((item.tags ?? []).some((tag) => tagKey(tag) === target) ? 1 : 0),
      0
    );
  }
  /**
   * 按索引里实际存在的标签重建 tagNames。
   * saveDocument 的 mergeTagNames 只增不删，重命名/删除后必须走这一道，否则旧 key 会永远留在字典里。
   */
  async persistTagNames() {
    const previous = this.index.tagNames ?? {};
    const next = {};
    for (const entry of Object.values(this.index.files)) {
      for (const key of entry.tags ?? []) {
        if (!next[key]) {
          next[key] = previous[key] ?? key;
        }
      }
    }
    const same = Object.keys(next).length === Object.keys(previous).length && Object.entries(next).every(([key, value]) => previous[key] === value);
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
  getTagDictionary() {
    const counts = /* @__PURE__ */ new Map();
    for (const [filePath, entry] of Object.entries(this.index.files)) {
      if (!(this.app.vault.getAbstractFileByPath(filePath) instanceof import_obsidian10.TFile)) {
        continue;
      }
      for (const key of entry.tags ?? []) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    const names = this.index.tagNames ?? {};
    return Array.from(counts.entries()).map(([key, fileCount]) => ({ key, name: names[key] ?? key, fileCount })).sort((left, right) => right.fileCount - left.fileCount || left.name.localeCompare(right.name));
  }
  /** 某标签命中的文件（已过滤掉源文件已删除的条目），按批注总数降序 */
  getFilesForTag(key) {
    const result = [];
    for (const [filePath, entry] of Object.entries(this.index.files)) {
      if (!(entry.tags ?? []).includes(key)) {
        continue;
      }
      if (!(this.app.vault.getAbstractFileByPath(filePath) instanceof import_obsidian10.TFile)) {
        continue;
      }
      result.push({
        filePath,
        totalAnnotations: entry.highlightCount + entry.commentCount + entry.epubHighlightCount + entry.epubCommentCount
      });
    }
    return result.sort(
      (left, right) => right.totalAnnotations - left.totalAnnotations || left.filePath.localeCompare(right.filePath)
    );
  }
  /** 标签比较键 → 展示名，未登记时回退到 key 本身 */
  getTagDisplayName(key) {
    return this.index.tagNames?.[key] ?? key;
  }
  /**
   * v1 → v2 索引升级。
   * 标签是 v2 新增字段，v1 数据不可能含标签，因此无需扫描 sidecar，
   * 只推进版本号并落盘即可，实测零耗时。
   */
  async ensureTagIndex() {
    if (this.index.version >= 2) {
      return false;
    }
    this.index = {
      version: 2,
      files: this.index.files,
      tagNames: this.index.tagNames ?? {}
    };
    await this.writeIndex(this.index);
    return true;
  }
  /** 索引里有批注的文件路径快照。文件夹改名时用它按旧前缀反查整棵子树，不依赖逐文件 rename 事件。 */
  listIndexedPaths() {
    return Object.keys(this.index.files);
  }
  /**
   * 找出「索引记录的路径在库中已不存在、但能按唯一同名文件找到新位置」的条目。
   * 用于修复 Obsidian 没发 rename 事件（外部移动、同步盘整体替换、目录被外部搬运）导致的索引失联。
   * 只返回唯一匹配：零候选（真删除）或多候选（别处有同名文件）一律不碰，
   * 避免把批注挂到不相干的文件上。
   */
  findRelocatablePaths() {
    const byName = /* @__PURE__ */ new Map();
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
    const result = [];
    for (const oldPath of Object.keys(this.index.files)) {
      if (this.app.vault.getAbstractFileByPath(oldPath) instanceof import_obsidian10.TFile) {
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
  async rebuildIndexFromSidecars() {
    let listing;
    try {
      listing = await this.app.vault.adapter.list(STORE_DIR);
    } catch (error) {
      console.warn("yh-inklight: \u65E0\u6CD5\u5217\u51FA\u6279\u6CE8\u76EE\u5F55\uFF0C\u8DF3\u8FC7\u7D22\u5F15\u91CD\u5EFA", error);
      return { added: 0, moved: 0 };
    }
    const fileExists = (path) => this.app.vault.getAbstractFileByPath(path) instanceof import_obsidian10.TFile;
    const referenced = /* @__PURE__ */ new Set();
    const orphanBySidecar = /* @__PURE__ */ new Map();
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
    const nextFiles = { ...this.index.files };
    const relocatable = [];
    let added = 0;
    let changed = false;
    for (const sidecarPath of listing.files) {
      const lower = sidecarPath.toLowerCase();
      if (!lower.endsWith(".json") || referenced.has(sidecarPath)) {
        continue;
      }
      const baseName = sidecarPath.split("/").pop() ?? "";
      if (/^index(\..*)?\.json$/i.test(baseName)) {
        continue;
      }
      let document2 = null;
      try {
        document2 = await this.readJson(sidecarPath, null);
      } catch {
        continue;
      }
      if (!document2 || typeof document2.filePath !== "string" || !document2.filePath) {
        continue;
      }
      const documentPath = this.normalizeVaultPath(document2.filePath);
      const staleKey = orphanBySidecar.get(sidecarPath);
      const exportSource = (staleKey ? this.index.files[staleKey] : void 0) ?? this.index.files[documentPath];
      if (fileExists(documentPath)) {
        nextFiles[documentPath] = {
          ...this.toIndexEntry(document2, sidecarPath),
          ...pickExportFields(exportSource)
        };
        if (staleKey && staleKey !== documentPath) {
          delete nextFiles[staleKey];
          this.documents.delete(this.toCacheKey(staleKey));
        }
        added += 1;
        changed = true;
        continue;
      }
      const name = documentPath.split("/").pop();
      const candidates = name ? this.app.vault.getFiles().filter((file) => file.path.split("/").pop() === name) : [];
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
  async migrateFilePaths(entries) {
    let changed = false;
    let failed = 0;
    for (const { oldPath, newPath, file } of entries) {
      try {
        if (await this.migrateOne(oldPath, newPath, file)) {
          changed = true;
        }
      } catch (error) {
        failed += 1;
        console.error("[inklight/rename] \u5355\u6761\u8FC1\u79FB\u5931\u8D25", oldPath, "->", newPath, error);
      }
    }
    if (changed) {
      await this.writeIndex();
      this.changeVersion += 1;
    }
    if (failed > 0) {
      console.warn(`yh-inklight: ${failed} \u4E2A\u6587\u4EF6\u7684\u6279\u6CE8\u8DEF\u5F84\u8FC1\u79FB\u5931\u8D25\uFF0C\u5176\u4F59\u5DF2\u8FC1\u79FB`);
    }
  }
  /** 单文件改名的便捷入口（等价于一条批量迁移）。 */
  async migrateFilePath(oldPath, file) {
    await this.migrateFilePaths([{ oldPath, newPath: file.path, file }]);
  }
  /** 单条迁移；返回索引/侧数据是否真的发生变化。没加过批注的文件（无 sidecar）直接跳过。 */
  async migrateOne(oldPath, newPath, _file2) {
    const normalizedOldPath = this.normalizeVaultPath(oldPath);
    const normalizedNewPath = this.normalizeVaultPath(newPath);
    if (normalizedOldPath === normalizedNewPath) {
      return false;
    }
    const oldSidecar = this.toSidecarPath(normalizedOldPath);
    const oldDocument = await this.readJson(oldSidecar, null);
    if (!oldDocument) {
      return this.adoptMigratedSidecar(normalizedOldPath, normalizedNewPath);
    }
    const nextDocument = {
      ...oldDocument,
      filePath: normalizedNewPath,
      // 改名/移动不改变内容，沿用旧哈希：批量移动整个文件夹时逐个重算会把每本书整读一遍
      fileHash: oldDocument.fileHash,
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument, { writeIndex: false, carryExportFrom: normalizedOldPath });
    await this.deleteIfExists(oldSidecar);
    delete this.index.files[normalizedOldPath];
    this.documents.delete(this.toCacheKey(normalizedOldPath));
    await this.migrateExcerptFile(normalizedOldPath, normalizedNewPath);
    return true;
  }
  /**
   * 旧路径 sidecar 已不存在时，尝试认领新路径上的 sidecar：
   * 文件内容不动（已经是对的），只把索引条目从旧路径搬过来，并带上反查指针。
   */
  async adoptMigratedSidecar(oldPath, newPath) {
    const newSidecar = this.toSidecarPath(newPath);
    if (newSidecar === this.toSidecarPath(oldPath)) {
      return false;
    }
    const existing = await this.readJson(newSidecar, null);
    if (!existing) {
      return false;
    }
    if (existing.filePath !== newPath) {
      await this.saveDocument(
        { ...existing, filePath: newPath },
        { writeIndex: false, carryExportFrom: oldPath }
      );
    } else {
      this.index = {
        ...this.index,
        files: {
          ...this.index.files,
          [newPath]: {
            ...this.toIndexEntry(existing, newSidecar),
            ...pickExportFields(this.index.files[oldPath] ?? this.index.files[newPath])
          }
        }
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
  async migrateExcerptFile(oldPath, newPath) {
    if (oldPath === newPath) {
      return;
    }
    const oldBase = oldPath.replace(/\.[^.]+$/, "");
    const newBase = newPath.replace(/\.[^.]+$/, "");
    const parent = newPath.split(/[\\/]/).slice(0, -1).join("/") || "/";
    const candidates = [
      `${oldBase.split(/[\\/]/).pop()}-notes.md`,
      `\u300A${oldBase.split(/[\\/]/).pop()}\u300B\u6458\u5F55.md`
    ];
    for (const candidate of candidates) {
      const candidatePath = (0, import_obsidian10.normalizePath)(`${parent}/${candidate}`);
      const excerptFile = this.app.vault.getAbstractFileByPath(candidatePath);
      if (!(excerptFile instanceof import_obsidian10.TFile)) {
        continue;
      }
      try {
        const content = await this.app.vault.read(excerptFile);
        const updated = content.split(oldPath).join(newPath);
        const newName = candidate.replace(oldBase.split(/[\\/]/).pop(), newBase.split(/[\\/]/).pop());
        const targetPath = (0, import_obsidian10.normalizePath)(`${parent}/${newName}`);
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
  async addEpubHighlight(file, highlight) {
    const document2 = await this.getDocument(file);
    const nextDocument = {
      ...document2,
      epubHighlights: [...document2.epubHighlights, highlight],
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  async addEpubComment(file, comment) {
    const document2 = await this.getDocument(file);
    const nextDocument = {
      ...document2,
      epubComments: [...document2.epubComments, comment],
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  async updateEpubComment(file, comment) {
    const document2 = await this.getDocument(file);
    const nextDocument = {
      ...document2,
      epubComments: document2.epubComments.map((item) => item.id === comment.id ? comment : item),
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  /**
   * 原位更新一条 epub 划线（颜色/样式/标签）。
   * 给「只打标签、不写笔记」的场景用：高亮不必被迫转成 comment。
   */
  async updateEpubHighlight(file, highlight) {
    const document2 = await this.getDocument(file);
    const nextDocument = {
      ...document2,
      epubHighlights: document2.epubHighlights.map((item) => item.id === highlight.id ? highlight : item),
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  // ===== EPUB 进度 =====
  async getEpubProgress(file) {
    const cacheKey = this.toCacheKey(file.path);
    const cached = this.documents.get(cacheKey);
    if (cached) {
      return cached.epubProgress ?? null;
    }
    const sidecarPath = this.toSidecarPath(file.path);
    const sidecar = await this.readJson(sidecarPath, null);
    if (!sidecar) {
      return null;
    }
    const normalized = this.normalizeDocument(sidecar, this.normalizeVaultPath(file.path));
    this.documents.set(cacheKey, normalized);
    return normalized.epubProgress ?? null;
  }
  async saveEpubProgress(file, progress) {
    const document2 = await this.getDocument(file);
    await this.saveDocument(
      {
        ...document2,
        epubProgress: progress,
        lastModified: (/* @__PURE__ */ new Date()).toISOString()
      },
      // 阅读进度不改变批注列表内容，不 bump version：否则总览指纹守卫失效，
      // 跳进书里看一会儿再回来就被整表重建（浏览位置丢失）
      { bumpVersion: false }
    );
  }
  // ===== PDF 进度 =====
  async getPdfProgress(file) {
    const document2 = await this.getDocument(file);
    return document2.pdfProgress ?? null;
  }
  async savePdfProgress(file, progress) {
    const document2 = await this.getDocument(file);
    await this.saveDocument(
      {
        ...document2,
        pdfProgress: progress,
        lastModified: (/* @__PURE__ */ new Date()).toISOString()
      },
      { bumpVersion: false }
    );
  }
  // ===== 书签（EPUB/PDF 通用）=====
  async addBookmark(file, bookmark) {
    const document2 = await this.getDocument(file);
    const nextDocument = {
      ...document2,
      bookmarks: [...document2.bookmarks, bookmark],
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  async removeBookmark(file, bookmarkId) {
    const document2 = await this.getDocument(file);
    const nextDocument = {
      ...document2,
      bookmarks: document2.bookmarks.filter((item) => item.id !== bookmarkId),
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.saveDocument(nextDocument);
    return nextDocument;
  }
  /**
   * 找出导出笔记里已无对应批注的块：删批注后导出块不会自动消失（故意的，防止误删手写内容），
   * 这里只报告、不删除，交给用户决定。同一篇导出笔记可能聚合多个源文件，按 notePath 归并统计。
   */
  async findOrphanBlocks() {
    const report = [];
    const handled = /* @__PURE__ */ new Set();
    for (const entry of Object.values(this.index.files)) {
      const notePath = entry.derivedNotePath;
      if (!notePath || handled.has(notePath)) {
        continue;
      }
      handled.add(notePath);
      const note = this.app.vault.getAbstractFileByPath(notePath);
      if (!(note instanceof import_obsidian10.TFile)) {
        continue;
      }
      const content = await this.app.vault.cachedRead(note);
      const present = new Set(
        [...content.matchAll(/<!--\s*inklight:block:([^:\s]+):start\s*-->/g)].map((match) => match[1])
      );
      const expected = /* @__PURE__ */ new Set();
      for (const [otherPath, other] of Object.entries(this.index.files)) {
        if (other.derivedNotePath !== notePath) {
          continue;
        }
        const otherFile = this.app.vault.getAbstractFileByPath(otherPath);
        if (!(otherFile instanceof import_obsidian10.TFile)) {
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
  getAtomCard(filePath, annotationId) {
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
  async createAtomCard(file, input, folder) {
    if (!input.content.trim()) {
      return { status: "empty" };
    }
    const normalizedPath = this.normalizeVaultPath(file.path);
    const dir = (0, import_obsidian10.normalizePath)(folder.trim() || DEFAULT_ATOM_CARD_FOLDER);
    const indexed = this.getAtomCard(normalizedPath, input.annotationId);
    if (indexed && this.app.vault.getAbstractFileByPath(indexed) instanceof import_obsidian10.TFile) {
      return { status: "exists", path: indexed };
    }
    const key = atomCardId(input);
    const scanned = await this.findAtomCardByScan(dir, key);
    if (scanned) {
      await this.rememberAtomCard(normalizedPath, input.annotationId, scanned);
      return { status: "exists", path: scanned };
    }
    if (!await this.app.vault.adapter.exists(dir)) {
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
  async rememberAtomCard(filePath, annotationId, cardPath) {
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
          atomCards: { ...entry.atomCards ?? {}, [annotationId]: cardPath }
        }
      }
    };
    await this.writeIndex();
  }
  /**
   * 在卡片目录里按 inklightId 找卡片。只在索引失效时走这条慢路径。
   * 命中结果缓存；缓存复用前先确认文件还在——卡片改名后旧路径必然失效，
   * 一次自校验就能发现并重扫，不必监听 rename 事件。只缓存命中，空结果不缓存：
   * 「现在没有」随时会变成「刚被人放进来一张」。
   */
  async findAtomCardByScan(dir, key) {
    const cached = this.atomCardScan?.dir === dir ? this.atomCardScan.paths.get(key) : void 0;
    if (cached) {
      if (this.app.vault.getAbstractFileByPath(cached) instanceof import_obsidian10.TFile) {
        return cached;
      }
      this.atomCardScan = null;
    }
    const paths = /* @__PURE__ */ new Map();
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
      }
    }
    this.atomCardScan = paths.size > 0 ? { dir, paths } : null;
    return paths.get(key) ?? null;
  }
  async uniqueAtomCardPath(dir, baseName) {
    for (let index = 1; index <= 50; index += 1) {
      const path = (0, import_obsidian10.normalizePath)(`${dir}/${index === 1 ? baseName : `${baseName} ${index}`}.md`);
      if (!await this.app.vault.adapter.exists(path)) {
        return path;
      }
    }
    throw new AnnotationStoreWriteError(
      (0, import_obsidian10.normalizePath)(`${dir}/${baseName}.md`),
      new Error("\u540C\u4E00\u6807\u9898\u7684\u5361\u7247\u8FC7\u591A\uFF0C\u8BF7\u6362\u4E00\u4E2A\u60F3\u6CD5\u5185\u5BB9\u540E\u91CD\u8BD5")
    );
  }
  /** 反查指针：这批批注落在哪篇导出笔记（notePath 为 null 表示还没导出过） */
  getExportRecord(filePath) {
    const entry = this.index.files[this.normalizeVaultPath(filePath)];
    return {
      notePath: entry?.derivedNotePath ?? null,
      blockIds: entry?.blockIds ?? {},
      mocPaths: entry?.mocPaths ?? [],
      exportedAt: entry?.exportedAt ?? null
    };
  }
  /**
   * 导出完成后回写反查指针。只写索引、不碰 sidecar：
   * sidecar 是批注真相源，导出落点是派生信息，索引丢了重新导一次就能恢复。
   */
  async recordExportTargets(targets, options) {
    if (targets.size === 0) {
      return;
    }
    const files = { ...this.index.files };
    const exportedAt = (/* @__PURE__ */ new Date()).toISOString();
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
  async exportNotes(file, format = "summary", obTagBridge = false) {
    const document2 = await this.getDocument(file);
    const baseName = file.basename || file.name.replace(/\.md$/i, "");
    const suffix = format === "summary" ? "" : `-${format}`;
    const targetPath = (0, import_obsidian10.normalizePath)(`${file.parent?.path ?? ""}/${baseName}-notes${suffix}.md`);
    const lines = buildExportLines(
      `Notes for ${file.path}`,
      [{ filePath: file.path, document: document2 }],
      format,
      obTagBridge,
      "full",
      this.resolveTargetNote
    );
    const existing = this.app.vault.getAbstractFileByPath(targetPath);
    const target = existing instanceof import_obsidian10.TFile ? (await this.app.vault.modify(existing, mergeExportDocument(await this.app.vault.cachedRead(existing), lines.join("\n"), obTagBridge)), existing) : await this.app.vault.create(targetPath, lines.join("\n"));
    await this.recordExportTargets(
      /* @__PURE__ */ new Map([[document2.filePath, { notePath: target.path, blockIds: blockIdMap(document2) }]])
    );
    return target;
  }
  async exportAllNotes(format = "summary", obTagBridge = false) {
    const documents = await this.getIndexedDocuments();
    const suffix = format === "summary" ? "" : `-${format}`;
    const targetPath = (0, import_obsidian10.normalizePath)(`inklight-all-notes${suffix}.md`);
    const sources = documents.map((document2) => ({ filePath: document2.filePath, document: document2 }));
    const lines = buildExportLines("\u58A8\u5149\u6279\u6CE8\u5168\u5E93\u6C47\u603B", sources, format, obTagBridge, "marker-only", this.resolveTargetNote);
    const existing = this.app.vault.getAbstractFileByPath(targetPath);
    const target = existing instanceof import_obsidian10.TFile ? (await this.app.vault.modify(existing, mergeExportDocument(await this.app.vault.cachedRead(existing), lines.join("\n"), obTagBridge)), existing) : await this.app.vault.create(targetPath, lines.join("\n"));
    const targets = /* @__PURE__ */ new Map();
    for (const document2 of documents) {
      const blockIds = blockIdMap(document2);
      if (Object.keys(blockIds).length > 0) {
        targets.set(document2.filePath, { notePath: target.path, blockIds });
      }
    }
    await this.recordExportTargets(targets);
    return target;
  }
  /**
   * 按标签导出 MOC 页：把带该标签的全部批注写成 vault 根 MOC/<标签>.md。
   * 目标已存在且非墨光生成时拒绝覆盖（skipped-foreign）；是墨光生成页则按 exportAllNotes 同款规则刷新。
   */
  async exportTagMoc(tagKeyFilter, format = "summary", obTagBridge = false) {
    const documents = await this.getIndexedDocuments();
    const sources = documents.map((document2) => ({ filePath: document2.filePath, document: document2 }));
    const filterKey = tagKey(tagKeyFilter);
    const matched = sources.flatMap((source) => collectExportEntries(source)).filter((entry) => entry.tags.some((item) => tagKey(item) === filterKey));
    if (!matched.length) {
      return { status: "empty" };
    }
    const displayName = this.getTagDictionary().find((item) => item.key === filterKey)?.name ?? filterKey;
    const entries = obTagBridge ? matched : matched.map((entry) => ({ ...entry, tags: [] }));
    const frontmatter = obTagBridge ? renderTagFrontmatter(entries, "marker-only", toObsidianTag(tagKeyFilter) ?? void 0) : [];
    const rendered = format === "by-color" ? renderByColor(entries, this.resolveTargetNote) : format === "notes-only" ? renderNotesOnly(entries, this.resolveTargetNote) : format === "reading-notes" ? renderReadingNotes(entries, this.resolveTargetNote) : renderSummary(entries, this.resolveTargetNote);
    const lines = [
      ...frontmatter,
      `# ${displayName}`,
      "",
      `Exported: ${(/* @__PURE__ */ new Date()).toISOString()} \xB7 \u5171 ${matched.length} \u6761\u6279\u6CE8`,
      "",
      ...rendered
    ];
    const targetPath = (0, import_obsidian10.normalizePath)(`${MOC_DIR}/${toTagFileName(filterKey)}.md`);
    const existing = this.app.vault.getAbstractFileByPath(targetPath);
    if (existing instanceof import_obsidian10.TFile) {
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
  async recordMocTargets(sources, notePath) {
    const targets = /* @__PURE__ */ new Map();
    for (const sourcePath of sources) {
      targets.set(sourcePath, { notePath, blockIds: {} });
    }
    await this.recordExportTargets(targets, { moc: true });
  }
  async ensureMocDir() {
    const existing = this.app.vault.getAbstractFileByPath(MOC_DIR);
    if (existing) {
      if (existing instanceof import_obsidian10.TFile) {
        new import_obsidian10.Notice(`\u65E0\u6CD5\u521B\u5EFA\u6587\u4EF6\u5939\uFF1Avault \u6839\u76EE\u5F55\u5DF2\u5B58\u5728\u540C\u540D\u6587\u4EF6 ${MOC_DIR}`);
        throw new AnnotationStoreWriteError(MOC_DIR, new Error("A file with the same name already exists"));
      }
      return;
    }
    await this.app.vault.createFolder(MOC_DIR);
  }
  async testWriteAccess() {
    await this.ensureStoreDir();
    const testPath = (0, import_obsidian10.normalizePath)(`${STORE_DIR}/.write-test.json`);
    const payload = JSON.stringify({ ok: true, timestamp: (/* @__PURE__ */ new Date()).toISOString() }, null, 2);
    try {
      await this.app.vault.adapter.write(testPath, payload);
      const persisted = await this.app.vault.adapter.read(testPath);
      if (persisted !== payload) {
        throw new Error("Write test content mismatch");
      }
      await this.deleteIfExists(testPath);
      return testPath;
    } catch (error) {
      new import_obsidian10.Notice(`\u58A8\u5149\u6279\u6CE8\u5B58\u50A8\u6D4B\u8BD5\u5931\u8D25\uFF1A${testPath}`);
      throw new AnnotationStoreWriteError(testPath, error);
    }
  }
  async hashFile(file) {
    if (file.extension === "md") {
      return this.hashString(await this.app.vault.cachedRead(file));
    }
    const bytes = await this.app.vault.readBinary(file);
    return this.hashBytes(bytes);
  }
  toSidecarPath(filePath) {
    const legacyPath = this.toLegacySidecarPath(filePath);
    const legacyName = legacyPath.split("/").pop() ?? "";
    if (legacyName.length <= MAX_LEGACY_SIDECAR_NAME_LENGTH) {
      return legacyPath;
    }
    return this.toCompactSidecarPath(filePath);
  }
  toLegacySidecarPath(filePath) {
    const safeName = this.normalizeVaultPath(filePath).toLowerCase().split(/[\\/]/).map((part) => encodeURIComponent(part)).join("__");
    return (0, import_obsidian10.normalizePath)(`${STORE_DIR}/${safeName}.json`);
  }
  toCompactSidecarPath(filePath) {
    const normalizedPath = this.normalizeVaultPath(filePath).toLowerCase();
    const fileName = normalizedPath.split(/[\\/]/).pop() ?? "annotation";
    const encodedName = encodeURIComponent(fileName).replace(/%/g, "_").replace(/[^a-z0-9._-]/g, "_");
    const prefix = encodedName.slice(0, MAX_COMPACT_SIDECAR_PREFIX_LENGTH).replace(/[._-]+$/g, "") || "annotation";
    return (0, import_obsidian10.normalizePath)(`${STORE_DIR}/${prefix}--${hashPath(normalizedPath)}.json`);
  }
  async createEmptyDocument(file) {
    return {
      filePath: this.normalizeVaultPath(file.path),
      fileHash: "",
      lastModified: (/* @__PURE__ */ new Date()).toISOString(),
      highlights: [],
      comments: [],
      pdfHighlights: [],
      pdfComments: [],
      epubHighlights: [],
      epubComments: [],
      bookmarks: [],
      canvasNodes: []
    };
  }
  normalizeDocument(document2, filePath) {
    return {
      filePath,
      fileHash: document2.fileHash ?? "",
      lastModified: document2.lastModified ?? (/* @__PURE__ */ new Date()).toISOString(),
      highlights: (document2.highlights ?? []).map((item) => this.sanitizeTags(item)),
      comments: (document2.comments ?? []).map((item) => this.sanitizeTags(item)),
      pdfHighlights: (document2.pdfHighlights ?? []).map((item) => this.sanitizeTags(item)),
      pdfComments: (document2.pdfComments ?? []).map((item) => this.sanitizeTags(item)),
      epubHighlights: (document2.epubHighlights ?? []).map((item) => this.sanitizeTags(item)),
      epubComments: (document2.epubComments ?? []).map((item) => this.sanitizeTags(item)),
      epubProgress: document2.epubProgress,
      pdfProgress: document2.pdfProgress,
      bookmarks: document2.bookmarks ?? [],
      canvasBinding: document2.canvasBinding,
      canvasNodes: document2.canvasNodes ?? []
    };
  }
  /**
   * 标签清洗：归一化 + 去重 + 截断；结果为空时删掉字段，
   * 使「无标签」与「老数据」在 JSON 层面完全一致（无需迁移脚本）。
   */
  sanitizeTags(item) {
    if (!item || item.tags === void 0) {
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
  collectTagDisplayNames(document2) {
    const names = /* @__PURE__ */ new Map();
    const push = (tags) => {
      for (const tag of tags ?? []) {
        const key = tagKey(tag);
        if (key && !names.has(key)) {
          names.set(key, tag);
        }
      }
    };
    for (const item of document2.highlights) push(item.tags);
    for (const item of document2.comments) push(item.tags);
    for (const item of document2.pdfHighlights) push(item.tags);
    for (const item of document2.pdfComments) push(item.tags);
    for (const item of document2.epubHighlights) push(item.tags);
    for (const item of document2.epubComments) push(item.tags);
    return names;
  }
  /** 把本文档的标签并入全局标签字典，保留最早出现的展示名 */
  mergeTagNames(document2, entry) {
    const names = { ...this.index.tagNames ?? {} };
    const keys = entry.tags ?? [];
    if (keys.length === 0) {
      return names;
    }
    const displayNames = this.collectTagDisplayNames(document2);
    for (const key of keys) {
      if (!names[key]) {
        names[key] = displayNames.get(key) ?? key;
      }
    }
    return names;
  }
  toIndexEntry(document2, sidecarPath) {
    const tagKeys = sortTagKeys(Array.from(this.collectTagDisplayNames(document2).keys()));
    return {
      filePath: document2.filePath,
      sidecarPath,
      fileHash: document2.fileHash,
      highlightCount: document2.highlights.length + document2.pdfHighlights.length,
      commentCount: document2.comments.length + document2.pdfComments.length,
      epubHighlightCount: document2.epubHighlights.length,
      epubCommentCount: document2.epubComments.length,
      bookmarkCount: document2.bookmarks.length,
      updatedAt: document2.lastModified,
      ...tagKeys.length > 0 ? { tags: tagKeys } : {}
    };
  }
  async ensureStoreDir() {
    await this.ensureDir(STORE_DIR);
  }
  async ensureDir(path) {
    const normalizedPath = (0, import_obsidian10.normalizePath)(path);
    if (!await this.app.vault.adapter.exists(normalizedPath)) {
      await this.app.vault.adapter.mkdir(normalizedPath);
    }
  }
  async writeIndex(nextIndex = this.index) {
    await this.ensureStoreDir();
    await this.app.vault.adapter.write(INDEX_PATH, JSON.stringify(nextIndex, null, 2));
  }
  verifyPersistedDocument(expected, persisted, sidecarPath) {
    const normalizedPersisted = this.normalizeDocument(persisted, expected.filePath);
    const countsMatch = normalizedPersisted.highlights.length === expected.highlights.length && normalizedPersisted.comments.length === expected.comments.length && normalizedPersisted.pdfHighlights.length === expected.pdfHighlights.length && normalizedPersisted.pdfComments.length === expected.pdfComments.length && normalizedPersisted.epubHighlights.length === expected.epubHighlights.length && normalizedPersisted.epubComments.length === expected.epubComments.length && normalizedPersisted.bookmarks.length === expected.bookmarks.length;
    if (normalizedPersisted.filePath !== expected.filePath || normalizedPersisted.lastModified !== expected.lastModified || !countsMatch) {
      throw new Error(`Persisted sidecar verification failed: ${sidecarPath}`);
    }
  }
  async readJson(path, fallback, options = {}) {
    const normalizedPath = (0, import_obsidian10.normalizePath)(path);
    if (!await this.app.vault.adapter.exists(normalizedPath)) {
      return fallback;
    }
    try {
      return JSON.parse(await this.app.vault.adapter.read(normalizedPath));
    } catch (error) {
      if (options.allowCorruptFallback) {
        return fallback;
      }
      new import_obsidian10.Notice(`\u58A8\u5149\u6279\u6CE8\u65E0\u6CD5\u8BFB\u53D6 ${normalizedPath}\uFF0C\u5DF2\u505C\u6B62\u5199\u5165\u4EE5\u4FDD\u62A4\u6279\u6CE8\u6570\u636E\u3002`);
      throw new AnnotationStoreReadError(normalizedPath, error);
    }
  }
  async readExistingJson(path) {
    const normalizedPath = (0, import_obsidian10.normalizePath)(path);
    if (!await this.app.vault.adapter.exists(normalizedPath)) {
      throw new Error(`Expected JSON file does not exist: ${normalizedPath}`);
    }
    return JSON.parse(await this.app.vault.adapter.read(normalizedPath));
  }
  async deleteIfExists(path) {
    const normalizedPath = (0, import_obsidian10.normalizePath)(path);
    if (await this.app.vault.adapter.exists(normalizedPath)) {
      await this.app.vault.adapter.remove(normalizedPath);
    }
  }
  normalizeVaultPath(filePath) {
    return (0, import_obsidian10.normalizePath)(filePath);
  }
  toCacheKey(filePath) {
    return this.normalizeVaultPath(filePath).toLowerCase();
  }
  async hashString(content) {
    return this.hashBytes(new TextEncoder().encode(content));
  }
  async hashBytes(bytes) {
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }
};
function hashPath(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
function buildExportLines(title, sources, format, obTagBridge, frontmatterMode, resolveTargetNote) {
  const rawEntries = sources.flatMap((source) => collectExportEntries(source));
  const entries = obTagBridge ? rawEntries : rawEntries.map((entry) => ({ ...entry, tags: [] }));
  const frontmatter = obTagBridge ? renderTagFrontmatter(entries, frontmatterMode) : [];
  const lines = [...frontmatter, `# ${title}`, "", `Exported: ${(/* @__PURE__ */ new Date()).toISOString()}`, ""];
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
var DEFAULT_ATOM_CARD_FOLDER = "\u539F\u5B50\u7B14\u8BB0";
function atomCardBaseName(input) {
  const firstLine = input.content.split(/\r?\n/).find((line) => line.trim()) ?? "";
  const raw = (firstLine || input.quote).trim();
  const cleaned = raw.replace(/[\\/:*?"<>|#^[\]]/g, "").replace(/\s+/g, " ").trim();
  return cleaned.slice(0, 24).trim() || "\u60F3\u6CD5";
}
function atomCardId(input) {
  return `${input.mode}-${input.annotationId}`;
}
function readAtomCardId(text) {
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
function renderAtomCard(entry, input, sourcePath) {
  const blockId = entry?.blockIds?.[input.annotationId];
  const notePath = entry?.derivedNotePath?.replace(/\.md$/i, "");
  const source = notePath && blockId ? `"[[${notePath}#^${blockId}]]"` : `"[[${sourcePath}]]"`;
  const tags = input.tags.map((tag) => toObsidianTag(tag) ?? tag).filter(Boolean);
  return [
    "---",
    `inklightId: ${atomCardId(input)}`,
    ...input.noteType ? [`noteType: ${input.noteType}`] : [],
    `source: ${source}`,
    `tags: [${tags.join(", ")}]`,
    `created: ${(/* @__PURE__ */ new Date()).toISOString()}`,
    "---",
    "",
    input.content.trim(),
    ""
  ].join("\n");
}
function pickExportFields(entry) {
  if (!entry) {
    return {};
  }
  return {
    ...entry.derivedNotePath ? { derivedNotePath: entry.derivedNotePath } : {},
    ...entry.blockIds ? { blockIds: entry.blockIds } : {},
    ...entry.mocPaths?.length ? { mocPaths: entry.mocPaths } : {},
    ...entry.exportedAt ? { exportedAt: entry.exportedAt } : {},
    ...entry.atomCards ? { atomCards: entry.atomCards } : {}
  };
}
function blockIdMap(document2) {
  const map = {};
  const collect = (mode, items) => {
    for (const item of items) {
      map[item.id] = `${mode}-${item.id}`;
    }
  };
  collect("md", document2.highlights);
  collect("md", document2.comments);
  collect("pdf", document2.pdfHighlights);
  collect("pdf", document2.pdfComments);
  collect("epub", document2.epubHighlights);
  collect("epub", document2.epubComments);
  return map;
}
function attachExportMetadata(entry, metadata) {
  const extra = metadata.get(entry.id);
  return extra ? { ...entry, ...extra } : entry;
}
function collectExportEntries(source) {
  const metadata = /* @__PURE__ */ new Map();
  const collect = (item) => {
    if (item.noteType || item.relations?.length) {
      metadata.set(item.id, { noteType: item.noteType, relations: item.relations });
    }
  };
  const document2 = source.document;
  document2.highlights.forEach(collect);
  document2.comments.forEach(collect);
  document2.pdfHighlights.forEach(collect);
  document2.pdfComments.forEach(collect);
  document2.epubHighlights.forEach(collect);
  document2.epubComments.forEach(collect);
  const entries = [
    ...source.document.highlights.map((highlight) => ({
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
      tags: normalizeTags(highlight.tags)
    })),
    ...source.document.comments.map((comment) => ({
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
      tags: normalizeTags(comment.tags)
    })),
    ...source.document.pdfHighlights.map((highlight) => ({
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
      tags: normalizeTags(highlight.tags)
    })),
    ...source.document.pdfComments.map((comment) => ({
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
      tags: normalizeTags(comment.tags)
    })),
    ...source.document.epubHighlights.map((highlight) => ({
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
      tags: normalizeTags(highlight.tags)
    })),
    ...source.document.epubComments.map((comment) => ({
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
      tags: normalizeTags(comment.tags)
    }))
  ].sort((left, right) => {
    return left.sourcePath.localeCompare(right.sourcePath) || left.startOffset - right.startOffset;
  });
  return entries.map((entry) => attachExportMetadata(entry, metadata));
}
function renderSummary(entries, resolveTargetNote) {
  const highlights = entries.filter((entry) => entry.kind === "highlight");
  const notes = entries.filter((entry) => entry.kind === "note");
  return [
    "## Highlights",
    "",
    ...highlights.flatMap((entry) => renderAnnotationBlock(entry, resolveTargetNote)),
    "",
    "## Sticky Notes",
    "",
    ...notes.flatMap((entry) => renderAnnotationBlock(entry, resolveTargetNote))
  ];
}
function renderByColor(entries, resolveTargetNote) {
  const colors = ["yellow", "green", "blue", "pink", "orange", "purple"];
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
      })
    ];
  });
}
function renderNotesOnly(entries, resolveTargetNote) {
  const notes = entries.filter((entry) => entry.kind === "note" && entry.content.trim());
  if (!notes.length) {
    return ["No sticky notes found.", ""];
  }
  return ["## Sticky Notes", "", ...notes.flatMap((entry) => renderAnnotationBlock(entry, resolveTargetNote))];
}
function renderReadingNotes(entries, resolveTargetNote) {
  return [
    "## Reading Notes",
    "",
    ...entries.flatMap((entry) => {
      return [`### ${entrySource(entry)}`, "", ...renderAnnotationBlock(entry, resolveTargetNote)];
    })
  ];
}
function renderTagFrontmatter(entries, mode, fixedTag) {
  const tags = fixedTag ? [fixedTag] : mode === "full" ? toObsidianTags(entries.flatMap((entry) => entry.tags)) : [];
  const merged = ["inklight", ...tags.filter((tag) => tag !== "inklight")];
  return [
    "---",
    "tags:",
    TAG_BLOCK_START,
    ...merged.map((tag) => `  - ${tag}`),
    TAG_BLOCK_END,
    "---",
    ""
  ];
}
function toTagFileName(raw) {
  const sanitized = raw.split(/[\\/]/).join("-").replace(/[<>:"|?*\u0000-\u001F]/g, "").replace(/[. ]+$/, "").trim();
  return sanitized || "untagged";
}
function isGeneratedMocPage(text, displayName) {
  const heading = `# ${displayName}`;
  return text.split(/\r?\n/).some((line) => line.trim() === heading);
}
function splitFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) {
    return null;
  }
  return {
    lines: match[1].split(/\r?\n/),
    body: text.slice(match[0].length)
  };
}
function mergeExportDocument(existingText, generatedText, obTagBridge) {
  const existingFrontmatter = splitFrontmatter(existingText);
  const generatedFrontmatter = splitFrontmatter(generatedText);
  const existingBody = existingFrontmatter ? existingFrontmatter.body : existingText;
  const generatedBody = generatedFrontmatter ? generatedFrontmatter.body : generatedText;
  const mergedBody = mergeExportBody(existingBody, generatedBody);
  if (!existingFrontmatter) {
    return generatedFrontmatter ? `---
${generatedFrontmatter.lines.join("\n")}
---
${mergedBody}` : mergedBody;
  }
  const mergedFrontmatter = mergeFrontmatterLines(existingFrontmatter.lines, generatedFrontmatter?.lines ?? [], obTagBridge);
  return `---
${mergedFrontmatter.join("\n")}
---
${mergedBody}`;
}
function mergeFrontmatterLines(existing, generated, obTagBridge) {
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
function mergeExportBody(existingBody, generatedBody) {
  const generatedLines = splitExportLines(generatedBody);
  const generatedBlocks = extractExportBlocks(generatedLines);
  if (generatedBlocks.size === 0) {
    return existingBody;
  }
  const existingLines = splitExportLines(existingBody);
  const existingBlocks = extractExportBlocks(existingLines);
  const replacements = [];
  const missing = [];
  for (const [id, generated] of generatedBlocks) {
    const block = generatedLines.slice(generated.start, generated.end + 1);
    const existing = existingBlocks.get(id);
    if (existing) {
      replacements.push({ start: existing.start, end: existing.end, block });
    } else {
      missing.push(block);
    }
  }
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
  return `${merged.join("\n").replace(/\s+$/, "")}
`;
}
function extractExportBlocks(lines) {
  const blocks = /* @__PURE__ */ new Map();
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
function splitExportLines(text) {
  return text.split(/\r?\n/);
}
function renderAnnotationBlock(entry, resolveTargetNote) {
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
function renderMetadataLines(entry, resolveTargetNote) {
  const lines = [];
  if (entry.noteType) {
    lines.push(`noteType:: ${entry.noteType}`);
  }
  for (const relation of entry.relations ?? []) {
    lines.push(`${relation.type}:: ${renderRelationTarget(relation, entry.sourcePath, resolveTargetNote)}`);
  }
  return lines;
}
var RELATION_TYPE_LABEL = {
  supports: "\u652F\u6301",
  refutes: "\u53CD\u9A73",
  example: "\u4E3E\u4F8B",
  extends: "\u5EF6\u4F38",
  related: "\u76F8\u5173"
};
function renderRelationTarget(relation, selfPath, resolveTargetNote) {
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
    offset: relation.targetMode === "md" ? relation.targetOffset : void 0,
    pageNumber: relation.targetMode === "pdf" ? relation.targetPage : void 0,
    cfiRange: relation.targetMode === "epub" ? relation.targetCfi : void 0,
    quote: relation.targetQuote
  });
  const fileName = (relation.targetPath.split("/").pop() ?? relation.targetPath).replace(/\.[^.]+$/, "");
  return `[${RELATION_TYPE_LABEL[relation.type]}\uFF1A${fileName}](${url})`;
}
function entryBackLink(entry) {
  const url = buildSourceLinkUrl({
    sourcePath: entry.sourcePath,
    mode: entry.mode,
    offset: entry.mode === "md" ? entry.startOffset : void 0,
    pageNumber: entry.pageNumber,
    cfiRange: entry.mode === "epub" ? entry.cfiRange : void 0,
    quote: entry.text
  });
  return `[Back to source](${url})`;
}
function hiddenAnchor(entry) {
  if (entry.mode === "epub" && entry.cfiRange) {
    return `> <span style="display:none" data-yh-cfi="${escapeHtmlAttribute(entry.cfiRange)}" data-yh-source-path="${escapeHtmlAttribute(entry.sourcePath)}"></span>`;
  }
  if (entry.mode === "pdf" && entry.pageNumber) {
    return `> <span style="display:none" data-yh-pdf-page="${entry.pageNumber}" data-yh-source-path="${escapeHtmlAttribute(entry.sourcePath)}" data-yh-pdf-id="${escapeHtmlAttribute(entry.id)}"></span>`;
  }
  return "";
}
function escapeHtmlAttribute(value) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function entrySource(entry) {
  if (entry.pageNumber) {
    return `${entry.sourcePath} p.${entry.pageNumber}`;
  }
  if (entry.mode === "epub" && entry.chapter?.trim()) {
    return `${entry.sourcePath} \xB7 ${entry.chapter.trim()}`;
  }
  return entry.sourcePath;
}

// src/views/sidebarView.ts
var import_obsidian12 = require("obsidian");

// src/views/scrollRestore.ts
var RESTORE_MAX_CARDS = 400;
function applyScrollRestore(target, restore, fill) {
  const finished = fill(restore.top + target.viewportHeight());
  placeScrollRestore(target, restore);
  return finished;
}
function placeScrollRestore(target, restore) {
  const contentOffset = restore.anchorId ? target.anchorContentOffset(restore.anchorId) : null;
  if (contentOffset !== null) {
    target.setTop(Math.max(0, contentOffset - restore.anchorOffset));
  } else {
    target.setTop(restore.top);
  }
}
function restorePending(target, restore) {
  return target.contentHeight() < restore.top + target.viewportHeight();
}
function pickScrollAnchor(cards, listTop) {
  for (const card of cards) {
    if (card.bottom > listTop + 1) {
      return { anchorId: card.id, anchorOffset: card.top - listTop };
    }
  }
  return { anchorId: "", anchorOffset: 0 };
}

// src/views/navigation.ts
var import_obsidian11 = require("obsidian");
var EPUB_READER_VIEW_TYPE = "inklight-epub-reader";
var MARKDOWN_VIEW_TYPE = "markdown";
var OWN_VIEW_TYPES = /* @__PURE__ */ new Set([
  "yh-inklight-sidebar",
  "inklight-tag-board",
  "inklight-epub-reader",
  "inklight-epub-bookshelf",
  "inklight-epub-toc"
]);
function isOwnLeaf(leaf) {
  const view = leaf.view;
  const type = typeof view?.getViewType === "function" ? view.getViewType() : "";
  return typeof type === "string" && OWN_VIEW_TYPES.has(type);
}
async function openAnnotationTarget(app, target, openEpubAt, options) {
  if (target.mode === "epub") {
    if (target.cfiRange) {
      openEpubAt(target.file, target.cfiRange);
      return;
    }
    const existing = findOpenEpubLeaf(app, target.file);
    if (existing) {
      app.workspace.revealLeaf(existing);
      return;
    }
  }
  const opened = findLeafShowingFile(app, target.file);
  const leaf = opened ?? pickNavigationLeaf(app, options?.newTab === true);
  console.debug(`[inklight/jump] ${target.mode} ${target.file.path}`, {
    offset: target.offset,
    page: target.pageNumber,
    cfi: target.cfiRange,
    leaf: opened ? "reuse" : "open"
  });
  try {
    if (opened) {
      await app.workspace.revealLeaf(opened);
    } else {
      await leaf.openFile(target.file, { active: true });
      await app.workspace.revealLeaf(leaf);
    }
  } catch (error) {
    new import_obsidian11.Notice(`\u8DF3\u8F6C\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`);
    return;
  }
  if (target.mode === "epub") {
    return;
  }
  if (target.file.extension.toLowerCase() === "pdf") {
    window.setTimeout(() => {
      document.dispatchEvent(new CustomEvent("yh-pdf-goto-page", { detail: { page: target.pageNumber } }));
    }, 120);
    return;
  }
  const view = await resolveMarkdownView(app, leaf, target.file);
  if (!view) {
    new import_obsidian11.Notice("\u5DF2\u6253\u5F00\u6587\u4EF6\uFF0C\u4F46\u6CA1\u80FD\u5B9A\u4F4D\u5230\u6B63\u6587\uFF08\u89C6\u56FE\u672A\u5C31\u7EEA\uFF09\uFF0C\u8BF7\u518D\u70B9\u4E00\u6B21\u8DF3\u8F6C");
    return;
  }
  applyMarkdownTarget(view, target.offset);
  for (const delay of [160, 520]) {
    window.setTimeout(() => {
      if (view.editor) {
        applyMarkdownTarget(view, target.offset);
      }
    }, delay);
  }
}
function pickNavigationLeaf(app, newTab) {
  if (newTab) {
    return app.workspace.getLeaf("tab");
  }
  const recent = app.workspace.getMostRecentLeaf();
  if (recent && !isOwnLeaf(recent)) {
    return recent;
  }
  return app.workspace.getLeaf("tab");
}
function findLeafShowingFile(app, file) {
  const matches = [];
  app.workspace.iterateAllLeaves((leaf) => {
    if (matches.length > 0) {
      return;
    }
    const viewFile = leaf.view?.file;
    if (viewFile?.path === file.path) {
      matches.push(leaf);
    }
  });
  return matches[0] ?? null;
}
async function resolveMarkdownView(app, leaf, file, timeoutMs = 2e3) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (leaf.view instanceof import_obsidian11.MarkdownView && leaf.view.file?.path === file.path) {
      return leaf.view;
    }
    const opened = app.workspace.getLeavesOfType(MARKDOWN_VIEW_TYPE).find((item) => item.view instanceof import_obsidian11.MarkdownView && item.view.file?.path === file.path);
    if (opened?.view instanceof import_obsidian11.MarkdownView) {
      return opened.view;
    }
    await sleep(40);
  }
  const active = app.workspace.getActiveViewOfType(import_obsidian11.MarkdownView);
  return active && active.file?.path === file.path ? active : null;
}
function applyMarkdownTarget(view, offset) {
  const editor = view.editor;
  const length = editor.getValue().length;
  const pos = editor.offsetToPos(Math.max(0, Math.min(offset, length)));
  editor.setCursor(pos);
  editor.scrollIntoView({ from: pos, to: pos }, true);
  const preview = view.previewMode;
  preview?.applyScroll?.(pos.line);
  view.containerEl.addClass("yh-flash-target");
  window.setTimeout(() => view.containerEl.removeClass("yh-flash-target"), 850);
}
function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
function findOpenEpubLeaf(app, file) {
  const matches = app.workspace.getLeavesOfType(EPUB_READER_VIEW_TYPE).filter((leaf) => {
    const viewFile = leaf.view?.file?.path;
    if (viewFile === file.path) {
      return true;
    }
    const state = leaf.getViewState().state;
    return state?.file === file.path;
  });
  return matches[0] ?? null;
}

// src/views/sidebarView.ts
var ANNOTATION_SIDEBAR_VIEW = "yh-inklight-sidebar";
var INITIAL_CARD_BATCH = 24;
var CARD_BATCH_SIZE = 40;
var CARD_BATCH_TIMEOUT_MS = 120;
var SENTINEL_MARGIN_PX = 600;
var CONTENT_PRERENDER_MARGIN_PX = 400;
var PATH_COLLATOR = new Intl.Collator();
var AnnotationSidebarView = class extends import_obsidian12.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    /** 诊断：区分多个总览实例（两实例并存时用户看到的可能不是浏览的那个） */
    this.ovInstanceId = Math.random().toString(36).slice(2, 6);
    /**
     * 列表位置快照（内容锚点：哪张卡 + 卡内偏移 + 像素兜底）：滚动稳定 ~250ms 后抓取。
     * 总览标签页不活跃时 Obsidian 以 display:none 隐藏，重新显示时 Chromium 的
     * 滚动恢复 + 锚定调整 + deferred 卡片重绘会把位置漂掉；回切后按锚点校正回原内容。
     */
    this.savedListScroll = null;
    /** 回切校正目标：转入隐藏的那一刻从快照冻结——回切瞬间浏览器的乱滚污染不到它 */
    this.pendingSnapWant = null;
    /** 滚动稳定后抓锚点快照的定时器 */
    this.snapCaptureTimer = null;
    /** 回切 settle 窗口：期间浏览器会自行乱滚并触发锚定调整，快照冻结、不抢写滚动条 */
    this.snapSettling = false;
    /** 回切校正的世代号：新一轮校正开始/用户主动滚动都会使其失效 */
    this.snapToken = 0;
    this.annotationScope = "current";
    this.query = "";
    this.color = "all";
    this.type = "all";
    this.sort = "document";
    /** 标签筛选的比较键；空字符串表示不筛选 */
    this.tagFilter = "";
    this.exportFormat = "summary";
    /**
     * 顶部折叠菜单的展开态；必须存在视图字段上，重绘后仍保持用户上一次的选择。
     * 展开/收起以 panel.hidden 为唯一硬状态（见 applyMenuVisibility），class 只用于样式。
     */
    this.menuOpen = false;
    /** 菜单面板与触发按钮的直连引用：render 时登记，点击时直接操作，不再靠 querySelector 二次查找 */
    this.menuPanel = null;
    this.menuButton = null;
    this.renderToken = 0;
    /** 列表追加代次：新一次 render / refreshList 会作废上一轮未跑完的分批任务 */
    this.listToken = 0;
    /** 列表底部哨兵的观察器：滚到附近才继续追加卡片，离开面板时不白白铺 DOM */
    this.listObserver = null;
    /**
     * 正文 Markdown 的延迟渲染队列：key 是卡片里的 .yh-ov-content 元素，
     * 进入列表可视区才调用 paint。随列表重建一起清空（元素已不在 DOM，不能留着观察）。
     */
    this.pendingContent = /* @__PURE__ */ new Map();
    this.contentObserver = null;
    /** 首屏那批卡片正常立即渲染（避免闪一下原始 Markdown），之后追加的才延迟 */
    this.deferMarkdown = false;
    this.renderTimer = null;
    /**
     * 上一次成功渲染的内容指纹。内容没变（同一批批注、同一组筛选、同一个活动文件）时
     * requestRender 直接返回：从主界面切回侧栏、或 file-open 触发的刷新都不再重建整表。
     */
    this.renderedKey = "";
    /**
     * 上一次渲染时的「视角身份」（范围 + 搜索 + 筛选 + 排序 + 当前文件），不含数据版本。
     * 数据变化触发的重建要保留滚动位置，视角变化则是用户主动换内容，回到顶部。
     */
    this.renderedIdentity = "";
    /**
     * 深列表补落位：恢复时补卡预算（RESTORE_MAX_CARDS）用尽、内容还不够高，
     * 第一次像素落位会被 scrollHeight 夹住——记下 restore，等后续追加批次把
     * 内容补够后按锚点补落位一次（见 restorePending / placeScrollRestore）。
     * 每次列表重建都会被 renderCardList 重置。
     */
    this.pendingRestore = null;
    /** requestRender(true) 用：刷新按钮与显式重载要绕开指纹守卫 */
    this.forceRender = false;
    /**
     * 全库拍平结果缓存：store.version 变化（任何写入）即失效。
     * 避免每次重绘都 getIndexedDocuments + 对每个文档 buildCards 一遍。
     */
    this.scopeCache = null;
    /** 字面关联的按需内存快照：随 store.version 自动失效，不落盘 */
    /**
     * 视图不可见（主区域标签页切走 / 侧栏折叠）时被挡下的重绘。
     * 隐藏元素量不到滚动位置（scrollTop 恒 0、卡片 rect 全零），此时重建等于把用户
     * 正在读的位置丢成顶部；等重新可见（layout-change）再补一次。
     */
    this.pendingVisibleRender = false;
    /** 相关区 details 的展开态记在视图字段上：确认关联触发的重绘不会把用户刚展开的相关区折回去 */
    this.openRelated = /* @__PURE__ */ new Set();
  }
  getViewType() {
    return ANNOTATION_SIDEBAR_VIEW;
  }
  getDisplayText() {
    return "\u58A8\u5149\u6279\u6CE8";
  }
  getIcon() {
    return "yh-inklight-icon";
  }
  async onOpen() {
    this.containerEl.addClass("yh-sidebar");
    this.renderedKey = "";
    this.renderedIdentity = "";
    this.registerDomEvent(this.containerEl, "click", (event) => this.handleViewClick(event));
    const cancelSnap = () => {
      this.snapToken += 1;
      this.snapSettling = false;
    };
    this.registerDomEvent(this.containerEl, "wheel", cancelSnap, { passive: true });
    this.registerDomEvent(this.containerEl, "touchstart", cancelSnap, { passive: true });
    const flushVisible = () => {
      if (!this.isVisible()) {
        this.pendingSnapWant = this.savedListScroll;
        this.snapToken += 1;
        this.snapSettling = false;
        return;
      }
      if (this.pendingVisibleRender) {
        this.pendingVisibleRender = false;
        void this.render();
        return;
      }
      if (this.isVisible()) {
        this.scheduleScrollSnap();
      }
    };
    this.registerEvent(this.app.workspace.on("layout-change", flushVisible));
    this.registerEvent(this.app.workspace.on("active-leaf-change", flushVisible));
    await this.render();
  }
  async onClose() {
    this.snapToken += 1;
    this.snapSettling = false;
    window.clearTimeout(this.snapCaptureTimer ?? void 0);
    this.listToken += 1;
    this.listObserver?.disconnect();
    this.listObserver = null;
    this.resetDeferredContent();
    this.renderedKey = "";
    this.renderedIdentity = "";
    this.scopeCache = null;
    this.menuPanel = null;
    this.menuButton = null;
    dismissFloatingPanel();
    this.pendingVisibleRender = false;
    this.openRelated.clear();
    if (this.renderTimer !== null) {
      window.clearTimeout(this.renderTimer);
      this.renderTimer = null;
    }
  }
  /**
   * 请求重绘。force = true 用于刷新按钮等「必须重建」的场景；
   * 默认走指纹守卫：内容没变就不动 DOM，切走再切回不会有任何重建成本。
   */
  requestRender(force = false) {
    if (force) {
      this.forceRender = true;
    }
    if (this.renderTimer !== null) {
      window.clearTimeout(this.renderTimer);
    }
    this.renderTimer = window.setTimeout(() => {
      this.renderTimer = null;
      void this.render();
    }, 0);
  }
  /**
   * 视角身份：只含用户选的那几个维度，不含数据版本。
   * 数据版本变化（新增/删除批注）要刷新列表，但用户滚到哪就该留在哪；
   * 视角变了才是换了另一批内容，回到顶部才符合预期。
   */
  listIdentity() {
    const activePath = this.annotationScope === "current" ? this.plugin.annotationScopeFile()?.path ?? "" : "";
    return [this.annotationScope, this.query, this.color, this.type, this.sort, this.tagFilter, activePath].join("");
  }
  /**
   * 内容指纹：只有它变化时才值得重建整张侧栏。
   * 有意不含 openRelated（那是卡片内部 details 的展开态，重绘时由卡片自己带出）。
   */
  currentKey() {
    return [this.listIdentity(), this.plugin.store.version, this.plugin.settings.contentRelations ? 1 : 0].join("");
  }
  /**
   * 视图此刻是否真的可见。取不到 Obsidian 的 isShown（测试环境）时按可见处理，
   * 宁可多绘一次，也不要因为判不出来把列表冻在旧数据上。
   */
  isVisible() {
    const el = this.containerEl;
    return typeof el.isShown === "function" ? el.isShown() : true;
  }
  /** 诊断：当前列表滚动位置（没有列表时 -1） */
  ovScrollTop() {
    return this.containerEl.querySelector(".yh-ov-list")?.scrollTop ?? -1;
  }
  /**
   * 回切可见后把列表校正回快照位置。
   * 基准是「内容锚点」（哪张卡 + 卡内偏移）而不是像素 scrollTop：跳走期间视口
   * 附近的 deferred 卡片正文重绘、高度变化，同一像素对不准同一张卡（实测
   * scrollTop 精确保留时内容仍偏）。每次轮询都用 placeScrollRestore 现量锚点
   * 落位，内容高度怎么变都自动跟准。
   * Chromium 在 display:none→block 翻转后的 settle 期会自行乱滚并做锚定调整
   * （实测可达 1s+），所以 60ms 轮询直到稳定 ~0.5s 才收工，总窗口 3s 封顶；
   * 用户一旦主动滚动立即让位，绝不跟手抢滚动条。
   */
  scheduleScrollSnap() {
    const want = this.pendingSnapWant;
    if (want === null) {
      return;
    }
    if (this.snapSettling) {
      return;
    }
    this.snapSettling = true;
    const token = ++this.snapToken;
    const deadline = Date.now() + 3e3;
    let stableCount = 0;
    let lastTop = -1;
    const step = () => {
      if (token !== this.snapToken || !this.isVisible()) {
        return;
      }
      const list = this.containerEl.querySelector(".yh-ov-list");
      if (list) {
        const before = list.scrollTop;
        placeScrollRestore(this.restoreTarget(list), want);
        const after = list.scrollTop;
        if (before !== after) {
          stableCount = 0;
          diagLog("[inklight/ov] snap-back", { from: before, to: after, anchorId: want.anchorId });
        } else if (after === lastTop && ++stableCount >= 8) {
          this.snapSettling = false;
          return;
        }
        lastTop = after;
      }
      if (Date.now() < deadline) {
        window.setTimeout(step, 60);
      } else {
        this.snapSettling = false;
      }
    };
    window.setTimeout(step, 250);
  }
  /**
   * 重建前记下滚动位置：像素位置 + 列表顶端第一张可见卡片。
   * 必须在清空 DOM 之前调用，之后列表里已经没有卡片可量了。
   */
  captureScroll(list) {
    const target = list ?? this.containerEl.querySelector(".yh-ov-list");
    if (!target) {
      return null;
    }
    const top = target.scrollTop;
    if (top <= 1) {
      return null;
    }
    const listTop = target.getBoundingClientRect().top;
    const cards = Array.from(target.querySelectorAll(".yh-ov-card"), (card) => {
      const rect = card.getBoundingClientRect();
      return { id: card.dataset.id ?? "", top: rect.top, bottom: rect.bottom };
    });
    return { top, ...pickScrollAnchor(cards, listTop) };
  }
  /**
   * 当前范围下的文档与卡片。全库范围按 store.version 复用上一次拍平的结果：
   * 切走再切回、file-open 触发的刷新都不必重新读文档、重建全部卡片。
   */
  async loadScope(force = false) {
    const file = this.plugin.annotationScopeFile();
    if (this.annotationScope === "current" && !file) {
      return null;
    }
    const activePath = this.annotationScope === "current" ? file?.path ?? "" : "";
    const version = this.plugin.store.version;
    const cached = this.scopeCache;
    if (!force && cached && cached.version === version && cached.scope === this.annotationScope && cached.activePath === activePath) {
      return { documents: cached.documents, cards: cached.cards };
    }
    const documents = this.annotationScope === "all" ? await this.plugin.store.getIndexedDocuments() : [await this.plugin.store.getDocument(file)];
    const cards = documents.flatMap((document2) => buildCards(document2));
    this.scopeCache = { version, scope: this.annotationScope, activePath, documents, cards };
    return { documents, cards };
  }
  async render() {
    const token = ++this.renderToken;
    const listToken = ++this.listToken;
    const force = this.forceRender;
    this.forceRender = false;
    const key = this.currentKey();
    const identity = this.listIdentity();
    const container = this.containerEl.children[1] ?? this.containerEl;
    if (!force && key === this.renderedKey && container.querySelector(".yh-ov-list")) {
      return;
    }
    if (!this.isVisible() && container.querySelector(".yh-ov-list")) {
      this.pendingVisibleRender = true;
      return;
    }
    const restore = this.renderedIdentity === identity ? this.captureScroll() : null;
    diagLog("[inklight/ov] rebuild", { restore: restore ? { top: restore.top, anchorId: restore.anchorId } : null });
    this.listObserver?.disconnect();
    this.listObserver = null;
    this.resetDeferredContent();
    container.empty();
    container.addClass("yh-overview");
    const file = this.plugin.annotationScopeFile();
    this.renderHeader(container);
    this.renderMenu(container, file);
    if (this.annotationScope === "current" && !file) {
      container.createDiv({ cls: "yh-empty", text: "Open a Markdown or PDF file to inspect annotations." });
      this.renderedKey = key;
      this.renderedIdentity = identity;
      return;
    }
    const scope = await this.loadScope(force);
    if (!scope || token !== this.renderToken) {
      return;
    }
    const { documents } = scope;
    if (this.plugin.settings.contentRelations) {
      await this.plugin.prepareRelations(documents);
      if (token !== this.renderToken) {
        return;
      }
    }
    const rawCards = scope.cards;
    const cards = this.filterCards(rawCards);
    this.renderCountLine(container, rawCards, documents.length);
    const list = container.createDiv({ cls: "yh-ov-list" });
    list.addEventListener("scroll", () => {
      const visible = this.isVisible();
      if (visible && !this.snapSettling) {
        window.clearTimeout(this.snapCaptureTimer ?? void 0);
        this.snapCaptureTimer = window.setTimeout(() => {
          if (this.isVisible() && !this.snapSettling) {
            this.savedListScroll = this.captureScroll(list);
          }
        }, 250);
      }
    });
    this.renderCardList(list, cards, listToken, restore);
    this.savedListScroll = this.captureScroll(list);
    this.renderedKey = key;
    this.renderedIdentity = identity;
    this.pendingVisibleRender = false;
  }
  /**
   * 只刷新卡片列表（不重建搜索框等控件），用于搜索输入时保持焦点。
   */
  async refreshList() {
    const listToken = ++this.listToken;
    const root = this.containerEl.children[1] ?? this.containerEl;
    const list = root.querySelector(".yh-ov-list");
    if (!list) {
      await this.render();
      return;
    }
    const key = this.currentKey();
    if (key === this.renderedKey) {
      return;
    }
    const identity = this.listIdentity();
    const restore = this.renderedIdentity === identity ? this.captureScroll(list) : null;
    const scope = await this.loadScope();
    if (!scope) {
      await this.render();
      return;
    }
    const { documents, cards: rawCards } = scope;
    if (this.plugin.settings.contentRelations) {
      await this.plugin.prepareRelations(documents);
    }
    if (listToken !== this.listToken) {
      return;
    }
    const cards = this.filterCards(rawCards);
    this.listObserver?.disconnect();
    this.listObserver = null;
    this.resetDeferredContent();
    list.empty();
    this.renderCardList(list, cards, listToken, restore);
    const countEl = root.querySelector(".yh-ov-count");
    if (countEl) {
      const highlightCount = rawCards.filter((card) => card.kind === "highlight" && !card.orphaned).length;
      const noteCount = rawCards.filter((card) => card.note && !card.orphaned).length;
      const scopeLabel = this.annotationScope === "all" ? `${documents.length} files` : "current file";
      countEl.textContent = `${scopeLabel} \xB7 ${highlightCount} highlights \xB7 ${noteCount} notes`;
    }
    this.renderedKey = key;
    this.renderedIdentity = identity;
  }
  /**
   * 顶部计数行。重建时新建、就地更新时只改文字：口径只有这一处，
   * 别在 saveCardContent 那条路上另算一份，否则两处数出来的数会慢慢漂开。
   */
  renderCountLine(container, cards, documentCount) {
    const highlightCount = cards.filter((card) => card.kind === "highlight" && !card.orphaned).length;
    const noteCount = cards.filter((card) => card.note && !card.orphaned).length;
    const scopeLabel = this.annotationScope === "all" ? `${documentCount} files` : "current file";
    const text = `${scopeLabel} \xB7 ${highlightCount} highlights \xB7 ${noteCount} notes`;
    const existing = container.querySelector(".yh-ov-count");
    if (existing) {
      existing.setText(text);
      return;
    }
    container.createDiv({ cls: "yh-ov-count", text });
  }
  /**
   * 列表按需渲染：先同步铺首屏，剩余卡片等哨兵滚到附近再追加。
   *
   * 早先的做法是「定时把所有批次铺完」，结果是切到全库后一秒内就把全库上千张卡
   * 全塞进 DOM——之后每次从主界面切回侧栏，浏览器都要为整棵树重做样式与布局，
   * 手机上还会因为节点过多被系统回收。改成按需追加后，DOM 规模跟着实际滚动深度走；
   * 内容、顺序与筛选结果不变，只是还没滚到的卡片尚未创建。
   */
  renderCardList(list, cards, token, restore = null) {
    if (!cards.length) {
      list.createDiv({ cls: "yh-empty", text: "No matching annotations." });
      return;
    }
    this.pendingRestore = null;
    let cursor = 0;
    const sentinel = list.createDiv({ cls: "yh-ov-sentinel" });
    const append = (size) => {
      if (token !== this.listToken) {
        return true;
      }
      const end = Math.min(cursor + size, cards.length);
      for (; cursor < end; cursor += 1) {
        this.renderCardBefore(list, cards[cursor], sentinel);
      }
      return cursor >= cards.length;
    };
    this.deferMarkdown = false;
    let finished = append(INITIAL_CARD_BATCH);
    if (restore) {
      this.deferMarkdown = true;
      finished = this.restoreListScroll(list, append, finished, restore);
    }
    if (finished) {
      sentinel.remove();
      return;
    }
    this.deferMarkdown = true;
    const scheduleNext = () => {
      if (typeof IntersectionObserver === "undefined") {
        this.scheduleCardBatch(() => {
          if (!append(CARD_BATCH_SIZE)) {
            this.settlePendingRestore(list);
            scheduleNext();
          } else {
            this.settlePendingRestore(list);
            sentinel.remove();
          }
        });
        return;
      }
      if (this.listObserver) {
        return;
      }
      const observer = new IntersectionObserver(
        (entries) => {
          if (token !== this.listToken) {
            observer.disconnect();
            if (this.listObserver === observer) {
              this.listObserver = null;
            }
            return;
          }
          if (!entries.some((entry) => entry.isIntersecting)) {
            return;
          }
          observer.disconnect();
          if (this.listObserver === observer) {
            this.listObserver = null;
          }
          if (append(CARD_BATCH_SIZE)) {
            this.settlePendingRestore(list);
            sentinel.remove();
          } else {
            this.settlePendingRestore(list);
            scheduleNext();
          }
        },
        // 观察器以列表自身为根：侧栏被折叠时哨兵不可见，不会继续铺 DOM
        { root: list, rootMargin: `${SENTINEL_MARGIN_PX}px 0px` }
      );
      this.listObserver = observer;
      observer.observe(sentinel);
    };
    scheduleNext();
  }
  /**
   * 回到重建前的滚动位置。
   *
   * 列表是「滚到才建」的，重建后只有首屏那么高，直接写 scrollTop 会被夹住；
   * 所以先按需补渲染（最多 RESTORE_MAX_CARDS 张，再深就退回像素落位、其余交给滚动追加），
   * 落位按锚点卡对齐——像素坐标在重建前后不是同一坐标系（上方未绘制卡按估算高度报高），
   * 认卡不认像素才落得回同一处内容。
   *
   * 预算用尽时内容还容不下原位置：像素落位被当时的 scrollHeight 夹住（深列表近千卡时
   * 必现）。记进 pendingRestore，等后续追加批次把内容补够后按锚点补落位一次
   * （settlePendingRestore），全库滑到深处再回来也能落回原位。
   */
  restoreListScroll(list, append, finished, restore) {
    const target = this.restoreTarget(list);
    const fill = (atLeastHeight) => {
      let done2 = finished;
      let budget = RESTORE_MAX_CARDS;
      while (!done2 && budget > 0 && target.contentHeight() < atLeastHeight) {
        done2 = append(CARD_BATCH_SIZE);
        budget -= CARD_BATCH_SIZE;
      }
      return done2;
    };
    const done = applyScrollRestore(target, restore, fill);
    diagLog("[inklight/ov] restore-place", {
      restoreTop: restore.top,
      anchorId: restore.anchorId,
      afterTop: list.scrollTop,
      contentHeight: list.scrollHeight
    });
    this.pendingRestore = !done && restorePending(target, restore) ? restore : null;
    if (this.pendingRestore) {
      diagLog("[inklight/ov] restore-deferred", { top: restore.top });
    }
    return done;
  }
  /** 恢复落位的量测/写入接口：真实布局值现量现用，估算高度不影响锚点落位 */
  restoreTarget(list) {
    return {
      contentHeight: () => list.scrollHeight,
      viewportHeight: () => list.clientHeight,
      // 内容坐标系偏移（rect 差 + scrollTop）：上方卡片按估算高度报也不影响锚点落位
      anchorContentOffset: (anchorId) => {
        for (const card of Array.from(list.querySelectorAll(".yh-ov-card"))) {
          if (card.dataset.id === anchorId) {
            return card.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
          }
        }
        return null;
      },
      setTop: (top) => {
        list.scrollTop = top;
      }
    };
  }
  /**
   * 追加批次后的深列表补落位：内容已够容下原位置时按锚点落位一次并清掉挂起状态。
   * 哨兵在内容补够前本来就在视口里，观察器会自动连续追加，不需要用户先滚一下。
   */
  settlePendingRestore(list) {
    const restore = this.pendingRestore;
    if (!restore) {
      return;
    }
    const target = this.restoreTarget(list);
    if (!restorePending(target, restore)) {
      placeScrollRestore(target, restore);
      this.pendingRestore = null;
      diagLog("[inklight/ov] settle-place", { top: list.scrollTop, anchorId: restore.anchorId });
    }
  }
  /**
   * 正文 Markdown 的延迟渲染：卡片进入列表可视区（提前 400px）才解析。
   * 首屏那批不走这里——可见的卡如果先显示原始 Markdown 再换成正稿会闪一下。
   */
  deferCardContent(element, paint2) {
    if (typeof IntersectionObserver === "undefined") {
      paint2();
      return;
    }
    if (!this.contentObserver) {
      const root = this.containerEl.querySelector(".yh-ov-list");
      this.contentObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) {
              continue;
            }
            this.contentObserver?.unobserve(entry.target);
            const job = this.pendingContent.get(entry.target);
            if (!job) {
              continue;
            }
            this.pendingContent.delete(entry.target);
            job();
          }
        },
        { root, rootMargin: `${CONTENT_PRERENDER_MARGIN_PX}px 0px` }
      );
    }
    this.pendingContent.set(element, paint2);
    this.contentObserver.observe(element);
  }
  /** 列表重建前必须清空：被移除的节点不能再留在观察器与队列里，否则是 DOM 泄漏 */
  resetDeferredContent() {
    this.contentObserver?.disconnect();
    this.contentObserver = null;
    this.pendingContent.clear();
  }
  scheduleCardBatch(run) {
    const idle = window.requestIdleCallback;
    if (idle) {
      idle(run, { timeout: CARD_BATCH_TIMEOUT_MS });
      return;
    }
    window.setTimeout(run, 16);
  }
  renderHeader(container) {
    const header = container.createDiv({ cls: "yh-ov-head" });
    header.createSpan({ cls: "yh-ov-title", text: "Inklight" });
    const actions = header.createDiv({ cls: "yh-ov-head-actions" });
    const menu = actions.createEl("button", {
      cls: "yh-icon-btn yh-ov-menu-btn",
      attr: {
        type: "button",
        title: "\u7B5B\u9009\u4E0E\u5BFC\u51FA",
        "aria-label": "\u7B5B\u9009\u4E0E\u5BFC\u51FA",
        "aria-expanded": String(this.menuOpen)
      }
    });
    (0, import_obsidian12.setIcon)(menu, "sliders-horizontal");
    this.menuButton = menu;
    this.applyMenuVisibility();
    const refresh = actions.createEl("button", {
      cls: "yh-icon-btn yh-ov-refresh",
      attr: { type: "button", title: "Refresh", "aria-label": "Refresh annotations" }
    });
    (0, import_obsidian12.setIcon)(refresh, "refresh-cw");
    refresh.addEventListener("click", () => this.requestRender(true));
    const close = actions.createEl("button", {
      cls: "yh-icon-btn yh-ov-close",
      attr: { type: "button", title: "Close panel", "aria-label": "Close panel" }
    });
    (0, import_obsidian12.setIcon)(close, "x");
    close.addEventListener("click", () => {
      void this.leaf.detach();
    });
  }
  /** 视图级点击委托：目前只处理顶部菜单按钮，避免按钮被重绘重建后丢失监听 */
  handleViewClick(event) {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.closest(".yh-ov-menu-btn")) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.setMenuOpen(!this.menuOpen);
  }
  /**
   * 唯一的菜单开合入口：字段 + 面板 hidden + 按钮 aria/样式一次写齐。
   * hidden 是硬开关（CSS 用 [hidden] 兜底），不依赖 is-open 类是否被正确移除。
   */
  setMenuOpen(open) {
    this.menuOpen = open;
    this.applyMenuVisibility();
  }
  applyMenuVisibility() {
    const panel = this.menuPanel;
    if (panel) {
      panel.toggleClass("is-open", this.menuOpen);
      panel.hidden = !this.menuOpen;
    }
    const button = this.menuButton;
    if (button) {
      button.toggleClass("is-open", this.menuOpen);
      button.setAttribute("aria-expanded", String(this.menuOpen));
      button.toggleClass("is-active", this.hasActiveFilters());
    }
  }
  /** 有任一筛选/搜索/范围生效时，菜单按钮点亮小圆点，收起态也能看出列表被过滤过 */
  hasActiveFilters() {
    return this.query.trim().length > 0 || this.annotationScope !== "current" || this.color !== "all" || this.type !== "all" || this.tagFilter !== "";
  }
  /**
   * 顶部控件统一收进一个折叠菜单：默认收起，避免搜索 + 五个下拉 + 导出常驻把列表挤成窄条。
   * 展开态记在 this.menuOpen 上，任何一次重绘（改筛选、刷新）后保持展开；
   * 展开/收起只切菜单自身的 class，不重绘列表，因此列表内容与滚动位置都不受影响。
   */
  renderMenu(container, file) {
    const panel = container.createDiv({ cls: "yh-ov-menu", attr: { hidden: "hidden" } });
    this.menuPanel = panel;
    this.applyMenuVisibility();
    const search2 = panel.createEl("input", {
      cls: "yh-ov-search",
      attr: { type: "search", placeholder: "\u641C\u7D22\u6279\u6CE8..." }
    });
    search2.value = this.query;
    let searchTimer = null;
    search2.addEventListener("input", () => {
      this.query = search2.value;
      this.menuButton?.toggleClass("is-active", this.hasActiveFilters());
      if (searchTimer !== null) {
        window.clearTimeout(searchTimer);
      }
      searchTimer = window.setTimeout(() => {
        searchTimer = null;
        void this.refreshList();
      }, 200);
    });
    const scope = panel.createEl("select", { cls: "yh-filter-select", attr: { title: "\u6279\u6CE8\u8303\u56F4" } });
    scope.createEl("option", { text: "\u5F53\u524D\u6587\u4EF6", value: "current" });
    scope.createEl("option", { text: "\u5168\u5E93", value: "all" });
    scope.value = this.annotationScope;
    scope.addEventListener("change", async () => {
      this.annotationScope = scope.value;
      await this.render();
    });
    const filterRow = panel.createDiv({ cls: "yh-ov-menu-row" });
    const color = filterRow.createEl("select", { cls: "yh-filter-select" });
    color.createEl("option", { text: "\u5168\u90E8\u989C\u8272", value: "all" });
    for (const item of ANNOTATION_COLORS) {
      color.createEl("option", { text: COLOR_LABELS[item], value: item });
    }
    color.value = this.color;
    color.addEventListener("change", async () => {
      this.color = color.value;
      await this.render();
    });
    const type = filterRow.createEl("select", { cls: "yh-filter-select" });
    type.createEl("option", { text: "\u5168\u90E8\u7C7B\u578B", value: "all" });
    type.createEl("option", { text: "\u9AD8\u4EAE", value: "highlight" });
    type.createEl("option", { text: "\u7B14\u8BB0", value: "note" });
    type.value = this.type;
    type.addEventListener("change", async () => {
      this.type = type.value;
      await this.render();
    });
    const sortRow = panel.createDiv({ cls: "yh-ov-menu-row" });
    const sort = sortRow.createEl("select", { cls: "yh-filter-select" });
    const sortOptions = { document: "\u6587\u6863\u987A\u5E8F", newest: "\u6700\u65B0\u4F18\u5148", oldest: "\u6700\u65E9\u4F18\u5148" };
    for (const item of ["document", "newest", "oldest"]) {
      sort.createEl("option", { text: sortOptions[item], value: item });
    }
    sort.value = this.sort;
    sort.addEventListener("change", async () => {
      this.sort = sort.value;
      await this.render();
    });
    const tagRow = panel.createDiv({ cls: "yh-ov-menu-row" });
    const tagSelect = tagRow.createEl("select", {
      cls: "yh-filter-select yh-tag-filter",
      attr: { title: "\u6309\u6807\u7B7E\u7B5B\u9009" }
    });
    tagSelect.createEl("option", { text: "\u5168\u90E8\u6807\u7B7E", value: "" });
    const dictionary = this.plugin.store.getTagDictionary();
    const currentKey = this.tagFilter;
    const visibleTags = dictionary.filter((item, index) => index < 20 || item.key === currentKey);
    for (const item of visibleTags) {
      tagSelect.createEl("option", { text: `${item.name} (${item.fileCount})`, value: item.key });
    }
    if (currentKey && !dictionary.some((item) => item.key === currentKey)) {
      tagSelect.createEl("option", { text: currentKey, value: currentKey });
    }
    tagSelect.value = currentKey;
    tagSelect.addEventListener("change", async () => {
      this.tagFilter = tagSelect.value;
      if (this.tagFilter) {
        this.annotationScope = "all";
      }
      await this.render();
    });
    const boardButton = tagRow.createEl("button", {
      cls: "yh-icon-btn yh-tag-board-btn",
      attr: { type: "button", title: "\u5728\u6807\u7B7E\u603B\u89C8\u4E2D\u67E5\u770B", "aria-label": "\u5728\u6807\u7B7E\u603B\u89C8\u4E2D\u67E5\u770B" }
    });
    (0, import_obsidian12.setIcon)(boardButton, "layout-grid");
    boardButton.addEventListener("click", () => {
      void this.plugin.activateTagBoard(this.tagFilter || void 0);
    });
    panel.createDiv({ cls: "yh-ov-menu-sep" });
    const exportRow = panel.createDiv({ cls: "yh-ov-menu-row yh-ov-menu-export" });
    const tagFilterActive = this.tagFilter !== "";
    const tagFilterName = tagFilterActive ? this.plugin.store.getTagDictionary().find((item) => item.key === this.tagFilter)?.name ?? this.tagFilter : "";
    const exportButton = exportRow.createEl("button", {
      cls: "yh-export-btn",
      text: tagFilterActive ? `\u2191 \u5BFC\u51FA\u300C${tagFilterName}\u300D` : "\u2191 \u5BFC\u51FA\u6279\u6CE8",
      attr: { type: "button", title: tagFilterActive ? "\u5BFC\u51FA\u5F53\u524D\u7B5B\u9009\u6807\u7B7E\u7684 MOC \u9875\uFF08vault \u6839 MOC \u6587\u4EF6\u5939\uFF09" : "\u5BFC\u51FA\u6279\u6CE8" }
    });
    exportButton.disabled = tagFilterActive ? false : this.annotationScope === "current" && !file;
    exportButton.addEventListener("click", async () => {
      if (tagFilterActive) {
        const result = await this.plugin.store.exportTagMoc(this.tagFilter, this.exportFormat, this.plugin.settings.obTagBridge);
        if (result.status === "written") {
          new import_obsidian12.Notice(`\u5DF2\u5BFC\u51FA\u6807\u7B7E MOC \u81F3 ${result.file.path}`);
        } else if (result.status === "skipped-foreign") {
          new import_obsidian12.Notice(`\u5DF2\u8DF3\u8FC7\uFF1A${result.path} \u5DF2\u5B58\u5728\u4E14\u4E0D\u662F\u58A8\u5149\u751F\u6210\u7684\u9875\u9762\uFF0C\u8BF7\u624B\u52A8\u5904\u7406`);
        } else {
          new import_obsidian12.Notice("\u8BE5\u6807\u7B7E\u4E0B\u6CA1\u6709\u6279\u6CE8\uFF0C\u65E0\u53EF\u5BFC\u51FA");
        }
        return;
      }
      if (this.annotationScope === "current" && !file) {
        return;
      }
      const exported = this.annotationScope === "all" ? await this.plugin.store.exportAllNotes(this.exportFormat, this.plugin.settings.obTagBridge) : await this.plugin.store.exportNotes(file, this.exportFormat, this.plugin.settings.obTagBridge);
      new import_obsidian12.Notice(`\u5DF2\u5BFC\u51FA\u7B14\u8BB0\u81F3 ${exported.path}`);
    });
    const exportFormat = exportRow.createEl("select", { cls: "yh-filter-select yh-export-format", attr: { title: "\u5BFC\u51FA\u683C\u5F0F" } });
    exportFormat.createEl("option", { text: "\u9ED8\u8BA4\u6458\u8981", value: "summary" });
    exportFormat.createEl("option", { text: "\u6309\u989C\u8272\u5206\u7EC4", value: "by-color" });
    exportFormat.createEl("option", { text: "\u53EA\u5BFC\u51FA\u7B14\u8BB0", value: "notes-only" });
    exportFormat.createEl("option", { text: "\u9605\u8BFB\u7B14\u8BB0", value: "reading-notes" });
    exportFormat.value = this.exportFormat;
    exportFormat.addEventListener("change", () => {
      this.exportFormat = exportFormat.value;
    });
  }
  /** 把卡片插到哨兵之前：哨兵始终是列表最后一个节点，观察器才代表「已渲染的末尾」 */
  renderCardBefore(list, cardData, before) {
    const node = this.buildCardElement(cardData);
    if (before && before.parentElement === list) {
      list.insertBefore(node, before);
      return;
    }
    list.appendChild(node);
  }
  buildCardElement(cardData) {
    const file = this.fileForCard(cardData);
    const card = document.createElement("div");
    for (const [name, value] of Object.entries(this.cardAttributes(cardData))) {
      card.setAttribute(name, value);
    }
    renderCardBody(card, cardData, this.buildCardHost(cardData, file));
    if (this.plugin.settings.contentRelations) {
      renderRelatedBlock(
        card,
        cardData,
        this.plugin.createRelatedHost(
          cardData,
          {
            isOpen: (cardId) => this.openRelated.has(cardId),
            setOpen: (cardId, open) => {
              if (open) {
                this.openRelated.add(cardId);
              } else {
                this.openRelated.delete(cardId);
              }
            }
          },
          { prepared: true }
        )
      );
    }
    return card;
  }
  /**
   * 把视图能力组装成卡片回调：渲染器只认这张表，列表与浮层各给各的。
   * 没给回调 = 该动作此刻不可用，不渲染按钮——绝不画「点了没反应」的控件。
   */
  buildCardHost(cardData, file) {
    const exportRecord = this.plugin.store.getExportRecord(cardData.sourcePath);
    const exportedFile = exportRecord.notePath ? this.app.vault.getAbstractFileByPath(exportRecord.notePath) : null;
    return {
      host: "list",
      fileName: file?.name ?? cardData.sourcePath,
      app: this.app,
      component: this,
      tags: {
        // 标签编辑器开到 body 上的浮动面板里：卡片高度不变，列表不抖，重绘也删不掉它
        onStartTagEdit: (anchor, repaint) => {
          if (!file) {
            return;
          }
          const quickApply = this.quickApplyFor(file);
          openTagEditorPanel({
            anchor,
            tags: cardData.tags,
            suggestions: [...this.plugin.getRecommendedTags(cardData), ...this.plugin.getTagSuggestions()],
            // 只有用户点下拉里的 AI 行才会走到这里；默认复用缓存，force 时重新请求
            requestAi: (force) => this.plugin.suggestTagsForCard(cardData, force),
            ...quickApply ? { quickApply } : {},
            onChange: (next) => {
              cardData.tags = next;
              repaint();
              void this.persistCardTags(file, cardData, next);
            },
            // 只有标签筛选生效时，改标签才会让这张卡从当前结果里进/出，需要重建列表；
            // 其余情况 chip 行已经就地更新过，不必为一次编辑把全库列表重排一遍
            onClose: () => {
              if (this.tagFilter) {
                this.requestRender();
              }
            }
          });
        },
        onChipClick: (tag) => this.focusTag(tagKey(tag))
      },
      actions: {
        "open-export": exportedFile instanceof import_obsidian12.TFile ? () => void this.plugin.openFileInNewTab(exportedFile) : void 0,
        // 提炼成卡片：门槛统一由 canExtractAtomCard 判定（只要自己写了内容，不限类型），
        // 三端浮层共用同一函数，避免这里拦了、浮层又漏出空卡
        "atom-card": file && canExtractAtomCard(cardData) ? () => void this.plugin.createAtomCardFor(cardData) : void 0,
        "edit-note": file && cardData.note ? (anchor) => this.openNotePanel(anchor, file, cardData, cardData.content) : void 0,
        "add-note": file && !cardData.note ? (anchor) => this.openNotePanel(anchor, file, cardData, "") : void 0,
        jump: file ? () => this.jumpTo(file, cardData.startOffset, cardData.pageNumber, cardData.mode, cardData.cfiRange) : void 0,
        delete: file ? () => void this.deleteCardWithNotice(file, cardData) : void 0
      },
      onJumpRelation: (relation) => void this.jumpToRelation(relation),
      onRemoveRelation: (relation) => void this.removeRelation(file, cardData, relation),
      ...this.deferMarkdown ? { deferContent: (element, paint2) => this.deferCardContent(element, paint2) } : {}
    };
  }
  async deleteCardWithNotice(file, cardData) {
    await this.deleteCard(file, cardData);
    new import_obsidian12.Notice("\u6279\u6CE8\u5DF2\u5220\u9664");
    await this.plugin.refreshAnnotations();
  }
  async jumpToRelation(relation) {
    const target = this.app.vault.getAbstractFileByPath(relation.targetPath);
    if (!(target instanceof import_obsidian12.TFile)) {
      new import_obsidian12.Notice("\u76EE\u6807\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728\uFF0C\u53EF\u70B9 \xD7 \u89E3\u9664\u8FD9\u6761\u5173\u7CFB");
      return;
    }
    await this.jumpTo(
      target,
      relation.targetOffset ?? 0,
      relation.targetPage ?? null,
      relation.targetMode,
      relation.targetCfi
    );
  }
  /** 解除关系时两侧一起断：只删一侧会在对方卡片上留下指向自己的孤儿行 */
  async removeRelation(file, cardData, relation) {
    if (!file) {
      return;
    }
    try {
      await this.plugin.store.removeRelation(file, cardData.id, relation.targetPath, relation.targetId);
      const target = this.app.vault.getAbstractFileByPath(relation.targetPath);
      if (target instanceof import_obsidian12.TFile) {
        await this.plugin.store.removeRelation(target, relation.targetId, cardData.sourcePath, cardData.id);
      }
      this.plugin.invalidateRelations();
      new import_obsidian12.Notice("\u5DF2\u89E3\u9664\u5173\u7CFB");
      await this.plugin.refreshAnnotations();
    } catch (error) {
      console.warn("yh-inklight: \u89E3\u9664\u5173\u7CFB\u5931\u8D25", error);
      new import_obsidian12.Notice("\u89E3\u9664\u5173\u7CFB\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5199\u5165\u6743\u9650\u6216\u540C\u6B65\u72B6\u6001");
    }
  }
  /** 「沿用本文档标签」候选：只有开了 OB 标签互通且当前文档确实有标签时才给 */
  quickApplyFor(file) {
    if (!file || !this.plugin.settings.obTagBridge) {
      return void 0;
    }
    const tags = this.plugin.getFileObsidianTags(file);
    return tags.length > 0 ? { label: `\u6CBF\u7528\u672C\u6587\u6863\u6807\u7B7E\uFF08${tags.length}\uFF09`, tags } : void 0;
  }
  /** 卡片的标签 refs：高亮与其笔记共享同一份标签数组，写入时两者都要覆盖 */
  tagRefs(card) {
    const refs = [];
    if (card.highlight) {
      refs.push({ filePath: card.sourcePath, annotationId: card.highlight.id });
    }
    if (card.note) {
      refs.push({ filePath: card.sourcePath, annotationId: card.note.id });
    }
    return refs;
  }
  /** 写入标签：一张卡片可能是高亮 + 笔记，两者写同一份数组 */
  async persistCardTags(file, cardData, tags) {
    if (!file) {
      return;
    }
    const refs = this.tagRefs(cardData);
    if (refs.length === 0) {
      return;
    }
    try {
      await this.plugin.store.setTags(refs, tags);
      this.plugin.invalidateRelations();
    } catch (error) {
      console.warn("yh-inklight: \u4FDD\u5B58\u6807\u7B7E\u5931\u8D25", error);
      new import_obsidian12.Notice("\u6807\u7B7E\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5199\u5165\u6743\u9650\u6216\u540C\u6B65\u72B6\u6001");
    }
  }
  /** 把侧栏切到「只看该标签」：跨文档，并同步更新筛选下拉 */
  focusTag(key) {
    if (!key) {
      return;
    }
    this.tagFilter = key;
    this.annotationScope = "all";
    void this.render();
  }
  cardAttributes(card) {
    const attrs = { "data-id": card.id, "data-source-path": card.sourcePath };
    if (card.highlight) {
      attrs["data-highlight-id"] = card.highlight.id;
    }
    if (card.note) {
      attrs["data-note-id"] = card.note.id;
    }
    return attrs;
  }
  /**
   * 想法编辑面板。与标签同一套浮动外壳：anchor 是被点的动作按钮，
   * 面板挂在 body 上，卡片高度不变——所以「点添加想法」不会让列表跳动，
   * 整表重绘也不会把写到一半的内容删掉。
   *
   * 保存失败必须 throw：面板据此保持打开并保留用户输入，Notice 由这里给。
   */
  openNotePanel(anchor, file, cardData, initialValue) {
    openNoteEditorPanel({
      anchor,
      value: initialValue,
      onSave: async (content) => {
        try {
          await this.saveCardContent(file, cardData, content);
        } catch (error) {
          console.warn("yh-inklight: \u4FDD\u5B58\u60F3\u6CD5\u5931\u8D25", error);
          new import_obsidian12.Notice("\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5199\u5165\u6743\u9650\u6216\u540C\u6B65\u72B6\u6001");
          throw error;
        }
        await this.refreshCardInPlace(cardData);
        await this.plugin.refreshAnnotations({ lightweight: true });
      },
      onClose: () => this.requestRender()
    });
  }
  /**
   * 就地换掉列表里的那一张卡（保存想法后用）。
   *
   * 返回 false = 没法就地更新（列表还没建、卡片被当前筛选筛掉、或不在已渲染的那一段），
   * 此时**不同步 renderedKey**，让随后的 requestRender 整表重建兜底。
   *
   * 「最新/最早优先」排序下，这张卡的新排名要等下一次整表重建才生效——刻意如此：
   * 保存一下就把它挪到列表另一头、还要连带重排滚动位置，比顺序晚一步更让人意外。
   */
  /**
   * 就地换掉列表里指定的卡片（关系写入后用：关系只改卡片内部，不该重建整表把浏览位置甩掉）。
   * 任一张卡不在已渲染段或已被筛掉就整批放弃，让调用方回退到整表重建——
   * 半更新状态会让 DOM 与指纹对不上。
   */
  async refreshCardsInPlace(cardIds) {
    const ids = Array.from(new Set(cardIds));
    const list = this.containerEl.querySelector(".yh-ov-list");
    if (!list || ids.length === 0) {
      return false;
    }
    const scope = await this.loadScope();
    if (!scope) {
      return false;
    }
    const targets = [];
    for (const id of ids) {
      const next = scope.cards.find((card) => card.id === id);
      const node = Array.from(list.querySelectorAll(".yh-ov-card")).find(
        (card) => card.dataset.id === id
      );
      if (!next || !node) {
        return false;
      }
      targets.push({ node, card: next });
    }
    if (this.plugin.settings.contentRelations) {
      await this.plugin.prepareRelations(scope.documents);
    }
    for (const { node, card } of targets) {
      node.replaceWith(this.buildCardElement(card));
    }
    this.renderCountLine(this.containerEl.children[1] ?? this.containerEl, scope.cards, scope.documents.length);
    this.renderedKey = this.currentKey();
    return true;
  }
  /** 保存想法后用：只换那一张卡，不重建列表 */
  async refreshCardInPlace(previous) {
    return this.refreshCardsInPlace([previous.id]);
  }
  async saveCardContent(file, card, content) {
    if (card.note && card.mode === "pdf") {
      await this.plugin.store.updatePdfComment(file, {
        ...card.note,
        content,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      return;
    }
    if (card.note && card.mode === "md") {
      await this.plugin.store.updateComment(file, {
        ...card.note,
        content,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      return;
    }
    if (card.note && card.mode === "epub") {
      await this.plugin.store.updateEpubComment(file, {
        ...card.note,
        note: content,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      return;
    }
    if (card.highlight && card.mode === "pdf") {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const highlight = card.highlight;
      await this.plugin.store.addPdfComment(file, {
        id: crypto.randomUUID(),
        highlightId: highlight.id,
        anchor: highlight.anchor,
        content,
        color: highlight.color,
        position: { offsetX: 20, offsetY: 0 },
        collapsed: false,
        author: this.plugin.settings.defaultAuthor,
        createdAt: now,
        updatedAt: now,
        replies: [],
        resolved: false
      });
      return;
    }
    if (card.highlight && card.mode === "md") {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const highlight = card.highlight;
      await this.plugin.store.addComment(file, {
        id: crypto.randomUUID(),
        highlightId: highlight.id,
        anchor: highlight.anchor,
        content,
        color: highlight.color,
        position: { offsetX: 20, offsetY: 0 },
        collapsed: false,
        author: this.plugin.settings.defaultAuthor,
        createdAt: now,
        updatedAt: now,
        replies: [],
        resolved: false
      });
      return;
    }
    if (card.highlight && card.mode === "epub") {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const highlight = card.highlight;
      await this.plugin.store.addEpubComment(file, {
        id: crypto.randomUUID(),
        type: "epub-comment",
        color: highlight.color,
        style: highlight.style,
        anchor: highlight.anchor,
        note: content,
        createdAt: now,
        collapsed: false,
        author: this.plugin.settings.defaultAuthor,
        updatedAt: now,
        replies: [],
        resolved: false
      });
    }
  }
  async deleteCard(file, card) {
    if (card.highlight) {
      await this.plugin.store.removeAnnotation(file, card.highlight.id);
    }
    if (card.note) {
      await this.plugin.store.removeAnnotation(file, card.note.id);
    }
  }
  fileForCard(card) {
    const file = this.app.vault.getAbstractFileByPath(card.sourcePath);
    return file instanceof import_obsidian12.TFile ? file : null;
  }
  filterCards(cards) {
    const needle = this.query.toLowerCase();
    const filtered = cards.filter((card) => this.color === "all" || card.color === this.color).filter((card) => {
      if (this.type === "all") {
        return true;
      }
      if (this.type === "highlight") {
        return card.kind === "highlight";
      }
      return Boolean(card.note);
    }).filter((card) => !this.tagFilter || hasTag(card.tags, this.tagFilter)).filter(
      (card) => needle === "" ? true : `${card.sourcePath} ${card.text} ${card.content} ${card.tags.join(" ")}`.toLowerCase().includes(needle)
    );
    if (this.sort === "document") {
      return filtered.sort(
        (a3, b3) => PATH_COLLATOR.compare(a3.sourcePath, b3.sourcePath) || (a3.pageNumber ?? 0) - (b3.pageNumber ?? 0) || a3.startOffset - b3.startOffset
      );
    }
    const keyed = filtered.map((card) => ({ card, key: this.cardUpdatedAt(card) }));
    keyed.sort((a3, b3) => a3.key === b3.key ? 0 : a3.key < b3.key ? -1 : 1);
    if (this.sort === "newest") {
      keyed.reverse();
    }
    return keyed.map((item) => item.card);
  }
  cardUpdatedAt(card) {
    return card.note?.updatedAt ?? card.createdAt;
  }
  async jumpTo(file, offset, pageNumber, mode = "md", cfiRange) {
    diagLog("[inklight/ov] jump-from", {
      inst: this.ovInstanceId,
      scrollTop: this.ovScrollTop(),
      file: file.path
    });
    await this.plugin.openKeepingScope(
      () => openAnnotationTarget(
        this.app,
        { file, offset, pageNumber, mode, cfiRange },
        (target, cfi) => (
          // 必须是「打开书 + 定位」：navigateEpubToCfi 只在已打开的阅读器里定位，
          // 书没开时它只会重试到超时，用户看到的就是「点了完全没反应、也不报错」。
          this.plugin.openEpubAtCfi(target.path, cfi)
        )
      )
    );
  }
};

// src/utils/textPhrases.ts
var MIN_RELATION_TEXT_CHARS = 8;
var MAX_TEXT_CHARS = 600;
var MIN_PHRASE_LENGTH = 4;
var SEED_LENGTH = 4;
var MIN_LATIN_PHRASE_LENGTH = 8;
var FUNCTION_CHARS = new Set(
  "\u7684\u4E86\u7740\u8FC7\u662F\u5728\u548C\u4E0E\u4E5F\u90FD\u5C31\u800C\u4F46\u8FD8\u66F4\u4E0D\u5F88\u8BE5\u6B64\u8FD9\u90A3\u6709\u4EE5\u6240\u5176\u4E4B\u4E8E\u4E3A\u628A\u88AB\u8BA9\u5411\u4ECE\u5230\u5BF9\u7ED9\u6BD4\u624D\u53C8\u518D\u53EA\u4E2A\u79CD\u4E9B\u5E76\u6216\u5982\u82E5\u5219\u53CA\u5417\u5462\u5427\u554A\u5440\u54E6\u561B\u5457\u4E48\u4F60\u60A8\u6211\u4ED6\u5979\u5B83\u4EEC".split("")
);
var GENERIC_CHARS = new Set(
  "\u91CD\u8981\u5B9E\u9645\u751F\u6D3B\u5E94\u8BE5\u53EF\u80FD\u9700\u8981\u7814\u7A76\u8868\u7ED3\u679C\u95EE\u9898\u65B9\u9762\u5DE5\u4F5C\u65B9\u5F0F\u65B9\u6CD5\u611F\u89C9\u4F53\u9A8C\u4E1C\u897F\u90E8\u5206\u6761\u4EF6\u72B6\u6001\u6570\u91CF\u8FC7\u7A0B\u9636\u6BB5\u4E00\u79CD\u65F6\u95F4\u793E\u4F1A\u4EBA\u4EEC\u4E8B\u60C5\u60C5\u51B5\u5730\u65B9\u4E16\u754C\u8FDB\u884C\u51FA\u73B0\u5177\u6709\u6210\u4E3A\u4F7F\u7528\u4F5C\u7528\u5F71\u54CD\u53D8\u5316\u53D1\u5C55".split("")
);
var PHRASE_STOP = /* @__PURE__ */ new Set([
  "\u4E00\u65B9\u9762",
  "\u53E6\u4E00\u65B9\u9762",
  "\u4E00\u822C\u6765\u8BF4",
  "\u4E00\u822C\u800C\u8A00",
  "\u6362\u53E5\u8BDD\u8BF4",
  "\u6362\u8A00\u4E4B",
  "\u4E8B\u5B9E\u4E0A",
  "\u5B9E\u9645\u4E0A",
  "\u503C\u5F97\u6CE8\u610F\u7684\u662F",
  "\u9700\u8981\u6CE8\u610F\u7684\u662F",
  "\u7EFC\u4E0A\u6240\u8FF0",
  "\u603B\u800C\u8A00\u4E4B",
  "\u6240\u8C13",
  "\u4EE5\u4E0B",
  "\u5982\u4E0B",
  "\u4E0A\u8FF0",
  "\u4E0D\u8A00\u800C\u55BB",
  "\u6BCB\u5EB8\u7F6E\u7591",
  "\u4F17\u6240\u5468\u77E5"
]);
var META_WORDS = [
  "\u539F\u6587",
  "\u51FA\u5904",
  "\u51FA\u81EA",
  "\u6765\u6E90",
  "\u80CC\u666F",
  "\u4F5C\u8005",
  "\u8BFB\u8005",
  "\u5212\u7EBF",
  "\u6279\u6CE8",
  "\u5907\u6CE8",
  "\u7B14\u8BB0",
  "\u6458\u5F55",
  "\u5F15\u7528",
  "\u53C2\u89C1",
  "\u8865\u5145\u8BF4\u660E",
  "\u5C55\u5F00\u8BF4\u660E",
  "\u8FD9\u6BB5",
  "\u8FD9\u53E5",
  "\u90A3\u53E5",
  "\u672C\u53E5",
  "\u4E0B\u53E5",
  "\u4E0A\u53E5"
];
var PRONOUN_WORDS = [
  "\u81EA\u5DF1",
  "\u522B\u4EBA",
  "\u4ED6\u4EBA",
  "\u5F7C\u6B64",
  "\u4EBA\u4EEC",
  "\u5927\u5BB6",
  "\u6709\u4EBA",
  "\u54B1\u4EEC",
  "\u4EBA\u5BB6",
  "\u8C01",
  "\u4EC0\u4E48",
  "\u600E\u4E48",
  "\u600E\u6837"
];
var LATIN_STOP = /* @__PURE__ */ new Set([
  "about",
  "there",
  "their",
  "which",
  "would",
  "could",
  "should",
  "other",
  "these",
  "those",
  "what",
  "when",
  "where",
  "while",
  "because",
  "however",
  "therefore",
  "whether",
  "everything",
  "something",
  "anything",
  "nothing",
  "really",
  "always",
  "never",
  "often",
  "sometimes",
  "indeed",
  "perhaps",
  "rather",
  "certain",
  "single",
  "another",
  "through",
  "before",
  "people",
  "system",
  "market",
  "effect",
  "theory",
  "value",
  "level",
  "issue",
  "change",
  "result",
  "process",
  "become",
  "business",
  "government",
  "important",
  "different"
]);
var TERM_SUFFIXES = [
  "\u5173\u7CFB",
  "\u7406\u8BBA",
  "\u6548\u5E94",
  "\u539F\u5219",
  "\u89C4\u5F8B",
  "\u6210\u672C",
  "\u5FAA\u73AF",
  "\u56DE\u8DEF",
  "\u673A\u5236",
  "\u6A21\u578B",
  "\u7CFB\u7EDF",
  "\u7ED3\u6784",
  "\u6CD5\u5219",
  "\u5B9A\u5F8B",
  "\u9636\u7EA7",
  "\u4E3B\u4E49",
  "\u8D8B\u52BF",
  "\u6307\u6570",
  "\u58C1\u5792",
  "\u8303\u5F0F",
  "\u7B56\u7565",
  "\u4F18\u52BF",
  "\u5DEE\u5F02",
  "\u969C\u788D",
  "\u56E0\u7D20",
  "\u5FC3\u7406",
  "\u751F\u7406",
  "\u53CD\u5E94",
  "\u9700\u6C42",
  "\u4F9B\u7ED9",
  "\u5E02\u573A",
  "\u5546\u54C1",
  "\u6CE2\u52A8",
  "\u589E\u957F",
  "\u9605\u8BFB",
  "\u601D\u7EF4",
  "\u601D\u8003",
  "\u611F\u60C5",
  "\u611F\u53D7",
  "\u4E60\u60EF",
  "\u80FD\u529B",
  "\u5B66"
];
var WEAK_NUMBER_PREFIX = new Set(
  "\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341\u767E\u5343\u4E24\u6570\u6BCF\u67D0\u8BE5\u672C\u6B21\u4E2A\u70B9\u4F4D\u540D\u904D\u79CD\u4EF6\u51E0\u7B2C\u5404\u53E6\u540C\u6BCF\u53E6".split("")
);
var WEAK_NEGATION_PREFIX = new Set("\u65E0\u4E0D\u6CA1\u672A\u975E\u83AB\u52FF\u6BCB".split(""));
var TRIM_CHARS = new Set("\u4E2D\u4E0A\u4E0B\u91CC\u524D\u65F6\u540E\u5185\u4EFD\u70B9\u4E9B\u4E2A".split(""));
var CJK_PATTERN = /[\u3400-\u9fff]/;
var LATIN_PATTERN = /[a-z0-9]/;
function cleanText(text) {
  return text.replace(/```[\s\S]*?```/g, " ").replace(/!?\[\[[^\]]*\]\]/g, " ").replace(/<[^>]+>/g, " ").replace(/&(?:nbsp|amp|lt|gt|quot|#\d+|#x[0-9a-f]+);/gi, " ").replace(/[#>*_`~|]/g, " ").replace(/[\s\u00a0]+/g, " ").toLowerCase().slice(0, MAX_TEXT_CHARS).replace(/[^0-9a-z\u3400-\u9fff]+/g, " ").replace(/\s+/g, " ").trim();
}
function splitSegments(dense) {
  const segments = [];
  let latinRun = [];
  const flushLatin = () => {
    if (latinRun.length > 0) {
      segments.push(latinRun.join(" "));
      latinRun = [];
    }
  };
  for (const token of dense.split(" ")) {
    if (!token) {
      continue;
    }
    if (CJK_PATTERN.test(token)) {
      flushLatin();
      let current = "";
      const flushCjk = () => {
        if (current.length >= 2) {
          segments.push(current);
        }
        current = "";
      };
      for (const ch of token) {
        if (FUNCTION_CHARS.has(ch)) {
          flushCjk();
          continue;
        }
        current += ch;
      }
      flushCjk();
      continue;
    }
    if (/^\d+$/.test(token)) {
      flushLatin();
      continue;
    }
    latinRun.push(token);
  }
  flushLatin();
  return segments;
}
function phraseSpecificity(phrase) {
  let cjk = 0;
  let latin = 0;
  for (const ch of phrase) {
    if (CJK_PATTERN.test(ch)) {
      if (!GENERIC_CHARS.has(ch)) {
        cjk += 1;
      }
    } else if (LATIN_PATTERN.test(ch)) {
      latin += 1;
    }
  }
  return { cjk, latin };
}
function isNoisePhrase(phrase) {
  if (phrase.length < MIN_PHRASE_LENGTH) {
    return true;
  }
  if (PHRASE_STOP.has(phrase)) {
    return true;
  }
  if (META_WORDS.some((word) => phrase.includes(word))) {
    return true;
  }
  if (PRONOUN_WORDS.some((word) => phrase.includes(word))) {
    return true;
  }
  const { cjk, latin } = phraseSpecificity(phrase);
  if (cjk > 0) {
    return cjk < 2;
  }
  const words = phrase.split(" ").filter(Boolean);
  if (words.length === 1) {
    return latin < MIN_LATIN_PHRASE_LENGTH || LATIN_STOP.has(phrase);
  }
  if (latin < MIN_LATIN_PHRASE_LENGTH) {
    return true;
  }
  if (words.some((word) => word.length < 3)) {
    return true;
  }
  return LATIN_STOP.has(phrase);
}
function trimPhrase(phrase) {
  let result = phrase;
  while (result.length > MIN_PHRASE_LENGTH && TRIM_CHARS.has(result[0])) {
    result = result.slice(1);
  }
  while (result.length > MIN_PHRASE_LENGTH && TRIM_CHARS.has(result[result.length - 1])) {
    result = result.slice(0, -1);
  }
  return result;
}
function hasTermSuffix(phrase) {
  return TERM_SUFFIXES.some((suffix) => phrase.endsWith(suffix));
}
function startsWithWeakToken(phrase) {
  const first = phrase[0];
  if (!first) {
    return true;
  }
  if (WEAK_NUMBER_PREFIX.has(first)) {
    return true;
  }
  if (phrase.length === MIN_PHRASE_LENGTH && WEAK_NEGATION_PREFIX.has(first)) {
    return true;
  }
  return false;
}
function expandPhrase(left, leftOffset, right, rightOffset, maxLength) {
  let start = 0;
  while (start < maxLength && leftOffset - start - 1 >= 0 && rightOffset - start - 1 >= 0 && left[leftOffset - start - 1] === right[rightOffset - start - 1]) {
    start += 1;
  }
  let end = SEED_LENGTH;
  while (end < maxLength && leftOffset + end < left.length && rightOffset + end < right.length && left[leftOffset + end] === right[rightOffset + end]) {
    end += 1;
  }
  return left.slice(leftOffset - start, leftOffset + end);
}
function isRelationEligible(text, isCode) {
  return !isCode && text.trim().length >= MIN_RELATION_TEXT_CHARS;
}

// src/utils/textTerms.ts
var MIN_RELATION_TEXT_CHARS2 = 8;
var MAX_TEXT_CHARS2 = 600;
var MAX_RAW_TERMS = 400;
var MAX_TERMS = 24;
var STOP_GRAMS = /* @__PURE__ */ new Set([
  "\u6211\u4EEC",
  "\u4F60\u4EEC",
  "\u4ED6\u4EEC",
  "\u8FD9\u4E2A",
  "\u90A3\u4E2A",
  "\u8FD9\u4E9B",
  "\u90A3\u4E9B",
  "\u4EC0\u4E48",
  "\u600E\u4E48",
  "\u4E3A\u4E86",
  "\u56E0\u4E3A",
  "\u6240\u4EE5",
  "\u4F46\u662F",
  "\u5982\u679C",
  "\u53EF\u4EE5",
  "\u4E00\u4E2A",
  "\u6CA1\u6709",
  "\u5C31\u662F",
  "\u4E0D\u662F",
  "\u65F6\u5019",
  "\u8FD9\u6837",
  "\u90A3\u6837",
  "\u4EE5\u53CA",
  "\u5E76\u4E14",
  "\u800C\u4E14",
  "\u8FD8\u6709",
  "\u81EA\u5DF1",
  "\u5DF2\u7ECF",
  "\u53EF\u80FD",
  "\u5E94\u8BE5",
  "\u9700\u8981",
  "\u901A\u8FC7",
  "\u5173\u4E8E",
  "\u5BF9\u4E8E",
  "\u5176\u4E2D",
  "\u4E4B\u540E",
  "\u4E4B\u524D",
  "\u4E00\u4E9B",
  "\u4E00\u79CD",
  "\u4E00\u76F4",
  "\u975E\u5E38",
  "\u66F4\u52A0",
  "\u4E3B\u8981",
  "\u65B9\u9762",
  "\u95EE\u9898",
  "\u7684\u4E86",
  "\u662F\u5728",
  "\u662F\u4E2A",
  "\u8FD9\u4E2A",
  "\u8FD9\u79CD",
  "\u4E5F\u5C31\u662F\u8BF4",
  "\u4E8B\u5B9E\u4E0A",
  "\u5B9E\u9645\u4E0A",
  "\u4E00\u822C\u6765\u8BF4",
  "\u6362\u53E5\u8BDD\u8BF4"
]);
var CJK_RUN = /[\u3400-\u9fff]+/g;
var ASCII_WORD = /[a-z0-9][a-z0-9_-]*/g;
function normalize2(text) {
  return text.replace(/```[\s\S]*?```/g, " ").replace(/!?\[\[[^\]]*\]\]/g, " ").replace(/<[^>]+>/g, " ").replace(/&(?:nbsp|amp|lt|gt|quot|#\d+|#x[0-9a-f]+);/gi, " ").replace(/[#>*_`~|]/g, " ").replace(/[\s\u00a0]+/g, " ").toLowerCase().slice(0, MAX_TEXT_CHARS2);
}
function extractTerms(text) {
  const clean = normalize2(text);
  if (clean.trim().length < MIN_RELATION_TEXT_CHARS2) {
    return [];
  }
  const terms = /* @__PURE__ */ new Set();
  const add = (term) => {
    if (term.length >= 2) {
      terms.add(term);
    }
  };
  for (const word of clean.match(ASCII_WORD) ?? []) {
    if (!/^\d+$/.test(word)) {
      add(word);
    }
  }
  for (const run of clean.match(CJK_RUN) ?? []) {
    for (let i3 = 0; i3 + 1 < run.length; i3 += 1) {
      const gram2 = run.slice(i3, i3 + 2);
      if (STOP_GRAMS.has(gram2)) {
        continue;
      }
      add(gram2);
      if (i3 + 2 < run.length) {
        const gram3 = run.slice(i3, i3 + 3);
        if (!STOP_GRAMS.has(gram3) && !STOP_GRAMS.has(gram3.slice(1))) {
          add(gram3);
        }
      }
    }
  }
  return Array.from(terms).sort().slice(0, MAX_RAW_TERMS);
}
function rankTerms(terms, df, limit = MAX_TERMS) {
  const priority = (term) => {
    const count = df.get(term) ?? 0;
    return count >= 2 ? count : 1e3 + count;
  };
  return Array.from(new Set(terms)).sort((left, right) => priority(left) - priority(right) || right.length - left.length || left.localeCompare(right)).slice(0, limit);
}

// src/views/relationModel.ts
var RELATED_LIMIT = 5;
var RECOMMEND_LIMIT = 3;
var COLD_START_MIN_TAGS = 3;
var COLD_START_MIN_CARDS = 10;
var CACHE_TTL_MS = 3e4;
var MAX_ENTRIES = 4e3;
var MAX_PHRASE_DOCUMENTS = 3;
var CROSS_MIN_PHRASE_LENGTH = 5;
var RARE_CHAR_DOCUMENTS = 5;
var MAX_SEED_POSTINGS = 60;
var SAME_DOCUMENT_ORDER_FACTOR = 0.9;
var MAX_EXTENSION = 40;
var YIELD_EVERY_PAIRS = 800;
var YIELD_EVERY_PHRASES = 300;
function yieldToMain() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}
function cardKey(card) {
  return `${card.sourcePath}#${card.id}`;
}
var CJK_PATTERN2 = /[\u3400-\u9fff]/;
function isAdjacent(self, selfOrder, entry) {
  const other = entry.card;
  if (self.sourcePath !== other.sourcePath) {
    return false;
  }
  if (self.mode === "md" && other.mode === "md") {
    return Math.abs(self.startOffset - other.startOffset) < 150;
  }
  if (self.mode === "pdf" && other.mode === "pdf" && self.pageNumber !== null && other.pageNumber !== null) {
    return self.pageNumber === other.pageNumber;
  }
  if (self.mode === "epub" && other.mode === "epub") {
    if (self.chapter && other.chapter && self.chapter !== other.chapter) {
      return false;
    }
    return selfOrder >= 0 && Math.abs(selfOrder - entry.order) <= 1;
  }
  return false;
}
function buildEntry(card, order) {
  const textOk = isRelationEligible(card.text, card.isCode);
  const contentOk = card.content.trim().length >= MIN_RELATION_TEXT_CHARS;
  if (!textOk && !contentOk) {
    return null;
  }
  const segments = [
    ...textOk ? splitSegments(cleanText(card.text)) : [],
    ...splitSegments(cleanText(card.content))
  ];
  if (segments.length === 0) {
    return null;
  }
  return { card, key: cardKey(card), segments, seeds: buildSeedIndex(segments), order };
}
function buildSeedIndex(segments) {
  const seeds = /* @__PURE__ */ new Map();
  segments.forEach((segment, segmentIndex) => {
    for (let i3 = 0; i3 + SEED_LENGTH <= segment.length; i3 += 1) {
      const seed = segment.slice(i3, i3 + SEED_LENGTH);
      const list = seeds.get(seed);
      if (list) {
        list.push(segmentIndex, i3);
      } else {
        seeds.set(seed, [segmentIndex, i3]);
      }
    }
  });
  return seeds;
}
function selectDistinctPhrases(phrases) {
  const sorted = [...new Set(phrases)].sort((left, right) => right.length - left.length || left.localeCompare(right));
  const selected = [];
  for (const phrase of sorted) {
    if (selected.some((kept) => kept.includes(phrase))) {
      continue;
    }
    selected.push(phrase);
  }
  return selected;
}
var RelationModel = class {
  constructor(store) {
    this.store = store;
    this.entries = [];
    /** 卡片键 → 该卡的相关命中，快照时一次性算好 */
    this.related = /* @__PURE__ */ new Map();
    /** 汉字 → 出现在哪些源文档里，用于跨文档短语的罕见字判定 */
    this.charDocuments = /* @__PURE__ */ new Map();
    /** 标签比较键 → 该标签下所有卡片的词频，用于按内容推荐（懒建） */
    this.tagTerms = null;
    /** 标签推荐用的全库词频（与 tagTerms 同步懒建） */
    this.tagFrequency = /* @__PURE__ */ new Map();
    this.version = -1;
    /** 构建完成时间；必须取「算完」而不是「开始算」，否则慢构建一完成就被判过期 */
    this.builtAt = 0;
    /** 同一时刻只允许一次构建：全库渲染时每张卡都会调 prepare，重复构建会成倍放大开销 */
    this.building = null;
    /** 失效代次：构建期间被 invalidate 的结果直接丢弃，避免旧快照写回 */
    this.generation = 0;
  }
  invalidate() {
    this.generation += 1;
    this.version = -1;
    this.tagTerms = null;
  }
  /** 快照是否与当前 store 同版本：同一轮列表渲染内可安全同步读取，不受 TTL 限制 */
  isCurrent() {
    return this.version === this.store.version && this.builtAt > 0;
  }
  /** 快照是否可直接复用：同版本、已构建且未过期 */
  isReady() {
    return this.isCurrent() && Date.now() - this.builtAt < CACHE_TTL_MS;
  }
  /**
   * 全库卡片（手动添加相关的候选来源）。
   * TTL 只约束「算法命中是否要重算」，不约束卡片列表本身：同版本构建出来的卡就是全库事实，
   * 过了 30 秒依然可用来挑候选。否则冷启动点早了/挂机点晚了都会得到空选择器。
   * invalidate 会把 version 置 -1，此时仍返回空，不会给出过期数据。
   */
  allCards() {
    return this.isCurrent() ? this.entries.map((entry) => entry.card) : [];
  }
  /**
   * 按关系快照里的 路径 + 批注 id 找回目标卡；目标已删时返回 null（关系区仍可显示快照）。
   * 同样不受 TTL 限制——手动关系存的是长期锚点，不能因为看总览超过 30 秒就变得不可跳转。
   */
  findCard(targetPath, targetId) {
    if (!this.isCurrent()) {
      return null;
    }
    return this.entries.find((entry) => entry.card.sourcePath === targetPath && entry.card.id === targetId)?.card ?? null;
  }
  /**
   * 构建（或复用）快照。documents 是全库时直接复用，当前文件模式则补拉全库——
   * getIndexedDocuments 走 store 的文档缓存，冷启动后只付一次读盘代价。
   * 四步：切词段 → 4 字种子倒排找候选对 → 逐对扩展出最长公共短语 → 按跨文档稀有度筛选。
   * 并发调用共享同一次构建；构建期间被失效则丢弃结果并重试一次。
   */
  async prepare(documents) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (this.isReady()) {
        return;
      }
      let pending = this.building;
      if (!pending) {
        pending = this.build(documents, this.generation);
        this.building = pending;
        try {
          await pending;
        } finally {
          if (this.building === pending) {
            this.building = null;
          }
        }
      } else {
        await pending;
      }
      if (this.isReady()) {
        return;
      }
    }
  }
  /** 真正构建快照；只有代次未变时才发布结果 */
  async build(documents, generation) {
    const all = documents.length > 1 ? documents : await this.store.getIndexedDocuments();
    const storeVersion = this.store.version;
    const entries = [];
    for (const document2 of all) {
      for (const card of buildCards(document2)) {
        const entry = buildEntry(card, entries.length);
        if (!entry) {
          continue;
        }
        entries.push(entry);
        if (entries.length >= MAX_ENTRIES) {
          break;
        }
      }
      if (entries.length >= MAX_ENTRIES) {
        break;
      }
    }
    if (generation !== this.generation) {
      return;
    }
    const related = await this.buildRelations(entries, generation);
    if (generation !== this.generation || this.store.version !== storeVersion) {
      return;
    }
    this.entries = entries;
    this.charDocuments = this.buildCharDocuments(entries);
    this.related = related;
    this.tagTerms = null;
    this.version = storeVersion;
    this.builtAt = Date.now();
  }
  /** 汉字 → 源文档集合：同一本书里的几十张卡不会把本稀有的字刷成常见字 */
  buildCharDocuments(entries) {
    const map = /* @__PURE__ */ new Map();
    for (const entry of entries) {
      const seen = /* @__PURE__ */ new Set();
      for (const segment of entry.segments) {
        for (const ch of segment) {
          if (CJK_PATTERN2.test(ch)) {
            seen.add(ch);
          }
        }
      }
      for (const ch of seen) {
        let sources = map.get(ch);
        if (!sources) {
          sources = /* @__PURE__ */ new Set();
          map.set(ch, sources);
        }
        sources.add(entry.card.sourcePath);
      }
    }
    return map;
  }
  /** 短语里是否含有罕见字（出现在不超过 RARE_CHAR_DOCUMENTS 个源文档里） */
  hasRareCharacter(phrase) {
    for (const ch of phrase) {
      if (!CJK_PATTERN2.test(ch)) {
        continue;
      }
      const documents = this.charDocuments.get(ch)?.size ?? 0;
      if (documents <= RARE_CHAR_DOCUMENTS) {
        return true;
      }
    }
    return false;
  }
  /**
   * 找出共享「跨书罕见具体短语」的卡片对。
   * 先用 4 字种子倒排筛出候选对（避免全库两两比对），再逐对把种子扩展成最长公共短语，
   * 最后按短语出现的源文档数过滤：出现在很多书里的说法（『一般来说』『一般情况下』）
   * 不构成共同话题，直接丢弃。
   */
  async buildRelations(entries, generation) {
    const related = /* @__PURE__ */ new Map();
    if (entries.length < 2) {
      return related;
    }
    const postings = /* @__PURE__ */ new Map();
    entries.forEach((entry, cardIndex) => {
      for (const seed of entry.seeds.keys()) {
        const list = postings.get(seed);
        if (list) {
          list.push(cardIndex);
        } else {
          postings.set(seed, [cardIndex]);
        }
      }
    });
    const pairs = /* @__PURE__ */ new Map();
    for (const list of postings.values()) {
      const cardIndexes = Array.from(new Set(list));
      if (cardIndexes.length < 2 || cardIndexes.length > MAX_SEED_POSTINGS) {
        continue;
      }
      for (let i3 = 0; i3 < cardIndexes.length; i3 += 1) {
        for (let j2 = i3 + 1; j2 < cardIndexes.length; j2 += 1) {
          const low = Math.min(cardIndexes[i3], cardIndexes[j2]);
          const high = Math.max(cardIndexes[i3], cardIndexes[j2]);
          pairs.set(`${low}:${high}`, [low, high]);
        }
      }
    }
    const pairPhrases = /* @__PURE__ */ new Map();
    const allPhrases = /* @__PURE__ */ new Set();
    let processedPairs = 0;
    for (const [pair, [low, high]] of pairs) {
      if (generation !== this.generation) {
        return related;
      }
      processedPairs += 1;
      if (processedPairs % YIELD_EVERY_PAIRS === 0) {
        await yieldToMain();
      }
      const shared = selectDistinctPhrases(this.expandCommonPhrases(entries[low], entries[high]));
      if (shared.length === 0) {
        continue;
      }
      pairPhrases.set(pair, shared);
      for (const phrase of shared) {
        allPhrases.add(phrase);
      }
    }
    const phraseDocuments = /* @__PURE__ */ new Map();
    let processedPhrases = 0;
    for (const phrase of allPhrases) {
      if (generation !== this.generation) {
        return related;
      }
      const candidates = /* @__PURE__ */ new Set();
      for (let i3 = 0; i3 + SEED_LENGTH <= phrase.length; i3 += 1) {
        for (const item of postings.get(phrase.slice(i3, i3 + SEED_LENGTH)) ?? []) {
          candidates.add(item);
        }
      }
      const sources = /* @__PURE__ */ new Set();
      for (const index of candidates) {
        if (entries[index].segments.some((segment) => segment.includes(phrase))) {
          sources.add(entries[index].card.sourcePath);
        }
      }
      phraseDocuments.set(phrase, sources);
      processedPhrases += 1;
      if (processedPhrases % YIELD_EVERY_PHRASES === 0) {
        await yieldToMain();
      }
    }
    for (const [pair, phrases] of pairPhrases) {
      const [low, high] = pairs.get(pair) ?? [0, 0];
      const cross = entries[low].card.sourcePath !== entries[high].card.sourcePath;
      const usable = phrases.filter((phrase) => {
        const documents = phraseDocuments.get(phrase)?.size ?? 0;
        if (documents > MAX_PHRASE_DOCUMENTS) {
          return false;
        }
        if (!cross) {
          return true;
        }
        return this.isCrossPhraseUsable(phrase);
      });
      if (usable.length === 0) {
        continue;
      }
      const score = usable.reduce((sum, phrase) => {
        const documents = phraseDocuments.get(phrase)?.size ?? 1;
        return sum + phrase.length * (MAX_PHRASE_DOCUMENTS + 1 - documents);
      }, 0);
      const reasons = usable.slice(0, 2);
      pushHit(related, entries[low], entries[high], score, reasons);
      pushHit(related, entries[high], entries[low], score, reasons);
    }
    for (const hits of related.values()) {
      hits.sort((left, right) => right.score - left.score);
    }
    return related;
  }
  /**
   * 跨文档短语是否可用：跨书撞词的概率高得多，光靠长度和稀有度不够，
   * 还得看短语本身是不是术语。
   * 5 字以上直接放行；4 字短语必须带术语特征（罕见字 / 术语后缀），
   * 并且不能是「一篇文章」「无忧无虑」这类数量词或否定词开头的通用说法。
   */
  isCrossPhraseUsable(phrase) {
    if (phrase.length >= CROSS_MIN_PHRASE_LENGTH) {
      return true;
    }
    if (startsWithWeakToken(phrase)) {
      return false;
    }
    return this.hasRareCharacter(phrase) || hasTermSuffix(phrase);
  }
  /** 两张卡的公共短语：在共同种子上向两侧扩展，取最长的那些 */
  expandCommonPhrases(left, right) {
    const found = /* @__PURE__ */ new Set();
    const seeds = right.seeds;
    for (const segment of left.segments) {
      if (segment.length < MIN_PHRASE_LENGTH) {
        continue;
      }
      for (let i3 = 0; i3 + SEED_LENGTH <= segment.length; i3 += 1) {
        const positions = seeds.get(segment.slice(i3, i3 + SEED_LENGTH));
        if (!positions) {
          continue;
        }
        for (let p3 = 0; p3 < positions.length; p3 += 2) {
          const other = right.segments[positions[p3]];
          const expanded = expandPhrase(segment, i3, other, positions[p3 + 1], MAX_EXTENSION);
          const phrase = trimPhrase(expanded);
          if (phrase.length >= MIN_PHRASE_LENGTH && !isNoisePhrase(phrase)) {
            found.add(phrase);
          }
        }
      }
    }
    return Array.from(found);
  }
  /**
   * 与当前卡片字面相关的其他批注，按共享短语的区分度排序，带命中理由。
   * 只有「跨书罕见的具体短语」才算相关：出现在很多书里的说法会被稀有度过滤掉，
   * 避免推荐出一堆不相干的划线。
   */
  getRelated(card, limit = RELATED_LIMIT) {
    const hits = this.related.get(cardKey(card));
    if (!hits || hits.length === 0) {
      return [];
    }
    return hits.slice(0, limit);
  }
  /**
   * 按当前划线内容推荐历史标签。只从用户已经用过的标签里挑，
   * 不发明新词；冷启动或命中词不足 2 个时静默返回空。
   * 词频索引按需构建：只有打开标签编辑态才会用到，不拖慢常规渲染。
   */
  getRecommendedTags(card, limit = RECOMMEND_LIMIT) {
    const tagTerms = this.ensureTagIndex();
    if (tagTerms.size < COLD_START_MIN_TAGS || this.entries.length < COLD_START_MIN_CARDS) {
      return [];
    }
    const terms = rankTerms(extractTerms(`${card.text} ${card.content}`), this.tagFrequency);
    if (terms.length === 0) {
      return [];
    }
    const existing = new Set(card.tags.map((tag) => tagKey(tag)));
    const ranked = [];
    for (const [key, counts] of tagTerms) {
      if (existing.has(key)) {
        continue;
      }
      let hits = 0;
      for (const term of terms) {
        if ((counts.get(term) ?? 0) > 0) {
          hits += 1;
        }
      }
      if (hits < 2) {
        continue;
      }
      ranked.push({ key, score: hits / terms.length });
    }
    return ranked.sort((left, right) => right.score - left.score || left.key.localeCompare(right.key)).slice(0, limit).map((item) => this.store.getTagDisplayName(item.key));
  }
  /** 标签推荐用的词频索引：标签 → 该标签下卡片出现的词条及次数 */
  ensureTagIndex() {
    if (this.tagTerms) {
      return this.tagTerms;
    }
    const frequency = /* @__PURE__ */ new Map();
    const cardTerms = [];
    for (const entry of this.entries) {
      const terms = extractTerms(`${entry.card.text} ${entry.card.content}`);
      cardTerms.push(terms);
      for (const term of terms) {
        frequency.set(term, (frequency.get(term) ?? 0) + 1);
      }
    }
    const tagTerms = /* @__PURE__ */ new Map();
    this.entries.forEach((entry, index) => {
      const terms = rankTerms(cardTerms[index], frequency);
      for (const tag of entry.card.tags) {
        const key = tagKey(tag);
        if (!key) {
          continue;
        }
        let counts = tagTerms.get(key);
        if (!counts) {
          counts = /* @__PURE__ */ new Map();
          tagTerms.set(key, counts);
        }
        for (const term of terms) {
          counts.set(term, (counts.get(term) ?? 0) + 1);
        }
      }
    });
    this.tagFrequency = frequency;
    this.tagTerms = tagTerms;
    return tagTerms;
  }
};
function pushHit(related, owner, target, score, reasons) {
  if (isAdjacent(owner.card, owner.order, target)) {
    return;
  }
  const adjusted = owner.card.sourcePath === target.card.sourcePath ? score * SAME_DOCUMENT_ORDER_FACTOR : score;
  let list = related.get(owner.key);
  if (!list) {
    list = [];
    related.set(owner.key, list);
  }
  list.push({ card: target.card, score: adjusted, reasons });
}

// src/views/stickyNoteLane.ts
var import_obsidian14 = require("obsidian");

// src/utils/positioning.ts
var GAP2 = 10;
function layoutStickyNotes(items) {
  const sorted = [...items].sort((a3, b3) => a3.anchorTop - b3.anchorTop);
  const output = [];
  let cursor = 0;
  for (const item of sorted) {
    const preferred = Math.max(0, item.anchorTop + item.offsetY);
    const top = Math.max(preferred, cursor);
    output.push({ id: item.id, top });
    cursor = top + item.height + GAP2;
  }
  return output;
}

// src/views/stickyNoteView.ts
var import_obsidian13 = require("obsidian");

// src/utils/format.ts
function formatTime2(value) {
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// src/views/stickyNoteView.ts
function renderStickyNoteCard(container, options) {
  container.empty();
  const card = container.createDiv({
    cls: `yh-card yh-card--${options.comment.color} yh-sticky-card`,
    attr: {
      "data-yh-color": options.comment.color,
      "data-yh-id": options.comment.id,
      "data-yh-card-id": options.comment.id
    }
  });
  const header = card.createDiv({ cls: "yh-card-head" });
  header.createSpan({
    cls: `yh-card-color-label yh-label--${options.comment.color}`,
    text: COLOR_LABELS[options.comment.color]
  });
  header.createSpan({ cls: "yh-card-page", text: "md" });
  header.createSpan({ cls: "yh-card-time", text: formatTime2(options.comment.updatedAt) });
  header.createSpan({ cls: "yh-card-author", text: options.comment.author });
  const tools = header.createDiv({ cls: "yh-card-tools" });
  const edit = tools.createEl("button", {
    cls: "yh-icon-btn",
    attr: { type: "button", title: "\u7F16\u8F91\u7B14\u8BB0" }
  });
  (0, import_obsidian13.setIcon)(edit, "pencil");
  const collapse2 = tools.createEl("button", {
    cls: "yh-icon-btn",
    attr: { type: "button", title: options.comment.collapsed ? "\u5C55\u5F00" : "\u6298\u53E0" }
  });
  (0, import_obsidian13.setIcon)(collapse2, options.comment.collapsed ? "chevron-down" : "chevron-up");
  collapse2.addEventListener("click", () => options.onToggle(options.comment));
  const remove = tools.createEl("button", {
    cls: "yh-icon-btn",
    attr: { type: "button", title: "\u5220\u9664\u7B14\u8BB0" }
  });
  (0, import_obsidian13.setIcon)(remove, "trash-2");
  remove.addEventListener("click", () => options.onDelete(options.comment));
  if (options.comment.collapsed) {
    const body2 = card.createDiv({ cls: "yh-card-body" });
    body2.createDiv({ cls: "yh-card-quote", text: options.comment.anchor.selectedText });
    return card;
  }
  const body = card.createDiv({ cls: "yh-card-body" });
  body.createDiv({ cls: "yh-card-quote", text: options.comment.anchor.selectedText });
  const content = body.createDiv({ cls: "yh-card-content" });
  renderDisplayMode(content, options);
  edit.addEventListener("click", () => renderEditMode(content, options));
  const foot = card.createDiv({ cls: "yh-card-foot" });
  foot.createEl("button", { cls: "yh-card-more", text: "\xB7\xB7\xB7", attr: { type: "button", title: "\u66F4\u591A" } });
  return card;
}
function renderDisplayMode(container, options) {
  container.empty();
  import_obsidian13.MarkdownRenderer.render(options.app, options.comment.content, container, options.sourcePath, options.component);
}
function renderEditMode(container, options) {
  container.empty();
  const title = container.createEl("input", {
    cls: "yh-sticky-title-editor",
    attr: { type: "text", placeholder: "\u6807\u9898" }
  });
  title.value = options.comment.title ?? "";
  const editor = container.createEl("textarea", {
    cls: "yh-sticky-editor",
    attr: { rows: "5", placeholder: "\u5199\u4E0B Markdown \u7B14\u8BB0..." }
  });
  editor.value = options.comment.content;
  editor.focus();
  editor.setSelectionRange(editor.value.length, editor.value.length);
  const actions = container.createDiv({ cls: "yh-sticky-edit-actions" });
  const save = actions.createEl("button", { text: "\u4FDD\u5B58", cls: "mod-cta", attr: { type: "button" } });
  const cancel = actions.createEl("button", { text: "\u53D6\u6D88", attr: { type: "button" } });
  const saveContent = () => {
    options.onUpdate(options.comment, editor.value, title.value.trim());
    renderDisplayMode(container, {
      ...options,
      comment: {
        ...options.comment,
        title: title.value.trim(),
        content: editor.value
      }
    });
  };
  save.addEventListener("click", saveContent);
  cancel.addEventListener("click", () => renderDisplayMode(container, options));
  editor.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      saveContent();
    }
  });
}

// src/views/stickyNoteLane.ts
var StickyNoteLane = class {
  constructor(options) {
    this.options = options;
    this.container = null;
    this.lane = null;
    this.observer = null;
  }
  register() {
    this.options.component.registerEvent(
      this.options.app.workspace.on("active-leaf-change", () => this.render())
    );
    this.options.component.registerEvent(
      this.options.app.workspace.on("layout-change", () => this.render())
    );
    this.observer = new ResizeObserver(() => this.render());
    this.options.component.register(() => this.destroy());
  }
  async render() {
    const view = this.options.app.workspace.getActiveViewOfType(import_obsidian14.MarkdownView);
    if (!view || !view.file || view.file.extension !== "md") {
      this.hide();
      return;
    }
    const settings = this.options.getSettings();
    if (!settings.stickyNotesVisible) {
      this.hide();
      return;
    }
    const document2 = this.options.getCachedDocument(view.file.path);
    if (!document2 || document2.comments.length === 0) {
      this.hide();
      return;
    }
    const visibleComments = document2.comments.filter((comment) => !comment.orphaned);
    if (visibleComments.length === 0) {
      this.hide();
      return;
    }
    const editorWidth = view.containerEl.offsetWidth;
    if (editorWidth < settings.stickyCollapseWidth) {
      this.hide();
      return;
    }
    this.ensureContainer(view);
    this.renderLane(view, visibleComments, settings);
  }
  ensureContainer(view) {
    if (this.container && this.container.parentElement === view.containerEl) {
      return;
    }
    this.container?.remove();
    this.container = view.containerEl.createDiv({ cls: "yh-sticky-lane-container" });
    this.lane = this.container.createDiv({ cls: "yh-sticky-lane" });
    if (this.observer) {
      this.observer.observe(view.containerEl);
    }
  }
  renderLane(view, comments, settings) {
    if (!this.lane) {
      return;
    }
    this.lane.empty();
    this.lane.toggleClass("yh-sticky-lane--left", settings.stickySide === "left");
    const layoutInputs = [];
    const commentElements = /* @__PURE__ */ new Map();
    for (const comment of comments) {
      const anchorTop = this.getAnchorTop(view, comment);
      if (anchorTop === null) {
        continue;
      }
      const tempCard = this.lane.createDiv({ cls: "yh-card yh-card--temp" });
      tempCard.style.visibility = "hidden";
      tempCard.style.position = "absolute";
      renderStickyNoteCard(tempCard, {
        app: this.options.app,
        component: this.options.component,
        sourcePath: view.file.path,
        comment,
        onToggle: (c2) => this.handleToggle(view.file, c2),
        onUpdate: (c2, content, title) => this.handleUpdate(view.file, c2, content, title),
        onDelete: (c2) => this.handleDelete(view.file, c2)
      });
      const height = tempCard.offsetHeight;
      tempCard.remove();
      layoutInputs.push({
        id: comment.id,
        anchorTop,
        height,
        offsetY: comment.position?.offsetY ?? 0
      });
    }
    const layoutOutputs = layoutStickyNotes(layoutInputs);
    for (const output of layoutOutputs) {
      const comment = comments.find((c2) => c2.id === output.id);
      if (!comment) {
        continue;
      }
      const card = this.lane.createDiv({
        cls: `yh-card yh-card--${comment.color} yh-sticky-card`,
        attr: {
          "data-yh-color": comment.color,
          "data-yh-id": comment.id,
          "data-yh-card-id": comment.id
        }
      });
      card.style.position = "absolute";
      card.style.top = `${output.top}px`;
      renderStickyNoteCard(card, {
        app: this.options.app,
        component: this.options.component,
        sourcePath: view.file.path,
        comment,
        onToggle: (c2) => this.handleToggle(view.file, c2),
        onUpdate: (c2, content, title) => this.handleUpdate(view.file, c2, content, title),
        onDelete: (c2) => this.handleDelete(view.file, c2)
      });
      if (settings.showLeaderLines && settings.stickySide === "right") {
        const line = this.lane.createDiv({ cls: "yh-leader-line" });
        line.style.position = "absolute";
        line.style.left = "0";
        line.style.top = `${output.top + 20}px`;
        line.style.width = "20px";
        line.style.height = "1px";
        line.style.background = `var(--yh-${comment.color})`;
      }
    }
  }
  getAnchorTop(view, comment) {
    const mark = view.containerEl.querySelector(`.yh-highlight[data-yh-id="${comment.id}"]`);
    if (mark) {
      const rect = mark.getBoundingClientRect();
      const containerRect = view.containerEl.getBoundingClientRect();
      return rect.top - containerRect.top + view.containerEl.scrollTop;
    }
    try {
      const pos = view.editor.offsetToPos(comment.anchor.startOffset);
      const lineHeight = 20;
      return pos.line * lineHeight;
    } catch {
      return null;
    }
  }
  hide() {
    this.container?.remove();
    this.container = null;
    this.lane = null;
  }
  async handleToggle(file, comment) {
    await this.options.onToggleCollapse(file, { ...comment, collapsed: !comment.collapsed });
    await this.render();
  }
  async handleUpdate(file, comment, content, title) {
    await this.options.onUpdateComment(file, comment, content, title);
    await this.render();
  }
  async handleDelete(file, comment) {
    await this.options.onDeleteAnnotation(file, comment.id);
    await this.render();
  }
  destroy() {
    this.observer?.disconnect();
    this.container?.remove();
    this.container = null;
    this.lane = null;
  }
};

// src/epub/EpubReaderView.ts
var import_obsidian18 = require("obsidian");

// src/epub/EpubChapterResolver.ts
function resolveChapterLabel(entries, spineIndex) {
  if (!Number.isFinite(spineIndex) || entries.length === 0) {
    return "";
  }
  let best = "";
  for (const entry of entries) {
    if (entry.spineIndex <= spineIndex) {
      best = entry.label;
    } else {
      break;
    }
  }
  return best;
}
function normalizeCfi(cfi) {
  if (!cfi) {
    return "";
  }
  if (typeof cfi === "string") {
    return cfi;
  }
  if (typeof cfi === "object" && cfi !== null) {
    const obj = cfi;
    if (typeof obj.str === "string" && obj.str.startsWith("epubcfi(")) {
      return obj.str;
    }
    if (typeof obj.toString === "function") {
      const s3 = obj.toString();
      if (s3.startsWith("epubcfi(")) {
        return s3;
      }
    }
  }
  return "";
}
function normalizePercent(percent) {
  if (!Number.isFinite(percent) || percent < 0) {
    return 0;
  }
  if (percent > 1) {
    if (percent <= 2) return 1;
    return Math.min(percent / 100, 1);
  }
  return percent;
}

// src/epub/EpubStylesheetInliner.ts
var UNSAFE_TAGS = /* @__PURE__ */ new Set(["script", "iframe", "object", "embed"]);
var URL_ATTRS = /* @__PURE__ */ new Set(["src", "href", "xlink:href", "formaction", "action"]);
function isBlockedStylesheetHref(href) {
  return href.startsWith("blob:") || href.startsWith("data:");
}
function isUnsafeUrl(value) {
  const normalized = value.trim().replace(/[ -\s]+/g, "").toLowerCase();
  return normalized.startsWith("javascript:") || normalized.startsWith("vbscript:") || normalized.startsWith("data:text/html") || normalized.startsWith("data:application/xhtml+xml") || normalized.startsWith("data:image/svg+xml");
}
function elementLocalName(el) {
  return (el.localName || el.tagName.split(":").pop() || "").toLowerCase();
}
function attrLocalName(attrName) {
  return attrName.toLowerCase();
}
function stripUnsafeAttributes(el) {
  const attributes = Array.from(el.attributes);
  for (const attr of attributes) {
    const name = attrLocalName(attr.name);
    const localName = name.includes(":") ? name.split(":").pop() ?? name : name;
    if (localName.startsWith("on") || localName === "srcdoc") {
      el.removeAttribute(attr.name);
      continue;
    }
    if ((URL_ATTRS.has(name) || URL_ATTRS.has(localName)) && isUnsafeUrl(attr.value)) {
      el.removeAttribute(attr.name);
      continue;
    }
    if (localName === "style" && /(javascript:|vbscript:|expression\s*\()/i.test(attr.value)) {
      el.removeAttribute(attr.name);
    }
  }
}
function stripScriptsFromDocument(doc) {
  const allElements = Array.from(doc.getElementsByTagName("*"));
  for (let index = allElements.length - 1; index >= 0; index -= 1) {
    const el = allElements[index];
    if (UNSAFE_TAGS.has(elementLocalName(el))) {
      el.parentNode?.removeChild(el);
      continue;
    }
    stripUnsafeAttributes(el);
  }
}
async function inlineBlockedStylesheets(contents) {
  if (!contents?.document) {
    return;
  }
  const doc = contents.document;
  stripScriptsFromDocument(doc);
  const links = Array.from(doc.querySelectorAll('link[rel="stylesheet"]'));
  for (const node of links) {
    const link = node;
    const href = link.getAttribute("href");
    if (!href || !isBlockedStylesheetHref(href)) {
      continue;
    }
    try {
      const css = await readStylesheetHref(href);
      if (!css) {
        link.remove();
        continue;
      }
      const style2 = doc.createElement("style");
      style2.setAttribute("data-yh-inlined", "1");
      style2.textContent = css;
      link.parentNode?.insertBefore(style2, link);
      link.remove();
    } catch (error) {
      console.warn("yh-inklight: stylesheet inline failed in content hook", href, error);
      link.remove();
    }
  }
}
function readStylesheetHref(href) {
  if (href.startsWith("data:")) {
    const commaIndex = href.indexOf(",");
    if (commaIndex < 0) {
      return Promise.resolve("");
    }
    const meta = href.slice(0, commaIndex);
    const payload = href.slice(commaIndex + 1);
    const css = meta.includes("base64") ? atob(payload) : decodeURIComponent(payload);
    return Promise.resolve(css);
  }
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", href);
    xhr.responseType = "text";
    xhr.onload = () => resolve(xhr.responseText ?? "");
    xhr.onerror = () => reject(new Error(`Stylesheet read failed: ${href}`));
    xhr.send();
  });
}

// src/epub/EpubThemeManager.ts
var OBSIDIAN_CSS_VARS = {
  background: "--background-primary",
  text: "--text-normal",
  link: "--link-color",
  selection: "--text-selection",
  accent: "--interactive-accent"
};
var STATIC_THEME_COLORS = {
  white: {
    background: "#FFFFFF",
    textColor: "#333333",
    linkColor: "#7B2D8E",
    selectionBg: "rgba(0, 100, 200, 0.25)",
    accent: "#7B2D8E"
  },
  warm: {
    background: "#FAF9DE",
    textColor: "#333333",
    linkColor: "#8B6914",
    selectionBg: "rgba(139, 105, 20, 0.2)",
    accent: "#B8860B"
  },
  green: {
    background: "#E3EDCD",
    textColor: "#333333",
    linkColor: "#2E7D32",
    selectionBg: "rgba(46, 125, 50, 0.2)",
    accent: "#388E3C"
  },
  sepia: {
    background: "#F4ECD8",
    textColor: "#5C4B37",
    linkColor: "#8B4513",
    selectionBg: "rgba(139, 69, 19, 0.2)",
    accent: "#A0522D"
  },
  dark: {
    background: "#1C1C1E",
    textColor: "#A8A8A8",
    linkColor: "#9CA3AF",
    selectionBg: "rgba(100, 100, 120, 0.35)",
    accent: "#6B7280"
  }
};
function getCssVariable(name) {
  return getComputedStyle(document.body).getPropertyValue(name).trim();
}
function toCssValue(raw) {
  if (!raw) {
    return "";
  }
  return raw;
}
var EpubThemeManager = class {
  constructor(fontFamily) {
    this.fontFamily = fontFamily ?? "";
  }
  // ------ 公共 API ------
  /**
   * 将所有 6 种主题注册到 epub.js rendition 的主题系统。
   * 必须在 rendition 初始化后、首次 applyTheme 之前调用一次。
   */
  registerThemes(rendition) {
    for (const themeDef of EPUB_READING_THEMES) {
      const colors = this.resolveThemeColors(themeDef.id);
      const rules = this.buildCssRules(colors);
      rendition.themes.register(themeDef.id, rules);
    }
  }
  /**
   * 将指定主题应用到 rendition，同时更新 iframe 外层容器的背景色。
   */
  applyTheme(rendition, themeId) {
    const colors = this.resolveThemeColors(themeId);
    rendition.themes.select(themeId);
    const container = this.findRenditionContainer(rendition);
    if (container) {
      container.style.backgroundColor = colors.background;
    }
    if (themeId === "obsidian") {
      this.watchObsidianThemeChanges(rendition, container);
    }
  }
  /**
   * 解析指定主题的完整颜色集。
   * obsidian 主题从 CSS 变量实时读取；其余主题返回静态预设值。
   */
  resolveThemeColors(themeId) {
    if (themeId === "obsidian") {
      return this.resolveObsidianColors();
    }
    return STATIC_THEME_COLORS[themeId];
  }
  // ------ 私有方法 ------
  resolveObsidianColors() {
    const background = toCssValue(getCssVariable(OBSIDIAN_CSS_VARS.background)) || "#ffffff";
    const textColor = toCssValue(getCssVariable(OBSIDIAN_CSS_VARS.text)) || "#333333";
    const linkColor = toCssValue(getCssVariable(OBSIDIAN_CSS_VARS.link)) || "#7B2D8E";
    const selectionRaw = toCssValue(getCssVariable(OBSIDIAN_CSS_VARS.selection)) || "rgba(0, 100, 200, 0.25)";
    const accent = toCssValue(getCssVariable(OBSIDIAN_CSS_VARS.accent)) || "#7B2D8E";
    return {
      background,
      textColor,
      linkColor,
      selectionBg: selectionRaw,
      accent
    };
  }
  buildCssRules(colors) {
    const rules = {
      "body": [
        `background-color: ${colors.background} !important`,
        `color: ${colors.textColor} !important`,
        this.fontFamily ? `font-family: "${this.fontFamily}", serif !important` : ""
      ].filter(Boolean).join("; "),
      "p, div, span, li, h1, h2, h3, h4, h5, h6, blockquote, td, th, dt, dd": [
        `color: ${colors.textColor} !important`
      ].join("; "),
      "a, a:link, a:visited": [
        `color: ${colors.linkColor} !important`
      ].join("; "),
      "::selection": [
        `background: ${colors.selectionBg} !important`
      ].join("; "),
      "img": [
        "max-width: 100% !important",
        "height: auto !important"
      ].join("; ")
    };
    return rules;
  }
  /**
   * 尝试从 rendition 内部找到外层 iframe 容器元素。
   * epub.js v0.3 的 rendition 对象结构: rendition.manager?.view?.element 或
   * 直接从 rendition 的 DOM 容器取 iframe 父级。
   */
  findRenditionContainer(rendition) {
    if (typeof rendition?.manager?.view?.container === "object") {
      const el = rendition.manager.view.container;
      return el.parentElement ?? el;
    }
    if (rendition?.manager?.views) {
      const firstView = rendition.manager.views()[0];
      if (firstView?.iframe?.parentElement) {
        return firstView.iframe.parentElement;
      }
    }
    return null;
  }
  /**
   * 监听 Obsidian 原生主题变化（亮/暗切换或 CSS snippet 变更），
   * 自动刷新 epub rendition 的颜色。
   */
  watchObsidianThemeChanges(rendition, container) {
    const observer = new MutationObserver(() => {
      const colors = this.resolveObsidianColors();
      const rules = this.buildCssRules(colors);
      rendition.themes.register("obsidian", rules);
      rendition.themes.select("obsidian");
      if (container) {
        container.style.backgroundColor = colors.background;
      }
    });
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"]
    });
    if (typeof rendition.on === "function") {
      rendition.on("destroyed", () => {
        observer.disconnect();
      });
    }
  }
};

// src/epub/polyfills.ts
var ObjectWithGroupBy = Object;
var MapWithGroupBy = Map;
if (typeof ObjectWithGroupBy.groupBy === "undefined") {
  ObjectWithGroupBy.groupBy = function groupBy(items, callbackFn) {
    const result = {};
    let index = 0;
    for (const item of items) {
      const key = callbackFn(item, index++);
      if (key in result) {
        result[key].push(item);
      } else {
        result[key] = [item];
      }
    }
    return result;
  };
}
if (typeof MapWithGroupBy.groupBy === "undefined") {
  MapWithGroupBy.groupBy = function groupBy(items, callbackFn) {
    const map = /* @__PURE__ */ new Map();
    let index = 0;
    for (const item of items) {
      const key = callbackFn(item, index++);
      if (map.has(key)) {
        map.get(key).push(item);
      } else {
        map.set(key, [item]);
      }
    }
    return map;
  };
}

// src/epub/EpubFoliateGuard.ts
var FOLIATE_CUSTOM_ELEMENT_NAMES = /* @__PURE__ */ new Set([
  "foliate-view",
  "foliate-fxl",
  "foliate-paginator"
]);
var GUARD_FLAG = "__yhFoliateCustomElementGuardInstalled__";
var ORIGINAL_DEFINE_KEY = "__yhFoliateOriginalCustomElementDefine__";
function installFoliateCustomElementGuard(registry = customElements) {
  const globalScope = window;
  if (globalScope[GUARD_FLAG]) {
    return;
  }
  const originalDefine = globalScope[ORIGINAL_DEFINE_KEY] || registry.define.bind(registry);
  globalScope[ORIGINAL_DEFINE_KEY] = originalDefine;
  registry.define = function defineWithFoliateGuard(name, constructor, options) {
    if (FOLIATE_CUSTOM_ELEMENT_NAMES.has(name) && this.get(name)) {
      return;
    }
    return originalDefine.call(this, name, constructor, options);
  };
  globalScope[GUARD_FLAG] = true;
}

// src/epub/EpubFoliatePatches.ts
var import_obsidian15 = require("obsidian");
var foliateBlobIframePatchInstalled = false;
var foliateBlobIframeLoadTokens = /* @__PURE__ */ new WeakMap();
async function readBlobUrlAsText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`);
  }
  return response.text();
}
async function inlineBlobStylesheetsInHtml(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const links = Array.from(doc.querySelectorAll('link[rel="stylesheet"]'));
  await Promise.all(
    links.map(async (link) => {
      const href = link.getAttribute("href") || "";
      if (!href.startsWith("blob:")) {
        return;
      }
      try {
        const response = await fetch(href);
        const css = await response.text();
        const style2 = doc.createElement("style");
        style2.textContent = css;
        link.replaceWith(style2);
      } catch (error) {
        console.warn("yh-inklight: inline blob css failed", href, error);
      }
    })
  );
  return doc.documentElement.outerHTML;
}
function installFoliateBlobIframePatch(onLoadError) {
  if (foliateBlobIframePatchInstalled || typeof HTMLIFrameElement === "undefined") {
    return;
  }
  const srcDescriptor = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, "src");
  if (!srcDescriptor?.set) {
    foliateBlobIframePatchInstalled = true;
    return;
  }
  const getIframeSrc = (iframe) => {
    if (!srcDescriptor.get) {
      return iframe.getAttribute("src") || "";
    }
    return srcDescriptor.get.call(iframe);
  };
  const setIframeSrc = (iframe, value) => {
    if (!srcDescriptor.set) {
      return;
    }
    srcDescriptor.set.call(iframe, value);
  };
  Object.defineProperty(HTMLIFrameElement.prototype, "src", {
    configurable: true,
    enumerable: srcDescriptor.enumerable ?? true,
    get() {
      return getIframeSrc(this);
    },
    set(value) {
      const normalizedValue = String(value || "");
      if (!normalizedValue.startsWith("blob:")) {
        setIframeSrc(this, normalizedValue);
        return;
      }
      const loadToken = (foliateBlobIframeLoadTokens.get(this) || 0) + 1;
      foliateBlobIframeLoadTokens.set(this, loadToken);
      void readBlobUrlAsText(normalizedValue).then((html) => {
        if (!import_obsidian15.Platform.isMobile && (/<html[^>]*\bxmlns=/i.test(html) || /<!DOCTYPE[^>]*XHTML/i.test(html))) {
          console.debug("[inklight/epub] iframe blob is XHTML on desktop, keep native src");
          this.removeAttribute("srcdoc");
          setIframeSrc(this, normalizedValue);
          return null;
        }
        return inlineBlobStylesheetsInHtml(html);
      }).then((inlined) => {
        if (inlined === null || foliateBlobIframeLoadTokens.get(this) !== loadToken) {
          return;
        }
        this.srcdoc = inlined;
      }).catch((error) => {
        try {
          setIframeSrc(this, normalizedValue);
        } catch {
        }
        onLoadError(error);
      });
    }
  });
  foliateBlobIframePatchInstalled = true;
}

// src/epub/EpubFoliateLoader.ts
var viewModulePromise = null;
async function ensureViewModule() {
  if (!viewModulePromise) {
    viewModulePromise = Promise.resolve().then(() => (init_view(), view_exports));
  }
  return viewModulePromise;
}
async function ensureFoliateViewRegistered() {
  installFoliateCustomElementGuard();
  installFoliateBlobIframePatch((error) => {
    console.warn("yh-inklight: foliate blob iframe \u52A0\u8F7D\u5931\u8D25", error);
  });
  if (customElements.get("foliate-view")) {
    return;
  }
  const mod = await ensureViewModule();
  const ViewConstructor = mod.View ?? mod.default;
  if (ViewConstructor && !customElements.get("foliate-view")) {
    customElements.define("foliate-view", ViewConstructor);
  }
}
async function createFoliateView(container) {
  await ensureFoliateViewRegistered();
  const element = activeDocument.createElement("foliate-view");
  container.appendChild(element);
  return element;
}
function readBlobUrlAsText2(url) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", url);
    xhr.responseType = "text";
    xhr.onload = () => {
      if (xhr.status === 0 || xhr.status >= 200 && xhr.status < 300) {
        resolve(xhr.responseText || "");
        return;
      }
      reject(new Error(`Failed to read blob URL (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error("Failed to read blob URL"));
    xhr.send();
  });
}
function readBlobUrlAsDataUrl(url) {
  return new Promise((resolve) => {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open("GET", url);
      xhr.responseType = "blob";
      xhr.onload = () => {
        if (!(xhr.status === 0 || xhr.status >= 200 && xhr.status < 300) || !(xhr.response instanceof Blob)) {
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(xhr.response);
      };
      xhr.onerror = () => resolve(null);
      xhr.send();
    } catch (err) {
      console.warn("[inklight/epub] readBlobUrlAsDataUrl failed", err);
      resolve(null);
    }
  });
}
async function inlineBlobCssImports(cssText, visited = /* @__PURE__ */ new Set()) {
  const importPattern = /@import\s+(?:url\()?['"]?([^'")]+)['"]?\)?\s*;/gi;
  let output = cssText;
  for (const match of Array.from(cssText.matchAll(importPattern))) {
    const href = (match[1] || "").trim();
    if (!href.startsWith("blob:") || visited.has(href)) {
      continue;
    }
    visited.add(href);
    try {
      const imported = await readBlobUrlAsText2(href);
      output = output.replace(match[0], await inlineBlobCssImports(imported, visited));
    } catch {
      output = output.replace(match[0], "");
    }
  }
  return output;
}
async function inlineBlobCssUrls(cssText, visited = /* @__PURE__ */ new Set()) {
  const urlPattern = /url\(\s*(['"]?)(blob:[^'")]+)\1\s*\)/gi;
  let output = cssText;
  for (const match of Array.from(cssText.matchAll(urlPattern))) {
    const href = (match[2] || "").trim();
    if (!href.startsWith("blob:") || visited.has(href)) {
      continue;
    }
    visited.add(href);
    const dataUrl = await readBlobUrlAsDataUrl(href);
    output = output.replace(match[0], dataUrl ? `url("${dataUrl}")` : "");
  }
  return output;
}
async function normalizeFoliateCss(cssText) {
  return inlineBlobCssUrls(await inlineBlobCssImports(cssText));
}
async function transformFoliateMarkup(markup, mediaType) {
  const safeMarkup = markup.replace(/<!DOCTYPE\b[^>]*>/gi, "");
  const isHtml = mediaType === "text/html";
  const parserType = isHtml ? "text/html" : "application/xhtml+xml";
  let doc;
  try {
    doc = new DOMParser().parseFromString(safeMarkup, parserType);
  } catch {
    return safeMarkup;
  }
  if (doc.querySelector("parsererror") && !isHtml) {
    return safeMarkup;
  }
  for (const element of Array.from(doc.querySelectorAll("script, iframe, object, embed"))) {
    element.remove();
  }
  for (const element of Array.from(doc.querySelectorAll("*"))) {
    for (const attr of Array.from(element.attributes)) {
      const name = attr.name.toLowerCase();
      const value = attr.value || "";
      if (name.startsWith("on") || name === "srcdoc" || /^javascript:/i.test(value.trim())) {
        element.removeAttribute(attr.name);
      }
    }
  }
  for (const style2 of Array.from(doc.querySelectorAll("style"))) {
    if (style2.textContent) {
      style2.textContent = await normalizeFoliateCss(style2.textContent);
    }
  }
  for (const link of Array.from(doc.querySelectorAll('link[rel~="stylesheet"][href]'))) {
    const href = link.getAttribute("href") || "";
    if (!href.startsWith("blob:")) {
      continue;
    }
    try {
      const css = await normalizeFoliateCss(await readBlobUrlAsText2(href));
      const style2 = doc.createElement("style");
      style2.setAttribute("data-yh-foliate-inlined", "1");
      style2.textContent = css;
      link.replaceWith(style2);
    } catch {
      link.remove();
    }
  }
  for (const element of Array.from(doc.querySelectorAll("[style]"))) {
    const styleValue = element.getAttribute("style") || "";
    if (/blob:/i.test(styleValue)) {
      element.setAttribute("style", await normalizeFoliateCss(styleValue));
    }
  }
  return isHtml ? doc.documentElement.outerHTML : new XMLSerializer().serializeToString(doc);
}
function attachFoliateTransformPipeline(book) {
  book.transformTarget?.addEventListener("data", (event) => {
    const detail = event.detail;
    if (!detail?.data) {
      return;
    }
    const mediaType = String(detail.type || "").toLowerCase();
    const originalData = detail.data;
    detail.data = (async () => {
      let payload;
      try {
        payload = await originalData;
      } catch (err) {
        console.warn("[inklight/epub] foliate data rejected, degrade to empty", mediaType, err);
        return "";
      }
      if (typeof payload !== "string") {
        const textual = mediaType.includes("css") || mediaType.includes("html") || mediaType.includes("xml") || mediaType.includes("svg");
        if (!textual) {
          return payload;
        }
        console.warn("[inklight/epub] foliate text data is not a string, degrade to empty", mediaType, typeof payload);
        return "";
      }
      try {
        if (mediaType.includes("css")) {
          return await normalizeFoliateCss(payload);
        }
        if (mediaType.includes("html") || mediaType.includes("xml") || mediaType.includes("svg")) {
          return await transformFoliateMarkup(payload, mediaType);
        }
        return payload;
      } catch (err) {
        console.warn("[inklight/epub] foliate transform failed, fallback to raw payload", mediaType, err);
        return payload;
      }
    })();
  });
}
async function openBookFromBuffer(view, buffer, filename) {
  const isTxt = /\.txt$/i.test(filename);
  if (isTxt) {
    const text = new TextDecoder().decode(buffer);
    const html = buildTxtHtml(filename, text);
    const parser2 = new DOMParser();
    const sectionId = "txt-section-1.xhtml";
    const blobUrl = URL.createObjectURL(new Blob([html], { type: "application/xhtml+xml" }));
    const createDoc = () => parser2.parseFromString(html, "application/xhtml+xml");
    const book2 = {
      sections: [{
        id: sectionId,
        cfi: "epubcfi(/6/2)",
        linear: "yes",
        size: text.length,
        // ⚠️ load() 必须返回 URL（blob/data），foliate 直接 iframe.src = src；返回 HTML 字符串会导致空白
        load: () => blobUrl,
        createDocument: () => createDoc(),
        unload: () => {
          try {
            URL.revokeObjectURL(blobUrl);
          } catch {
          }
        }
      }],
      toc: [{ label: filename.replace(/\.txt$/i, ""), href: sectionId }],
      metadata: { title: filename.replace(/\.txt$/i, ""), author: "", language: "zh-CN" },
      rendition: {},
      splitTOCHref: (href) => {
        const [sid] = String(href || "").split("#");
        return [sid === sectionId ? 0 : 0, null];
      },
      getTOCFragment: (doc, _fragment) => doc.documentElement,
      isExternal: (href) => /^\w+:/i.test(String(href || "")),
      resolveCFI: (_cfi) => ({ index: 0, anchor: (doc) => doc.documentElement }),
      resolveHref: (_href) => ({ index: 0, anchor: (doc) => doc.documentElement }),
      destroy: () => {
        try {
          URL.revokeObjectURL(blobUrl);
        } catch {
        }
      }
    };
    await view.open(book2);
    return;
  }
  const file = new File([buffer], filename, { type: "application/epub+zip" });
  const mod = await ensureViewModule();
  const book = mod.makeBook ? await mod.makeBook(file) : file;
  if (book && typeof book === "object" && "transformTarget" in book) {
    attachFoliateTransformPipeline(book);
  }
  await view.open(book);
}
function buildTxtHtml(filename, text) {
  const title = filename.replace(/\.txt$/i, "");
  const paragraphs = text.replace(/\r\n?/g, "\n").split(/\n{2,}/).map((block) => block.replace(/\s+$/g, "").trim()).filter(Boolean);
  const body = paragraphs.map((p3) => `<p>${escapeHtml(p3).replace(/\n/g, "<br />")}</p>`).join("\n");
  return `<!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml"><head><meta charset="utf-8" /><title>${escapeHtml(title)}</title><style>body{margin:0;padding:1em 1.5em;font-family:inherit;font-size:1em;line-height:1.8;word-break:break-word;overflow-wrap:anywhere;}p{margin:0 0 0.95em;text-indent:2em;white-space:pre-wrap;}</style></head><body>${body}</body></html>`;
}
function escapeHtml(s3) {
  return String(s3).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
async function showFoliateStart(view) {
  if (typeof view.goToTextStart === "function") {
    await view.goToTextStart();
    return;
  }
  if (typeof view.init === "function") {
    await view.init({ showTextStart: true });
    return;
  }
  const renderer = view.renderer;
  if (typeof renderer?.next === "function") {
    await renderer.next();
  }
}

// src/epub/EpubNoteModal.ts
var import_obsidian16 = require("obsidian");
var NOTE_TYPE_OPTIONS = [
  { value: "insight", label: "\u{1F4A1} \u6D1E\u89C1" },
  { value: "question", label: "\u2753 \u7591\u95EE" },
  { value: "reminder", label: "\u{1F514} \u63D0\u9192" }
];
var EpubNoteModal = class extends import_obsidian16.Modal {
  constructor(app, selectedText, initial, onSubmit, titleText = "\u5199\u4E0B\u4F60\u7684\u60F3\u6CD5", tagSuggestions = []) {
    super(app);
    this.selectedText = selectedText;
    this.note = initial.note ?? "";
    this.color = initial.color ?? "yellow";
    this.style = initial.style ?? "fill";
    this.noteType = initial.noteType ?? "insight";
    this.tags = initial.tags ?? [];
    this.onSubmit = onSubmit;
    this.titleText = titleText;
    this.tagSuggestions = tagSuggestions;
  }
  submit(ta) {
    this.note = ta.value.trim();
    this.tagInput?.flush();
    this.close();
    this.onSubmit({
      note: this.note,
      color: this.color,
      style: this.style,
      noteType: this.note ? this.noteType : "insight",
      tags: [...this.tags]
    });
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("yh-epub-note-modal");
    const body = contentEl.createDiv({ cls: "yh-epub-note-body" });
    body.createEl("h3", { text: this.titleText });
    const quote = body.createDiv({ cls: "yh-epub-note-quote" });
    quote.setText(
      this.selectedText.length > 240 ? this.selectedText.slice(0, 240) + "\u2026" : this.selectedText
    );
    const colorRow = body.createDiv({ cls: "yh-epub-note-colors" });
    colorRow.createEl("span", { cls: "yh-epub-note-label", text: "\u753B\u7EBF\u989C\u8272" });
    const dots = colorRow.createDiv({ cls: "yh-epub-color-dots" });
    const dotEls = {};
    for (const c2 of ANNOTATION_COLORS) {
      const dot = dots.createDiv({ cls: "yh-epub-color-dot" });
      dot.setAttribute("data-color", c2);
      dot.style.background = EPUB_COLOR_MAP[c2];
      dot.title = COLOR_LABELS[c2];
      if (c2 === this.color) {
        dot.addClass("is-active");
      }
      dot.addEventListener("click", () => {
        this.color = c2;
        Object.values(dotEls).forEach((d2) => d2.removeClass("is-active"));
        dot.addClass("is-active");
      });
      dotEls[c2] = dot;
    }
    const styleRow = body.createDiv({ cls: "yh-epub-note-styles" });
    styleRow.createEl("span", { cls: "yh-epub-note-label", text: "\u6807\u6CE8\u6837\u5F0F" });
    const styleChips = styleRow.createDiv({ cls: "yh-epub-style-chips" });
    const styleEls = {};
    for (const s3 of EPUB_HIGHLIGHT_STYLES) {
      const chip = styleChips.createDiv({ cls: "yh-epub-style-chip" });
      chip.setText(s3.label);
      chip.title = s3.label;
      chip.setAttribute("data-style", s3.id);
      if (s3.id === this.style) {
        chip.addClass("is-active");
      }
      chip.addEventListener("click", () => {
        this.style = s3.id;
        Object.values(styleEls).forEach((c2) => c2.removeClass("is-active"));
        chip.addClass("is-active");
      });
      styleEls[s3.id] = chip;
    }
    const typeRow = body.createDiv({ cls: "yh-epub-note-type-row" });
    typeRow.createEl("span", { cls: "yh-epub-note-label", text: "\u60F3\u6CD5\u7C7B\u578B" });
    const chips = typeRow.createDiv({ cls: "yh-epub-note-type-chips" });
    const chipEls = {};
    for (const t3 of NOTE_TYPE_OPTIONS) {
      const chip = chips.createDiv({ cls: "yh-epub-note-type-chip" });
      chip.setText(t3.label);
      chip.title = t3.label;
      chip.setAttribute("data-type", t3.value);
      if (t3.value === this.noteType) {
        chip.addClass("is-active");
      }
      chip.addEventListener("click", () => {
        this.noteType = t3.value;
        Object.values(chipEls).forEach((c2) => c2.removeClass("is-active"));
        chip.addClass("is-active");
      });
      chipEls[t3.value] = chip;
    }
    const ta = body.createEl("textarea", { cls: "yh-epub-note-textarea" });
    ta.placeholder = "\u5728\u8FD9\u91CC\u5199\u4E0B\u4F60\u7684\u60F3\u6CD5\u3001\u7591\u95EE\u6216\u8054\u60F3\u2026";
    ta.value = this.note;
    ta.rows = import_obsidian16.Platform.isMobile ? 4 : 6;
    const tagRow = body.createDiv({ cls: "yh-epub-note-tag-row" });
    tagRow.createEl("span", { cls: "yh-epub-note-label", text: "\u6807\u7B7E" });
    const tagField = tagRow.createDiv({ cls: "yh-epub-note-tag-field" });
    this.tagInput = renderTagInput(tagField, {
      tags: this.tags,
      suggestions: this.tagSuggestions,
      placeholder: "\u8F93\u5165\u6807\u7B7E\uFF0C\u56DE\u8F66\u786E\u8BA4",
      onChange: (tags) => {
        this.tags = tags;
      }
    });
    window.setTimeout(() => ta.focus(), 30);
    const actions = body.createDiv({ cls: "yh-epub-note-actions" });
    const cancelBtn = actions.createEl("button", {
      text: "\u53D6\u6D88",
      cls: "yh-epub-note-cancel"
    });
    const saveBtn = actions.createEl("button", {
      text: "\u4FDD\u5B58",
      cls: "yh-epub-note-save"
    });
    saveBtn.addClass("mod-cta");
    cancelBtn.addEventListener("click", () => this.close());
    saveBtn.addEventListener("click", () => this.submit(ta));
    ta.addEventListener("keydown", (e3) => {
      if ((e3.ctrlKey || e3.metaKey) && e3.key === "Enter") {
        e3.preventDefault();
        this.submit(ta);
      }
      if (e3.key === "Escape") {
        e3.preventDefault();
        this.close();
      }
    });
    if (import_obsidian16.Platform.isMobile) {
      this.setupKeyboardAwareness();
    }
  }
  /**
   * 移动端软键盘感知（Android 优先）。
   *
   * 通过多路测量源交叉取"键盘上方可视区高度"，再把 Modal 容器钉进该区域：
   * 1. navigator.virtualKeyboard.geometrychange → boundingRect 精确键盘高度
   * 2. window.visualViewport.resize/scroll → 视觉视口高度（覆盖键盘模式）
   * 3. window.resize + window.innerHeight（adjustResize 模式下布局视口被压缩）
   * 4. focusin + 延迟重测，兜底事件漏发
   *
   * 按钮已放进可滚动主体：即使所有测量都失效，用户也能下滑到"取消/保存"。
   */
  setupKeyboardAwareness() {
    const vv = window.visualViewport;
    const vk = navigator.virtualKeyboard;
    const apply = () => {
      const innerH = window.innerHeight;
      const vvH = vv?.height ?? innerH;
      const vkH = vk?.boundingRect?.height ?? 0;
      let height = Math.max(120, Math.min(vvH, innerH));
      if (vkH > 0 && height >= innerH - 4) {
        height = Math.max(120, innerH - vkH);
      }
      this.containerEl.style.top = "0px";
      this.containerEl.style.height = `${height}px`;
      this.containerEl.style.alignItems = "flex-start";
      this.modalEl.style.marginTop = "calc(env(safe-area-inset-top, 0px) + 10px)";
      this.modalEl.style.maxHeight = `${height - 20}px`;
      this.modalEl.style.overflow = "hidden";
    };
    apply();
    vk?.addEventListener?.("geometrychange", apply);
    vv?.addEventListener("resize", apply);
    vv?.addEventListener("scroll", apply);
    window.addEventListener("resize", apply);
    const focusApply = () => {
      window.setTimeout(apply, 120);
      window.setTimeout(apply, 450);
    };
    document.addEventListener("focusin", focusApply);
    this.keyboardCleanup = () => {
      vk?.removeEventListener?.("geometrychange", apply);
      vv?.removeEventListener("resize", apply);
      vv?.removeEventListener("scroll", apply);
      window.removeEventListener("resize", apply);
      document.removeEventListener("focusin", focusApply);
      this.containerEl.style.top = "";
      this.containerEl.style.height = "";
      this.containerEl.style.alignItems = "";
      this.modalEl.style.marginTop = "";
      this.modalEl.style.maxHeight = "";
      this.modalEl.style.overflow = "";
    };
  }
  onClose() {
    this.keyboardCleanup?.();
    this.contentEl.empty();
  }
};

// src/epub/EpubAiModal.ts
var import_obsidian17 = require("obsidian");
var QUOTE_MAX = 240;
var EpubAiModal = class extends import_obsidian17.Modal {
  constructor(app, selectedText, settings, onSave) {
    super(app);
    this.currentAction = null;
    this.result = "";
    this.busy = false;
    this.actionChipEls = {};
    this.selectedText = selectedText;
    this.settings = settings;
    this.onSave = onSave;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("yh-epub-note-modal", "yh-epub-ai-modal");
    const body = contentEl.createDiv({ cls: "yh-epub-note-body" });
    body.createEl("h3", { text: "AI \u52A9\u624B" });
    const quote = body.createDiv({ cls: "yh-epub-note-quote" });
    quote.setText(
      this.selectedText.length > QUOTE_MAX ? this.selectedText.slice(0, QUOTE_MAX) + "\u2026" : this.selectedText
    );
    const chipRow = body.createDiv({ cls: "yh-epub-note-type-row" });
    chipRow.createEl("span", { cls: "yh-epub-note-label", text: "\u8BA9 AI \u505A\u4EC0\u4E48" });
    const chips = chipRow.createDiv({ cls: "yh-epub-note-type-chips" });
    for (const action of AI_ACTION_PRESETS) {
      const chip = chips.createDiv({ cls: "yh-epub-note-type-chip" });
      chip.setText(action.label);
      chip.setAttribute("data-action", action.id);
      chip.addEventListener("click", () => {
        this.currentAction = action;
        Object.values(this.actionChipEls).forEach((c2) => c2.removeClass("is-active"));
        chip.addClass("is-active");
        const isAsk = action.id === "ask";
        this.customRowEl.style.display = isAsk ? "" : "none";
        if (isAsk) {
          this.result = "";
          this.renderResult();
          window.setTimeout(() => this.customInputEl.focus(), 30);
          return;
        }
        void this.run(action);
      });
      this.actionChipEls[action.id] = chip;
    }
    this.customRowEl = body.createDiv({ cls: "yh-epub-ai-custom-row" });
    this.customRowEl.style.display = "none";
    this.customRowEl.createEl("span", { cls: "yh-epub-note-label", text: "\u4F60\u7684\u95EE\u9898" });
    this.customInputEl = this.customRowEl.createEl("input", {
      cls: "yh-epub-ai-custom-input",
      attr: { type: "text", placeholder: "\u4F8B\u5982\uFF1A\u8FD9\u53E5\u8BDD\u5728\u8BF4\u4EC0\u4E48\uFF1F" }
    });
    this.askBtnEl = this.customRowEl.createEl("button", {
      text: "\u63D0\u95EE",
      cls: "yh-epub-ai-ask-btn"
    });
    this.askBtnEl.addClass("mod-cta");
    this.askBtnEl.addEventListener("click", () => this.submitCustom());
    this.customInputEl.addEventListener("input", () => this.syncActionButtons());
    this.customInputEl.addEventListener("keydown", (e3) => {
      if (e3.isComposing) {
        return;
      }
      if (e3.key === "Enter" && this.currentAction) {
        e3.preventDefault();
        this.submitCustom();
      }
    });
    body.createEl("span", { cls: "yh-epub-note-label", text: "\u7ED3\u679C" });
    this.resultEl = body.createDiv({ cls: "yh-epub-ai-result" });
    const actions = body.createDiv({ cls: "yh-epub-note-actions" });
    const cancelBtn = actions.createEl("button", { text: "\u5173\u95ED", cls: "yh-epub-note-cancel" });
    this.copyBtnEl = actions.createEl("button", { text: "\u590D\u5236", cls: "yh-epub-note-cancel" });
    this.saveBtnEl = actions.createEl("button", { text: "\u5B58\u4E3A\u4FBF\u7B7E", cls: "yh-epub-note-save" });
    this.saveBtnEl.addClass("mod-cta");
    this.syncActionButtons();
    cancelBtn.addEventListener("click", () => this.close());
    this.copyBtnEl.addEventListener("click", () => void this.copyResult());
    this.saveBtnEl.addEventListener("click", () => {
      if (!this.result.trim()) {
        return;
      }
      const note = this.result.trim();
      this.close();
      this.onSave(note);
    });
    if (import_obsidian17.Platform.isMobile) {
      this.setupKeyboardAwareness();
    }
  }
  /** 选中内置动作之一并请求 */
  async run(action) {
    if (this.busy) {
      return;
    }
    const cfg = resolveAiConfig(this.settings);
    if (!isAiConfigured(cfg)) {
      this.result = "\u8FD8\u6CA1\u914D\u7F6E AI\u3002\u8BF7\u5230 \u8BBE\u7F6E \u2192 \u7B2C\u4E09\u65B9\u63D2\u4EF6 \u2192 \u58A8\u5149\u6279\u6CE8 \u2192\u300CAI \u52A9\u624B\u300D\u586B\u5199\u670D\u52A1\u5546\u4E0E API Key\u3002";
      this.busy = false;
      this.renderResult();
      return;
    }
    this.busy = true;
    try {
      this.result = "\u601D\u8003\u4E2D\u2026";
      this.renderResult();
      const reply = await chatWithAi(
        cfg,
        composeSystemPrompt(action, this.settings.aiSystemPrompt),
        action.buildUserText(truncateSelectedText(this.selectedText), this.customInputEl.value)
      );
      this.result = reply.truncated ? `${reply.content}

\uFF08\u56DE\u590D\u88AB\u622A\u65AD\uFF0C\u53EF\u8C03\u5927\u300C\u6700\u5927 Token\u300D\uFF09` : reply.content;
    } catch (error) {
      this.result = `\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`;
    } finally {
      this.busy = false;
      try {
        this.renderResult();
      } catch {
      }
    }
  }
  /** 提交自定义提问（「提问」按钮与回车共用） */
  submitCustom() {
    if (this.busy || !this.currentAction || this.currentAction.id !== "ask") {
      return;
    }
    if (!this.customInputEl.value.trim()) {
      return;
    }
    void this.run(this.currentAction);
  }
  async copyResult() {
    const text = this.result.trim();
    if (!text || this.busy) {
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      new import_obsidian17.Notice("\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F");
    } catch {
      new import_obsidian17.Notice("\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u624B\u52A8\u957F\u6309\u9009\u4E2D\u7ED3\u679C\u6587\u5B57");
    }
  }
  renderResult() {
    this.resultEl.setText(this.result);
    this.syncActionButtons();
  }
  syncActionButtons() {
    if (!this.saveBtnEl || !this.copyBtnEl) {
      return;
    }
    const hasResult = !!this.result.trim() && !this.busy;
    this.saveBtnEl.disabled = !hasResult;
    this.copyBtnEl.disabled = !hasResult;
    this.saveBtnEl.toggleClass("is-disabled", !hasResult);
    this.copyBtnEl.toggleClass("is-disabled", !hasResult);
    if (this.askBtnEl) {
      const canAsk = !!(this.customInputEl?.value ?? "").trim() && !this.busy;
      this.askBtnEl.disabled = !canAsk;
      this.askBtnEl.toggleClass("is-disabled", !canAsk);
    }
  }
  /**
   * 移动端软键盘感知（与 EpubNoteModal 同一套思路的精简版）。
   * 按钮已放进可滚动主体：即使测量全部失效，也能下滑到「复制/存为便签」。
   */
  setupKeyboardAwareness() {
    const vv = window.visualViewport;
    const vk = navigator.virtualKeyboard;
    const apply = () => {
      const innerH = window.innerHeight;
      const vvH = vv?.height ?? innerH;
      const vkH = vk?.boundingRect?.height ?? 0;
      let height = Math.max(140, Math.min(vvH, innerH));
      if (vkH > 0 && height >= innerH - 4) {
        height = Math.max(140, innerH - vkH);
      }
      this.containerEl.style.top = "0px";
      this.containerEl.style.height = `${height}px`;
      this.containerEl.style.alignItems = "flex-start";
      this.modalEl.style.marginTop = "calc(env(safe-area-inset-top, 0px) + 10px)";
      this.modalEl.style.maxHeight = `${height - 20}px`;
      this.modalEl.style.overflow = "hidden";
    };
    apply();
    vk?.addEventListener?.("geometrychange", apply);
    vv?.addEventListener("resize", apply);
    vv?.addEventListener("scroll", apply);
    window.addEventListener("resize", apply);
    this.keyboardCleanup = () => {
      vk?.removeEventListener?.("geometrychange", apply);
      vv?.removeEventListener("resize", apply);
      vv?.removeEventListener("scroll", apply);
      window.removeEventListener("resize", apply);
      this.containerEl.style.top = "";
      this.containerEl.style.height = "";
      this.containerEl.style.alignItems = "";
      this.modalEl.style.marginTop = "";
      this.modalEl.style.maxHeight = "";
      this.modalEl.style.overflow = "";
    };
  }
  onClose() {
    this.keyboardCleanup?.();
    this.contentEl.empty();
  }
};

// src/epub/EpubImageViewer.ts
var EpubImageViewer = class {
  constructor() {
    this.el = null;
    this.keyHandler = null;
  }
  open(src, alt = "") {
    if (!this.el) {
      this.el = document.body.createDiv({ cls: "yh-epub-image-viewer" });
      const canvas = this.el.createDiv({ cls: "yh-epub-image-canvas" });
      canvas.createEl("img", { cls: "yh-epub-image-big" });
      this.el.createDiv({ cls: "yh-epub-image-caption" });
      const closeBtn = this.el.createEl("button", {
        cls: "yh-epub-image-close",
        attr: { type: "button", title: "\u5173\u95ED", "aria-label": "\u5173\u95ED" },
        text: "\u2715"
      });
      closeBtn.addEventListener("click", () => this.close());
      this.el.addEventListener("click", (ev) => {
        if (ev.target === this.el || ev.target instanceof HTMLElement && ev.target.classList.contains("yh-epub-image-canvas")) {
          this.close();
        }
      });
    }
    const img = this.el.querySelector("img");
    if (img) {
      img.src = src;
    }
    const caption = this.el.querySelector(".yh-epub-image-caption");
    if (caption) {
      caption.setText(alt || "");
    }
    document.body.appendChild(this.el);
    this.registerKeyHandler();
  }
  registerKeyHandler() {
    if (this.keyHandler) {
      return;
    }
    this.keyHandler = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        this.close();
      }
    };
    document.addEventListener("keydown", this.keyHandler, true);
  }
  close() {
    if (this.keyHandler) {
      document.removeEventListener("keydown", this.keyHandler, true);
      this.keyHandler = null;
    }
    if (this.el?.isConnected) {
      this.el.remove();
    }
  }
};

// src/epub/EpubReaderView.ts
var EPUB_READER_VIEW_TYPE2 = "inklight-epub-reader";
var READING_TIME_FLUSH_INTERVAL_MS = 6e4;
var WHEEL_DEBOUNCE_MS = 400;
var DOUBLE_TAP_INTERVAL_MS = 300;
var TAP_HOLD_MAX_MS = 400;
var TAP_MOVE_MAX_PX = 30;
var PROGRESS_SAVE_DEBOUNCE_MS = 2e3;
var SELECTION_SYNC_RETRY_DELAY_MS = 120;
var READ_CHECKPOINTS = [
  { target: 0.1, lo: 0.04, hi: 0.2 },
  { target: 0.3, lo: 0.2, hi: 0.4 },
  { target: 0.5, lo: 0.4, hi: 0.6 },
  { target: 0.7, lo: 0.6, hi: 0.8 },
  { target: 0.9, lo: 0.8, hi: 0.95 },
  { target: 0.98, lo: 0.95, hi: 1.001 }
];
var READ_CHECKPOINTS_ALL_MASK = (1 << READ_CHECKPOINTS.length) - 1;
var READ_CHECKPOINTS_END_BIT = 1 << READ_CHECKPOINTS.length - 1;
var READ_CHECKPOINTS_JUMP_DELTA = 0.6;
var NAV_SHOW_SCROLL_THRESHOLD = 30;
var NAV_HIDE_SCROLL_THRESHOLD = 45;
var SELECTION_LOCK_CSS = "* { user-select: none !important; -webkit-user-select: none !important; }";
var EpubReaderView = class extends import_obsidian18.FileView {
  // ================================================================
  // 构造 & 生命周期
  // ================================================================
  constructor(options) {
    super(options.leaf);
    // ---- foliate 实例 ----
    this.foliateView = null;
    this.loadedSectionDocs = /* @__PURE__ */ new WeakMap();
    this.documentSelectionCleanups = /* @__PURE__ */ new WeakMap();
    /** 最近一次 foliate load 事件的 section doc，供工具栏全文搜索使用（getContents 不可靠时的可靠来源） */
    this.currentLoadedDoc = null;
    // 跟踪 foliate 高亮层实际已渲染的标注（id → 渲染时传入 foliate 的 meta）。
    // 全量刷新时据此 remove，不依赖 sidecar 缓存——否则外部删除（侧栏）后被删的标注无法从 foliate 层移除。
    this.renderedAnnotationMeta = /* @__PURE__ */ new Map();
    /**
     * 书籍是否已完成 open + 进度恢复。外部跳转必须等它置 true，
     * 否则 goTo 会与 restoreProgress 的 goTo 竞争，被跳回上次阅读位置。
     */
    this.bookReady = false;
    /** 书未就绪时暂存的最近一次跳转目标，就绪后统一执行（连点以最后一次为准） */
    this.pendingCfi = null;
    /** 跳转后高亮层补绘的防抖计时器：目标 section 的 overlayer 可能晚于 load 事件才 attach */
    this.annotationRedrawTimer = null;
    /**
     * 历史 CFI 失效（书换版后 spine 编号漂移）时按原文内容重新定位的结果：annotationId → 修正 CFI。
     * 只存内存、不写 sidecar；绘制高亮与卡片回查都以此为准。
     */
    this.cfiOverrides = /* @__PURE__ */ new Map();
    this.currentCfi = "";
    this.currentSectionIndex = 0;
    // ---- 状态 ----
    this.tocEntries = [];
    this.currentChapter = "";
    /** 当前读到的最深目录项原始 href（含 #锚点），用于目录高亮精确到小节 */
    this.currentTocHref = "";
    this.currentPercent = 0;
    /** 本会话中见到的最大 fraction（滚动模式末页达不到 1.0） */
    this.maxSeenPercent = 0;
    /** 标记为已读到尾后锁定 100% */
    this.clampedToEnd = false;
    /** 连续 relocate 事件中 fraction 未增长的次数（末页检测） */
    this.stableCountAtEnd = 0;
    /** 点击翻页：本次触摸的 touchstart 时间戳，用于区分点击与长按选字 */
    this.tapStartTime = 0;
    /** 点击翻页：本次触摸 touchstart 的落点，用于判定点按 vs 滑动 */
    this.tapStartX = 0;
    this.tapStartY = 0;
    /** 点击翻页：touchstart 时刻的 containerPosition，用于把点按微动拽回原位 */
    this.tapStartPosition = 0;
    /** 点击翻页：双击档的上一次 tap 时间戳 */
    this.lastTapTime = 0;
    /**
     * 点击翻页：置位后，下一次 foliate 自己的 snap() 直接吞掉。
     * foliate 的 snap 不只回弹点按微动，还会按 touchmove 末速度把页翻过去，
     * 与本插件的翻页叠加会翻两页；吞掉后本插件全权负责这次翻页。
     */
    this.suppressNextSnap = false;
    /** 已安装 snap 遮蔽的 renderer（folio 换书会重建元素） */
    this.snapPatchedRenderers = /* @__PURE__ */ new WeakSet();
    /** snap 遮蔽失败只告警一次 */
    this.snapPatchWarned = false;
    /** 已挂过点击翻页监听的章节 doc（WeakSet 避免持有 iframe 引用） */
    this.tapPagingDocs = /* @__PURE__ */ new WeakSet();
    /** 当前书正文是否被书内 CSS 缩放（统一正文字号设置用，每次加载测量一次） */
    this.bodyFontScaled = false;
    /** 是否已完成正文缩放测量 */
    this.bodyScaleMeasured = false;
    this.sidebarOpen = false;
    this.currentReadCount = 0;
    this.completedThisCycle = false;
    /** 通读检查点位掩码（10/30/50/70/90/98 容差带），随进度持久化到 sidecar */
    this.readCheckpointMask = 0;
    /** 上一次 relocated 的 fraction，用于识别跳转事件 */
    this.lastRelocatedFraction = 0;
    this.contextMenuEl = null;
    this.annotationCardEl = null;
    /** 点击图片放大的全屏查看器（单例，复用同一浮层） */
    this.imageViewerEl = null;
    this.lastSelectedCfiRange = "";
    this.lastSelectedText = "";
    this.searchInputEl = null;
    this.searchResultsEl = null;
    this.searchTimer = null;
    this.searchDebounce = () => {
      if (this.searchTimer !== null) {
        window.clearTimeout(this.searchTimer);
      }
      this.searchTimer = window.setTimeout(() => {
        this.searchTimer = null;
        void this.performSearch();
      }, 300);
    };
    this.canvasSendBtn = null;
    this.documentKeyHandler = null;
    // ---- 定时器 / 追踪 ----
    this.readingTimeSeconds = 0;
    this.readingTimeFlushTimer = null;
    this.progressSaveTimer = null;
    /**
     * 上次落盘进度的快照键。
     * 视口变化（如移动端软键盘收起）会让 foliate 重排并连续发出 relocate，
     * 但位置与阅读时长都没变，重复写盘纯属噪音，直接跳过。
     */
    this.lastProgressSaveKey = "";
    this.wheelDebounceTimer = null;
    this.visibilityHandler = null;
    this.blurHandler = null;
    this.focusHandler = null;
    this.lastFlushTimestamp = 0;
    /** 已注入禁止选中 CSS 的 section doc 集合 */
    this.selectionLockStyleEls = /* @__PURE__ */ new WeakSet();
    // ---- 手机端沉浸式导航栏（隐藏 Obsidian 底部 .mobile-navbar）----
    this.navHidden = false;
    this.lastScrollPos = 0;
    this.lastScrollFlipTime = 0;
    /** 隐藏后净上滑累计距离（px），达到阈值才恢复导航栏，防误触 */
    this.navUpAccum = 0;
    /** 显示后净下滑累计距离（px），达到阈值才隐藏导航栏（迟滞防抖动，见 NAV_HIDE_SCROLL_THRESHOLD） */
    this.navDownAccum = 0;
    this.scrollHideRenderer = null;
    this.handleReaderScroll = () => {
      if (!this.pluginSettings.epubHideMobileNavbar || !import_obsidian18.Platform.isMobile) {
        return;
      }
      if (!this.containerEl.isShown()) {
        return;
      }
      const renderer = this.scrollHideRenderer;
      const start = Number(renderer?.start ?? 0);
      if (!Number.isFinite(start)) {
        return;
      }
      const delta = start - this.lastScrollPos;
      this.lastScrollPos = start;
      if (delta === 0) {
        return;
      }
      const now = Date.now();
      if (now - this.lastScrollFlipTime < 200) {
        return;
      }
      this.lastScrollFlipTime = now;
      if (this.navHidden) {
        if (delta < 0) {
          this.navUpAccum += -delta;
          this.navDownAccum = 0;
          if (this.navUpAccum >= NAV_SHOW_SCROLL_THRESHOLD) {
            this.resetNavAccum();
            this.setNavHidden(false);
          }
        } else {
          this.navDownAccum += delta;
          this.navUpAccum = 0;
        }
      } else {
        if (delta > 0) {
          this.navDownAccum += delta;
          this.navUpAccum = 0;
          if (this.navDownAccum >= NAV_HIDE_SCROLL_THRESHOLD) {
            this.resetNavAccum();
            this.setNavHidden(true);
          }
        } else {
          this.navUpAccum += -delta;
          this.navDownAccum = 0;
        }
      }
    };
    /**
     * 销毁当前浮动上下文菜单。
     */
    this.contextMenuOutsideHandler = null;
    this.handleFoliateLoad = async (event) => {
      const detail = event.detail;
      const doc = detail?.doc;
      if (!doc) {
        return;
      }
      const index = typeof detail.index === "number" ? detail.index : this.currentSectionIndex;
      this.loadedSectionDocs.set(doc, index);
      this.currentLoadedDoc = doc;
      stripScriptsFromDocument(doc);
      await inlineBlockedStylesheets({ document: doc });
      this.attachSelectionListeners(doc);
      this.attachTapPaging(doc);
      if (this.pluginSettings.annotationLocked && doc.head && !this.selectionLockStyleEls.has(doc)) {
        const style2 = doc.createElement("style");
        style2.id = "yh-selection-lock";
        style2.textContent = SELECTION_LOCK_CSS;
        doc.head.appendChild(style2);
        this.selectionLockStyleEls.add(doc);
      }
      this.handleRendered();
      this.maybeMeasureBodyFontScale(doc);
    };
    this.handleFoliateRelocate = (event) => {
      this.handleRelocated(event.detail ?? {});
    };
    this.handleFoliateDrawAnnotation = (event) => {
      const detail = event.detail;
      if (!detail?.annotation || typeof detail.draw !== "function") {
        return;
      }
      const color = detail.annotation.color ?? this.pluginSettings.defaultHighlightColor;
      const style2 = detail.annotation.style ?? this.pluginSettings.epubHighlightStyle;
      detail.draw((rects) => this.createAnnotationOverlay(rects, color, style2));
    };
    this.handleFoliateShowAnnotation = (event) => {
      const detail = event.detail;
      if (!detail?.value) {
        return;
      }
      this.showAnnotationCard(detail.value, detail.index, detail.range);
    };
    /** 同一 href 在短时间内的失败提示去重（双通道会对同一次点击各触发一次）。 */
    this.linkNoticeHref = "";
    this.linkNoticeAt = 0;
    /**
     * 失败才提示，成功零提示（符合 AGENTS）。给不用控制台的环境留观测点。
     */
    this.noticeLinkFailure = (reason, href) => {
      const now = Date.now();
      if (this.linkNoticeHref === href && now - this.linkNoticeAt < 2500) {
        return;
      }
      this.linkNoticeHref = href;
      this.linkNoticeAt = now;
      new import_obsidian18.Notice(`\u58A8\u5149\uFF1A\u8DF3\u8F6C\u5931\u8D25\uFF08${reason}\uFF09`);
    };
    /**
     * 自足的同文档片段跳转（href 形如 `#jz_1_1106`，多看格式脚注标记即此类）。
     *
     * 不再依赖 foliate 的 link → goTo 链路：那条链在运行期会被静默吞掉
     * （resolveNavigation 出错 / #canGoToIndex 不通过都无任何可见反馈）。
     * 这里直接 getElementById 拿元素，再调 foliate 自己的 scrollToAnchor
     * （view.js:574 就是这么用的，滚动/分页两种模式均支持）。
     *
     * 只接管 `#` 片段；非片段 href 返回 false 仍交 foliate 处理。
     * 调用方不 preventDefault/stopPropagation，让 foliate 也跑一遍互为备份
     * （重复滚动到同一元素是幂等 no-op）。
     *
     * 事件来自 iframe 文档（另一 realm），故全程不用 instanceof，只用
     * ownerDocument / duck-typing。
     *
     * @returns 是否已接管本次跳转
     */
    this.followFragmentLink = (a3, doc) => {
      const raw = a3.getAttribute("href") ?? "";
      if (!raw.startsWith("#")) {
        return false;
      }
      try {
        const fragment = raw.slice(1);
        let id = fragment;
        try {
          id = decodeURIComponent(fragment);
        } catch {
        }
        const el = doc.getElementById(id) ?? doc.querySelector(`[name="${CSS.escape(id)}"]`);
        if (!el) {
          this.noticeLinkFailure(`\u672A\u627E\u5230\u951A\u70B9 #${id}`, raw);
          return true;
        }
        if (el.getClientRects().length === 0) {
          this.noticeLinkFailure(`\u951A\u70B9 #${id} \u4E0D\u5728\u5E03\u5C40\u4E2D`, raw);
          return true;
        }
        const renderer = this.foliateView?.renderer;
        const index = renderer?.getContents?.().find((c2) => c2.doc === doc)?.index;
        if (typeof renderer?.scrollToAnchor === "function") {
          void renderer.scrollToAnchor(el);
          return true;
        }
        if (typeof renderer?.goTo === "function" && typeof index === "number") {
          void renderer.goTo({ index, anchor: () => el });
          return true;
        }
        this.noticeLinkFailure("\u6E32\u67D3\u5668\u4E0D\u652F\u6301 scrollToAnchor", raw);
      } catch (error) {
        this.noticeLinkFailure(
          error instanceof Error ? error.message : String(error),
          raw
        );
      }
      return true;
    };
    /**
     * foliate 的 link 事件通道：覆盖纯文字链接（如注解末尾的回跳链接），
     * 与红圆框走同一套修复。不 cancel 事件，foliate 自己的 goTo 照常执行。
     */
    this.handleFoliateLink = (event) => {
      try {
        const detail = event.detail;
        const anchor = detail?.a;
        const doc = anchor?.ownerDocument;
        if (anchor && doc) {
          this.followFragmentLink(anchor, doc);
        }
      } catch {
      }
    };
    this.store = options.store;
    this.pluginSettings = options.settings;
    this.refreshAnnotations = options.refreshAnnotations;
    this.saveSettings = options.saveSettings;
    this.onTocChanged = options.onTocChanged;
    this.tagSuggestions = options.tagSuggestions ?? (() => []);
    this.requestAiTagSuggestions = options.requestAiTagSuggestions ?? (() => Promise.resolve([]));
    this.cardActions = options.cardActions ?? {};
    this.themeManager = new EpubThemeManager();
    this.currentFlowMode = options.settings.epubDefaultFlow;
    this.currentFontSize = options.settings.epubFontSize;
    this.currentTheme = options.settings.epubReadingTheme;
  }
  /** 视图类型标识，供 Obsidian workspace 路由 */
  getViewType() {
    return EPUB_READER_VIEW_TYPE2;
  }
  /** leaf 标签页显示的标题 */
  getDisplayText() {
    return this.file?.basename ?? "EPUB Reader";
  }
  /** 声明此视图可以打开 EPUB 及 foliate 支持的所有电子书格式 */
  canAcceptExtension(extension) {
    return SUPPORTED_BOOK_EXTENSIONS.includes(extension.toLowerCase());
  }
  /** 视图打开时构建 DOM 骨架 */
  async onOpen() {
    this.containerEl.addClass("yh-epub-reader");
    this.buildLayout();
    this.startReadingTimeTracker();
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", (leaf) => {
        if (leaf?.view !== this || !this.foliateView) {
          return;
        }
        this.attachReaderScrollHide();
        this.baselineReaderScroll();
      })
    );
  }
  /** 视图关闭时释放 foliate 资源与定时器 */
  async onClose() {
    if (this.documentKeyHandler) {
      document.removeEventListener("keydown", this.documentKeyHandler);
      this.documentKeyHandler = null;
    }
    this.stopReadingTimeTracker();
    this.dismissContextMenu();
    this.closeImageViewer();
    this.destroyRendition();
  }
  // ================================================================
  // 文件加载（FileView 核心）
  // ================================================================
  /**
   * Obsidian FileView 文件加载钩子。
   * 读取 EPUB 二进制内容 → foliate-js 解析 → 渲染 → 恢复进度。
   *
   * @param file - 用户打开的 EPUB TFile
   */
  async onLoadFile(file) {
    this.maxSeenPercent = 0;
    this.clampedToEnd = false;
    this.stableCountAtEnd = 0;
    this.readCheckpointMask = 0;
    this.lastRelocatedFraction = 0;
    this.bodyFontScaled = false;
    this.bodyScaleMeasured = false;
    this.tocEntries = [];
    this.currentTocHref = "";
    this.currentSectionIndex = 0;
    this.currentChapter = "";
    this.onTocChanged();
    this.destroyRendition();
    this.bookReady = false;
    this.pendingCfi = null;
    try {
      const arrayBuffer = await this.app.vault.readBinary(file);
      this.foliateView = await createFoliateView(this.readerContainerEl);
      this.configureFoliateView(this.foliateView);
      this.registerFoliateEvents(this.foliateView);
      await openBookFromBuffer(this.foliateView, arrayBuffer, file.name);
      this.attachReaderScrollHide();
      this.applyFoliateLayout();
      this.tocEntries = this.buildFoliateTocEntries(this.foliateView.book?.toc ?? []);
      this.onTocChanged();
      this.applyFoliateAppearance();
      await this.restoreProgress();
      this.baselineReaderScroll();
      this.renderToolbar();
      this.renderSidebar();
      this.bookReady = true;
      const pending = this.pendingCfi;
      this.pendingCfi = null;
      if (pending) {
        void this.performAnnotationJump(pending);
      }
    } catch (error) {
      this.bookReady = false;
      this.pendingCfi = null;
      console.error("yh-inklight: EPUB load failed", error);
      new import_obsidian18.Notice(`\u58A8\u5149 EPUB \u52A0\u8F7D\u5931\u8D25: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  /**
   * Obsidian FileView 文件卸载钩子。
   * flush 阅读时间并销毁 foliate-view。
   *
   * @param _file - 即将卸载的 TFile（未使用）
   */
  async onUnloadFile(_file2) {
    await this.flushReadingTime();
    await this.saveCurrentProgress();
    this.destroyRendition();
  }
  // ================================================================
  // 布局构建
  // ================================================================
  /**
   * 安卓 WebView 处于 edge-to-edge，系统导航条会压在视图底部，
   * 且 env(safe-area-inset-bottom) 因缺少 viewport-fit=cover 恒返回 0，
   * 故用设置值撑开底部留白，把进度条托离系统导航条。
   */
  applyContainerInset() {
    if (!import_obsidian18.Platform.isAndroidApp) {
      return;
    }
    const inset = Math.max(0, this.pluginSettings.epubMobileBottomInset);
    this.containerEl.style.setProperty("--yh-safe-bottom", `${inset}px`);
  }
  /**
   * 构建完整的 DOM 布局骨架：
   * 工具栏 → [侧边栏 | 阅读区] → 进度条
   */
  buildLayout() {
    this.containerEl.empty();
    if (import_obsidian18.Platform.isAndroidApp) {
      this.containerEl.style.setProperty("--yh-safe-top", "24px");
    }
    this.applyContainerInset();
    this.toolbarEl = this.containerEl.createDiv({ cls: "yh-epub-toolbar" });
    this.toolbarTitleRowEl = this.toolbarEl.createDiv({ cls: "yh-epub-toolbar-row" });
    this.toolbarControlsRowEl = this.toolbarEl.createDiv({ cls: "yh-epub-toolbar-row" });
    const body = this.containerEl.createDiv({ cls: "yh-epub-body" });
    this.sidebarContainerEl = body.createDiv({ cls: "yh-epub-sidebar" });
    this.sidebarContainerEl.toggleClass("is-open", this.sidebarOpen);
    const sidebarTabs = this.sidebarContainerEl.createDiv({ cls: "yh-epub-sidebar-tabs" });
    const tocTab = sidebarTabs.createEl("button", {
      cls: "yh-epub-sidebar-tab is-active",
      text: "\u76EE\u5F55",
      attr: { type: "button", "data-tab": "toc" }
    });
    tocTab.addEventListener("click", () => this.renderSidebar());
    this.sidebarContentEl = this.sidebarContainerEl.createDiv({ cls: "yh-epub-sidebar-content" });
    this.readerContainerEl = body.createDiv({ cls: "yh-epub-reader-area" });
    this.progressEl = this.containerEl.createDiv({ cls: "yh-epub-progress" });
    this.documentKeyHandler = (event) => this.handleKeydown(event);
    document.addEventListener("keydown", this.documentKeyHandler);
    this.readerContainerEl.addEventListener("wheel", (event) => this.handleWheel(event), { passive: false });
  }
  // ================================================================
  // 工具栏
  // ================================================================
  /**
   * 渲染工具栏：侧边栏切换、书名、字号、主题、翻页模式、导航按钮。
   */
  renderToolbar() {
    this.toolbarTitleRowEl.empty();
    this.toolbarControlsRowEl.empty();
    const toggleBtn = this.toolbarTitleRowEl.createEl("button", {
      cls: "yh-epub-toolbar-btn",
      attr: { type: "button", title: "\u5207\u6362\u4FA7\u8FB9\u680F", "aria-label": "\u5207\u6362\u4FA7\u8FB9\u680F" }
    });
    (0, import_obsidian18.setIcon)(toggleBtn, "menu");
    toggleBtn.addEventListener("click", () => this.toggleSidebar());
    this.toolbarTitleRowEl.createDiv({
      cls: "yh-epub-toolbar-title",
      text: this.file?.basename ?? ""
    });
    const fontSizeDec = this.toolbarControlsRowEl.createEl("button", {
      cls: "yh-epub-toolbar-btn",
      attr: { type: "button", title: "\u7F29\u5C0F\u5B57\u53F7", "aria-label": "\u7F29\u5C0F\u5B57\u53F7" },
      text: "A-"
    });
    fontSizeDec.addEventListener("click", () => this.changeFontSize(-1));
    const fontSizeInc = this.toolbarControlsRowEl.createEl("button", {
      cls: "yh-epub-toolbar-btn",
      attr: { type: "button", title: "\u653E\u5927\u5B57\u53F7", "aria-label": "\u653E\u5927\u5B57\u53F7" },
      text: "A+"
    });
    fontSizeInc.addEventListener("click", () => this.changeFontSize(1));
    this.renderThemeSwatches();
    const lockBtn = this.toolbarControlsRowEl.createEl("button", {
      cls: "yh-epub-toolbar-btn",
      attr: { type: "button", "aria-label": "\u6807\u6CE8\u5F00\u5173" }
    });
    const updateLockIcon = () => {
      const locked = this.pluginSettings.annotationLocked;
      (0, import_obsidian18.setIcon)(lockBtn, locked ? "lock" : "pen-line");
      lockBtn.title = locked ? "\u6807\u6CE8\u5DF2\u9501\u5B9A\uFF08\u70B9\u51FB\u89E3\u9501\uFF09" : "\u6807\u6CE8\u5DF2\u5F00\u542F\uFF08\u70B9\u51FB\u9501\u5B9A\uFF09";
      lockBtn.toggleClass("is-active", locked);
    };
    updateLockIcon();
    lockBtn.addEventListener("click", () => {
      this.pluginSettings.annotationLocked = !this.pluginSettings.annotationLocked;
      updateLockIcon();
      if (this.pluginSettings.annotationLocked) {
        this.applySelectionLock();
      } else {
        this.removeSelectionLock();
      }
      void this.saveSettings();
    });
    const searchBtn = this.toolbarControlsRowEl.createEl("button", {
      cls: "yh-epub-toolbar-btn",
      attr: { type: "button", title: "\u641C\u7D22\u5168\u6587", "aria-label": "\u641C\u7D22\u5168\u6587" }
    });
    (0, import_obsidian18.setIcon)(searchBtn, "search");
    searchBtn.addEventListener("click", () => this.toggleToolbarSearch());
    const flowBtn = this.toolbarControlsRowEl.createEl("button", {
      cls: "yh-epub-toolbar-btn",
      attr: { type: "button", title: this.currentFlowMode === "paginated" ? "\u5207\u6362\u4E3A\u6EDA\u52A8" : "\u5207\u6362\u4E3A\u5206\u9875" }
    });
    (0, import_obsidian18.setIcon)(flowBtn, this.currentFlowMode === "paginated" ? "lines-of-text" : "sheets-in-box");
    flowBtn.addEventListener("click", () => this.toggleFlowMode());
    const prevBtn = this.toolbarControlsRowEl.createEl("button", {
      cls: "yh-epub-toolbar-btn",
      attr: { type: "button", title: "\u4E0A\u4E00\u9875", "aria-label": "\u4E0A\u4E00\u9875" }
    });
    (0, import_obsidian18.setIcon)(prevBtn, "chevron-left");
    prevBtn.addEventListener("click", () => this.prevPage());
    const nextBtn = this.toolbarControlsRowEl.createEl("button", {
      cls: "yh-epub-toolbar-btn",
      attr: { type: "button", title: "\u4E0B\u4E00\u9875", "aria-label": "\u4E0B\u4E00\u9875" }
    });
    (0, import_obsidian18.setIcon)(nextBtn, "chevron-right");
    nextBtn.addEventListener("click", () => this.nextPage());
  }
  /**
   * 在工具栏中渲染主题色块选择器，点击切换阅读主题。
   */
  renderThemeSwatches() {
    const container = this.toolbarControlsRowEl.createDiv({ cls: "yh-epub-theme-swatches" });
    for (const theme of EPUB_READING_THEMES) {
      const swatch = container.createEl("button", {
        cls: "yh-epub-theme-swatch",
        attr: {
          type: "button",
          title: theme.label,
          "aria-label": `\u4E3B\u9898: ${theme.label}`,
          "data-theme": theme.id
        }
      });
      swatch.style.background = theme.swatch;
      swatch.toggleClass("is-active", theme.id === this.currentTheme);
      swatch.addEventListener("click", () => this.switchTheme(theme.id));
    }
  }
  // ================================================================
  // 侧边栏
  // ================================================================
  /**
   * 切换侧边栏显示/隐藏。
   */
  toggleSidebar() {
    this.sidebarOpen = !this.sidebarOpen;
    this.sidebarContainerEl.toggleClass("is-open", this.sidebarOpen);
    if (this.sidebarOpen) {
      this.renderSidebar();
    }
  }
  /**
   * 渲染侧边栏内容（目录）。
   * 标注已统一到「墨光批注」共用面板，此处仅保留目录导航。
   */
  renderSidebar() {
    this.sidebarContentEl.empty();
    this.renderTocList();
    this.renderBookmarkList();
  }
  /**
   * 当前应高亮的目录条目下标（-1 表示无）。
   * 内嵌侧边栏目录与左侧栏目录视图共用此逻辑，保证两边高亮一致。
   */
  getActiveTocIndex() {
    if (this.tocEntries.length === 0) {
      return -1;
    }
    const hrefMatch = this.currentTocHref ? this.tocEntries.findIndex((e3) => e3.href === this.currentTocHref) : -1;
    if (hrefMatch >= 0) {
      return hrefMatch;
    }
    const isSingleSection = this.tocEntries.every((e3) => e3.spineIndex === this.tocEntries[0].spineIndex);
    let activeIndex = -1;
    for (let i3 = 0; i3 < this.tocEntries.length; i3++) {
      const entry = this.tocEntries[i3];
      const isCurrent = isSingleSection ? entry.label === (this.currentChapter || "").trim() : entry.spineIndex <= this.currentSectionIndex;
      if (isCurrent) {
        activeIndex = i3;
      }
    }
    return activeIndex;
  }
  /** 目录条目快照（供左侧栏目录视图渲染）。 */
  getTocEntries() {
    return this.tocEntries;
  }
  /**
   * 渲染目录列表，点击条目跳转到对应章节。
   */
  renderTocList() {
    if (this.tocEntries.length === 0) {
      this.sidebarContentEl.createDiv({ cls: "yh-epub-empty", text: "\u672A\u627E\u5230\u76EE\u5F55\u4FE1\u606F\u3002" });
      return;
    }
    const list = this.sidebarContentEl.createDiv({ cls: "yh-epub-toc-list" });
    const activeIndex = this.getActiveTocIndex();
    for (let i3 = 0; i3 < this.tocEntries.length; i3++) {
      const entry = this.tocEntries[i3];
      const item = list.createEl("button", {
        cls: `yh-epub-toc-item${i3 === activeIndex ? " is-current" : ""}`,
        text: entry.label,
        attr: { type: "button" }
      });
      item.addEventListener("click", () => this.navigateToSpineIndex(entry));
    }
    if (activeIndex >= 0) {
      const activeEl = list.children[activeIndex];
      setTimeout(() => activeEl?.scrollIntoView({ block: "center" }), 50);
    }
  }
  // ================================================================
  // 书签（Phase 4-B P2）
  // ================================================================
  /**
   * 检查当前 CFI 是否已有书签。
   */
  hasCurrentCfiBookmark() {
    if (!this.file || !this.currentCfi) {
      return false;
    }
    const document2 = this.store.getCachedDocument(this.file.path);
    if (!document2) {
      return false;
    }
    return document2.bookmarks.some((bm) => bm.type === "epub-bookmark" && bm.position === this.currentCfi);
  }
  /**
   * 切换书签：若当前 CFI 已有则移除，否则添加。
   */
  async toggleBookmark() {
    if (!this.file || !this.currentCfi) {
      return;
    }
    const document2 = this.store.getCachedDocument(this.file.path);
    if (!document2) {
      return;
    }
    const existing = document2.bookmarks.find(
      (bm) => bm.type === "epub-bookmark" && bm.position === this.currentCfi
    );
    if (existing) {
      await this.store.removeBookmark(this.file, existing.id);
      new import_obsidian18.Notice("\u5DF2\u79FB\u9664\u4E66\u7B7E");
    } else {
      const bookmark = {
        id: crypto.randomUUID(),
        type: "epub-bookmark",
        label: this.currentChapter || "\u5F53\u524D\u4F4D\u7F6E",
        position: this.currentCfi,
        chapter: this.currentChapter || void 0,
        color: this.pluginSettings.defaultHighlightColor,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      await this.store.addBookmark(this.file, bookmark);
      new import_obsidian18.Notice("\u5DF2\u6DFB\u52A0\u4E66\u7B7E");
    }
    this.refreshAnnotations();
  }
  /**
   * 在侧边栏底部渲染书签列表，点击跳转到对应 CFI。
   */
  renderBookmarkList() {
    if (!this.file) {
      return;
    }
    const document2 = this.store.getCachedDocument(this.file.path);
    const bookmarks = document2?.bookmarks.filter((bm) => bm.type === "epub-bookmark") ?? [];
    if (bookmarks.length === 0) {
      return;
    }
    const section = this.sidebarContentEl.createDiv({ cls: "yh-epub-bookmark-section" });
    section.createDiv({ cls: "yh-epub-bookmark-title", text: "\u{1F4D1} \u4E66\u7B7E" });
    const list = section.createDiv({ cls: "yh-epub-bookmark-list" });
    for (const bm of bookmarks) {
      const item = list.createEl("button", {
        cls: "yh-epub-bookmark-item",
        attr: { type: "button", title: bm.chapter ?? "" }
      });
      item.createSpan({ cls: "yh-epub-bookmark-label", text: bm.label.trim() || "\u4E66\u7B7E" });
      const delBtn = item.createEl("button", {
        cls: "yh-epub-bookmark-del",
        attr: { type: "button", title: "\u5220\u9664\u4E66\u7B7E" },
        text: "\u2715"
      });
      delBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        void this.store.removeBookmark(this.file, bm.id).then(() => {
          this.renderSidebar();
          this.refreshAnnotations();
        });
      });
      item.createSpan({ cls: "yh-epub-bookmark-time", text: this.formatBookmarkDate(bm.createdAt) });
      item.addEventListener("click", () => {
        if (this.foliateView) {
          void this.foliateView.goTo(bm.position);
        }
      });
    }
  }
  formatBookmarkDate(iso) {
    try {
      const d2 = new Date(iso);
      const pad = (n3) => String(n3).padStart(2, "0");
      return `${pad(d2.getMonth() + 1)}-${pad(d2.getDate())} ${pad(d2.getHours())}:${pad(d2.getMinutes())}`;
    } catch {
      return "";
    }
  }
  // ================================================================
  // foliate 事件注册
  // ================================================================
  /**
   * 配置 foliate-view 的布局属性。
   */
  configureFoliateView(view) {
    const element = view;
    element.addClass("yh-epub-foliate-view");
    element.setAttribute("flow", this.currentFlowMode);
    element.setAttribute("margin", this.currentFlowMode === "paginated" ? "28px" : "0px");
    element.setAttribute("gap", "8%");
    element.setAttribute("max-inline-size", "760px");
  }
  /**
   * 注册 foliate 事件：section load、位置变更、标注绘制、标注点击。
   */
  registerFoliateEvents(view) {
    view.addEventListener("load", this.handleFoliateLoad);
    view.addEventListener("relocate", this.handleFoliateRelocate);
    view.addEventListener("draw-annotation", this.handleFoliateDrawAnnotation);
    view.addEventListener("show-annotation", this.handleFoliateShowAnnotation);
    view.addEventListener("link", this.handleFoliateLink);
  }
  // ================================================================
  // 手机端沉浸式导航栏（复刻核心 Full screen 行为，仅对本视图生效）
  // ================================================================
  /**
   * 监听 foliate 渲染器的滚动事件：foliate-view 内部的 foliate-paginator
   * 在容器滚动时派发 scroll，并暴露 start（当前滚动偏移）getter。
   * 须在书打开、renderer 创建之后调用。
   */
  attachReaderScrollHide() {
    if (!this.foliateView) {
      return;
    }
    const renderer = this.foliateView.renderer;
    if (!renderer || renderer === this.scrollHideRenderer) {
      return;
    }
    if (this.scrollHideRenderer) {
      this.scrollHideRenderer.removeEventListener("scroll", this.handleReaderScroll);
    }
    this.scrollHideRenderer = renderer;
    renderer.addEventListener("scroll", this.handleReaderScroll);
  }
  /** 重置导航栏显示/隐藏的双向滚动累计器 */
  resetNavAccum() {
    this.navUpAccum = 0;
    this.navDownAccum = 0;
  }
  /** 基线化滚动位置：恢复进度/加载完成后调用，避免程序化滚动误触发隐藏导航栏。 */
  baselineReaderScroll() {
    const renderer = this.scrollHideRenderer;
    const start = Number(renderer?.start ?? 0);
    if (Number.isFinite(start)) {
      this.lastScrollPos = start;
    }
    this.resetNavAccum();
    this.lastScrollFlipTime = 0;
  }
  setNavHidden(hidden) {
    if (this.navHidden === hidden) {
      return;
    }
    this.navHidden = hidden;
    document.body.toggleClass("yh-epub-nav-hidden", hidden);
  }
  // ================================================================
  // 安全处理
  // ================================================================
  // （安全过滤已在 foliate load 事件中处理）
  // ================================================================
  // 选区事件 & 上下文菜单
  // ================================================================
  /**
   * 处理 foliate 文本选区事件。
   * 记录选区 CFI 和文本，在选区位置显示浮动上下文菜单。
   *
   * @param cfiRange - foliate 由 Range 生成的 CFI 范围字符串
   * @param doc - foliate load 事件提供的 section document
   */
  handleTextSelected(snapshot) {
    if (!snapshot.text) {
      this.dismissContextMenu();
      return;
    }
    this.lastSelectedCfiRange = snapshot.cfiRange;
    this.lastSelectedText = snapshot.text;
    this.showContextMenu(
      snapshot.rect.left,
      snapshot.rect.top + snapshot.rect.height,
      snapshot.text,
      snapshot.cfiRange
    );
  }
  /**
   * 在指定位置显示浮动上下文菜单。
   * 包含 5 色画线圆点、标注按钮和 AI 按钮（预留）。
   *
   * @param left - 菜单左侧像素位置（相对于视口）
   * @param top - 菜单顶部像素位置（相对于视口）
   * @param text - 选中的文本内容
   * @param cfiRange - 选区的 CFI 范围
   */
  showContextMenu(left, top, text, cfiRange) {
    this.dismissContextMenu();
    const menu = document.body.createDiv({ cls: "yh-epub-context-menu" });
    const colorRow = menu.createDiv({ cls: "yh-epub-context-colors" });
    for (const color of ANNOTATION_COLORS) {
      const dot = colorRow.createEl("button", {
        cls: `yh-epub-context-dot yh-dot--${color}`,
        attr: {
          type: "button",
          title: COLOR_LABELS[color],
          "aria-label": `${COLOR_LABELS[color]}\u753B\u7EBF`
        }
      });
      dot.style.background = EPUB_COLOR_MAP[color];
      dot.addEventListener("click", () => {
        void this.createHighlight(color, cfiRange, text);
        this.dismissContextMenu();
      });
    }
    const noteBtn = menu.createEl("button", {
      cls: "yh-epub-context-note-btn",
      attr: { type: "button", title: "\u6DFB\u52A0\u6807\u6CE8" },
      text: "\u{1F4DD}"
    });
    noteBtn.addEventListener("click", () => {
      void this.openNoteModal(cfiRange, text);
      this.dismissContextMenu();
    });
    const aiBtn = menu.createEl("button", {
      cls: "yh-epub-context-ai-btn",
      attr: { type: "button", title: "AI \u52A9\u624B", "aria-label": "AI \u52A9\u624B" },
      text: "\u2728"
    });
    aiBtn.addEventListener("click", () => {
      this.dismissContextMenu();
      this.openAiModal(cfiRange, text);
    });
    const safeTop = parseInt(getComputedStyle(this.containerEl).getPropertyValue("--yh-safe-top")) || 0;
    const safeBottom = parseInt(getComputedStyle(this.containerEl).getPropertyValue("--yh-safe-bottom")) || 0;
    const menuHeight = menu.getBoundingClientRect().height || 40;
    const clampedLeft = Math.max(8, Math.min(left, window.innerWidth - 260));
    const spaceBelow = window.innerHeight - top - safeBottom;
    const clampedTop = spaceBelow >= menuHeight + 20 ? Math.max(8 + safeTop, top + 20) : Math.max(8 + safeTop, top - menuHeight - 20);
    menu.style.left = `${clampedLeft}px`;
    menu.style.top = `${clampedTop}px`;
    document.body.appendChild(menu);
    this.contextMenuEl = menu;
    this.contextMenuOutsideHandler = (ev) => {
      if (this.contextMenuEl && ev.target instanceof Node && !this.contextMenuEl.contains(ev.target)) {
        this.dismissContextMenu();
      }
    };
    window.setTimeout(() => {
      if (this.contextMenuOutsideHandler) {
        document.addEventListener("pointerdown", this.contextMenuOutsideHandler, true);
      }
    }, 0);
  }
  dismissContextMenu() {
    if (this.contextMenuOutsideHandler) {
      document.removeEventListener("pointerdown", this.contextMenuOutsideHandler, true);
      this.contextMenuOutsideHandler = null;
    }
    if (this.contextMenuEl) {
      this.contextMenuEl.remove();
      this.contextMenuEl = null;
    }
  }
  // ================================================================
  // 图片查看
  // ================================================================
  /** 打开全屏图片查看器（复用单例浮层）。 */
  showImageZoom(src, alt) {
    if (!this.imageViewerEl) {
      this.imageViewerEl = new EpubImageViewer();
    }
    this.imageViewerEl.open(src, alt);
  }
  /** 关闭全屏图片查看器。 */
  closeImageViewer() {
    this.imageViewerEl?.close();
    this.imageViewerEl = null;
  }
  // ================================================================
  // 标注 CRUD
  // ================================================================
  /**
   * 在当前选区创建指定颜色的高亮标注。
   * 将标注保存到 sidecar 并渲染到 foliate 高亮层。
   *
   * @param color - 高亮颜色
   * @param cfiRange - CFI 范围
   * @param text - 选中的文本
   */
  async createHighlight(color, cfiRange, text) {
    if (!this.file || !this.foliateView) {
      return;
    }
    const chapter = this.currentChapter;
    const style2 = this.pluginSettings.epubHighlightStyle;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const id = crypto.randomUUID();
    const annotation = {
      id,
      type: "epub-highlight",
      color,
      style: style2,
      anchor: { cfiRange, chapter, selectedText: text },
      createdAt: now
    };
    try {
      await this.store.addEpubHighlight(this.file, annotation);
      this.renderAnnotationOnRendition(annotation);
      this.renderSidebar();
      this.refreshAnnotations();
      requestAnimationFrame(() => {
        const docs = this.foliateView?.renderer?.getContents?.() ?? [];
        for (const c2 of docs) {
          c2.doc?.getSelection?.()?.removeAllRanges();
        }
      });
    } catch (error) {
      console.error("yh-inklight: EPUB highlight creation failed", error);
      new import_obsidian18.Notice("\u753B\u7EBF\u521B\u5EFA\u5931\u8D25");
    }
  }
  /**
   * 打开 AI 助手弹窗。回复不落盘，用户点「存为便签」时才转入既有标注流程。
   *
   * @param cfiRange - CFI 范围
   * @param text - 选中的文本
   */
  openAiModal(cfiRange, text) {
    if (!this.file || !this.foliateView) {
      return;
    }
    new EpubAiModal(this.app, text, this.pluginSettings, (note) => {
      void this.openNoteModal(cfiRange, text, note);
    }).open();
  }
  /**
   * 打开标注弹窗，让用户输入笔记内容后保存为 EpubCommentAnnotation。
   *
   * @param cfiRange - CFI 范围
   * @param text - 选中的文本
   * @param initialNote - 预填内容（AI 回复等），用户仍可编辑后再保存
   */
  openNoteModal(cfiRange, text, initialNote) {
    if (!this.file || !this.foliateView) {
      return;
    }
    const chapter = this.currentChapter;
    new EpubNoteModal(
      this.app,
      text,
      {
        note: initialNote ?? "",
        color: this.pluginSettings.defaultHighlightColor,
        style: this.pluginSettings.epubHighlightStyle
      },
      async (result) => {
        const note = result.note.trim();
        if (!note && result.tags.length === 0) {
          return;
        }
        const now = (/* @__PURE__ */ new Date()).toISOString();
        if (!note) {
          const highlight = {
            id: crypto.randomUUID(),
            type: "epub-highlight",
            color: result.color,
            style: result.style,
            anchor: { cfiRange, chapter, selectedText: text },
            createdAt: now,
            tags: [...result.tags]
          };
          try {
            await this.store.addEpubHighlight(this.file, highlight);
            this.renderAnnotationOnRendition(highlight);
            this.renderSidebar();
            this.refreshAnnotations();
            this.clearRenditionSelection();
          } catch (error) {
            console.error("yh-inklight: EPUB highlight creation failed", error);
            new import_obsidian18.Notice("\u6807\u6CE8\u521B\u5EFA\u5931\u8D25");
          }
          return;
        }
        const annotation = {
          id: crypto.randomUUID(),
          type: "epub-comment",
          color: result.color,
          style: result.style,
          anchor: { cfiRange, chapter, selectedText: text },
          note,
          // 保留用户在 modal 选择的分类（insight/question/reminder），否则字段丢失
          noteType: result.noteType,
          createdAt: now,
          collapsed: false,
          author: this.pluginSettings.defaultAuthor,
          updatedAt: now,
          replies: [],
          resolved: false,
          ...result.tags.length > 0 ? { tags: [...result.tags] } : {}
        };
        try {
          await this.store.addEpubComment(this.file, annotation);
          this.renderAnnotationOnRendition(annotation);
          this.renderSidebar();
          this.refreshAnnotations();
          this.clearRenditionSelection();
        } catch (error) {
          console.error("yh-inklight: EPUB comment creation failed", error);
          new import_obsidian18.Notice("\u6807\u6CE8\u521B\u5EFA\u5931\u8D25");
        }
      },
      void 0,
      this.tagSuggestions()
    ).open();
  }
  /** 清掉 iframe 内选区 → 触发 selectionchange → 关闭标注框 */
  clearRenditionSelection() {
    requestAnimationFrame(() => {
      const docs = this.foliateView?.renderer?.getContents?.() ?? [];
      for (const c2 of docs) {
        c2.doc?.getSelection?.()?.removeAllRanges();
      }
    });
  }
  /**
   * 将单个标注渲染到 foliate 的高亮层。
   * 根据 EpubHighlightStyle 选择填充/下划线/波浪线样式。
   *
   * @param annotation - 高亮或评论标注
   */
  renderAnnotationOnRendition(annotation) {
    if (!this.foliateView) {
      return;
    }
    const meta = {
      // 历史 CFI 失效时按原文内容兜底得到的修正值优先；否则用 sidecar 原值
      value: this.cfiOverrides.get(annotation.id) ?? annotation.anchor.cfiRange,
      id: annotation.id,
      color: annotation.color,
      style: annotation.style
    };
    this.renderedAnnotationMeta.set(annotation.id, meta);
    void this.foliateView.addAnnotation(meta);
  }
  /**
   * 恢复已保存的所有标注到 foliate 高亮层。
   * 在 book 加载完成后调用。
   */
  restoreAnnotations() {
    if (!this.file || !this.foliateView) {
      return;
    }
    const document2 = this.store.getCachedDocument(this.file.path);
    if (!document2) {
      return;
    }
    for (const highlight of document2.epubHighlights) {
      this.renderAnnotationOnRendition(highlight);
    }
    for (const comment of document2.epubComments) {
      this.renderAnnotationOnRendition(comment);
    }
  }
  /**
   * 删除指定标注并从 foliate 高亮层移除。
   *
   * @param annotationId - 要删除的标注 ID
   */
  async deleteAnnotation(annotationId) {
    if (!this.file) {
      return;
    }
    try {
      const document2 = this.store.getCachedDocument(this.file.path);
      const annotation = document2 ? [...document2.epubHighlights, ...document2.epubComments].find((item) => item.id === annotationId) : null;
      await this.store.removeAnnotation(this.file, annotationId);
      if (annotation) {
        this.removeFoliateAnnotation(annotation);
      }
      this.refreshRenditionAnnotations();
      this.renderSidebar();
      this.refreshAnnotations();
    } catch (error) {
      console.error("yh-inklight: EPUB annotation deletion failed", error);
      new import_obsidian18.Notice("\u6807\u6CE8\u5220\u9664\u5931\u8D25");
    }
  }
  /**
   * 清除 foliate 上所有标注高亮，然后重新渲染已保存的标注。
   * 用于标注增删后的全量刷新。
   */
  refreshRenditionAnnotations() {
    if (!this.foliateView || !this.file) {
      return;
    }
    for (const meta of this.renderedAnnotationMeta.values()) {
      try {
        this.foliateView.deleteAnnotation(meta);
      } catch {
      }
    }
    this.renderedAnnotationMeta.clear();
    this.restoreAnnotations();
  }
  // ================================================================
  // 位置事件 & 进度
  // ================================================================
  /**
   * 处理 foliate relocate 事件。
   * 更新当前章节、百分比、进度条显示，并触发进度保存。
   *
   * @param detail - foliate relocate event detail
   */
  handleRelocated(detail) {
    const cfi = normalizeCfi(detail?.cfi);
    const rawPercent = normalizePercent(detail?.fraction ?? this.currentPercent);
    const spineIndex = typeof detail.section?.current === "number" ? detail.section.current : this.currentSectionIndex;
    const prevTocHref = this.currentTocHref;
    const prevSectionIndex = this.currentSectionIndex;
    const prevChapter = this.currentChapter;
    if (rawPercent > this.maxSeenPercent) {
      this.maxSeenPercent = rawPercent;
      this.clampedToEnd = false;
      this.stableCountAtEnd = 0;
    }
    const isLast = detail.section != null && detail.section.current >= detail.section.total - 1;
    if (!this.clampedToEnd && isLast && rawPercent >= 0.95) {
      if (rawPercent >= this.maxSeenPercent) {
        this.stableCountAtEnd++;
        if (this.stableCountAtEnd >= 3) {
          this.clampedToEnd = true;
        }
      } else {
        this.stableCountAtEnd = 0;
      }
    }
    if (this.clampedToEnd && rawPercent < this.maxSeenPercent - 0.05) {
      this.clampedToEnd = false;
      this.stableCountAtEnd = 0;
    }
    if (rawPercent < 0.15) {
      this.maxSeenPercent = 0;
      this.stableCountAtEnd = 0;
      this.clampedToEnd = false;
      this.completedThisCycle = false;
      this.readCheckpointMask = 0;
    }
    const percent = this.clampedToEnd ? 1 : rawPercent;
    const prevMask = this.readCheckpointMask;
    const isJump = Math.abs(rawPercent - this.lastRelocatedFraction) > READ_CHECKPOINTS_JUMP_DELTA;
    this.lastRelocatedFraction = rawPercent;
    let newMask = prevMask;
    if (!isJump && !this.completedThisCycle) {
      for (let i3 = 0; i3 < READ_CHECKPOINTS.length - 1; i3++) {
        const cp = READ_CHECKPOINTS[i3];
        if (rawPercent >= cp.lo && (cp.hi === void 0 || rawPercent < cp.hi)) {
          newMask |= 1 << i3;
        }
      }
      if (this.clampedToEnd || rawPercent >= READ_CHECKPOINTS[READ_CHECKPOINTS.length - 1].lo) {
        newMask |= 1 << READ_CHECKPOINTS.length - 1;
      }
    }
    if ((newMask & READ_CHECKPOINTS_ALL_MASK) === READ_CHECKPOINTS_ALL_MASK && !this.completedThisCycle) {
      this.currentReadCount++;
      this.completedThisCycle = true;
      this.readCheckpointMask = 0;
    } else {
      this.readCheckpointMask = newMask;
    }
    this.currentCfi = cfi || this.currentCfi;
    this.currentSectionIndex = Number.isFinite(spineIndex) ? spineIndex : 0;
    this.currentTocHref = detail?.tocItem?.href ?? "";
    this.currentChapter = detail?.tocItem?.label ?? resolveChapterLabel(this.tocEntries, this.currentSectionIndex);
    this.currentPercent = percent;
    this.updateProgressBar(percent);
    this.debouncedSaveProgress(this.currentCfi, percent);
    if (prevTocHref !== this.currentTocHref || prevSectionIndex !== this.currentSectionIndex || prevChapter !== this.currentChapter) {
      this.onTocChanged();
      if (this.sidebarOpen) {
        this.renderSidebar();
      }
    }
  }
  /**
   * 更新底部进度条的填充和文本。
   *
   * @param percent - 当前进度百分比（0-1）
   */
  updateProgressBar(percent) {
    this.progressEl.empty();
    const bar = this.progressEl.createDiv({ cls: "yh-epub-progress-bar" });
    bar.createDiv({
      cls: "yh-epub-progress-fill"
    });
    const fill = bar.querySelector(".yh-epub-progress-fill");
    if (fill) {
      fill.style.width = `${Math.round(percent * 100)}%`;
      const readIdx = Math.min(this.currentReadCount + 1, 6);
      fill.classList.add(`read-${readIdx}`);
    }
    const percentText = `${Math.round(percent * 100)}%`;
    const remaining = this.formatRemainingTime();
    this.progressEl.createDiv({
      cls: "yh-epub-progress-text",
      text: remaining ? `${percentText}  \xB7  ${remaining}` : percentText
    });
  }
  /**
   * 格式化剩余阅读时间文本。
   * 基于已用阅读时间和当前百分比进行估算。
   *
   * @returns 剩余时间字符串，如 "剩余约 23 分钟"；若数据不足则返回空字符串
   */
  formatRemainingTime() {
    if (this.currentPercent <= 0.01 || this.readingTimeSeconds < 60) {
      return "";
    }
    const remainingFraction = 1 - this.currentPercent;
    if (remainingFraction <= 0) {
      return "\u5DF2\u8BFB\u5B8C";
    }
    const estimatedRemainingSeconds = this.readingTimeSeconds / this.currentPercent * remainingFraction;
    const estimatedRemainingMinutes = Math.round(estimatedRemainingSeconds / 60);
    if (estimatedRemainingMinutes < 1) {
      return "\u5269\u4F59\u4E0D\u5230 1 \u5206\u949F";
    }
    return `\u5269\u4F59\u7EA6 ${estimatedRemainingMinutes} \u5206\u949F`;
  }
  /**
   * 防抖保存阅读进度。
   * 避免高频 relocated 事件导致过多的磁盘写入。
   *
   * @param cfi - 当前位置的 CFI 字符串
   * @param percent - 当前进度百分比
   */
  debouncedSaveProgress(cfi, percent) {
    if (this.progressSaveTimer !== null) {
      window.clearTimeout(this.progressSaveTimer);
    }
    this.progressSaveTimer = window.setTimeout(() => {
      this.progressSaveTimer = null;
      void this.saveCurrentProgress(cfi, percent);
    }, PROGRESS_SAVE_DEBOUNCE_MS);
  }
  /**
   * 立即保存当前阅读进度到 sidecar。
   *
   * @param cfiOverride - 可选的 CFI 覆盖值
   * @param percentOverride - 可选的百分比覆盖值
   */
  async saveCurrentProgress(cfiOverride, percentOverride) {
    if (!this.file) {
      return;
    }
    const cfi = cfiOverride ?? this.currentCfi;
    const percent = percentOverride ?? this.currentPercent;
    if (!cfi && percent <= 0) {
      return;
    }
    const saveKey = [
      cfi,
      percent.toFixed(4),
      this.readingTimeSeconds,
      this.currentReadCount,
      this.readCheckpointMask,
      this.completedThisCycle ? 1 : 0
    ].join("|");
    if (saveKey === this.lastProgressSaveKey) {
      return;
    }
    const progress = {
      cfi,
      chapter: this.currentChapter,
      percent,
      lastRead: (/* @__PURE__ */ new Date()).toISOString(),
      readingTimeSeconds: this.readingTimeSeconds,
      estimatedRemainingMinutes: this.estimateRemainingMinutes(),
      readCount: this.currentReadCount,
      readCheckpoints: this.readCheckpointMask,
      lastCompletedAt: this.completedThisCycle && percent >= 0.98 ? (/* @__PURE__ */ new Date()).toISOString() : void 0
    };
    try {
      await this.store.saveEpubProgress(this.file, progress);
      this.lastProgressSaveKey = saveKey;
    } catch (error) {
      console.error("yh-inklight: EPUB progress save failed", error);
    }
  }
  /**
   * 估算剩余阅读分钟数。
   *
   * @returns 估算剩余分钟数；若数据不足则返回 undefined
   */
  estimateRemainingMinutes() {
    if (this.currentPercent <= 0.01 || this.readingTimeSeconds < 60) {
      return void 0;
    }
    const remainingFraction = 1 - this.currentPercent;
    if (remainingFraction <= 0) {
      return 0;
    }
    const estimatedRemainingSeconds = this.readingTimeSeconds / this.currentPercent * remainingFraction;
    return Math.round(estimatedRemainingSeconds / 60);
  }
  /**
   * 从 sidecar 恢复上次阅读进度并跳转。
   */
  async restoreProgress() {
    if (!this.file || !this.foliateView) {
      return;
    }
    const document2 = await this.store.getDocument(this.file);
    const progress = document2.epubProgress;
    if (!progress) {
      await showFoliateStart(this.foliateView);
      this.restoreAnnotations();
      return;
    }
    this.readingTimeSeconds = progress.readingTimeSeconds ?? 0;
    this.currentReadCount = progress.readCount ?? 0;
    this.lastRelocatedFraction = progress.percent ?? 0;
    const cfi = normalizeCfi(progress.cfi);
    if (cfi) {
      try {
        await this.foliateView.goTo(cfi);
        this.currentCfi = cfi;
      } catch {
        await showFoliateStart(this.foliateView);
      }
    } else {
      await showFoliateStart(this.foliateView);
    }
    this.currentPercent = normalizePercent(progress.percent);
    this.completedThisCycle = this.currentPercent >= 0.95;
    let readCheckpointMask = progress.readCheckpoints ?? 0;
    if (this.currentPercent >= 0.95) {
      readCheckpointMask = 0;
    } else if ((readCheckpointMask & READ_CHECKPOINTS_END_BIT) !== 0) {
      readCheckpointMask &= ~READ_CHECKPOINTS_END_BIT;
    }
    this.readCheckpointMask = readCheckpointMask;
    this.updateProgressBar(this.currentPercent);
    this.restoreAnnotations();
  }
  // ================================================================
  // 渲染事件
  // ================================================================
  /**
   * 处理 foliate section 加载后的渲染刷新。
   * 刷新标注渲染（确保标注在章节切换后仍然可见）。
   */
  handleRendered() {
    this.restoreAnnotations();
  }
  // ================================================================
  // 键盘 & 滚轮导航
  // ================================================================
  /**
   * 处理键盘导航事件。
   * 方向键左/上 = 上一页，方向键右/下 = 下一页。
   *
   * @param event - 键盘事件
   */
  handleKeydown(event) {
    if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) {
      return;
    }
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowUp": {
        event.preventDefault();
        this.prevPage();
        break;
      }
      case "ArrowRight":
      case "ArrowDown": {
        event.preventDefault();
        this.nextPage();
        break;
      }
      default:
        break;
    }
  }
  /**
   * 处理鼠标滚轮事件。
   * 在分页模式下通过滚轮翻页，带防抖保护。
   *
   * @param event - 滚轮事件
   */
  handleWheel(event) {
    if (this.currentFlowMode !== "paginated") {
      return;
    }
    event.preventDefault();
    if (this.wheelDebounceTimer !== null) {
      return;
    }
    this.wheelDebounceTimer = window.setTimeout(() => {
      this.wheelDebounceTimer = null;
    }, WHEEL_DEBOUNCE_MS);
    if (event.deltaY > 0) {
      this.nextPage();
    } else if (event.deltaY < 0) {
      this.prevPage();
    }
  }
  /**
   * 翻到下一页。
   */
  nextPage() {
    if (!this.foliateView) {
      return;
    }
    const action = this.foliateView.next ?? this.foliateView.goRight;
    void action?.call(this.foliateView);
  }
  /**
   * 翻到上一页。
   */
  prevPage() {
    if (!this.foliateView) {
      return;
    }
    const action = this.foliateView.prev ?? this.foliateView.goLeft;
    void action?.call(this.foliateView);
  }
  // ================================================================
  // 导航
  // ================================================================
  /**
   * 导航到目录条目位置。
   *
   * 带锚点的条目把原始 href（含 #锚点）字符串交给 foliate，由它解析并滚动到小节标题；
   * 无锚点的条目退化为按 spine index 跳到章节开头。
   *
   * @param entry - 目录条目
   */
  navigateToSpineIndex(entry) {
    if (!this.foliateView) {
      return;
    }
    if (entry.href) {
      void this.foliateView.goTo(entry.href);
    } else {
      void this.foliateView.goTo(entry.spineIndex);
    }
  }
  /**
   * 导航到指定标注的位置。
   *
   * @param annotationId - 标注 ID
   */
  navigateToAnnotation(annotationId) {
    if (!this.file || !this.foliateView) {
      return;
    }
    const document2 = this.store.getCachedDocument(this.file.path);
    if (!document2) {
      return;
    }
    const allAnnotations = [...document2.epubHighlights, ...document2.epubComments];
    const annotation = allAnnotations.find((item) => item.id === annotationId);
    if (!annotation?.anchor.cfiRange) {
      return;
    }
    this.navigateToCfi(annotation.anchor.cfiRange);
  }
  // ================================================================
  // 字号 & 主题
  // ================================================================
  /**
   * 调整阅读字号。
   *
   * @param delta - 字号变化量（正数增大，负数缩小）
   */
  changeFontSize(delta) {
    const nextSize = Math.max(12, Math.min(28, this.currentFontSize + delta));
    if (nextSize === this.currentFontSize) {
      return;
    }
    this.currentFontSize = nextSize;
    this.pluginSettings.epubFontSize = nextSize;
    this.applyFontSize(nextSize);
    this.renderToolbar();
    void this.saveSettings();
  }
  /**
   * 将字号应用到 foliate 主题样式。
   *
   * @param size - 字号像素值
   */
  applyFontSize(size) {
    this.applyFoliateAppearance(size);
  }
  /**
   * 切换阅读主题。
   *
   * @param themeId - 目标主题 ID
   */
  switchTheme(themeId) {
    if (themeId === this.currentTheme) {
      return;
    }
    this.currentTheme = themeId;
    this.pluginSettings.epubReadingTheme = themeId;
    this.applyFoliateAppearance();
    this.renderToolbar();
    void this.saveSettings();
  }
  /**
   * 切换翻页模式（分页/滚动）。
   */
  toggleFlowMode() {
    const nextMode = this.currentFlowMode === "paginated" ? "scrolled" : "paginated";
    this.currentFlowMode = nextMode;
    this.pluginSettings.epubDefaultFlow = nextMode;
    if (!this.foliateView) {
      return;
    }
    const element = this.foliateView;
    element.setAttribute("flow", nextMode);
    this.applyFoliateLayout();
    this.applyFoliateAppearance();
    this.renderToolbar();
    void this.saveSettings();
  }
  // ================================================================
  // 阅读时间追踪
  // ================================================================
  /**
   * 启动阅读时间追踪。
   * 注册 visibilitychange/blur/focus 事件监听，启动定期 flush 定时器。
   */
  startReadingTimeTracker() {
    this.lastFlushTimestamp = Date.now();
    this.readingTimeFlushTimer = window.setInterval(() => {
      void this.flushReadingTime();
    }, READING_TIME_FLUSH_INTERVAL_MS);
    this.visibilityHandler = () => {
      if (document.hidden) {
        void this.flushReadingTime();
      } else {
        this.lastFlushTimestamp = Date.now();
      }
    };
    this.blurHandler = () => {
      void this.flushReadingTime();
    };
    this.focusHandler = () => {
      this.lastFlushTimestamp = Date.now();
    };
    document.addEventListener("visibilitychange", this.visibilityHandler);
    window.addEventListener("blur", this.blurHandler);
    window.addEventListener("focus", this.focusHandler);
  }
  /**
   * 停止阅读时间追踪。
   * 执行最后一次 flush，移除所有事件监听和定时器。
   */
  stopReadingTimeTracker() {
    if (this.readingTimeFlushTimer !== null) {
      window.clearInterval(this.readingTimeFlushTimer);
      this.readingTimeFlushTimer = null;
    }
    if (this.visibilityHandler) {
      document.removeEventListener("visibilitychange", this.visibilityHandler);
      this.visibilityHandler = null;
    }
    if (this.blurHandler) {
      window.removeEventListener("blur", this.blurHandler);
      this.blurHandler = null;
    }
    if (this.focusHandler) {
      window.removeEventListener("focus", this.focusHandler);
      this.focusHandler = null;
    }
  }
  /**
   * Flush 阅读时间。
   * 计算自上次 flush 以来的经过时间（仅在页面可见时累计），
   * 累加到 readingTimeSeconds。
   */
  async flushReadingTime() {
    const now = Date.now();
    const elapsed = Math.round((now - this.lastFlushTimestamp) / 1e3);
    this.lastFlushTimestamp = now;
    if (elapsed > 0 && !document.hidden) {
      this.readingTimeSeconds += elapsed;
    }
  }
  /**
   * 获取当前阅读时间快照。
   *
   * @returns 包含累计秒数和上次 flush 时间戳的快照
   */
  getReadingTimeSnapshot() {
    return {
      readingTimeSeconds: this.readingTimeSeconds,
      lastFlushTimestamp: this.lastFlushTimestamp
    };
  }
  // ================================================================
  // 外部跳转（供共用 AnnotationSidebarView 的 jumpTo 调用）
  // ================================================================
  /**
   * 导航到指定 CFI 位置（外侧栏/摘录回跳/内嵌侧栏共用的唯一入口）。
   * 书尚未完成 open + 进度恢复时先暂存，onLoadFile 结束后再执行；
   * 否则 goTo 会与 restoreProgress 的 goTo 竞争，停在旧进度位置。
   *
   * @param cfiRange - CFI 范围字符串
   */
  navigateToCfi(cfiRange) {
    if (!cfiRange) {
      return;
    }
    if (!this.bookReady || !this.foliateView) {
      this.pendingCfi = cfiRange;
      return;
    }
    void this.performAnnotationJump(cfiRange);
  }
  /**
   * 执行一次批注跳转：goTo → 内容校验/兜底 → 重绘高亮层。
   * 1) 历史批注的 CFI 可能因书换版而指向错误章节，goTo 后按原文内容校验，命中不到就按内容重定位；
   * 2) foliate 的 addAnnotation 只作用于「已渲染且已挂 overlayer」的 section，
   *    跨章节跳转时目标 overlayer 可能还没 attach，所以立即重绘一次再延时补绘一次。
   * 只按「跳转」这一显式事件重绘，不恢复进度保存时的周期性全量刷新。
   */
  async performAnnotationJump(cfiRange) {
    const view = this.foliateView;
    if (!view || !this.bookReady) {
      this.pendingCfi = cfiRange;
      return;
    }
    if (this.file) {
      try {
        await this.store.getDocument(this.file);
      } catch (error) {
        console.warn("yh-inklight: EPUB annotation load failed", error);
      }
    }
    const annotation = this.findAnnotationByCfi(cfiRange);
    const cachedOverride = annotation ? this.cfiOverrides.get(annotation.id) : void 0;
    try {
      await view.goTo(cachedOverride ?? cfiRange);
    } catch (error) {
      console.warn("yh-inklight: EPUB annotation jump failed", error);
    }
    if (this.foliateView !== view || !this.bookReady) {
      return;
    }
    if (!cachedOverride) {
      const corrected = await this.correctJumpIfNeeded(cfiRange);
      if (this.foliateView !== view || !this.bookReady) {
        return;
      }
      if (corrected && corrected !== cfiRange) {
        try {
          await view.goTo(corrected);
        } catch (error) {
          console.warn("yh-inklight: EPUB fallback jump failed", error);
        }
      }
    }
    this.restoreAnnotations();
    this.scheduleAnnotationRedraw();
  }
  /**
   * goTo 之后校验落点：当前章节找不到批注原文，说明这条 CFI 已失效，
   * 按原文内容全书重定位，并记下修正值供高亮绘制使用。返回 null 表示原 CFI 有效。
   */
  async correctJumpIfNeeded(cfiRange) {
    const annotation = this.findAnnotationByCfi(cfiRange);
    const selectedText = annotation?.anchor.selectedText ?? "";
    const needle = this.normalizeMatchText(selectedText).slice(0, 24);
    if (!annotation || needle.length < 8) {
      return null;
    }
    const contents = this.foliateView?.renderer?.getContents?.() ?? [];
    for (const content of contents) {
      const body = content.doc?.body?.textContent ?? "";
      if (this.normalizeMatchText(body).includes(needle)) {
        return null;
      }
    }
    const corrected = await this.findCfiByText(needle);
    if (!corrected) {
      return null;
    }
    this.cfiOverrides.set(annotation.id, corrected);
    return corrected;
  }
  /** 归一化用于内容匹配：去掉空白与标点，只保留文字/数字，避开脚注标记与排版差异。 */
  normalizeMatchText(text) {
    return text.replace(/[\s\u00a0]+/g, "").replace(/[^\p{L}\p{N}]/gu, "");
  }
  findAnnotationByCfi(cfiRange) {
    if (!this.file) {
      return null;
    }
    const document2 = this.store.getCachedDocument(this.file.path);
    if (!document2) {
      return null;
    }
    return [...document2.epubHighlights, ...document2.epubComments].find(
      (item) => item.anchor.cfiRange === cfiRange
    ) ?? null;
  }
  /**
   * 按原文片段全书重定位：逐 section 解析 XHTML，用树遍历构造 Range，
   * 再交给 foliate 的 getCFI 生成与选区标注同格式的范围 CFI。
   * 只在原 CFI 失效时执行；命中即停。
   */
  async findCfiByText(needle) {
    const view = this.foliateView;
    const sections = view?.book?.sections;
    if (!view?.getCFI || !Array.isArray(sections)) {
      return null;
    }
    for (const [index, section] of sections.entries()) {
      if (typeof section.createDocument !== "function") {
        continue;
      }
      let doc;
      try {
        doc = await section.createDocument();
      } catch {
        continue;
      }
      if (!doc?.body) {
        continue;
      }
      const range = this.buildTextRange(doc, needle);
      if (!range) {
        continue;
      }
      try {
        const cfi = normalizeCfi(view.getCFI(index, range));
        if (cfi) {
          return cfi;
        }
      } catch (error) {
        console.warn("yh-inklight: EPUB fallback CFI failed", error);
      }
    }
    return null;
  }
  /** 在文档里按归一化文本找 needle，构造覆盖该片段的 Range（可跨文本节点）。 */
  buildTextRange(doc, needle) {
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    const chars = [];
    let text = "";
    let node;
    while (node = walker.nextNode()) {
      const raw = node.nodeValue ?? "";
      for (let i3 = 0; i3 < raw.length; i3++) {
        if (!/[\p{L}\p{N}]/u.test(raw[i3])) {
          continue;
        }
        text += raw[i3];
        chars.push({ node, offset: i3 });
      }
    }
    const start = text.indexOf(needle);
    if (start < 0) {
      return null;
    }
    const from = chars[start];
    const to = chars[Math.min(start + needle.length, chars.length) - 1];
    const range = doc.createRange();
    range.setStart(from.node, from.offset);
    range.setEnd(to.node, Math.min(to.offset + 1, to.node.length));
    return range;
  }
  /** 延时补绘：合并连续跳转，等目标 section 的 overlayer 挂上后把所有标注再画一遍。 */
  scheduleAnnotationRedraw() {
    if (this.annotationRedrawTimer !== null) {
      window.clearTimeout(this.annotationRedrawTimer);
    }
    this.annotationRedrawTimer = window.setTimeout(() => {
      this.annotationRedrawTimer = null;
      this.restoreAnnotations();
    }, 160);
  }
  /**
   * 外部标注变更后刷新本视图。
   * 供共用 AnnotationSidebarView 删除/编辑 EPUB 标注后调用，
   * 重新从 sidecar 读取标注并重绘 foliate 高亮层 + 内嵌侧栏。
   */
  refreshExternalAnnotations() {
    if (!this.file || !this.foliateView) {
      return;
    }
    this.refreshRenditionAnnotations();
    this.renderSidebar();
  }
  // ================================================================
  // 书内搜索（Phase 4-B P4）
  // ================================================================
  renderSearchBox() {
    const container = this.sidebarContentEl.createDiv({ cls: "yh-epub-search-box" });
    this.searchInputEl = container.createEl("input", {
      cls: "yh-epub-search-input",
      attr: { type: "text", placeholder: "\u641C\u7D22\u5168\u6587\u2026" }
    });
    this.searchInputEl.addEventListener("keydown", (ev) => {
      ev.stopPropagation();
    }, { capture: true });
    this.searchResultsEl = container.createDiv({ cls: "yh-epub-search-results" });
    this.searchInputEl.addEventListener("input", this.searchDebounce, { passive: true });
  }
  async performSearch() {
    if (!this.searchResultsEl || !this.searchInputEl || !this.foliateView) return;
    const query = this.searchInputEl.value.trim().toLowerCase();
    this.searchResultsEl.empty();
    if (query.length < 2) return;
    let results = [];
    if (typeof this.foliateView.search === "function") {
      try {
        const sr = await this.foliateView.search(query);
        if (Array.isArray(sr)) results = sr.map((i3) => ({ cfi: String(i3.cfi || i3.value || ""), excerpt: String(i3.excerpt || i3.text || "") }));
      } catch {
      }
    }
    if (results.length === 0) {
      const contents = this.foliateView.renderer?.getContents?.() ?? [];
      for (const c2 of contents) {
        if (!c2.doc?.body) continue;
        const text = c2.doc.body.textContent || "";
        const lower = text.toLowerCase();
        let idx = lower.indexOf(query);
        while (idx >= 0 && results.length < 50) {
          const start = Math.max(0, idx - 40);
          const end = Math.min(text.length, idx + query.length + 60);
          let excerpt = text.slice(start, end).replace(/\n/g, " ");
          if (start > 0) excerpt = "\u2026" + excerpt;
          if (end < text.length) excerpt = excerpt + "\u2026";
          results.push({ cfi: "", excerpt });
          idx = lower.indexOf(query, idx + query.length);
        }
        if (results.length > 0) break;
      }
    }
    if (results.length === 0) {
      this.searchResultsEl.createDiv({ cls: "yh-epub-search-empty", text: "\u672A\u627E\u5230\u5339\u914D" });
      return;
    }
    for (const r3 of results) {
      const item = this.searchResultsEl.createEl("button", { cls: "yh-epub-search-result", attr: { type: "button" } });
      item.createSpan({ cls: "yh-epub-search-text", text: r3.excerpt.slice(0, 100) });
      if (r3.cfi) item.addEventListener("click", () => {
        if (this.foliateView) void this.foliateView.goTo(r3.cfi);
      });
    }
  }
  // ================================================================
  // 脚注预览 & 段落模式（Phase 4-B P3，均未实现）
  // ================================================================
  // ================================================================
  // 资源清理
  // ================================================================
  /**
   * 销毁 foliate-view 实例，释放资源。
   */
  destroyRendition() {
    this.bookReady = false;
    this.pendingCfi = null;
    this.cfiOverrides.clear();
    if (this.annotationRedrawTimer !== null) {
      window.clearTimeout(this.annotationRedrawTimer);
      this.annotationRedrawTimer = null;
    }
    if (this.progressSaveTimer !== null) {
      window.clearTimeout(this.progressSaveTimer);
      this.progressSaveTimer = null;
    }
    if (this.wheelDebounceTimer !== null) {
      window.clearTimeout(this.wheelDebounceTimer);
      this.wheelDebounceTimer = null;
    }
    if (this.foliateView) {
      try {
        this.foliateView.removeEventListener("load", this.handleFoliateLoad);
        this.foliateView.removeEventListener("relocate", this.handleFoliateRelocate);
        this.foliateView.removeEventListener("draw-annotation", this.handleFoliateDrawAnnotation);
        this.foliateView.removeEventListener("show-annotation", this.handleFoliateShowAnnotation);
        this.foliateView.close?.();
      } catch {
      }
      this.foliateView = null;
    }
    if (this.scrollHideRenderer) {
      this.scrollHideRenderer.removeEventListener("scroll", this.handleReaderScroll);
      this.scrollHideRenderer = null;
    }
    this.setNavHidden(false);
    this.lastScrollPos = 0;
    this.resetNavAccum();
    this.lastScrollFlipTime = 0;
    this.annotationCardEl?.dismiss();
    this.annotationCardEl = null;
    this.renderedAnnotationMeta.clear();
    this.selectionLockStyleEls = /* @__PURE__ */ new WeakSet();
    if (this.readerContainerEl) {
      this.readerContainerEl.empty();
    }
  }
  buildFoliateTocEntries(tocItems) {
    const entries = [];
    const walk = (items) => {
      for (const item of items) {
        const index = this.resolveFoliateHrefIndex(item.href);
        if (index !== null) {
          entries.push({ label: (item.label ?? "").trim() || `\u7AE0\u8282 ${index + 1}`, spineIndex: index, href: item.href });
        }
        if (item.subitems?.length) {
          walk(item.subitems.filter((child) => typeof child === "object" && child !== null));
        }
      }
    };
    walk(tocItems);
    return [...entries].sort((a3, b3) => a3.spineIndex - b3.spineIndex);
  }
  resolveFoliateHrefIndex(href) {
    if (!href || !this.foliateView?.book?.sections) {
      return null;
    }
    const normalizedHref = href.split("#")[0];
    const index = this.foliateView.book.sections.findIndex((section) => {
      const id = String(section.id ?? "");
      return id === href || id === normalizedHref || id.endsWith(normalizedHref);
    });
    return index >= 0 ? index : null;
  }
  /**
   * 统一正文字号：测量当前书正文段落在插件样式生效下的真实字号比例。
   * 仅在开启设置且尚未测量时执行一次；正文确实被书内 CSS 缩放（偏离 1 超过 2%）才标记，
   * 供 applyFoliateAppearance 注入覆盖规则。脚注/图注（font-size 非正文基准）不受影响。
   */
  maybeMeasureBodyFontScale(doc) {
    if (this.bodyScaleMeasured) {
      return;
    }
    if (!this.pluginSettings.epubUnifyBodyFontSize) {
      this.bodyScaleMeasured = true;
      return;
    }
    if (!doc.body) {
      return;
    }
    const bodySize = parseFloat(getComputedStyle(doc.body).fontSize);
    if (!Number.isFinite(bodySize) || bodySize <= 0) {
      return;
    }
    const textParagraphs = Array.from(doc.body.querySelectorAll("p")).filter(
      (p3) => (p3.textContent?.trim() ?? "") && !p3.querySelector("img")
    );
    if (textParagraphs.length === 0) {
      return;
    }
    const ratios = [];
    for (const p3 of textParagraphs) {
      if (ratios.length >= 30) {
        break;
      }
      const size = parseFloat(getComputedStyle(p3).fontSize);
      if (!Number.isFinite(size) || size <= 0) {
        return;
      }
      ratios.push(size / bodySize);
    }
    this.bodyScaleMeasured = true;
    if (ratios.length < 3) {
      return;
    }
    ratios.sort((a3, b3) => a3 - b3);
    const median = ratios[Math.floor(ratios.length / 2)];
    if (Math.abs(median - 1) > 0.02) {
      this.bodyFontScaled = true;
      this.applyFoliateAppearance();
    }
  }
  /**
   * 点击阅读区高亮后弹出标注详情卡片。
   * 优先展示笔记（epub-comment），纯画线则提示可添加笔记。
   *
   * @param cfiRange - foliate show-annotation 事件携带的标注 value（= CFI 范围）
   * @param index - 所在 spine 索引
   * @param range - 标注覆盖的文本 Range
   */
  showAnnotationCard(cfiRange, index, range) {
    if (!this.file) {
      return;
    }
    const document2 = this.store.getCachedDocument(this.file.path);
    if (!document2) {
      return;
    }
    const overrideId = [...this.cfiOverrides.entries()].find(([, cfi]) => cfi === cfiRange)?.[0];
    const allAnnotations = [...document2.epubHighlights, ...document2.epubComments];
    const overridden = overrideId ? allAnnotations.find((item) => item.id === overrideId) : null;
    const sidecarCfi = overridden?.anchor.cfiRange ?? cfiRange;
    const comment = document2.epubComments.find((c2) => c2.anchor.cfiRange === sidecarCfi);
    const highlight = comment ?? document2.epubHighlights.find((h3) => h3.anchor.cfiRange === sidecarCfi);
    if (!highlight) {
      return;
    }
    this.annotationCardEl?.dismiss();
    const cards = buildCards(document2);
    const cardData = cards.find((item) => item.cfiRange === sidecarCfi && item.mode === "epub") ?? cards.find((item) => item.id === highlight.id);
    if (!cardData) {
      return;
    }
    const actions = this.cardActions;
    const card = new AnnotationCard(
      cardData,
      {
        fileName: this.file?.name ?? cardData.sourcePath,
        app: this.app,
        component: this,
        onEdit: () => this.editComment(sidecarCfi),
        onAddNote: () => this.addNoteToHighlight(sidecarCfi),
        onDelete: () => {
          void this.deleteAnnotation(highlight.id);
        },
        onTagsChange: (tags) => this.saveAnnotationTags(highlight.id, tags),
        tagSuggestions: this.tagSuggestions,
        onRequestAiTag: (force) => this.requestAiTagSuggestions(cardData, force),
        ...actions.openDerivedNote ? { onOpenExport: () => void actions.openDerivedNote?.(cardData.sourcePath) } : {},
        ...actions.createAtomCard && canExtractAtomCard(cardData) ? { onAtomCard: () => void actions.createAtomCard?.(cardData) } : {},
        ...actions.jumpToRelation ? { onJumpRelation: actions.jumpToRelation } : {},
        ...actions.relatedHost ? { related: actions.relatedHost(cardData) } : {},
        ...actions.removeRelation ? {
          onRemoveRelation: (relation) => void actions.removeRelation?.(cardData.sourcePath, cardData.id, relation)
        } : {},
        onDismiss: () => {
          if (this.annotationCardEl === card) {
            this.annotationCardEl = null;
          }
        }
      }
    );
    card.show(this.resolveAnnotationCardAnchor(index, range));
    this.annotationCardEl = card;
  }
  /**
   * 把标签按 annotationId 关联到 sidecar 里的这条标注。
   * setTags 顺带重建 index.json 的 tags/tagNames；refreshAnnotations 同步全局侧栏与标签板。
   * 卡片内不主动调 refreshRenditionAnnotations（标签不影响 foliate 高亮绘制）。
   */
  async saveAnnotationTags(annotationId, tags) {
    if (!this.file) {
      return;
    }
    try {
      await this.store.setTags([{ filePath: this.file.path, annotationId }], tags);
      this.refreshAnnotations();
    } catch (error) {
      console.error("yh-inklight: EPUB annotation tags update failed", error);
      new import_obsidian18.Notice("\u6807\u7B7E\u4FDD\u5B58\u5931\u8D25");
      throw error;
    }
  }
  /**
   * 卡片定位参数：划线外接矩形（多行取并集）+ 可用区域（视口 ∩ 阅读区 − 安全区）。
   */
  resolveAnnotationCardAnchor(index, range) {
    const doc = index != null ? this.foliateView?.renderer?.getContents?.().find((c2) => c2.index === index)?.doc : void 0;
    const avoid = doc && range ? this.createSelectionAvoidRect(doc, range) : null;
    const bounds = this.resolveCardBounds();
    const centerX = bounds.left + (bounds.right - bounds.left) / 2;
    return {
      avoid: avoid ?? { left: centerX, top: bounds.top + 16, right: centerX, bottom: bounds.top + 32 },
      bounds,
      isMobile: import_obsidian18.Platform.isMobile
    };
  }
  /** 可用区域：阅读区与视口的交集，再扣掉移动端安全区（状态栏/导航栏）。 */
  resolveCardBounds() {
    const style2 = getComputedStyle(this.containerEl);
    const safeTop = parseInt(style2.getPropertyValue("--yh-safe-top")) || 0;
    const safeBottom = parseInt(style2.getPropertyValue("--yh-safe-bottom")) || 0;
    const viewport = {
      left: 8,
      top: 8 + safeTop,
      right: window.innerWidth - 8,
      bottom: window.innerHeight - 8 - safeBottom
    };
    const area = this.readerContainerEl?.getBoundingClientRect();
    if (!area) {
      return viewport;
    }
    const bounds = {
      left: Math.max(viewport.left, area.left),
      top: Math.max(viewport.top, area.top),
      right: Math.min(viewport.right, area.right),
      bottom: Math.min(viewport.bottom, area.bottom)
    };
    return bounds.right - bounds.left < 240 || bounds.bottom - bounds.top < 200 ? viewport : bounds;
  }
  /**
   * 编辑已有标注（epub-comment）：用现有内容预填弹窗，保存后原位更新。
   *
   * @param cfiRange - 标注 CFI 范围
   */
  editComment(cfiRange) {
    if (!this.file) {
      return;
    }
    const document2 = this.store.getCachedDocument(this.file.path);
    const comment = document2?.epubComments.find((c2) => c2.anchor.cfiRange === cfiRange);
    if (!comment) {
      return;
    }
    new EpubNoteModal(
      this.app,
      comment.anchor.selectedText,
      {
        note: comment.note,
        color: comment.color,
        style: comment.style,
        noteType: comment.noteType,
        tags: comment.tags ?? []
      },
      async (result) => {
        if (!result.note.trim() && result.tags.length === 0) {
          return;
        }
        const updated = {
          ...comment,
          color: result.color,
          style: result.style,
          noteType: result.noteType,
          note: result.note.trim(),
          tags: result.tags.length > 0 ? [...result.tags] : void 0,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        try {
          await this.store.updateEpubComment(this.file, updated);
          this.refreshRenditionAnnotations();
          this.renderSidebar();
          this.refreshAnnotations();
        } catch (error) {
          console.error("yh-inklight: EPUB comment update failed", error);
          new import_obsidian18.Notice("\u6807\u6CE8\u66F4\u65B0\u5931\u8D25");
        }
      },
      "\u7F16\u8F91\u60F3\u6CD5",
      this.tagSuggestions()
    ).open();
  }
  /**
   * 为纯画线高亮补充笔记：删除原高亮并用相同 id 创建 epub-comment，
   * 保证 foliate 高亮层 value（= CFI 范围）与 sidecar 保持一一对应。
   *
   * @param cfiRange - 高亮 CFI 范围
   */
  addNoteToHighlight(cfiRange) {
    if (!this.file) {
      return;
    }
    const document2 = this.store.getCachedDocument(this.file.path);
    const highlight = document2?.epubHighlights.find((h3) => h3.anchor.cfiRange === cfiRange);
    if (!highlight) {
      return;
    }
    new EpubNoteModal(
      this.app,
      highlight.anchor.selectedText,
      { color: highlight.color, style: highlight.style, tags: highlight.tags ?? [] },
      async (result) => {
        const note = result.note.trim();
        if (!note && result.tags.length === 0) {
          return;
        }
        const now = (/* @__PURE__ */ new Date()).toISOString();
        if (!note) {
          const updated = {
            ...highlight,
            color: result.color,
            style: result.style,
            ...result.tags.length > 0 ? { tags: [...result.tags] } : {}
          };
          try {
            await this.store.updateEpubHighlight(this.file, updated);
            this.refreshRenditionAnnotations();
            this.renderSidebar();
            this.refreshAnnotations();
          } catch (error) {
            console.error("yh-inklight: EPUB highlight tag update failed", error);
            new import_obsidian18.Notice("\u6807\u7B7E\u4FDD\u5B58\u5931\u8D25");
          }
          return;
        }
        const comment = {
          id: highlight.id,
          type: "epub-comment",
          color: result.color,
          style: result.style,
          anchor: highlight.anchor,
          note,
          noteType: result.noteType,
          createdAt: highlight.createdAt,
          collapsed: false,
          author: this.pluginSettings.defaultAuthor,
          updatedAt: now,
          replies: [],
          resolved: false,
          ...result.tags.length > 0 ? { tags: [...result.tags] } : {}
        };
        try {
          await this.store.removeAnnotation(this.file, highlight.id);
          await this.store.addEpubComment(this.file, comment);
          this.refreshRenditionAnnotations();
          this.renderSidebar();
          this.refreshAnnotations();
          new import_obsidian18.Notice("\u5DF2\u6DFB\u52A0\u6807\u6CE8");
        } catch (error) {
          console.error("yh-inklight: EPUB highlight to comment conversion failed", error);
          new import_obsidian18.Notice("\u6807\u6CE8\u521B\u5EFA\u5931\u8D25");
        }
      },
      void 0,
      this.tagSuggestions()
    ).open();
  }
  /** 锁定：禁止选中文字（注入 user-select:none 到所有 section doc） */
  applySelectionLock() {
    const contents = this.foliateView?.renderer?.getContents?.() ?? [];
    for (const c2 of contents) {
      const doc = c2.doc;
      if (!doc?.head || this.selectionLockStyleEls.has(doc)) continue;
      const style2 = doc.createElement("style");
      style2.id = "yh-selection-lock";
      style2.textContent = SELECTION_LOCK_CSS;
      doc.head.appendChild(style2);
      this.selectionLockStyleEls.add(doc);
    }
  }
  /** 解锁：恢复选中文字（移除 user-select:none） */
  removeSelectionLock() {
    const contents = this.foliateView?.renderer?.getContents?.() ?? [];
    for (const c2 of contents) {
      const doc = c2.doc;
      if (!doc) continue;
      doc.getElementById("yh-selection-lock")?.remove();
      this.selectionLockStyleEls.delete(doc);
    }
  }
  /**
   * 判断点击是否落在 foliate 标注覆盖层上（是则应交由 foliate 的 show-annotation 处理）。
   * overlayer 元素是 pointer-events:none，点击会穿透到下层内容，只能用 hitTest 按坐标反查。
   *
   * @param ev - iframe 文档内派发的点击事件
   * @param doc - 该事件所在的 section document，用于精确定位其覆盖层
   */
  hitAnnotationAt(ev, doc) {
    const contents = this.foliateView?.renderer?.getContents?.() ?? [];
    const content = contents.find((c2) => c2.doc === doc);
    const hitTest = content?.overlayer?.hitTest;
    if (typeof hitTest !== "function") {
      return false;
    }
    try {
      const mouse = ev;
      const hit = hitTest({ x: mouse.clientX, y: mouse.clientY });
      return Array.isArray(hit) && typeof hit[0] === "string" && !hit[0].startsWith("foliate-search:");
    } catch {
      return false;
    }
  }
  attachSelectionListeners(doc) {
    if (this.documentSelectionCleanups.has(doc)) {
      return;
    }
    let pendingFrame = 0;
    let pendingRetry = 0;
    const scheduleEmit = () => {
      if (this.pluginSettings.annotationLocked) {
        return;
      }
      if (pendingFrame) {
        window.cancelAnimationFrame(pendingFrame);
      }
      pendingFrame = window.requestAnimationFrame(() => {
        pendingFrame = 0;
        const sel = doc.getSelection?.() ?? doc.defaultView?.getSelection?.();
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
          this.dismissContextMenu();
          return;
        }
        const emitted = this.emitFoliateSelection(doc);
        if (!emitted) {
          if (pendingRetry) {
            window.clearTimeout(pendingRetry);
          }
          pendingRetry = window.setTimeout(() => {
            pendingRetry = 0;
            this.emitFoliateSelection(doc);
          }, SELECTION_SYNC_RETRY_DELAY_MS);
        }
      });
    };
    const eventOptions = { capture: true };
    const win = doc.defaultView;
    const handleImageClick = (ev) => {
      const target = ev.target;
      const img = target && typeof target.closest === "function" ? target.closest("img") : null;
      if (!img) {
        return;
      }
      if (typeof img.closest === "function") {
        const link = img.closest("a[href]");
        if (link) {
          this.followFragmentLink(link, doc);
          return;
        }
      }
      if (this.hitAnnotationAt(ev, doc)) {
        return;
      }
      const src = img.getAttribute("src");
      if (!src) {
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      this.showImageZoom(src, img.getAttribute("alt") ?? "");
    };
    doc.addEventListener("click", handleImageClick, eventOptions);
    doc.addEventListener("selectionchange", scheduleEmit, eventOptions);
    doc.addEventListener("mouseup", scheduleEmit, eventOptions);
    doc.addEventListener("pointerup", scheduleEmit, eventOptions);
    doc.addEventListener("touchend", scheduleEmit, eventOptions);
    doc.addEventListener("keyup", scheduleEmit, eventOptions);
    doc.addEventListener("contextmenu", (ev) => {
      if (this.pluginSettings.annotationLocked) {
        ev.preventDefault();
      }
      scheduleEmit();
    }, eventOptions);
    win?.addEventListener("mouseup", scheduleEmit, eventOptions);
    win?.addEventListener("pointerup", scheduleEmit, eventOptions);
    win?.addEventListener("touchend", scheduleEmit, eventOptions);
    const cleanup = () => {
      if (pendingFrame) {
        window.cancelAnimationFrame(pendingFrame);
      }
      if (pendingRetry) {
        window.clearTimeout(pendingRetry);
      }
      doc.removeEventListener("click", handleImageClick, true);
      doc.removeEventListener("selectionchange", scheduleEmit, true);
      doc.removeEventListener("mouseup", scheduleEmit, true);
      doc.removeEventListener("pointerup", scheduleEmit, true);
      doc.removeEventListener("touchend", scheduleEmit, true);
      doc.removeEventListener("keyup", scheduleEmit, true);
      doc.removeEventListener("contextmenu", scheduleEmit, true);
      win?.removeEventListener("mouseup", scheduleEmit, true);
      win?.removeEventListener("pointerup", scheduleEmit, true);
      win?.removeEventListener("touchend", scheduleEmit, true);
    };
    this.documentSelectionCleanups.set(doc, cleanup);
  }
  /**
   * 手机端点击翻页（仅翻页模式，档位见 settings.epubTapMode）。
   *
   * 必须挂到章节 iframe 的 document 上——iframe 内的事件不会冒泡到外层容器，
   * 挂在 readerContainerEl 上收不到。
   *
   * 四个坑：
   * 1. 章节 doc 没有 viewport meta，原生双击缩放会被触发，必须注入
   *    touch-action: manipulation（保留滑动与点按，只禁掉双击缩放）。
   * 2. foliate 自己也在 touchend 里跑 snap()（包在 requestAnimationFrame 中）。
   *    它不只把点按微动拽回居中，还会按 touchmove 末速度把页翻过去：叠加
   *    本插件的翻页会翻两页，且它的 300ms 回弹补间会与本插件刚启动的 300ms
   *    翻页补间同帧互相覆盖（animate 没有取消机制）。故要翻页时先在
   *    renderer 实例上把 snap 吞掉，并自己把微动归位——归位后 snap 就是
   *    no-op，也就不需要任何起步延迟。
   * 3. 位移超过 TAP_MOVE_MAX_PX 就不算点按：不归位、不吞 snap，整套交给
   *    foliate 的滑动翻页原样处理。
   * 4. 下面的护栏必须全部走完才碰 preventDefault：任何一道 return 都不能
   *    拦截原生长按选字、拖动手柄、点菜单按钮的默认行为。
   */
  attachTapPaging(doc) {
    if (this.tapPagingDocs.has(doc)) {
      return;
    }
    this.tapPagingDocs.add(doc);
    if (this.pluginSettings.epubTapMode === "off") {
      return;
    }
    if (!doc.getElementById("yh-double-tap-fix") && doc.head) {
      const style2 = doc.createElement("style");
      style2.id = "yh-double-tap-fix";
      style2.textContent = "html, body { touch-action: manipulation; }";
      doc.head.appendChild(style2);
    }
    const startHandler = (ev) => {
      const first = ev.changedTouches[0];
      this.tapStartTime = Date.now();
      this.tapStartX = first?.clientX ?? 0;
      this.tapStartY = first?.clientY ?? 0;
      this.tapStartPosition = this.foliateView?.renderer?.containerPosition ?? 0;
      this.suppressNextSnap = false;
    };
    const handler = (ev) => {
      const mode = this.pluginSettings.epubTapMode;
      if (mode === "off" || this.currentFlowMode !== "paginated") {
        return;
      }
      if (ev.touches.length > 1 || ev.changedTouches.length > 1) {
        return;
      }
      if ((window.visualViewport?.scale ?? 1) !== 1) {
        return;
      }
      if (this.tapStartTime > 0 && Date.now() - this.tapStartTime > TAP_HOLD_MAX_MS) {
        return;
      }
      if (this.contextMenuEl || this.annotationCardEl) {
        this.dismissContextMenu();
        this.annotationCardEl?.dismiss();
        this.annotationCardEl = null;
        return;
      }
      const touch = ev.changedTouches[0];
      if (!touch) {
        return;
      }
      if (this.tapStartTime > 0) {
        const dx = touch.clientX - this.tapStartX;
        const dy = touch.clientY - this.tapStartY;
        if (Math.hypot(dx, dy) > TAP_MOVE_MAX_PX) {
          return;
        }
      }
      if (this.hitAnnotationAt(touch, doc)) {
        return;
      }
      const selection = doc.getSelection?.() ?? doc.defaultView?.getSelection?.();
      if (selection && selection.rangeCount > 0 && !selection.isCollapsed) {
        return;
      }
      const target = ev.target;
      if (target && typeof target.closest === "function") {
        if (target.closest("a[href]") || target.closest("img") || target.closest("svg") || target.closest("canvas")) {
          return;
        }
      }
      const turn = (fn) => {
        ev.preventDefault();
        const rendererTarget = this.foliateView?.renderer;
        if (rendererTarget && typeof rendererTarget.containerPosition === "number") {
          const pos = rendererTarget.containerPosition;
          if (pos !== this.tapStartPosition && Math.abs(pos - this.tapStartPosition) <= TAP_MOVE_MAX_PX) {
            rendererTarget.containerPosition = this.tapStartPosition;
          }
        }
        this.suppressNextSnap = true;
        fn();
      };
      if (mode === "double") {
        const now = Date.now();
        if (now - this.lastTapTime > DOUBLE_TAP_INTERVAL_MS) {
          this.lastTapTime = now;
          return;
        }
        this.lastTapTime = 0;
        turn(() => this.nextPage());
        return;
      }
      if (mode === "single-next") {
        turn(() => this.nextPage());
        return;
      }
      const frame = this.findIframeForDocument(doc);
      const rendererEl = this.foliateView?.renderer;
      if (!frame || !rendererEl) {
        return;
      }
      const rRect = rendererEl.getBoundingClientRect();
      const fRect = frame.getBoundingClientRect();
      const width = rRect.width;
      const height = rRect.height;
      if (width <= 0 || height <= 0) {
        return;
      }
      const relX = fRect.left + touch.clientX - rRect.left;
      const relY = fRect.top + touch.clientY - rRect.top;
      if (relY < height / 3) {
        turn(() => this.nextPage());
      } else if (relX < width / 3) {
        turn(() => this.prevPage());
      } else if (relX > width * 2 / 3) {
        turn(() => this.nextPage());
      }
    };
    doc.addEventListener("touchstart", startHandler, { capture: true });
    doc.addEventListener("touchend", handler, { capture: true });
  }
  emitFoliateSelection(doc) {
    const selection = doc.getSelection?.() ?? doc.defaultView?.getSelection?.();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      return false;
    }
    const range = selection.getRangeAt(0);
    const text = selection.toString().trim();
    if (!text || !this.foliateView?.getCFI) {
      return false;
    }
    const cfiRange = this.resolveSelectionCfi(doc, range);
    if (!cfiRange) {
      return false;
    }
    const rect = this.createSelectionViewportRect(doc, range);
    if (!rect) {
      return false;
    }
    this.handleTextSelected({ doc, range: range.cloneRange(), text, cfiRange, rect });
    return true;
  }
  resolveSelectionCfi(doc, range) {
    if (!this.foliateView?.getCFI) {
      return "";
    }
    const knownIndex = this.loadedSectionDocs.get(doc);
    const contentsIndex = this.foliateView.renderer?.getContents?.().find((content) => content.doc === doc)?.index;
    const index = knownIndex ?? contentsIndex ?? this.currentSectionIndex;
    try {
      return normalizeCfi(this.foliateView.getCFI(index, range.cloneRange()));
    } catch (error) {
      console.warn("yh-inklight: EPUB selection CFI failed", { index, error });
      return "";
    }
  }
  createSelectionViewportRect(doc, range) {
    const rawRect = this.extractVisibleRangeRect(range);
    if (!rawRect) {
      return null;
    }
    const frame = this.findIframeForDocument(doc);
    const frameRect = frame?.getBoundingClientRect();
    if (!frameRect) {
      return rawRect;
    }
    return new DOMRect(
      rawRect.left + frameRect.left,
      rawRect.top + frameRect.top,
      rawRect.width,
      rawRect.height
    );
  }
  /**
   * 选区所有行矩形的外接框（视口坐标）。
   * 上下文菜单只需最后一行，标注卡片必须整块避开，否则跨行划线会被浮层压住中间几行。
   */
  createSelectionAvoidRect(doc, range) {
    const rects = Array.from(range.getClientRects()).filter((r3) => r3.width > 0 && r3.height > 0);
    const fallback = range.getBoundingClientRect();
    const list = rects.length > 0 ? rects : fallback.width > 0 && fallback.height > 0 ? [fallback] : [];
    if (list.length === 0) {
      return null;
    }
    const frameRect = this.findIframeForDocument(doc)?.getBoundingClientRect();
    const offX = frameRect?.left ?? 0;
    const offY = frameRect?.top ?? 0;
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const r3 of list) {
      left = Math.min(left, r3.left);
      top = Math.min(top, r3.top);
      right = Math.max(right, r3.right);
      bottom = Math.max(bottom, r3.bottom);
    }
    return { left: left + offX, top: top + offY, right: right + offX, bottom: bottom + offY };
  }
  extractVisibleRangeRect(range) {
    const rects = Array.from(range.getClientRects()).filter((rect2) => rect2.width > 0 && rect2.height > 0);
    const rect = rects[rects.length - 1] ?? range.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return null;
    }
    return new DOMRect(rect.left, rect.top, rect.width, rect.height);
  }
  createAnnotationOverlay(rects, color, style2) {
    const svgNS = "http://www.w3.org/2000/svg";
    const group = activeDocument.createElementNS(svgNS, "g");
    const rgba = EPUB_COLOR_MAP[color];
    for (const rect of rects) {
      const x3 = Number(rect.left) || 0;
      const y3 = Number(rect.top) || 0;
      const width = Number(rect.width) || 0;
      const height = Number(rect.height) || 0;
      if (width <= 0 || height <= 0) {
        continue;
      }
      if (style2 === "fill") {
        const highlight = activeDocument.createElementNS(svgNS, "rect");
        highlight.setAttribute("x", String(x3));
        highlight.setAttribute("y", String(y3));
        highlight.setAttribute("width", String(width));
        highlight.setAttribute("height", String(height));
        highlight.setAttribute("rx", "2");
        highlight.setAttribute("fill", rgba);
        highlight.setAttribute("style", "mix-blend-mode:multiply;pointer-events:none");
        group.appendChild(highlight);
        continue;
      }
      const line = activeDocument.createElementNS(svgNS, "line");
      line.setAttribute("x1", String(x3));
      line.setAttribute("x2", String(x3 + width));
      line.setAttribute("y1", String(y3 + height - 2));
      line.setAttribute("y2", String(y3 + height - 2));
      line.setAttribute("stroke", rgba);
      line.setAttribute("stroke-width", style2 === "wavy" ? "1.5" : "2");
      line.setAttribute("stroke-linecap", "round");
      if (style2 === "wavy") {
        line.setAttribute("stroke-dasharray", "2 2");
      }
      line.setAttribute("style", "pointer-events:none");
      group.appendChild(line);
    }
    return group;
  }
  removeFoliateAnnotation(annotation) {
    if (!this.foliateView) {
      return;
    }
    const meta = this.renderedAnnotationMeta.get(annotation.id) ?? {
      value: annotation.anchor.cfiRange,
      id: annotation.id,
      color: annotation.color,
      style: annotation.style
    };
    try {
      this.foliateView.deleteAnnotation(meta);
    } catch {
    }
    this.renderedAnnotationMeta.delete(annotation.id);
  }
  /**
   * 把设置页的外观改动立即应用到当前打开的书（字号 / 行距 / 字体 / 统一正文 / 底部安全间距）。
   * 设置页与 main.ts 通过本方法联动，无需重开电子书。
   * @param remeasureFontScale - 统一正文字号开关变化时置 true，重置测量标志以便重新判定
   */
  refreshAppearance(remeasureFontScale = false) {
    this.currentFontSize = this.pluginSettings.epubFontSize;
    if (remeasureFontScale) {
      this.bodyScaleMeasured = false;
      this.bodyFontScaled = false;
    }
    this.applyContainerInset();
    this.applyFoliateAppearance();
  }
  applyFoliateAppearance(size = this.currentFontSize) {
    if (!this.foliateView) {
      return;
    }
    const colors = this.themeManager.resolveThemeColors(this.currentTheme);
    const fontStack = resolveFontFamily(
      this.pluginSettings.epubFontFamily,
      this.pluginSettings.epubFontFamilyCustom
    );
    const css = [
      // foliate 用 #replaceBackground() 把 iframe 外围（页面四周边栏）涂成
      // 章节 load 时缓存的书籍背景色（paginator.js:253 → :671），换主题后
      // 该缓存不变 → 中间 body 变了、四周要等下一章才变。:root 上的
      // --theme-bg-color 是 foliate 留的官方钩子（paginator.js:675-679），
      // 有值就把颜色部分换成它，三个调用点（:616/:751/:1148）一并覆盖，
      // 首次打开的同源问题也一起修掉。!important 压过书内同名变量。
      `:root { color-scheme: light dark; --theme-bg-color: ${colors.background} !important; }`,
      "body {",
      `  background-color: ${colors.background} !important;`,
      `  color: ${colors.textColor} !important;`,
      `  font-size: ${size}px !important;`,
      `  line-height: ${this.pluginSettings.epubLineHeight} !important;`,
      ...import_obsidian18.Platform.isMobile ? ["  padding-bottom: 60px !important;"] : [],
      "}",
      "p, div, span, li, h1, h2, h3, h4, h5, h6, blockquote, td, th, dt, dd {",
      `  color: ${colors.textColor} !important;`,
      `  line-height: ${this.pluginSettings.epubLineHeight} !important;`,
      "}",
      // 只约束正文类元素，标题/引文/代码自带字体保留；书未指定时随正文继承
      ...fontStack ? [
        "body, p, div, li, ul, ol, td, th, dt, dd, section, article {",
        `  font-family: ${fontStack} !important;`,
        "}"
      ] : [],
      ...this.pluginSettings.epubUnifyBodyFontSize && this.bodyFontScaled ? ["p, li, td, th, dd, dt { font-size: 1em !important; }"] : [],
      `a, a:link, a:visited { color: ${colors.linkColor} !important; }`,
      `::selection { background: ${colors.selectionBg} !important; }`,
      "img { max-width: 100% !important; height: auto !important; }",
      "pre, code {",
      `  line-height: ${this.pluginSettings.epubLineHeight} !important;`,
      "}"
    ].join("\n");
    this.foliateView.renderer?.setStyles?.(css);
    this.foliateView.renderer?.render?.();
    this.foliateView.style.backgroundColor = colors.background;
    this.readerContainerEl.style.backgroundColor = colors.background;
  }
  applyFoliateLayout() {
    if (!this.foliateView) {
      return;
    }
    const attrs = {
      flow: this.currentFlowMode,
      margin: this.currentFlowMode === "paginated" ? "28px" : "0px",
      gap: "8%",
      "max-inline-size": "760px"
    };
    const host = this.foliateView;
    const renderer = this.foliateView.renderer;
    for (const [name, value] of Object.entries(attrs)) {
      host.setAttribute(name, value);
      renderer?.setAttribute?.(name, value);
    }
    if (renderer) {
      const animated = this.currentFlowMode === "paginated" && this.pluginSettings.epubPageAnimation;
      if (animated) {
        renderer.setAttribute("animated", "");
      } else {
        renderer.removeAttribute("animated");
      }
    }
    if (renderer && !this.snapPatchedRenderers.has(renderer)) {
      const patched = renderer;
      const original = typeof patched.snap === "function" ? patched.snap.bind(patched) : void 0;
      if (original) {
        this.snapPatchedRenderers.add(renderer);
        patched.snap = (vx, vy) => {
          if (this.suppressNextSnap) {
            this.suppressNextSnap = false;
            return;
          }
          original(vx, vy);
        };
      } else if (!this.snapPatchWarned) {
        this.snapPatchWarned = true;
        console.warn(
          "yh-inklight: foliate snap() \u4E0D\u53EF\u7528\uFF0C\u70B9\u51FB\u7FFB\u9875\u53EF\u80FD\u4E0E foliate \u62A2\u7FFB\u9875/\u52A8\u753B"
        );
      }
    }
    this.foliateView.renderer?.render?.();
  }
  findIframeForDocument(doc) {
    const frameElement = doc.defaultView?.frameElement;
    if (frameElement instanceof HTMLIFrameElement) {
      return frameElement;
    }
    const contentFrame = this.foliateView?.renderer?.getContents?.().find((content) => content.doc === doc)?.doc?.defaultView?.frameElement;
    if (contentFrame instanceof HTMLIFrameElement) {
      return contentFrame;
    }
    const visit = (root) => {
      const iframes = Array.from(root.querySelectorAll("iframe"));
      for (const iframe of iframes) {
        try {
          if (iframe.contentDocument === doc) {
            return iframe;
          }
        } catch {
        }
      }
      const elements = Array.from(root.querySelectorAll("*"));
      for (const element of elements) {
        const shadowRoot = element.shadowRoot;
        if (!shadowRoot) {
          continue;
        }
        const found = visit(shadowRoot);
        if (found) {
          return found;
        }
      }
      return null;
    };
    return visit(this.readerContainerEl);
  }
  /**
   * 穿透 shadow DOM 收集所有 foliate iframe 的 contentDocument，供全文搜索使用。
   * currentLoadedDoc 可能因翻页被 foliate 清空，这里实时遍历最可靠。
   */
  collectFoliateDocs() {
    const docs = [];
    const seen = /* @__PURE__ */ new Set();
    const visit = (root) => {
      const iframes = Array.from(root.querySelectorAll("iframe"));
      for (const iframe of iframes) {
        try {
          const d2 = iframe.contentDocument;
          if (d2 && d2.body && !seen.has(d2)) {
            seen.add(d2);
            docs.push(d2);
          }
        } catch {
        }
      }
      const elements = Array.from(root.querySelectorAll("*"));
      for (const element of elements) {
        const shadowRoot = element.shadowRoot;
        if (shadowRoot) {
          visit(shadowRoot);
        }
      }
    };
    visit(this.readerContainerEl);
    if (this.currentLoadedDoc?.body && !seen.has(this.currentLoadedDoc)) {
      docs.push(this.currentLoadedDoc);
    }
    return docs;
  }
  // ================================================================
  // 工具栏搜索（从侧栏移到工具栏）
  // ================================================================
  toggleToolbarSearch() {
    const existing = this.toolbarEl.querySelector(".yh-epub-toolbar-search");
    if (existing) {
      existing.remove();
      return;
    }
    const container = this.toolbarEl.createDiv({ cls: "yh-epub-toolbar-search" });
    const input = container.createEl("input", {
      cls: "yh-epub-toolbar-search-input",
      attr: { type: "text", placeholder: "\u641C\u7D22\u6B63\u6587\u2026" }
    });
    const results = container.createDiv({ cls: "yh-epub-toolbar-search-results" });
    input.addEventListener("keydown", (ev) => {
      ev.stopPropagation();
    }, { capture: true });
    let timer = null;
    input.addEventListener("input", () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        void this.doToolbarSearch(input.value, results);
      }, 300);
    }, { passive: true });
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        container.remove();
      }
      if (ev.key === "Enter") {
        void this.doToolbarSearch(input.value, results);
      }
    });
    input.focus();
  }
  async doToolbarSearch(query, resultsEl) {
    resultsEl.empty();
    if (!query.trim() || query.trim().length < 2 || !this.foliateView) return;
    const searchGen = this.foliateView.search?.({ query: query.trim() });
    if (!searchGen || typeof searchGen[Symbol.asyncIterator] !== "function") {
      resultsEl.createDiv({ cls: "yh-epub-toolbar-search-empty", text: "\u641C\u7D22\u529F\u80FD\u4E0D\u652F\u6301" });
      return;
    }
    const hits = [];
    let searching = true;
    const progressEl = resultsEl.createDiv({ cls: "yh-epub-toolbar-search-progress", text: "\u641C\u7D22\u4E2D..." });
    try {
      for await (const result of searchGen) {
        if (result === "done") break;
        if (result.progress !== void 0) {
          progressEl.textContent = `\u641C\u7D22\u4E2D ${Math.round(result.progress * 100)}%`;
          continue;
        }
        if (result.subitems) {
          for (const item of result.subitems) {
            hits.push({ cfi: item.cfi, label: result.label || "", excerpt: item.excerpt });
            if (hits.length >= 100) break;
          }
        } else if (result.cfi) {
          hits.push({ cfi: result.cfi, label: result.label || "", excerpt: result.excerpt });
        }
        if (hits.length >= 100) break;
      }
    } catch (e3) {
      console.error("yh-inklight: search error", e3);
    }
    progressEl.remove();
    if (hits.length === 0) {
      resultsEl.createDiv({ cls: "yh-epub-toolbar-search-empty", text: "\u672A\u627E\u5230\u5339\u914D\u5185\u5BB9" });
      return;
    }
    let currentLabel = "";
    for (const h3 of hits) {
      if (h3.label && h3.label !== currentLabel) {
        currentLabel = h3.label;
        resultsEl.createDiv({ cls: "yh-epub-toolbar-search-chapter", text: currentLabel });
      }
      const btn = resultsEl.createEl("button", { cls: "yh-epub-toolbar-search-hit", attr: { type: "button" } });
      btn.innerHTML = `${this.escapeHtml(h3.excerpt.pre)}<strong>${this.escapeHtml(h3.excerpt.match)}</strong>${this.escapeHtml(h3.excerpt.post)}`;
      btn.addEventListener("click", () => {
        if (this.foliateView) {
          void this.foliateView.goTo(h3.cfi);
        }
      });
    }
  }
  escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
};

// src/epub/EpubBookshelfView.ts
var import_obsidian19 = require("obsidian");
var EPUB_BOOKSHELF_VIEW_TYPE = "inklight-epub-bookshelf";
var SORT_OPTIONS = [
  ["name", "\u4E66\u540D"],
  ["recent", "\u6700\u8FD1\u9605\u8BFB"],
  ["progress", "\u9605\u8BFB\u8FDB\u5EA6"],
  ["readCount", "\u5DF2\u8BFB\u904D\u6570"]
];
function parseLastReadTime(value) {
  if (!value) {
    return 0;
  }
  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return Date.parse(value) || 0;
  }
  const legacy = /^(\d{4})\/(\d{1,2})\/(\d{1,2})[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/.exec(value);
  if (legacy) {
    return Date.UTC(
      Number(legacy[1]),
      Number(legacy[2]) - 1,
      Number(legacy[3]),
      Number(legacy[4]) || 0,
      Number(legacy[5]) || 0,
      legacy[6] ? Number(legacy[6]) : 0
    );
  }
  return 0;
}
var EpubBookshelfView = class extends import_obsidian19.ItemView {
  constructor(leaf, store, settings, saveSettings, onOpen) {
    super(leaf);
    this.books = [];
    this.searchQuery = "";
    this.sortMode = "name";
    this.store = store;
    this.settings = settings;
    this.saveSettings = saveSettings;
    this.openCallback = onOpen;
    this.sortMode = SORT_OPTIONS.some(([value]) => value === settings.epubBookshelfSort) ? settings.epubBookshelfSort : "name";
  }
  getViewType() {
    return EPUB_BOOKSHELF_VIEW_TYPE;
  }
  getDisplayText() {
    return "EPUB \u4E66\u67B6";
  }
  getIcon() {
    return "book-open";
  }
  async onOpen() {
    await this.render();
  }
  async onClose() {
    this.contentEl.empty();
  }
  refresh() {
    void this.render();
  }
  async render() {
    const container = this.contentEl;
    container.empty();
    container.addClass("yh-epub-bookshelf-view");
    this.headingEl = container.createEl("h4", { cls: "bookshelf-heading" });
    const bookFiles = this.app.vault.getFiles().filter((f3) => SUPPORTED_BOOK_EXTENSIONS.includes(f3.extension.toLowerCase()));
    if (bookFiles.length === 0) {
      this.headingEl.setText("\u{1F4DA} \u7535\u5B50\u4E66\u4E66\u67B6");
      this.books = [];
      container.createEl("p", {
        cls: "bookshelf-empty",
        text: "Vault \u4E2D\u6CA1\u6709\u627E\u5230\u7535\u5B50\u4E66\u6587\u4EF6\u3002"
      });
      return;
    }
    this.buildControls(container);
    this.listEl = container.createDiv({ cls: "bookshelf-list" });
    const progresses = await Promise.all(bookFiles.map((f3) => this.store.getEpubProgress(f3)));
    if (!container.isConnected) {
      return;
    }
    this.books = bookFiles.map((file, i3) => ({
      file,
      progress: progresses[i3],
      lastReadTime: progresses[i3] ? parseLastReadTime(progresses[i3].lastRead) : 0
    }));
    this.updateHeading();
    this.applyFilterAndSort();
  }
  buildControls(container) {
    const controls = container.createDiv({ cls: "bookshelf-controls" });
    const searchInput = controls.createEl("input", {
      cls: "bookshelf-search",
      attr: { type: "text", placeholder: "\u641C\u7D22\u4E66\u540D\u2026", value: this.searchQuery }
    });
    searchInput.addEventListener("input", () => {
      this.searchQuery = searchInput.value.trim().toLowerCase();
      this.updateHeading();
      this.applyFilterAndSort();
    });
    const sortSelect = controls.createEl("select", { cls: "bookshelf-sort" });
    for (const [value, label] of SORT_OPTIONS) {
      sortSelect.createEl("option", { text: label, value });
    }
    sortSelect.value = this.sortMode;
    sortSelect.addEventListener("change", () => {
      this.sortMode = sortSelect.value;
      this.settings.epubBookshelfSort = this.sortMode;
      void this.saveSettings();
      this.applyFilterAndSort();
    });
  }
  updateHeading() {
    const total = this.books.length;
    const shown = this.getFiltered().length;
    this.headingEl.setText(
      this.searchQuery ? `\u{1F4DA} \u7535\u5B50\u4E66\u4E66\u67B6 \xB7 \u5171 ${shown} / ${total} \u672C` : `\u{1F4DA} \u7535\u5B50\u4E66\u4E66\u67B6 \xB7 \u5171 ${total} \u672C`
    );
  }
  /** 按书名过滤（搜索词小写化后子串匹配），返回新数组。 */
  getFiltered() {
    if (!this.searchQuery) {
      return [...this.books];
    }
    return this.books.filter(({ file }) => file.basename.toLowerCase().includes(this.searchQuery));
  }
  applyFilterAndSort() {
    if (!this.listEl) {
      return;
    }
    const filtered = this.getFiltered().sort(this.makeComparator());
    this.listEl.empty();
    if (filtered.length === 0) {
      this.listEl.createEl("p", {
        cls: "bookshelf-empty",
        text: "\u6CA1\u6709\u627E\u5230\u5339\u914D\u7684\u4E66\u540D\u3002"
      });
      return;
    }
    for (const entry of filtered) {
      this.renderItem(entry);
    }
  }
  makeComparator() {
    const byName = (a3, b3) => a3.file.basename.localeCompare(b3.file.basename, "zh-CN");
    switch (this.sortMode) {
      case "recent": {
        return (a3, b3) => b3.lastReadTime - a3.lastReadTime || byName(a3, b3);
      }
      case "progress": {
        return (a3, b3) => (b3.progress?.percent ?? -1) - (a3.progress?.percent ?? -1) || byName(a3, b3);
      }
      case "readCount": {
        return (a3, b3) => (b3.progress?.readCount ?? 0) - (a3.progress?.readCount ?? 0) || byName(a3, b3);
      }
      default:
        return byName;
    }
  }
  renderItem(entry) {
    const { file, progress } = entry;
    const percent = progress ? Math.round(progress.percent * 100) : 0;
    const item = this.listEl.createDiv({ cls: "bookshelf-item" });
    const info = item.createDiv({ cls: "bookshelf-info" });
    info.createEl("div", { cls: "bookshelf-title", text: file.basename });
    info.createEl("div", {
      cls: "bookshelf-path",
      text: `${file.extension.toUpperCase()} \xB7 ${file.path}`
    });
    const meta = item.createDiv({ cls: "bookshelf-meta" });
    const progressBar = meta.createDiv({ cls: "bookshelf-progress-wrap" });
    const barOuter = progressBar.createDiv({ cls: "bookshelf-progress-bar" });
    const fill = barOuter.createDiv({ cls: "bookshelf-progress-fill" });
    fill.style.width = `${percent}%`;
    const readCount = progress?.readCount ?? 0;
    const readIdx = Math.min(readCount + 1, 6);
    const COLORS = ["", "#f5c518", "#4a9eff", "#4caf50", "#9c27b0", "#ff9800", "#e53935"];
    fill.classList.add(`read-${readIdx}`);
    fill.style.background = COLORS[readIdx];
    progressBar.createEl("span", {
      cls: "bookshelf-percent",
      text: `${percent}%`
    });
    if (progress) {
      meta.createEl("div", {
        cls: "bookshelf-last-read",
        text: `\u4E0A\u6B21\u9605\u8BFB\uFF1A${progress.chapter || "\u672A\u77E5\u7AE0\u8282"} \xB7 ${progress.lastRead.slice(0, 10).trim()}`
      });
      const readingSeconds = progress.readingTimeSeconds ?? 0;
      if (readingSeconds > 0) {
        meta.createEl("div", {
          cls: "bookshelf-reading-time",
          text: `\u5DF2\u8BFB ${this.formatReadingTime(readingSeconds)}`
        });
      }
      if (progress.estimatedRemainingMinutes != null && progress.estimatedRemainingMinutes > 0) {
        meta.createEl("div", {
          cls: "bookshelf-remaining",
          text: `\u5269\u4F59\u7EA6 ${Math.ceil(progress.estimatedRemainingMinutes)} \u5206\u949F`
        });
      }
      let readLabel = readCount > 0 ? `\u5DF2\u8BFB ${readCount} \u904D` : "\u5728\u8BFB\u4E2D";
      if (progress?.lastCompletedAt) {
        readLabel += ` \xB7 ${progress.lastCompletedAt.slice(0, 10)}`;
      }
      meta.createEl("div", {
        cls: "bookshelf-read-count",
        text: readLabel
      });
    }
    item.addEventListener("click", () => {
      this.openCallback(file);
    });
  }
  formatReadingTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor(total % 3600 / 60);
    const secs = total % 60;
    const parts = [];
    if (hours > 0) {
      parts.push(`${hours}\u5C0F\u65F6`);
    }
    if (minutes > 0 || hours > 0) {
      parts.push(`${minutes}\u5206`);
    }
    parts.push(`${secs}\u79D2`);
    return parts.join("");
  }
};

// src/epub/EpubTocView.ts
var import_obsidian20 = require("obsidian");
var EPUB_TOC_VIEW_TYPE = "inklight-epub-toc";
var EMPTY_HINT_NO_READER = "\u8BF7\u5148\u6253\u5F00\u7535\u5B50\u4E66";
var EMPTY_HINT_NO_TOC = "\u672A\u627E\u5230\u76EE\u5F55\u4FE1\u606F\u3002";
var EpubTocView = class extends import_obsidian20.ItemView {
  constructor(leaf) {
    super(leaf);
    /** 上次渲染的指纹，避免 relocate/leaf 切换时无谓重建列表 */
    this.lastFingerprint = null;
  }
  getViewType() {
    return EPUB_TOC_VIEW_TYPE;
  }
  getDisplayText() {
    return "\u76EE\u5F55";
  }
  getIcon() {
    return "list";
  }
  async onOpen() {
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => void this.renderToc())
    );
    await this.renderToc();
  }
  async onClose() {
    this.contentEl.empty();
  }
  /** 供 main.ts 在目录/当前位置变化后刷新（内部按指纹去重）。 */
  refresh() {
    void this.renderToc();
  }
  /**
   * 定位当前应显示的 EpubReaderView。
   * 焦点可能落在左侧栏本身，故不能用 getActiveViewOfType，改用
   * rootSplit 内最近活跃 leaf + 全量 reader leaf 兜底；延迟加载的 leaf 需先 load。
   */
  async reader() {
    const workspace = this.app.workspace;
    const pool = [];
    const recent = workspace.getMostRecentLeaf(workspace.rootSplit);
    if (recent) {
      pool.push(recent);
    }
    pool.push(...workspace.getLeavesOfType(EPUB_READER_VIEW_TYPE2));
    for (const leaf of pool) {
      if (leaf.view instanceof EpubReaderView) {
        return leaf.view;
      }
      if (leaf.view?.getViewType() !== EPUB_READER_VIEW_TYPE2) {
        continue;
      }
      try {
        await leaf.loadIfDeferred();
      } catch {
        continue;
      }
      if (leaf.view instanceof EpubReaderView) {
        return leaf.view;
      }
    }
    return null;
  }
  /** 渲染指纹：换书、目录重建、高亮条目变化时才重建 DOM。 */
  fingerprint(reader) {
    if (!reader) {
      return "no-reader";
    }
    return [
      reader.file?.path ?? "",
      reader.getTocEntries().length,
      reader.getActiveTocIndex()
    ].join("|");
  }
  async renderToc() {
    const container = this.contentEl;
    const reader = await this.reader();
    if (!container.isConnected) {
      return;
    }
    const fingerprint = this.fingerprint(reader);
    if (fingerprint === this.lastFingerprint) {
      return;
    }
    this.lastFingerprint = fingerprint;
    container.empty();
    container.addClass("yh-epub-toc-view");
    if (!reader) {
      container.createDiv({ cls: "yh-epub-empty", text: EMPTY_HINT_NO_READER });
      return;
    }
    const entries = reader.getTocEntries();
    if (entries.length === 0) {
      container.createDiv({ cls: "yh-epub-empty", text: EMPTY_HINT_NO_TOC });
      return;
    }
    const list = container.createDiv({ cls: "yh-epub-toc-list" });
    const activeIndex = reader.getActiveTocIndex();
    for (let i3 = 0; i3 < entries.length; i3++) {
      const entry = entries[i3];
      const item = list.createEl("button", {
        cls: `yh-epub-toc-item${i3 === activeIndex ? " is-current" : ""}`,
        text: entry.label,
        attr: { type: "button" }
      });
      item.addEventListener("click", () => {
        reader.navigateToSpineIndex(entry);
        this.app.workspace.leftSplit.collapse();
      });
    }
    if (activeIndex >= 0) {
      const activeEl = list.children[activeIndex];
      setTimeout(() => activeEl?.scrollIntoView({ block: "center" }), 50);
    }
  }
};

// src/epub/EpubGotoHandler.ts
var CFI_COMMENT_RE = /<!--\s*yh-epub-cfi:\s*(epubcfi\([\s\S]*?\))\s*-->/;
var SOURCE_EXTENSIONS = ["epub", "mobi", "azw3", "fb2", "fbz", "cbz", "txt"];
function registerEpubGotoHandler(plugin, openAtCfi, resolveAnn) {
  plugin.registerMarkdownPostProcessor((el, ctx) => {
    const hasCfiAnchor = el.querySelector("[data-yh-cfi]") !== null;
    if (!shouldHandleAnnotationPage(ctx.sourcePath, hasCfiAnchor)) {
      return;
    }
    el.querySelectorAll("p, pre, code").forEach((node) => {
      const htmlEl = node;
      if (CFI_COMMENT_RE.test(htmlEl.textContent?.trim() ?? "")) {
        htmlEl.addClass("yh-epub-cfi-hidden");
      }
    });
    wireBackLinks(el, ctx.sourcePath, openAtCfi, resolveAnn, plugin.app);
  });
}
function shouldHandleAnnotationPage(sourcePath, hasCfiAnchor) {
  return hasCfiAnchor || isExportedAnnotationPath(sourcePath);
}
function isExportedAnnotationPath(sourcePath) {
  const basename = sourcePath.split("/").pop() ?? sourcePath;
  return /-notes(?:-[^.]+)?\.md$/i.test(basename) || basename.endsWith("\u6458\u5F55.md") || basename.endsWith("excerpt.md");
}
function wireBackLinks(el, sourcePath, goto, resolveAnn, app) {
  el.querySelectorAll("a").forEach((node) => {
    const anchor = node;
    const text = anchor.textContent?.trim();
    if (text !== "Back to source" && text !== "\u56DE\u5230\u539F\u6587") {
      return;
    }
    wireGotoAnchor(anchor, sourcePath, goto, resolveAnn, app);
  });
}
function wireGotoAnchor(anchor, sourcePath, goto, resolveAnn, app) {
  if (anchor.dataset.yhEpubGotoWired === "1") {
    return;
  }
  const callout = anchor.closest(".callout");
  const target = callout ? findTargetNear(callout, sourcePath, app) : null;
  if (!target) {
    return;
  }
  anchor.dataset.yhEpubGotoWired = "1";
  anchor.addClass("yh-epub-goto-link");
  anchor.title = "Open source annotation";
  anchor.removeAttribute("href");
  anchor.removeAttribute("data-href");
  anchor.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    void goto(target.file, target.cfi);
  });
}
function findTargetNear(container, exportPath, app) {
  const cfi = findCfiNear(container);
  if (!cfi) {
    return null;
  }
  const sourcePath = findSourcePathNear(container);
  if (sourcePath && app.vault.getAbstractFileByPath(sourcePath)) {
    return { file: sourcePath, cfi };
  }
  const inferredFile = findEpubFileFromExportPath(exportPath, app);
  return inferredFile ? { file: inferredFile, cfi } : null;
}
function findCfiNear(container) {
  const span = container.querySelector("[data-yh-cfi]");
  if (span?.dataset?.yhCfi) {
    return span.dataset.yhCfi;
  }
  const commentMatch = (container.textContent ?? "").match(CFI_COMMENT_RE);
  if (commentMatch) {
    return commentMatch[1];
  }
  const textMatch = (container.textContent ?? "").match(/yh-cfi[=:]\s*(epubcfi\([\s\S]*?\))/i);
  return textMatch ? textMatch[1] : null;
}
function findSourcePathNear(container) {
  const span = container.querySelector("[data-yh-source-path]");
  return span?.dataset?.yhSourcePath ?? null;
}
function findEpubFileFromExportPath(exportPath, app) {
  const basename = exportPath.split("/").pop() ?? "";
  const candidates = [
    basename.replace(/-notes(?:-[^.]+)?\.md$/i, ""),
    basename.replace(/\.md$/i, "").replace(/^《/, "").replace(/》摘录$/, "")
  ].filter(Boolean);
  for (const candidate of candidates) {
    for (const ext of SOURCE_EXTENSIONS) {
      const file = app.vault.getFiles().find((item) => item.extension.toLowerCase() === ext && item.basename === candidate);
      if (file) {
        return file.path;
      }
    }
  }
  return null;
}

// src/views/markdownStatsView.ts
var import_obsidian21 = require("obsidian");
var MARKDOWN_STATS_VIEW_TYPE = "inklight-md-stats";
var DAY_MS = 864e5;
var REVIEW_LIMIT = 5;
var REVIEW_TEXT_COLLAPSE_LENGTH = 60;
var REVIEW_RULES = [
  { kind: "day1", title: "1 \u5929\u590D\u4E60", hint: "\u53EA\u8BFB\u8FC7 1 \u6B21" },
  { kind: "day7", title: "7 \u5929\u590D\u4E60", hint: "\u5DF2\u590D\u4E60\u8FC7" },
  { kind: "lastMonth", title: "\u4E0A\u6708\u4ECA\u65E5", hint: "\u4E0A\u4E2A\u6708\u7684\u540C\u4E00\u5929" },
  { kind: "lastYear", title: "\u53BB\u5E74\u4ECA\u65E5", hint: "\u53BB\u5E74\u7684\u540C\u4E00\u5929" }
];
function diffCalendarDays(now, then) {
  const today = new Date(now);
  const past = new Date(then);
  if (Number.isNaN(today.getTime()) || Number.isNaN(past.getTime())) {
    return Number.NaN;
  }
  today.setHours(0, 0, 0, 0);
  past.setHours(0, 0, 0, 0);
  return Math.round((today.getTime() - past.getTime()) / DAY_MS);
}
function isValidYmd(y3, m3, d2) {
  const dt2 = new Date(y3, m3, d2);
  return dt2.getFullYear() === y3 && dt2.getMonth() === m3 && dt2.getDate() === d2;
}
function lastMonthSameDay(now) {
  const y3 = now.getFullYear();
  const m3 = now.getMonth();
  const prevY = m3 === 0 ? y3 - 1 : y3;
  const prevM = m3 === 0 ? 11 : m3 - 1;
  const d2 = now.getDate();
  return isValidYmd(prevY, prevM, d2) ? { y: prevY, m: prevM, d: d2 } : null;
}
function lastYearSameDay(now) {
  const y3 = now.getFullYear() - 1;
  const m3 = now.getMonth();
  const d2 = now.getDate();
  return isValidYmd(y3, m3, d2) ? { y: y3, m: m3, d: d2 } : null;
}
function isSameYmd(date, target) {
  return date.getFullYear() === target.y && date.getMonth() === target.m && date.getDate() === target.d;
}
var ANNOTATION_REVIEW_RULES = {
  day1: { title: "\u6628\u65E5\u6240\u5199", hint: "1 \u5929\u524D\u5199\u4E0B\u7684\u60F3\u6CD5" },
  day7: { title: "\u4E03\u65E5\u56DE\u770B", hint: "7 \u5929\u524D\u5199\u4E0B\u7684\u60F3\u6CD5" },
  lastMonth: { title: "\u4E0A\u6708\u4ECA\u65E5\u6240\u5199", hint: "\u4E0A\u4E2A\u6708\u7684\u540C\u4E00\u5929" },
  lastYear: { title: "\u53BB\u5E74\u4ECA\u65E5\u6240\u5199", hint: "\u53BB\u5E74\u7684\u540C\u4E00\u5929" }
};
function buildAnnotationBuckets(entries, now) {
  const grouped = /* @__PURE__ */ new Map();
  const lastMonth = lastMonthSameDay(now);
  const lastYear = lastYearSameDay(now);
  for (const entry of entries) {
    const past = new Date(entry.createdAt);
    if (Number.isNaN(past.getTime())) {
      continue;
    }
    const daysAgo = diffCalendarDays(now.getTime(), entry.createdAt);
    if (!Number.isFinite(daysAgo) || daysAgo < 0) {
      continue;
    }
    if (entry.reviewedAt) {
      const reviewedDaysAgo = diffCalendarDays(now.getTime(), entry.reviewedAt);
      if (Number.isFinite(reviewedDaysAgo) && reviewedDaysAgo <= 0) {
        continue;
      }
    }
    let kind = null;
    if (daysAgo === 1) {
      kind = "day1";
    } else if (daysAgo === 7) {
      kind = "day7";
    } else if (lastMonth && isSameYmd(past, lastMonth)) {
      kind = "lastMonth";
    } else if (lastYear && isSameYmd(past, lastYear)) {
      kind = "lastYear";
    }
    if (!kind) {
      continue;
    }
    const list = grouped.get(kind) ?? [];
    list.push(entry);
    grouped.set(kind, list);
  }
  return Object.keys(ANNOTATION_REVIEW_RULES).filter((kind) => (grouped.get(kind)?.length ?? 0) > 0).map((kind) => ({
    kind,
    ...ANNOTATION_REVIEW_RULES[kind],
    entries: [...grouped.get(kind) ?? []].sort((left, right) => left.linkCount - right.linkCount || right.createdAt - left.createdAt).slice(0, REVIEW_LIMIT)
  }));
}
function classifyReview(entry, now) {
  if (entry.openCount <= 0 || !(entry.lastOpenedAt > 0)) {
    return null;
  }
  const past = new Date(entry.lastOpenedAt);
  if (Number.isNaN(past.getTime())) {
    return null;
  }
  const daysAgo = diffCalendarDays(now.getTime(), entry.lastOpenedAt);
  if (!Number.isFinite(daysAgo) || daysAgo < 0) {
    return null;
  }
  if (entry.openCount === 1 && daysAgo === 1) {
    return { kind: "day1", daysAgo };
  }
  if (entry.openCount >= 2 && daysAgo === 7) {
    return { kind: "day7", daysAgo };
  }
  const lastMonth = lastMonthSameDay(now);
  if (lastMonth && isSameYmd(past, lastMonth)) {
    return { kind: "lastMonth", daysAgo };
  }
  const lastYear = lastYearSameDay(now);
  if (lastYear && isSameYmd(past, lastYear)) {
    return { kind: "lastYear", daysAgo };
  }
  return null;
}
function computeReviewBuckets(entries, now, limit = REVIEW_LIMIT) {
  const grouped = /* @__PURE__ */ new Map();
  for (const rule of REVIEW_RULES) {
    grouped.set(rule.kind, []);
  }
  for (const entry of entries) {
    const hit = classifyReview(entry, now);
    if (!hit) {
      continue;
    }
    const bucket = grouped.get(hit.kind);
    if (bucket) {
      bucket.push({ ...entry, daysAgo: hit.daysAgo });
    }
  }
  const result = [];
  for (const rule of REVIEW_RULES) {
    const list = grouped.get(rule.kind) ?? [];
    if (list.length === 0) {
      continue;
    }
    list.sort(
      (a3, b3) => b3.openCount - a3.openCount || a3.file.basename.localeCompare(b3.file.basename, "zh-CN")
    );
    if (list.length > limit) {
      list.length = limit;
    }
    result.push({ kind: rule.kind, title: rule.title, hint: rule.hint, entries: list });
  }
  return result;
}
var ConfirmDeleteModal = class extends import_obsidian21.Modal {
  constructor(app, file, onConfirm) {
    super(app);
    this.file = file;
    this.onConfirm = onConfirm;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: "\u5220\u9664\u7B14\u8BB0" });
    contentEl.createEl("p", { text: `\u786E\u5B9A\u5220\u9664\u300C${this.file.basename}\u300D\u5417\uFF1F\u5C06\u79FB\u5165\u56DE\u6536\u7AD9\uFF0C\u53EF\u5728 vault \u7684 .trash \u76EE\u5F55\u627E\u56DE\u3002` });
    const actions = contentEl.createDiv({ cls: "yh-md-stats-modal-actions" });
    actions.createEl("button", { cls: "mod-cta", text: "\u5220\u9664" }).addEventListener("click", () => {
      this.onConfirm();
      this.close();
    });
    actions.createEl("button", { text: "\u53D6\u6D88" }).addEventListener("click", () => this.close());
  }
  onClose() {
    this.contentEl.empty();
  }
};
var MarkdownStatsView = class extends import_obsidian21.ItemView {
  constructor(leaf, options) {
    super(leaf);
    this.entries = [];
    this.ascending = true;
    this.getStats = options.getStats;
    this.isTrackingEnabled = options.isTrackingEnabled;
    this.openCallback = options.onOpen ?? null;
    this.getAnnotationEntries = options.getAnnotationEntries ?? null;
    this.openAnnotation = options.onOpenAnnotation ?? null;
  }
  getViewType() {
    return MARKDOWN_STATS_VIEW_TYPE;
  }
  getDisplayText() {
    return "\u7B14\u8BB0\u4F7F\u7528\u7EDF\u8BA1";
  }
  getIcon() {
    return "bar-chart-3";
  }
  async onOpen() {
    await this.render();
  }
  async onClose() {
    this.contentEl.empty();
  }
  refresh() {
    void this.render();
  }
  async render() {
    const container = this.contentEl;
    const scrollTop = container.scrollTop;
    container.empty();
    container.addClass("yh-md-stats-view");
    const heading = container.createEl("h4", { cls: "md-stats-heading" });
    const files = this.app.vault.getMarkdownFiles();
    if (files.length === 0) {
      heading.setText("\u{1F4CA} \u7B14\u8BB0\u4F7F\u7528\u7EDF\u8BA1");
      container.createEl("p", { cls: "md-stats-empty", text: "Vault \u4E2D\u6CA1\u6709 Markdown \u7B14\u8BB0\u3002" });
      return;
    }
    const stats = this.getStats();
    this.entries = files.map((file) => {
      const stat = stats[file.path];
      return {
        file,
        openCount: stat?.openCount ?? 0,
        lastOpenedAt: stat ? Date.parse(stat.lastOpenedAt) || 0 : 0
      };
    });
    const total = this.entries.length;
    const opened = this.entries.filter((e3) => e3.openCount > 0).length;
    heading.setText(`\u{1F4CA} \u7B14\u8BB0\u4F7F\u7528\u7EDF\u8BA1 \xB7 \u5171 ${total} \u6761 \xB7 \u5DF2\u6253\u5F00 ${opened}`);
    await this.buildAnnotationReviewSection(container);
    this.buildControls(container);
    this.buildReviewSection(container);
    this.buildAllListHeader(container, total);
    this.listEl = container.createDiv({ cls: "md-stats-list" });
    this.applySort();
    container.scrollTop = scrollTop;
  }
  /**
   * 「重读自己的想法」：与下面四张笔记卡同一套日历窗口，数据源换成批注。
   * 空数据或读取失败时整块不出现，不占位置也不报错。
   */
  async buildAnnotationReviewSection(container) {
    if (!this.getAnnotationEntries) {
      return;
    }
    let entries;
    try {
      entries = await this.getAnnotationEntries();
    } catch (error) {
      console.warn("yh-inklight: \u8BFB\u53D6\u6279\u6CE8\u56DE\u987E\u6570\u636E\u5931\u8D25", error);
      return;
    }
    const buckets = buildAnnotationBuckets(entries, /* @__PURE__ */ new Date());
    if (buckets.length === 0) {
      return;
    }
    const title = container.createDiv({ cls: "md-stats-section-head md-stats-section-head-all" });
    title.createEl("div", { cls: "md-stats-section-title", text: "\u91CD\u8BFB\u81EA\u5DF1\u7684\u60F3\u6CD5" });
    for (const bucket of buckets) {
      const section = container.createDiv({ cls: "md-stats-section md-stats-review" });
      const head = section.createDiv({ cls: "md-stats-section-head" });
      head.createEl("div", { cls: "md-stats-section-title", text: bucket.title });
      head.createEl("div", { cls: "md-stats-section-hint", text: bucket.hint });
      const list = section.createDiv({ cls: "md-stats-list md-stats-review-list" });
      for (const entry of bucket.entries) {
        const row = list.createDiv({ cls: "md-stats-item" });
        row.setAttribute("role", "button");
        row.setAttribute("tabindex", "0");
        row.addClass("is-clickable");
        const info = row.createDiv({ cls: "md-stats-info" });
        const text = (entry.content || entry.quote).replace(/\s+/g, " ").trim();
        const collapsible = text.length > REVIEW_TEXT_COLLAPSE_LENGTH;
        const textEl = info.createEl("div", {
          cls: `md-stats-title md-stats-review-text${collapsible ? " is-collapsible" : ""}`,
          text
        });
        if (collapsible) {
          const toggle = info.createEl("span", {
            cls: "md-stats-review-expand",
            text: "\u5C55\u5F00",
            attr: { role: "button", tabindex: "0", "aria-label": "\u5C55\u5F00\u8FD9\u6761\u60F3\u6CD5" }
          });
          const flip = (event) => {
            event.stopPropagation();
            const expanded = !textEl.hasClass("is-expanded");
            textEl.toggleClass("is-expanded", expanded);
            toggle.setText(expanded ? "\u6536\u8D77" : "\u5C55\u5F00");
            toggle.setAttribute("aria-label", expanded ? "\u6536\u8D77\u8FD9\u6761\u60F3\u6CD5" : "\u5C55\u5F00\u8FD9\u6761\u60F3\u6CD5");
          };
          toggle.addEventListener("click", flip);
          toggle.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") {
              return;
            }
            event.preventDefault();
            flip(event);
          });
        }
        const fileName = entry.filePath.split("/").pop() ?? entry.filePath;
        info.createEl("div", {
          cls: "md-stats-meta",
          text: `${fileName} \xB7 ${entry.linkCount === 0 ? "\u6CA1\u6709\u5173\u8054" : `${entry.linkCount} \u6761\u5173\u8054`}`
        });
        const open = () => this.openAnnotation?.(entry);
        row.addEventListener("click", open);
        row.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            open();
          }
        });
      }
    }
  }
  buildControls(container) {
    const controls = container.createDiv({ cls: "md-stats-controls" });
    const toggleBtn = controls.createEl("button", {
      cls: "md-stats-sort-toggle",
      text: this.sortLabel()
    });
    toggleBtn.addEventListener("click", () => {
      this.ascending = !this.ascending;
      toggleBtn.setText(this.sortLabel());
      this.applySort();
    });
  }
  sortLabel() {
    return this.ascending ? "\u5347\u5E8F \u2191 \xB7 \u4ECE\u672A\u6253\u5F00\u5728\u524D" : "\u964D\u5E8F \u2193 \xB7 \u6253\u5F00\u6700\u591A\u5728\u524D";
  }
  buildAllListHeader(container, total) {
    const head = container.createDiv({ cls: "md-stats-section-head md-stats-section-head-all" });
    head.createEl("div", { cls: "md-stats-section-title", text: "\u5168\u90E8\u7B14\u8BB0" });
    head.createEl("div", { cls: "md-stats-section-hint", text: `${total} \u6761` });
  }
  /** 四张复习卡：严格「恰好」命中，空卡隐藏；四卡皆空时给一行提示 */
  buildReviewSection(container) {
    const hasHistory = this.entries.some((entry) => entry.openCount > 0);
    if (!hasHistory) {
      return;
    }
    if (!this.isTrackingEnabled()) {
      container.createDiv({
        cls: "md-stats-review-empty",
        text: "\u6253\u5F00\u6B21\u6570\u7EDF\u8BA1\u5DF2\u5173\u95ED\uFF0C\u590D\u4E60\u5361\u7247\u6682\u4E0D\u53EF\u7528\u3002"
      });
      return;
    }
    const buckets = computeReviewBuckets(this.entries, /* @__PURE__ */ new Date());
    if (buckets.length === 0) {
      container.createDiv({
        cls: "md-stats-review-empty",
        text: "\u4ECA\u5929\u6CA1\u6709\u5230\u671F\u7684\u590D\u4E60\u7B14\u8BB0\u3002"
      });
      return;
    }
    for (const bucket of buckets) {
      this.renderReviewCard(container, bucket);
    }
  }
  renderReviewCard(container, bucket) {
    const section = container.createDiv({ cls: "md-stats-section md-stats-review" });
    const head = section.createDiv({ cls: "md-stats-section-head" });
    head.createEl("div", { cls: "md-stats-section-title", text: bucket.title });
    head.createEl("div", { cls: "md-stats-section-hint", text: bucket.hint });
    const list = section.createDiv({ cls: "md-stats-list md-stats-review-list" });
    for (const entry of bucket.entries) {
      this.renderItem(entry, list, entry.daysAgo);
    }
  }
  applySort() {
    if (!this.listEl) {
      return;
    }
    this.entries.sort((a3, b3) => {
      const diff = a3.openCount - b3.openCount;
      if (diff !== 0) {
        return this.ascending ? diff : -diff;
      }
      return a3.file.basename.localeCompare(b3.file.basename, "zh-CN");
    });
    this.listEl.empty();
    for (const entry of this.entries) {
      this.renderItem(entry, this.listEl);
    }
  }
  renderItem(entry, target, reviewDaysAgo) {
    const { file, openCount, lastOpenedAt } = entry;
    const isReview = reviewDaysAgo !== void 0;
    const item = target.createDiv({
      cls: isReview ? "md-stats-item md-stats-review-item" : "md-stats-item"
    });
    if (openCount === 0) {
      item.classList.add("md-stats-unopened");
    }
    const info = item.createDiv({ cls: "md-stats-info" });
    info.createEl("div", { cls: "md-stats-title", text: file.basename });
    item.title = file.path;
    const lastOpenLabel = lastOpenedAt > 0 ? new Date(lastOpenedAt).toLocaleDateString() : "";
    if (isReview) {
      const suffix = lastOpenLabel ? ` \xB7 \u4E0A\u6B21 ${lastOpenLabel}` : "";
      info.createEl("div", {
        cls: "md-stats-path md-stats-review-meta",
        text: `\u95F4\u9694 ${reviewDaysAgo} \u5929${suffix}`
      });
    } else {
      const recent = lastOpenLabel ? ` \xB7 \u6700\u8FD1 ${lastOpenLabel}` : "";
      info.createEl("div", { cls: "md-stats-path", text: `${file.path}${recent}` });
    }
    item.createDiv({
      cls: `md-stats-badge${openCount > 0 ? " md-stats-badge-hot" : ""}`,
      text: `${openCount} \u6B21`
    });
    const delBtn = item.createEl("button", {
      cls: "md-stats-delete",
      attr: { "aria-label": "\u5220\u9664\u7B14\u8BB0" }
    });
    delBtn.setText("\u5220\u9664");
    delBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      void this.confirmDelete(file);
    });
    item.addEventListener("click", () => {
      this.openCallback?.(file, isReview ? { forceCount: true } : void 0);
    });
  }
  async confirmDelete(file) {
    new ConfirmDeleteModal(this.app, file, async () => {
      try {
        await this.app.vault.trash(file, false);
        new import_obsidian21.Notice(`\u5DF2\u5220\u9664\u300C${file.basename}\u300D`);
        this.refresh();
      } catch (err) {
        new import_obsidian21.Notice(`\u5220\u9664\u5931\u8D25\uFF1A${String(err)}`);
      }
    }).open();
  }
};

// src/views/tagBoardView.ts
var import_obsidian22 = require("obsidian");
var TAG_BOARD_VIEW_TYPE = "inklight-tag-board";
var COLUMN_CLASS = {
  tags: "yh-tagboard-tags",
  files: "yh-tagboard-files",
  notes: "yh-tagboard-notes"
};
var MAX_TAG_ROWS = 200;
var TagBoardView = class extends import_obsidian22.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.selectedTagKey = "";
    this.selectedFilePath = "";
    this.tagSearch = "";
    this.layout = "three";
    this.mobileLevel = "tags";
    this.renderToken = 0;
    this.resizeObserver = null;
    this.observedWidth = 0;
    /** 批量改标签期间挡住第二次操作，避免两个写循环交叉覆盖 sidecar */
    this.mutating = false;
  }
  getViewType() {
    return TAG_BOARD_VIEW_TYPE;
  }
  getDisplayText() {
    return "\u6807\u7B7E\u603B\u89C8";
  }
  getIcon() {
    return "tags";
  }
  async onOpen() {
    this.containerEl.addClass("yh-tagboard-view");
    await this.render();
    this.setupResizeObserver();
  }
  async onClose() {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }
  /** 供侧栏 chip / 「在总览中查看」调用：定位到指定标签 */
  focusTag(key) {
    if (!key) {
      return;
    }
    this.selectedTagKey = key;
    this.selectedFilePath = "";
    this.tagSearch = "";
    this.mobileLevel = "files";
    void this.render();
  }
  getRootEl() {
    return this.containerEl.children[1] ?? null;
  }
  setupResizeObserver() {
    const root = this.getRootEl();
    if (!root || typeof ResizeObserver === "undefined") {
      return;
    }
    this.observedWidth = root.clientWidth;
    this.layout = this.layoutForWidth(this.observedWidth);
    this.resizeObserver?.disconnect();
    this.resizeObserver = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? root.clientWidth;
      if (Math.abs(width - this.observedWidth) < 24) {
        return;
      }
      this.observedWidth = width;
      const next = this.layoutForWidth(width);
      if (next !== this.layout) {
        this.layout = next;
        this.applyLayout();
      }
    });
    this.resizeObserver.observe(root);
  }
  layoutForWidth(width) {
    if (width >= 700) {
      return "three";
    }
    return width >= 480 ? "two" : "one";
  }
  async render() {
    const token = ++this.renderToken;
    const root = this.getRootEl();
    if (!root) {
      return;
    }
    root.empty();
    root.addClass("yh-tagboard");
    root.setAttribute("data-layout", this.layout);
    await this.plugin.store.ensureTagIndex();
    if (token !== this.renderToken) {
      return;
    }
    const dictionary = this.plugin.store.getTagDictionary();
    if (dictionary.length === 0) {
      const empty = root.createDiv({ cls: "yh-tagboard-empty" });
      empty.createDiv({ text: "\u8FD8\u6CA1\u6709\u6807\u7B7E" });
      empty.createDiv({
        cls: "yh-tagboard-empty-hint",
        text: "\u5728\u6279\u6CE8\u5361\u7247\u4E0B\u65B9\u70B9 + \u6DFB\u52A0\u7B2C\u4E00\u4E2A\u6807\u7B7E\uFF0C\u5B83\u4EEC\u4F1A\u5728\u8FD9\u91CC\u6309\u4E3B\u9898\u805A\u8D77\u6765\u3002"
      });
      return;
    }
    if (!dictionary.some((item) => item.key === this.selectedTagKey)) {
      this.selectedTagKey = dictionary[0].key;
      this.selectedFilePath = "";
    }
    const files = this.plugin.store.getFilesForTag(this.selectedTagKey);
    if (!files.some((item) => item.filePath === this.selectedFilePath)) {
      this.selectedFilePath = files[0]?.filePath ?? "";
    }
    const tagCol = root.createDiv({ cls: `yh-tagboard-col ${COLUMN_CLASS.tags}` });
    const fileCol = root.createDiv({ cls: `yh-tagboard-col ${COLUMN_CLASS.files}` });
    const noteCol = root.createDiv({ cls: `yh-tagboard-col ${COLUMN_CLASS.notes}` });
    this.renderTagColumn(tagCol, dictionary);
    this.renderFileColumn(fileCol, files);
    await this.renderNoteColumn(noteCol, token);
    if (token !== this.renderToken) {
      return;
    }
    this.applyLayout();
  }
  /** 三档布局：wide 三栏并排；mid 收起标签栏；narrow 单栏 + 面包屑 */
  applyLayout() {
    const root = this.getRootEl();
    if (!root) {
      return;
    }
    root.setAttribute("data-layout", this.layout);
    for (const key of Object.keys(COLUMN_CLASS)) {
      root.querySelector(`.${COLUMN_CLASS[key]}`)?.toggleClass("is-active", key === this.mobileLevel);
    }
    root.querySelector(".yh-tagboard-crumbs")?.remove();
    if (this.layout !== "one") {
      return;
    }
    const crumbs = root.createDiv({ cls: "yh-tagboard-crumbs" });
    root.prepend(crumbs);
    const tagName = this.plugin.store.getTagDisplayName(this.selectedTagKey) || "\u6807\u7B7E";
    const fileName = this.selectedFilePath.split("/").pop() ?? "";
    if (this.mobileLevel === "tags") {
      crumbs.createSpan({ cls: "yh-tagboard-crumb is-current", text: "\u6807\u7B7E" });
      return;
    }
    const back = crumbs.createSpan({ cls: "yh-tagboard-crumb", text: `\u2039 ${tagName}` });
    back.addEventListener("click", () => {
      this.mobileLevel = "tags";
      this.applyLayout();
    });
    if (this.mobileLevel === "files") {
      crumbs.createSpan({ cls: "yh-tagboard-crumb is-current", text: "\u3000\u6587\u6863" });
      return;
    }
    const backToFiles = crumbs.createSpan({ cls: "yh-tagboard-crumb", text: "\u3000\u6587\u6863" });
    backToFiles.addEventListener("click", () => {
      this.mobileLevel = "files";
      this.applyLayout();
    });
    crumbs.createSpan({ cls: "yh-tagboard-crumb is-current", text: `\u3000${fileName}` });
  }
  renderTagColumn(col, dictionary) {
    const head = col.createDiv({ cls: "yh-tagboard-head" });
    head.createSpan({ cls: "yh-tagboard-head-title", text: "\u6807\u7B7E" });
    head.createSpan({ cls: "yh-tagboard-head-count", text: `${dictionary.length} \u4E2A` });
    const search2 = col.createEl("input", {
      cls: "yh-tagboard-search",
      attr: { type: "search", placeholder: "\u7B5B\u9009\u6807\u7B7E\u2026" }
    });
    search2.value = this.tagSearch;
    const list = col.createDiv({ cls: "yh-tagboard-list" });
    this.renderTagList(list, dictionary);
    search2.addEventListener("input", () => {
      this.tagSearch = search2.value;
      this.renderTagList(list, dictionary);
    });
  }
  renderTagList(list, dictionary) {
    list.empty();
    const query = this.tagSearch.trim().toLowerCase();
    const filtered = dictionary.filter((item) => !query || item.name.toLowerCase().includes(query));
    if (filtered.length === 0) {
      list.createDiv({ cls: "yh-tagboard-empty-hint", text: "\u6CA1\u6709\u5339\u914D\u7684\u6807\u7B7E" });
      return;
    }
    for (const item of filtered.slice(0, MAX_TAG_ROWS)) {
      const row = list.createDiv({ cls: "yh-tagboard-row" });
      row.toggleClass("is-active", item.key === this.selectedTagKey);
      row.createSpan({ cls: "yh-tagboard-row-name", text: item.name });
      row.createSpan({ cls: "yh-tagboard-row-count", text: String(item.fileCount) });
      const menu = row.createSpan({
        cls: "yh-tagboard-row-menu",
        attr: { role: "button", "aria-label": `\u7BA1\u7406\u6807\u7B7E ${item.name}`, tabindex: "0" }
      });
      (0, import_obsidian22.setIcon)(menu, "more-horizontal");
      menu.addEventListener("click", (event) => {
        event.stopPropagation();
        this.openTagMenu(item, event);
      });
      menu.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        const rect = menu.getBoundingClientRect();
        this.openTagMenu(item, new MouseEvent("click", {
          clientX: rect.left,
          clientY: rect.bottom,
          bubbles: true
        }));
      });
      row.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        this.openTagMenu(item, event);
      });
      row.addEventListener("click", () => {
        this.selectedTagKey = item.key;
        this.selectedFilePath = "";
        this.mobileLevel = "files";
        void this.render();
      });
    }
    if (filtered.length > MAX_TAG_ROWS) {
      list.createDiv({
        cls: "yh-tagboard-empty-hint",
        text: `\u8FD8\u6709 ${filtered.length - MAX_TAG_ROWS} \u4E2A\u6807\u7B7E\uFF0C\u7528\u4E0A\u65B9\u7B5B\u9009\u6846\u7F29\u5C0F\u8303\u56F4`
      });
    }
  }
  openTagMenu(item, event) {
    const menu = new import_obsidian22.Menu();
    menu.addItem((menuItem) => {
      menuItem.setTitle("\u91CD\u547D\u540D\u6807\u7B7E").setIcon("pencil").onClick(() => this.openRenameTag(item));
    });
    menu.addItem((menuItem) => {
      menuItem.setTitle("\u5220\u9664\u6807\u7B7E").setIcon("trash-2").onClick(() => void this.confirmDeleteTag(item));
    });
    menu.showAtMouseEvent(event);
  }
  openRenameTag(item) {
    new RenameTagModal(this.app, item.name, (value) => {
      void this.applyRenameTag(item, value);
    }).open();
  }
  async applyRenameTag(item, rawName) {
    if (this.mutating) {
      return;
    }
    const display = normalizeTag(rawName);
    if (!display) {
      new import_obsidian22.Notice("\u6807\u7B7E\u540D\u4E0D\u80FD\u4E3A\u7A7A");
      return;
    }
    if (display === item.name) {
      return;
    }
    this.mutating = true;
    try {
      const result = await this.plugin.store.renameTag(item.key, display);
      this.plugin.invalidateRelations();
      this.selectedTagKey = result.newKey ?? item.key;
      this.selectedFilePath = "";
      await this.plugin.refreshAnnotations();
      await this.render();
      this.notifyMutation("\u91CD\u547D\u540D", result);
    } catch (error) {
      console.warn("yh-inklight: \u91CD\u547D\u540D\u6807\u7B7E\u5931\u8D25", error);
      new import_obsidian22.Notice(`\u91CD\u547D\u540D\u6807\u7B7E\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`);
    } finally {
      this.mutating = false;
    }
  }
  async confirmDeleteTag(item) {
    if (this.mutating) {
      return;
    }
    let usage;
    try {
      usage = await this.plugin.store.getTagUsage(item.key);
    } catch (error) {
      new import_obsidian22.Notice(`\u7EDF\u8BA1\u6807\u7B7E\u5F71\u54CD\u8303\u56F4\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`);
      return;
    }
    if (usage.annotationCount === 0) {
      new import_obsidian22.Notice("\u8FD9\u4E2A\u6807\u7B7E\u5DF2\u7ECF\u6CA1\u6709\u6279\u6CE8\u5728\u4F7F\u7528\u4E86");
      return;
    }
    new DeleteTagModal(this.app, item.name, usage, () => {
      void this.applyDeleteTag(item);
    }).open();
  }
  async applyDeleteTag(item) {
    if (this.mutating) {
      return;
    }
    this.mutating = true;
    try {
      const result = await this.plugin.store.deleteTag(item.key);
      this.plugin.invalidateRelations();
      if (this.selectedTagKey === item.key) {
        this.selectedTagKey = "";
        this.selectedFilePath = "";
      }
      await this.plugin.refreshAnnotations();
      await this.render();
      this.notifyMutation("\u5220\u9664", result);
    } catch (error) {
      console.warn("yh-inklight: \u5220\u9664\u6807\u7B7E\u5931\u8D25", error);
      new import_obsidian22.Notice(`\u5220\u9664\u6807\u7B7E\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`);
    } finally {
      this.mutating = false;
    }
  }
  notifyMutation(action, result) {
    if (result.failed.length > 0) {
      console.warn("yh-inklight: \u6807\u7B7E\u6279\u91CF\u64CD\u4F5C\u5B58\u5728\u5931\u8D25\u6587\u4EF6", result.failed);
      new import_obsidian22.Notice(
        `${action}\u5B8C\u6210\uFF0C\u4F46\u6709 ${result.failed.length} \u4E2A\u6587\u4EF6\u5931\u8D25\uFF08\u6210\u529F ${result.changedFiles} \u4E2A / ${result.changedAnnotations} \u6761\u6279\u6CE8\uFF09\uFF0C\u8BE6\u60C5\u89C1\u63A7\u5236\u53F0`,
        8e3
      );
      return;
    }
    if (result.changedFiles === 0) {
      new import_obsidian22.Notice("\u6CA1\u6709\u9700\u8981\u4FEE\u6539\u7684\u6279\u6CE8");
      return;
    }
    new import_obsidian22.Notice(`${action}\u6210\u529F\uFF1A${result.changedFiles} \u4E2A\u6587\u4EF6 / ${result.changedAnnotations} \u6761\u6279\u6CE8`);
  }
  renderFileColumn(col, files) {
    const head = col.createDiv({ cls: "yh-tagboard-head" });
    head.createSpan({
      cls: "yh-tagboard-head-title",
      text: this.plugin.store.getTagDisplayName(this.selectedTagKey) || "\u6807\u7B7E"
    });
    head.createSpan({ cls: "yh-tagboard-head-count", text: `${files.length} \u7BC7` });
    const list = col.createDiv({ cls: "yh-tagboard-list" });
    if (files.length === 0) {
      list.createDiv({ cls: "yh-tagboard-empty-hint", text: "\u6CA1\u6709\u547D\u4E2D\u7684\u6587\u6863" });
      return;
    }
    for (const item of files) {
      const row = list.createDiv({ cls: "yh-tagboard-row yh-tagboard-file-row" });
      row.toggleClass("is-active", item.filePath === this.selectedFilePath);
      const name = item.filePath.split("/").pop() ?? item.filePath;
      row.createSpan({ cls: "yh-tagboard-row-name", text: name });
      row.createSpan({ cls: "yh-tagboard-row-count", text: String(item.totalAnnotations) });
      row.setAttribute("title", item.filePath);
      row.addEventListener("click", () => {
        this.selectedFilePath = item.filePath;
        this.mobileLevel = "notes";
        void this.render();
      });
    }
  }
  async renderNoteColumn(col, token) {
    const head = col.createDiv({ cls: "yh-tagboard-head" });
    const list = col.createDiv({ cls: "yh-tagboard-list" });
    const file = this.selectedFilePath ? this.app.vault.getAbstractFileByPath(this.selectedFilePath) : null;
    if (!(file instanceof import_obsidian22.TFile)) {
      head.createSpan({ cls: "yh-tagboard-head-title", text: "\u6279\u6CE8" });
      list.createDiv({ cls: "yh-tagboard-empty-hint", text: "\u9009\u4E00\u7BC7\u6587\u6863\u67E5\u770B\u5B83\u7684\u6279\u6CE8" });
      return;
    }
    const document2 = await this.plugin.store.getDocument(file);
    if (token !== this.renderToken) {
      return;
    }
    const cards = buildCards(document2).filter((card) => hasTag(card.tags, this.selectedTagKey));
    head.createSpan({ cls: "yh-tagboard-head-title", text: file.basename });
    head.createSpan({ cls: "yh-tagboard-head-count", text: `${cards.length} \u6761` });
    if (cards.length === 0) {
      list.createDiv({ cls: "yh-tagboard-empty-hint", text: "\u8FD9\u7BC7\u6587\u6863\u6CA1\u6709\u8BE5\u6807\u7B7E\u7684\u6279\u6CE8" });
      return;
    }
    for (const card of cards) {
      this.renderCard(list, file, card);
    }
  }
  renderCard(list, file, card) {
    const el = list.createDiv({ cls: "yh-tagboard-card", attr: { "data-color": card.color } });
    el.toggleClass("is-orphaned", !!card.orphaned);
    el.createDiv({ cls: "yh-tagboard-quote", text: card.text });
    if (card.content) {
      el.createDiv({ cls: "yh-tagboard-note", text: card.content });
    }
    const meta = el.createDiv({ cls: "yh-tagboard-card-meta" });
    meta.createSpan({ text: this.positionLabel(card) });
    const jump = meta.createSpan({ cls: "yh-tagboard-jump", text: "\u8DF3\u56DE\u539F\u6587 \u2192" });
    jump.setAttribute("role", "button");
    jump.addEventListener("click", () => {
      void this.plugin.openKeepingScope(
        () => openAnnotationTarget(
          this.app,
          {
            file,
            offset: card.startOffset,
            pageNumber: card.pageNumber,
            mode: card.mode,
            cfiRange: card.cfiRange
          },
          // 必须是「打开书 + 定位」：navigateEpubToCfi 只定位已打开的阅读器，书没开就什么都不做
          (target, cfi) => this.plugin.openEpubAtCfi(target.path, cfi)
        )
      );
    });
  }
  positionLabel(card) {
    if (card.mode === "pdf" && card.pageNumber) {
      return `\u7B2C ${card.pageNumber} \u9875`;
    }
    if (card.mode === "epub" && card.chapter) {
      return card.chapter;
    }
    return card.kind === "highlight" ? "\u9AD8\u4EAE" : "\u7B14\u8BB0";
  }
};
var RenameTagModal = class extends import_obsidian22.Modal {
  constructor(app, currentName, onSubmit) {
    super(app);
    this.currentName = currentName;
    this.onSubmit = onSubmit;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.addClass("yh-tagboard-modal");
    contentEl.createEl("h3", { text: "\u91CD\u547D\u540D\u6807\u7B7E" });
    contentEl.createEl("p", {
      cls: "yh-tagboard-modal-hint",
      text: `\u5F53\u524D\u6807\u7B7E\uFF1A${this.currentName}\u3002\u5982\u679C\u76EE\u6807\u6807\u7B7E\u5DF2\u5B58\u5728\uFF0C\u4F1A\u5408\u5E76\u5230\u76EE\u6807\u6807\u7B7E\uFF0C\u6279\u6CE8\u4E0D\u4F1A\u4E22\u5931\u3002`
    });
    const input = contentEl.createEl("input", {
      cls: "yh-tagboard-modal-input",
      attr: { type: "text", placeholder: "\u65B0\u7684\u6807\u7B7E\u540D" }
    });
    input.value = this.currentName;
    const actions = contentEl.createDiv({ cls: "yh-tagboard-modal-actions" });
    const cancel = actions.createEl("button", { text: "\u53D6\u6D88" });
    const submit = actions.createEl("button", { text: "\u91CD\u547D\u540D" });
    submit.addClass("mod-cta");
    const apply = () => {
      const value = input.value.trim();
      if (!value) {
        input.focus();
        return;
      }
      this.close();
      this.onSubmit(value);
    };
    cancel.addEventListener("click", () => this.close());
    submit.addEventListener("click", apply);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        apply();
      }
    });
    window.setTimeout(() => {
      input.focus();
      input.select();
    }, 30);
  }
  onClose() {
    this.contentEl.empty();
  }
};
var DeleteTagModal = class extends import_obsidian22.Modal {
  constructor(app, tagName, usage, onConfirm) {
    super(app);
    this.tagName = tagName;
    this.usage = usage;
    this.onConfirm = onConfirm;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.addClass("yh-tagboard-modal");
    contentEl.createEl("h3", { text: "\u5220\u9664\u6807\u7B7E" });
    contentEl.createEl("p", {
      cls: "yh-tagboard-modal-hint",
      text: `\u5C06\u4ECE ${this.usage.fileCount} \u4E2A\u6587\u4EF6\u7684 ${this.usage.annotationCount} \u6761\u6279\u6CE8\u4E0A\u79FB\u9664\u300C${this.tagName}\u300D\u3002`
    });
    contentEl.createEl("p", {
      cls: "yh-tagboard-modal-warning",
      text: "\u53EA\u4F1A\u5220\u9664\u6807\u7B7E\u672C\u8EAB\uFF0C\u4E0D\u4F1A\u5220\u9664\u4EFB\u4F55\u6279\u6CE8\u6216\u539F\u6587\u3002\u6B64\u64CD\u4F5C\u4E0D\u53EF\u64A4\u9500\u3002"
    });
    const actions = contentEl.createDiv({ cls: "yh-tagboard-modal-actions" });
    const cancel = actions.createEl("button", { text: "\u53D6\u6D88" });
    const confirm = actions.createEl("button", { text: "\u5220\u9664\u6807\u7B7E" });
    confirm.addClass("mod-warning");
    cancel.addEventListener("click", () => this.close());
    confirm.addEventListener("click", () => {
      this.close();
      this.onConfirm();
    });
  }
  onClose() {
    this.contentEl.empty();
  }
};

// main.ts
var NOTE_TITLE_OPTIONS = [
  { value: "Insight", label: "\u{1F4A1} \u6D1E\u89C1" },
  { value: "Question", label: "\u2753 \u7591\u95EE" },
  { value: "Reminder", label: "\u{1F514} \u63D0\u9192" }
];
var MD_OPEN_STATS_PATH = ".obsidian-annotations/md-open-stats.json";
var ANNOTATION_REVIEW_STATE_PATH = ".obsidian-annotations/annotation-review.json";
var REVIEW_STATE_TTL_DAYS = 90;
var MAX_AI_TAG_CANDIDATES = 80;
var MD_MODIFY_DEBOUNCE_MS = 300;
var RENAME_MIGRATION_DEBOUNCE_MS = 100;
function anchorsUnchanged(before, after) {
  const same = (left, right) => left.anchor.startOffset === right.anchor.startOffset && left.anchor.endOffset === right.anchor.endOffset && left.anchor.selectedText === right.anchor.selectedText && Boolean(left.orphaned) === Boolean(right.orphaned);
  return before.highlights.length === after.highlights.length && before.comments.length === after.comments.length && before.highlights.every((item, index) => same(item, after.highlights[index])) && before.comments.every((item, index) => same(item, after.comments[index]));
}
var YH_INKLIGHT_ICON = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect x="5" y="5" width="90" height="90" rx="20" ry="20" fill="#F5C518"/>
    <g transform="translate(50,50) rotate(-45) translate(-18,-18)"
      fill="none" stroke="#000" stroke-width="6"
      stroke-linecap="round" stroke-linejoin="round">
      <rect x="8" y="2" width="20" height="28" rx="3" fill="#000" stroke="none"/>
      <polygon points="8,30 28,30 18,42" fill="#000" stroke="none"/>
      <line x1="8" y1="10" x2="28" y2="10" stroke="#F5C518" stroke-width="3"/>
    </g>
  </svg>
`;
var RELATION_TYPES = [
  ["supports", "\u652F\u6301"],
  ["refutes", "\u53CD\u9A73"],
  ["example", "\u4E3E\u4F8B"],
  ["extends", "\u5EF6\u4F38"]
];
var OverlayAnnotationsPlugin = class extends import_obsidian23.Plugin {
  constructor() {
    super(...arguments);
    this.settings = DEFAULT_SETTINGS;
    /** 最近一次打开过的文件：批注总览开在主区域时用它兜住「当前文件」范围（见 annotationScopeFile） */
    this.lastActiveFile = null;
    /**
     * 程序化「查看批注目标」跳转的守卫：置位后的下一次 file-open 不改写 lastActiveFile
     * （消费一次即清）。否则总览跳进书里，lastActiveFile 被污染成那本书，
     * 切回总览时 annotationScopeFile() 回落到书 →「当前文件」范围整个换成书的批注。
     */
    this.suppressScopeFileOnce = false;
    /** openKeepingScope finally 里延迟清守卫的定时器：等异步派发的 file-open 事件先到 */
    this.suppressTimer = null;
    this.popoverCard = null;
    /** 浮层「相关」区的展开态：存在插件上，关掉卡片再打开仍保持 */
    this.popoverRelatedOpen = /* @__PURE__ */ new Set();
    this.lastSelection = null;
    this.renameMigrationTimer = null;
    this.renameMigrationRunning = false;
    /**
     * 待迁移的改名任务：oldPath → 新路径。TFile 事件与文件夹前缀反查都汇到这里，
     * 按 oldPath 去重；定时器到点一次性批量迁移。
     */
    this.pendingRenames = /* @__PURE__ */ new Map();
    /** 每个 Markdown 文件一个 modify 防抖计时器，避免同步盘连续写入触发重复迁移 */
    this.mdModifyTimers = /* @__PURE__ */ new Map();
    this.settingsSaveTimer = null;
    this.statsSaveTimer = null;
    this.epubTocSyncTimer = null;
    this.lastCountedPath = "";
    this.lastCountedAt = 0;
    /** Markdown 打开次数统计（存于独立 sidecar，插件重装不丢失） */
    this.mdOpenStats = {};
    /** 批注回看记录：annotationId → 最近一次回看 ISO 时间；当天已回看的条目不再进复习卡 */
    this.reviewedAnnotations = {};
    // ------------------------------------------------------------------ 卡片「相关」区
    this.relationModelInstance = null;
    /**
     * AI 标签推荐缓存：同一条批注、同一版数据只请求一次。
     * 批注一改 store.version 就变，旧结果自动失效；不落盘，避免把用户划线内容缓存到磁盘。
     */
    this.aiTagCache = /* @__PURE__ */ new Map();
  }
  async onload() {
    (0, import_obsidian23.addIcon)("yh-inklight-icon", YH_INKLIGHT_ICON);
    await this.loadSettings();
    console.info(`yh-inklight loaded v${this.manifest.version}`);
    const diagPath = `${this.manifest.dir ?? ".obsidian/plugins/yh-inklight"}/diag.log`;
    let diagChain = Promise.resolve();
    setDiagSink((line) => {
      diagChain = diagChain.then(() => this.app.vault.adapter.append(diagPath, line + "\n")).catch((error) => console.warn("[inklight/diag] append failed", diagPath, error instanceof Error ? error.message : error));
    });
    diagLog("[inklight/diag] sink on", { version: this.manifest.version, path: diagPath });
    this.store = new AnnotationStore(this.app);
    await this.store.initialize();
    await this.loadMdOpenStats();
    await this.loadReviewedAnnotations();
    this.registerView(ANNOTATION_SIDEBAR_VIEW, (leaf) => new AnnotationSidebarView(leaf, this));
    this.registerView(TAG_BOARD_VIEW_TYPE, (leaf) => new TagBoardView(leaf, this));
    this.registerView(EPUB_READER_VIEW_TYPE2, (leaf) => new EpubReaderView({
      leaf,
      store: this.store,
      settings: this.settings,
      refreshAnnotations: () => this.refreshAnnotations(),
      saveSettings: () => this.saveSettings(),
      onTocChanged: () => this.refreshEpubToc(),
      tagSuggestions: () => this.getTagSuggestions(),
      requestAiTagSuggestions: (card, force) => this.suggestTagsForCard(card, force),
      cardActions: {
        openDerivedNote: (sourcePath) => this.openDerivedNote(sourcePath),
        createAtomCard: (card) => this.createAtomCardFor(card),
        jumpToRelation: (relation) => void this.jumpToRelationTarget(relation),
        removeRelation: (sourcePath, annotationId, relation) => this.removeRelationFor(sourcePath, annotationId, relation),
        relatedHost: (card) => this.createRelatedHost(card, this.popoverRelatedState())
      }
    }));
    try {
      this.registerExtensions([...SUPPORTED_BOOK_EXTENSIONS], EPUB_READER_VIEW_TYPE2);
    } catch (error) {
      console.warn("yh-inklight: \u6CE8\u518C\u7535\u5B50\u4E66\u6269\u5C55\u540D\u5931\u8D25\uFF08\u53EF\u80FD\u4E0E\u5176\u4ED6\u63D2\u4EF6\u51B2\u7A81\uFF09", error);
    }
    this.registerView(
      EPUB_BOOKSHELF_VIEW_TYPE,
      (leaf) => new EpubBookshelfView(leaf, this.store, this.settings, () => this.saveSettings(), (file) => this.openEpubBook(file))
    );
    this.registerView(
      MARKDOWN_STATS_VIEW_TYPE,
      (leaf) => new MarkdownStatsView(leaf, {
        getStats: () => this.mdOpenStats,
        isTrackingEnabled: () => this.settings.mdOpenTracking,
        onOpen: (file, options) => this.openMarkdownNote(file, options),
        getAnnotationEntries: () => this.collectAnnotationReviewEntries(),
        onOpenAnnotation: (entry) => void this.openAnnotationReviewEntry(entry)
      })
    );
    this.registerView(EPUB_TOC_VIEW_TYPE, (leaf) => new EpubTocView(leaf));
    this.app.workspace.onLayoutReady(() => this.scheduleEpubTocSync());
    this.registerEditorExtension([
      createHighlightExtension({
        getDocument: (filePath) => this.store.getCachedDocument(filePath),
        getVersion: () => this.store.version,
        rememberSelection: (filePath, startOffset, endOffset, selectedText) => {
          this.lastSelection = { filePath, startOffset, endOffset, selectedText };
        }
      })
    ]);
    this.toolbar = new SelectionToolbar({
      onHighlight: (color) => this.createHighlight(color),
      onComment: () => this.createComment(),
      onAi: () => this.openAiForSelection(),
      onOpenSidebar: () => this.activateSidebar()
    });
    this.pdfViewerAdapter = new PdfViewerAdapter(this.app, this);
    this.pdfLayer = new PdfAnnotationLayer({
      app: this.app,
      component: this,
      getSettings: () => this.settings,
      getDocument: (file) => this.store.getDocument(file),
      getCachedDocument: (filePath) => this.store.getCachedDocument(filePath),
      addHighlight: async (file, highlight) => {
        await this.store.addPdfHighlight(file, highlight);
        await this.refreshAnnotations();
      },
      addComment: async (file, comment) => {
        await this.store.addPdfComment(file, comment);
        await this.refreshAnnotations();
      },
      updateComment: async (file, comment) => {
        await this.store.updatePdfComment(file, comment);
        await this.refreshAnnotations();
      },
      deleteAnnotation: async (file, annotationId) => {
        await this.store.removeAnnotation(file, annotationId);
        await this.refreshAnnotations();
      },
      saveProgress: async (file, progress) => {
        await this.store.savePdfProgress(file, progress);
      },
      getProgress: (file) => this.store.getPdfProgress(file),
      viewerAdapter: this.pdfViewerAdapter,
      cardActions: {
        openDerivedNote: (sourcePath) => this.openDerivedNote(sourcePath),
        createAtomCard: (card) => this.createAtomCardFor(card),
        jumpToRelation: (relation) => void this.jumpToRelationTarget(relation),
        removeRelation: (sourcePath, annotationId, relation) => this.removeRelationFor(sourcePath, annotationId, relation),
        relatedHost: (card) => this.createRelatedHost(card, this.popoverRelatedState())
      },
      editPdfComment: async (file, comment) => {
        try {
          const value = await new CommentModal(
            this.app,
            comment.title ?? "",
            comment.content,
            normalizeTags(comment.tags ?? []),
            this.getTagSuggestions()
          ).openAndRead();
          if (value === null) {
            return;
          }
          await this.store.updatePdfCommentContent(file, comment.id, value.content, value.title);
          if (!sameTagList(value.tags, comment.tags ?? [])) {
            await this.store.setTags([{ filePath: file.path, annotationId: comment.id }], value.tags);
          }
          await this.refreshAnnotations();
        } catch (error) {
          console.error("yh-inklight: PDF annotation edit failed", error);
          new import_obsidian23.Notice("\u6279\u6CE8\u4FDD\u5B58\u5931\u8D25");
        }
      },
      addNoteToPdfHighlight: async (file, highlight) => {
        try {
          const value = await new CommentModal(this.app, "", "", [], this.getTagSuggestions()).openAndRead();
          if (value === null) {
            return;
          }
          const now = (/* @__PURE__ */ new Date()).toISOString();
          await this.store.addPdfComment(file, {
            id: crypto.randomUUID(),
            highlightId: highlight.id,
            anchor: highlight.anchor,
            title: value.title,
            content: value.content,
            color: highlight.color,
            position: { offsetX: 0, offsetY: 0 },
            collapsed: false,
            author: this.settings.defaultAuthor,
            createdAt: now,
            updatedAt: now,
            replies: [],
            resolved: false,
            ...value.tags.length > 0 ? { tags: [...value.tags] } : {}
          });
          await this.refreshAnnotations();
        } catch (error) {
          console.error("yh-inklight: PDF note creation failed", error);
          new import_obsidian23.Notice("\u7B14\u8BB0\u4FDD\u5B58\u5931\u8D25");
        }
      },
      setTags: async (file, annotationId, tags) => {
        try {
          await this.store.setTags([{ filePath: file.path, annotationId }], tags);
          await this.refreshAnnotations();
        } catch (error) {
          console.error("yh-inklight: PDF annotation tags update failed", error);
          new import_obsidian23.Notice("\u6807\u7B7E\u4FDD\u5B58\u5931\u8D25");
          throw error;
        }
      },
      getTagSuggestions: () => this.getTagSuggestions(),
      requestAiTagSuggestions: (card, force) => this.suggestTagsForCard(card, force)
    });
    this.stickyLane = new StickyNoteLane({
      app: this.app,
      component: this,
      getSettings: () => this.settings,
      getCachedDocument: (filePath) => this.store.getCachedDocument(filePath),
      onUpdateComment: async (file, comment, content, title) => {
        await this.store.updateCommentContent(file, comment.id, content, title);
        await this.refreshAnnotations();
      },
      onDeleteAnnotation: async (file, annotationId) => {
        await this.store.removeAnnotation(file, annotationId);
        await this.refreshAnnotations();
      },
      onToggleCollapse: async (file, comment) => {
        await this.store.updateComment(file, comment);
        await this.refreshAnnotations();
      },
      refreshAnnotations: () => this.refreshAnnotations()
    });
    this.addSettingTab(new AnnotationSettingsTab(this));
    this.registerRibbonIcon();
    this.registerCommands();
    this.registerEvents();
    this.pdfLayer.register();
    const repairTimer = window.setTimeout(() => {
      void this.recoverAnnotationIndex({ silent: true });
    }, 3e3);
    this.register(() => window.clearTimeout(repairTimer));
    const gotoPageHandler = (event) => {
      const detail = event.detail;
      if (!detail?.page || detail.page < 1) return;
      void this.gotoPdfPage(detail.page);
    };
    document.addEventListener("yh-pdf-goto-page", gotoPageHandler);
    this.register(() => document.removeEventListener("yh-pdf-goto-page", gotoPageHandler));
    this.stickyLane.register();
    registerEpubGotoHandler(this, (file, cfi) => this.openEpubAtCfi(file, cfi));
    this.registerObsidianProtocolHandler("inklight-epub", (params) => {
      const decode = (value) => {
        if (typeof value !== "string") return "";
        try {
          return decodeURIComponent(value);
        } catch {
          return value;
        }
      };
      const filePath = decode(params.file);
      const cfi = decode(params.cfi);
      if (filePath && cfi) {
        void this.openEpubAtCfi(filePath, cfi);
      }
    });
    this.registerObsidianProtocolHandler("inklight", (params) => {
      void this.openSourceLink(params);
    });
    this.registerMarkdownPostProcessor((element, context) => this.renderReadingHighlights(element, context));
  }
  onunload() {
    if (this.renameMigrationTimer !== null) {
      window.clearTimeout(this.renameMigrationTimer);
    }
    if (this.settingsSaveTimer !== null) {
      window.clearTimeout(this.settingsSaveTimer);
    }
    if (this.statsSaveTimer !== null) {
      window.clearTimeout(this.statsSaveTimer);
      this.statsSaveTimer = null;
      void this.saveMdOpenStats();
    }
    if (this.epubTocSyncTimer !== null) {
      window.clearTimeout(this.epubTocSyncTimer);
    }
    for (const timer of this.mdModifyTimers.values()) {
      window.clearTimeout(timer);
    }
    this.mdModifyTimers.clear();
    this.toolbar?.destroy();
    this.popoverCard?.dismiss();
    this.popoverCard = null;
    this.stickyLane?.destroy();
    this.app.workspace.detachLeavesOfType(ANNOTATION_SIDEBAR_VIEW);
    this.app.workspace.detachLeavesOfType(EPUB_BOOKSHELF_VIEW_TYPE);
    this.app.workspace.detachLeavesOfType(MARKDOWN_STATS_VIEW_TYPE);
    this.app.workspace.detachLeavesOfType(EPUB_TOC_VIEW_TYPE);
  }
  async loadSettings() {
    const raw = await this.loadData() ?? {};
    if (raw.epubTapMode === void 0 && raw.epubDoubleTapToPage === false) {
      raw.epubTapMode = "off";
    }
    delete raw.epubDoubleTapToPage;
    this.settings = {
      ...DEFAULT_SETTINGS,
      ...raw
    };
  }
  async saveSettings() {
    await this.saveData(this.settings);
    this.aiTagCache.clear();
  }
  /**
   * 刷新各处视图。
   *
   * `lightweight` 给「侧栏卡片就地更新」用（保存标签/想法）：调用方已经把眼前那张卡换好了，
   * 此时再让侧栏整表重建、再跑一次 workspace.updateOptions()，都是白白重排一遍列表
   * ——用户看到的就是「保存一下，进度条跳到别处」。阅读区高亮、书架、标签总览照旧刷新。
   */
  async refreshAnnotations(options = {}) {
    if (!options.lightweight) {
      this.app.workspace.updateOptions();
      for (const leaf of this.app.workspace.getLeavesOfType(ANNOTATION_SIDEBAR_VIEW)) {
        const view = leaf.view;
        if (view instanceof AnnotationSidebarView) {
          view.requestRender();
        }
      }
    }
    for (const leaf of this.app.workspace.getLeavesOfType(EPUB_BOOKSHELF_VIEW_TYPE)) {
      const view = leaf.view;
      if (view instanceof EpubBookshelfView) {
        view.refresh();
      }
    }
    for (const leaf of this.app.workspace.getLeavesOfType(EPUB_READER_VIEW_TYPE2)) {
      const view = leaf.view;
      if (view instanceof EpubReaderView) {
        view.refreshExternalAnnotations();
      }
    }
    const activeFile = this.app.workspace.getActiveFile();
    if (activeFile && activeFile.extension === "md") {
      await this.refreshActiveReadingViewHighlights(activeFile.path);
    }
    for (const leaf of this.app.workspace.getLeavesOfType(TAG_BOARD_VIEW_TYPE)) {
      const view = leaf.view;
      if (view instanceof TagBoardView) {
        void view.render();
      }
    }
    await this.stickyLane.render();
  }
  /**
   * 关系写入后就地刷新总览里受影响的卡片。
   * 关系只动卡片内部的关系区，整表重建会让浏览位置甩到别处（「进度条跳变」）；
   * 有卡片不在已渲染段时返回 false，由调用方走普通 refreshAnnotations 兜底重建。
   */
  async refreshRelationCardsInPlace(cardIds) {
    let allOk = true;
    for (const leaf of this.app.workspace.getLeavesOfType(ANNOTATION_SIDEBAR_VIEW)) {
      const view = leaf.view;
      if (view instanceof AnnotationSidebarView && !await view.refreshCardsInPlace(cardIds)) {
        allOk = false;
      }
    }
    return allOk;
  }
  /**
   * 把 EPUB 外观设置（字号 / 行距 / 正文字体 / 统一正文）立即刷到所有已打开的电子书视图。
   * 设置页 onChange 调用，改完无需重开电子书。
   */
  refreshEpubReaderAppearance(remeasureFontScale = false) {
    for (const leaf of this.app.workspace.getLeavesOfType(EPUB_READER_VIEW_TYPE2)) {
      const view = leaf.view;
      if (view instanceof EpubReaderView) {
        view.refreshAppearance(remeasureFontScale);
      }
    }
  }
  /** 手机端防抖同步左侧栏目录视图（layout-change 可能连续触发）。 */
  scheduleEpubTocSync() {
    if (!import_obsidian23.Platform.isMobile) {
      return;
    }
    if (this.epubTocSyncTimer !== null) {
      window.clearTimeout(this.epubTocSyncTimer);
    }
    this.epubTocSyncTimer = window.setTimeout(() => {
      this.epubTocSyncTimer = null;
      void this.syncEpubTocLeaf();
    }, 200);
  }
  /**
   * 同步左侧栏目录视图：手机端有 EPUB 打开时确保左侧栏存在 EpubTocView
   * （左边缘右滑即可呼出），关完最后一本则摘除，不留孤儿标签页。
   * ensureSideLeaf 仅在该类型视图不存在时新建，不会覆盖文件管理器等已有标签。
   */
  async syncEpubTocLeaf() {
    if (!import_obsidian23.Platform.isMobile) {
      return;
    }
    const workspace = this.app.workspace;
    const tocLeaves = workspace.getLeavesOfType(EPUB_TOC_VIEW_TYPE);
    const hasEpub = workspace.getLeavesOfType(EPUB_READER_VIEW_TYPE2).length > 0;
    if (!hasEpub) {
      if (tocLeaves.length > 0) {
        workspace.detachLeavesOfType(EPUB_TOC_VIEW_TYPE);
      }
      return;
    }
    if (tocLeaves.length > 0) {
      return;
    }
    const drawer = workspace.leftSplit;
    const wasOpen = !drawer.collapsed;
    try {
      const leaf = await workspace.ensureSideLeaf(EPUB_TOC_VIEW_TYPE, "left", { active: true, reveal: false });
      await leaf.loadIfDeferred();
    } catch (error) {
      console.warn("yh-inklight: \u521B\u5EFA\u5DE6\u4FA7\u680F\u76EE\u5F55\u89C6\u56FE\u5931\u8D25", error);
      return;
    }
    if (!wasOpen) {
      drawer.collapse();
    }
  }
  /** 刷新所有已打开的左侧栏目录视图（EpubReaderView 目录/高亮变化时回调）。 */
  refreshEpubToc() {
    for (const leaf of this.app.workspace.getLeavesOfType(EPUB_TOC_VIEW_TYPE)) {
      const view = leaf.view;
      if (view instanceof EpubTocView) {
        view.refresh();
      }
    }
  }
  /** 跳转到 PDF 指定页（侧栏批注卡片跳转、书签等共用）。 */
  async gotoPdfPage(pageNumber) {
    const ok = await this.pdfViewerAdapter.goToPage(pageNumber, { flash: true, block: "center" });
    if (!ok) {
      new import_obsidian23.Notice(`\u672A\u627E\u5230\u7B2C ${pageNumber} \u9875`);
    }
  }
  registerRibbonIcon() {
    const icon = this.addRibbonIcon("highlighter", "\u6253\u5F00\u58A8\u5149\u6279\u6CE8", () => {
      void this.activateSidebar();
    });
    icon.addClass("yh-ribbon-icon");
  }
  registerCommands() {
    this.addCommand({
      id: "highlight-selection",
      name: "\u9AD8\u4EAE\u9009\u4E2D\u6587\u672C",
      hotkeys: [{ modifiers: ["Mod", "Shift"], key: "h" }],
      callback: () => this.createHighlight(this.settings.defaultHighlightColor)
    });
    this.addCommand({
      id: "add-sticky-note",
      name: "\u4E3A\u9009\u4E2D\u6587\u672C\u6DFB\u52A0\u4FBF\u7B7E",
      hotkeys: [{ modifiers: ["Mod", "Alt"], key: "m" }],
      callback: () => this.createComment()
    });
    this.addCommand({
      id: "check-orphan-export-blocks",
      name: "\u68C0\u67E5\u5BFC\u51FA\u7B14\u8BB0\u91CC\u7684\u5B64\u513F\u5757",
      callback: () => void this.checkOrphanBlocks()
    });
    this.addCommand({
      id: "toggle-sticky-notes",
      name: "\u5207\u6362\u6279\u6CE8\u5F39\u5C42\u663E\u793A",
      hotkeys: [{ modifiers: ["Mod", "Shift"], key: "n" }],
      callback: async () => {
        this.settings.stickyNotesVisible = !this.settings.stickyNotesVisible;
        await this.saveSettings();
        await this.refreshAnnotations();
      }
    });
    this.addCommand({
      id: "open-annotation-sidebar",
      name: "\u6253\u5F00\u6279\u6CE8\u603B\u89C8",
      callback: () => this.activateSidebar()
    });
    this.addCommand({
      id: "open-annotation-sidebar-main",
      name: "\u5728\u4E3B\u533A\u57DF\u6253\u5F00\u6279\u6CE8\u603B\u89C8\uFF08\u5168\u5BBD\uFF09",
      callback: () => void this.openAnnotationSidebar("main")
    });
    this.addCommand({
      id: "open-annotation-sidebar-right",
      name: "\u5728\u53F3\u4FA7\u680F\u6253\u5F00\u6279\u6CE8\u603B\u89C8",
      callback: () => void this.openAnnotationSidebar("sidebar")
    });
    this.addCommand({
      id: "open-epub-bookshelf",
      name: "\u6253\u5F00 EPUB \u4E66\u67B6",
      callback: () => this.activateBookshelf()
    });
    this.addCommand({
      id: "open-markdown-stats",
      name: "\u6253\u5F00\u7B14\u8BB0\u4F7F\u7528\u7EDF\u8BA1",
      callback: () => this.activateMarkdownStats()
    });
    this.addCommand({
      id: "open-tag-board",
      name: "\u6253\u5F00\u6807\u7B7E\u603B\u89C8",
      callback: () => this.activateTagBoard()
    });
    this.addCommand({
      id: "show-pdf-outline",
      name: "\u663E\u793A PDF \u76EE\u5F55",
      callback: async () => {
        if (!this.pdfLayer.isPdfActive()) {
          new import_obsidian23.Notice("\u8BF7\u5148\u6253\u5F00\u4E00\u4E2A PDF \u6587\u4EF6");
          return;
        }
        const outline = await this.pdfLayer.getOutline();
        if (outline.length === 0) {
          new import_obsidian23.Notice("\u8BE5 PDF \u6CA1\u6709\u76EE\u5F55");
          return;
        }
        const lines = outline.map((item) => {
          const pageInfo = item.pageNumber > 0 ? ` \u2192 p.${item.pageNumber}` : "";
          const children = item.children.filter((c2) => c2.pageNumber > 0).map((c2) => `  \u2514 ${c2.title} \u2192 p.${c2.pageNumber}`).join("\n");
          return `${item.title}${pageInfo}${children ? "\n" + children : ""}`;
        });
        new import_obsidian23.Notice(`PDF \u76EE\u5F55\uFF08${outline.length} \u9879\uFF09\uFF1A
${lines.slice(0, 8).join("\n")}`);
      }
    });
    this.addCommand({
      id: "test-annotation-storage",
      name: "\u6D4B\u8BD5\u58A8\u5149\u6279\u6CE8\u5B58\u50A8",
      callback: async () => {
        try {
          const path = await this.store.testWriteAccess();
          new import_obsidian23.Notice(`\u58A8\u5149\u6279\u6CE8\u5B58\u50A8\u53EF\u5199\uFF1A${path}`);
        } catch {
          new import_obsidian23.Notice("\u58A8\u5149\u6279\u6CE8\u5B58\u50A8\u4E0D\u53EF\u5199\uFF0C\u8BF7\u68C0\u67E5 .obsidian-annotations \u76EE\u5F55\u6743\u9650\u6216\u540C\u6B65\u72B6\u6001\u3002");
        }
      }
    });
  }
  /**
   * 源文件被修改后迁移锚点。
   * 只有锚点真的漂移时才写盘并刷新视图——否则「保存一下 md」就会重写 sidecar 并
   * 全量重建批注侧栏（container.empty + 重新聚焦标签输入框），打断正在进行的标签输入。
   */
  async syncMarkdownAnchors(file) {
    const document2 = await this.store.getDocument(file);
    if (document2.highlights.length === 0 && document2.comments.length === 0) {
      return;
    }
    const source = await this.app.vault.cachedRead(file);
    const relocated = relocateDocumentAnchors(source, document2);
    if (anchorsUnchanged(document2, relocated)) {
      return;
    }
    await this.store.saveDocument({
      ...relocated,
      fileHash: await this.store.hashFile(file),
      lastModified: (/* @__PURE__ */ new Date()).toISOString()
    });
    await this.refreshAnnotations();
  }
  registerEvents() {
    this.registerDomEvent(document, "selectionchange", () => this.toolbar.showForSelection());
    this.registerDomEvent(document, "mousedown", (event) => {
      if (!(event.target instanceof HTMLElement) || !event.target.closest(".yh-selection-toolbar")) {
        window.setTimeout(() => this.toolbar.showForSelection(), 0);
      }
    });
    this.registerDomEvent(document, "click", (event) => {
      void this.handleAnnotationClick(event);
    });
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (!(file instanceof import_obsidian23.TFile) || file.extension !== "md") {
          return;
        }
        const path = file.path;
        const pending = this.mdModifyTimers.get(path);
        if (pending !== void 0) {
          window.clearTimeout(pending);
        }
        this.mdModifyTimers.set(path, window.setTimeout(() => {
          this.mdModifyTimers.delete(path);
          const target = this.app.vault.getAbstractFileByPath(path);
          if (target instanceof import_obsidian23.TFile) {
            void this.syncMarkdownAnchors(target);
          }
        }, MD_MODIFY_DEBOUNCE_MS));
      })
    );
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        if (!this.settings.migrateOnRename) {
          return;
        }
        if (file instanceof import_obsidian23.TFile) {
          const ext = file.extension.toLowerCase();
          const isMarkdown = ext === "md";
          const isBook = SUPPORTED_BOOK_EXTENSIONS.includes(ext);
          if (!isMarkdown && !isBook) {
            return;
          }
          this.pendingRenames.set(oldPath, { newPath: file.path, file });
        } else if (file instanceof import_obsidian23.TFolder) {
          this.collectFolderRenames(oldPath, file.path);
        } else {
          return;
        }
        this.scheduleRenameMigration();
      })
    );
    this.registerEvent(
      this.app.workspace.on("file-open", async (file) => {
        if (!(file instanceof import_obsidian23.TFile)) {
          return;
        }
        if (this.suppressScopeFileOnce) {
          this.suppressScopeFileOnce = false;
        } else {
          this.lastActiveFile = file;
        }
        if (["md", "pdf"].includes(file.extension.toLowerCase())) {
          this.popoverCard?.dismiss();
          await this.store.getDocument(file);
          await this.refreshAnnotations();
        }
      })
    );
    this.app.workspace.onLayoutReady(() => {
      this.lastActiveFile = this.app.workspace.getActiveFile() ?? this.lastActiveFile;
    });
    this.registerEvent(
      this.app.workspace.on("file-open", (file) => {
        this.countMarkdownOpen(file);
      })
    );
    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        if (file instanceof import_obsidian23.TFile && file.extension.toLowerCase() === "md") {
          const stats = this.mdOpenStats;
          if (stats[file.path]) {
            delete stats[file.path];
            this.debouncedSaveMdOpenStats();
          }
          this.refreshMarkdownStatsViews();
        }
      })
    );
    this.registerEvent(this.app.workspace.on("layout-change", () => this.scheduleEpubTocSync()));
  }
  /**
   * 文件夹改名/移动：Obsidian 是否给每个子文件发 rename 事件随版本与操作方式而异。
   * 这里直接用旧/新前缀反查索引里落在旧子树下的文件，补齐迁移任务；
   * 子文件事件已入队的按 oldPath 跳过，避免重复迁移。
   */
  collectFolderRenames(oldPath, newPath) {
    const oldPrefix = oldPath.endsWith("/") ? oldPath : `${oldPath}/`;
    const newPrefix = newPath.endsWith("/") ? newPath : `${newPath}/`;
    for (const filePath of this.store.listIndexedPaths()) {
      if (!filePath.startsWith(oldPrefix) || this.pendingRenames.has(filePath)) {
        continue;
      }
      this.pendingRenames.set(filePath, { newPath: `${newPrefix}${filePath.slice(oldPrefix.length)}` });
    }
  }
  scheduleRenameMigration() {
    if (this.renameMigrationTimer !== null) {
      window.clearTimeout(this.renameMigrationTimer);
    }
    this.renameMigrationTimer = window.setTimeout(() => {
      this.renameMigrationTimer = null;
      void this.flushRenameMigration();
    }, RENAME_MIGRATION_DEBOUNCE_MS);
  }
  /** 批量迁移队列里的改名任务。运行期间新到的事件留在队列，由本轮 while 继续消费。 */
  async flushRenameMigration() {
    if (this.renameMigrationRunning) {
      return;
    }
    this.renameMigrationRunning = true;
    try {
      while (this.pendingRenames.size > 0) {
        const entries = [...this.pendingRenames.entries()].map(([oldPath, target]) => ({
          oldPath,
          newPath: target.newPath,
          file: target.file
        }));
        this.pendingRenames.clear();
        try {
          await this.store.migrateFilePaths(entries);
        } catch (error) {
          console.error("[inklight/rename] \u6279\u91CF\u8FC1\u79FB\u5931\u8D25", error);
          new import_obsidian23.Notice("\u58A8\u5149\u6279\u6CE8\uFF1A\u6587\u4EF6\u6539\u540D\u540E\u8FC1\u79FB\u6279\u6CE8\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u540C\u6B65\u72B6\u6001\u540E\u91CD\u8BD5");
        }
        let statsChanged = false;
        for (const entry of entries) {
          if (entry.newPath.toLowerCase().endsWith(".md")) {
            statsChanged = this.migrateMdOpenStats(entry.oldPath, entry.newPath) || statsChanged;
          }
        }
        if (statsChanged) {
          this.debouncedSaveMdOpenStats();
          this.refreshMarkdownStatsViews();
        }
      }
      await this.refreshAnnotations();
    } finally {
      this.renameMigrationRunning = false;
      if (this.pendingRenames.size > 0) {
        this.scheduleRenameMigration();
      }
    }
  }
  /** 把 mdOpenStats 里旧路径的计数搬到新路径；返回是否发生变化。 */
  migrateMdOpenStats(oldPath, newPath) {
    if (oldPath === newPath) {
      return false;
    }
    const stats = this.mdOpenStats;
    if (!Object.prototype.hasOwnProperty.call(stats, oldPath)) {
      return false;
    }
    stats[newPath] = stats[oldPath];
    delete stats[oldPath];
    return true;
  }
  /**
   * 索引自愈总入口：先按 sidecar 重建索引（索引损坏 / 移动后索引没落地 / 旧快照覆盖），
   * 再处理「sidecar 还在旧路径、源文件已移动」的情况。两步都只认唯一同名文件，不猜内容。
   * 启动后自动跑一次，设置页也可手动触发。
   */
  async recoverAnnotationIndex(options = {}) {
    let rebuilt = 0;
    if (this.store.indexNeedsRebuild || this.store.countOrphanedDocuments() > 0) {
      try {
        rebuilt = (await this.store.rebuildIndexFromSidecars()).added;
      } catch (error) {
        console.error("[inklight/repair] \u7D22\u5F15\u91CD\u5EFA\u5931\u8D25", error);
      }
    }
    const moved = await this.repairMovedAnnotations({ silent: true });
    if (rebuilt > 0 || moved > 0) {
      await this.refreshAnnotations();
    }
    if (!options.silent) {
      if (rebuilt > 0 || moved > 0) {
        new import_obsidian23.Notice(`\u58A8\u5149\u6279\u6CE8\uFF1A\u5DF2\u6062\u590D ${rebuilt + moved} \u4E2A\u6587\u4EF6\u7684\u6279\u6CE8\u7D22\u5F15`);
      } else {
        new import_obsidian23.Notice("\u58A8\u5149\u6279\u6CE8\uFF1A\u7D22\u5F15\u4E0E\u6279\u6CE8\u6587\u4EF6\u4E00\u81F4\uFF0C\u65E0\u9700\u4FEE\u590D");
      }
    }
    return { rebuilt, moved };
  }
  /**
   * 路径自愈：索引里的路径在库中已不存在、但能按唯一同名文件找到新位置时，把批注迁回去。
   * 用于 Obsidian 未发 rename 事件的外部移动 / 同步盘整体替换；启动后自动跑一次，设置页也可手动触发。
   * 只处理唯一同名文件，零候选或多候选一律跳过。
   */
  async repairMovedAnnotations(options = {}) {
    const moves = this.store.findRelocatablePaths();
    if (moves.length === 0) {
      if (!options.silent) {
        new import_obsidian23.Notice("\u58A8\u5149\u6279\u6CE8\uFF1A\u6CA1\u6709\u53D1\u73B0\u53EF\u4EE5\u4FEE\u590D\u7684\u79FB\u52A8\u6587\u4EF6");
      }
      return 0;
    }
    try {
      await this.store.migrateFilePaths(moves);
    } catch (error) {
      console.error("[inklight/repair] \u8FC1\u79FB\u5931\u8D25", error);
      if (!options.silent) {
        new import_obsidian23.Notice("\u58A8\u5149\u6279\u6CE8\uFF1A\u4FEE\u590D\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u540C\u6B65\u72B6\u6001\u540E\u91CD\u8BD5");
      }
      return 0;
    }
    let statsChanged = false;
    for (const move of moves) {
      if (move.newPath.toLowerCase().endsWith(".md")) {
        statsChanged = this.migrateMdOpenStats(move.oldPath, move.newPath) || statsChanged;
      }
    }
    if (statsChanged) {
      this.debouncedSaveMdOpenStats();
      this.refreshMarkdownStatsViews();
    }
    await this.refreshAnnotations();
    if (!options.silent) {
      new import_obsidian23.Notice(`\u58A8\u5149\u6279\u6CE8\uFF1A\u5DF2\u6062\u590D ${moves.length} \u4E2A\u79FB\u52A8\u6587\u4EF6\u7684\u6279\u6CE8\u8DEF\u5F84`);
    }
    return moves.length;
  }
  /** 加载 Markdown 打开次数统计（独立 sidecar），并迁移 data.json 中的旧数据。 */
  async loadMdOpenStats() {
    let loaded = {};
    try {
      const raw = await this.app.vault.adapter.read(MD_OPEN_STATS_PATH);
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        loaded = parsed;
      }
    } catch {
    }
    this.mdOpenStats = loaded;
    const legacy = this.settings.mdOpenStats;
    if (legacy && Object.keys(legacy).length > 0) {
      if (Object.keys(this.mdOpenStats).length === 0) {
        this.mdOpenStats = { ...legacy };
      }
      delete this.settings.mdOpenStats;
      await this.saveSettings();
      await this.saveMdOpenStats();
    }
  }
  /** 将打开次数统计写入独立 sidecar 文件。 */
  async saveMdOpenStats() {
    try {
      await this.app.vault.adapter.write(MD_OPEN_STATS_PATH, JSON.stringify(this.mdOpenStats, null, 2));
    } catch (error) {
      console.warn("yh-inklight: \u5199\u5165\u6253\u5F00\u6B21\u6570\u7EDF\u8BA1\u5931\u8D25", error);
    }
  }
  /**
   * 加载批注回看记录（独立 sidecar）。损坏或缺失都当空记录，不影响插件启动。
   * 过期条目在加载时就丢掉，避免手工改坏的数据一直留在内存里。
   */
  async loadReviewedAnnotations() {
    let loaded = {};
    try {
      const raw = await this.app.vault.adapter.read(ANNOTATION_REVIEW_STATE_PATH);
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const cutoff = Date.now() - REVIEW_STATE_TTL_DAYS * 864e5;
        for (const [id, value] of Object.entries(parsed)) {
          if (typeof value === "string" && (Date.parse(value) || 0) > cutoff) {
            loaded[id] = value;
          }
        }
      }
    } catch {
    }
    this.reviewedAnnotations = loaded;
  }
  async saveReviewedAnnotations() {
    try {
      await this.app.vault.adapter.write(
        ANNOTATION_REVIEW_STATE_PATH,
        JSON.stringify(this.reviewedAnnotations, null, 2)
      );
    } catch (error) {
      console.warn("yh-inklight: \u5199\u5165\u6279\u6CE8\u56DE\u770B\u8BB0\u5F55\u5931\u8D25", error);
    }
  }
  /** 回看记录查询：无记录返回 0，供 buildAnnotationBuckets 判「今天已回看过」 */
  reviewedAtOf(annotationId) {
    return Date.parse(this.reviewedAnnotations[annotationId] ?? "") || 0;
  }
  /**
   * 标记一条批注已回看。每张复习卡只对应一个自然日（日差 1/7 或同号日历日），
   * 当天隐藏即可保证它不会在同一个窗口里再次冒出来。
   */
  markAnnotationReviewed(annotationId) {
    if (!annotationId) {
      return;
    }
    const now = Date.now();
    this.reviewedAnnotations[annotationId] = new Date(now).toISOString();
    const cutoff = now - REVIEW_STATE_TTL_DAYS * 864e5;
    for (const [id, value] of Object.entries(this.reviewedAnnotations)) {
      if ((Date.parse(value) || 0) <= cutoff) {
        delete this.reviewedAnnotations[id];
      }
    }
    void this.saveReviewedAnnotations();
  }
  /** 防抖保存打开次数统计。 */
  debouncedSaveMdOpenStats() {
    if (this.statsSaveTimer !== null) {
      window.clearTimeout(this.statsSaveTimer);
    }
    this.statsSaveTimer = window.setTimeout(() => {
      this.statsSaveTimer = null;
      void this.saveMdOpenStats();
    }, 1500);
  }
  /** 记录一次 Markdown 打开（开启开关、.md 文件、60s 冷却内不重复计）。 */
  countMarkdownOpen(file) {
    if (!this.settings.mdOpenTracking || !(file instanceof import_obsidian23.TFile) || file.extension.toLowerCase() !== "md") {
      return;
    }
    const now = Date.now();
    if (file.path === this.lastCountedPath && now - this.lastCountedAt < 6e4) {
      return;
    }
    const existing = this.mdOpenStats[file.path];
    if (existing && now - (Date.parse(existing.lastOpenedAt) || 0) < 6e4) {
      return;
    }
    this.lastCountedPath = file.path;
    this.lastCountedAt = now;
    this.mdOpenStats[file.path] = {
      openCount: (existing?.openCount ?? 0) + 1,
      lastOpenedAt: new Date(now).toISOString()
    };
    this.debouncedSaveMdOpenStats();
    this.refreshMarkdownStatsViews();
  }
  /** 防抖保存设置：合并频繁的打开计数写盘。 */
  debouncedSaveSettings() {
    if (this.settingsSaveTimer !== null) {
      window.clearTimeout(this.settingsSaveTimer);
    }
    this.settingsSaveTimer = window.setTimeout(() => {
      this.settingsSaveTimer = null;
      void this.saveSettings();
    }, 1500);
  }
  /** 刷新所有已打开的「笔记使用统计」视图。 */
  refreshMarkdownStatsViews() {
    for (const leaf of this.app.workspace.getLeavesOfType(MARKDOWN_STATS_VIEW_TYPE)) {
      const view = leaf.view;
      if (view instanceof MarkdownStatsView) {
        view.refresh();
      }
    }
  }
  /**
   * 强制所有打开的 Markdown 编辑器重建高亮装饰。
   * CM6 装饰重建依赖 ViewUpdate 中的 version 检查，但 store 保存完成时
   * 编辑器可能没有任何更新事件（doc/selection/viewport 均未变），
   * 派发一个空事务即可触发一次 ViewUpdate → 版本检查 → 装饰重建。
   */
  forceEditorDecorationsRefresh(filePath) {
    for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
      const view = leaf.view;
      if (!(view instanceof import_obsidian23.MarkdownView)) {
        continue;
      }
      if (filePath && view.file?.path !== filePath) {
        continue;
      }
      const cm = view.editor.cm;
      cm?.dispatch({});
    }
  }
  async createHighlight(color) {
    if (this.pdfLayer.isPdfActive()) {
      await this.pdfLayer.createHighlight(color);
      this.toolbar.hide();
      return;
    }
    const snapshot = await this.resolveSelection();
    if (!snapshot) {
      new import_obsidian23.Notice("\u8BF7\u5148\u9009\u4E2D\u6587\u672C\u3002");
      return;
    }
    const file = this.app.vault.getAbstractFileByPath(snapshot.filePath);
    if (!(file instanceof import_obsidian23.TFile)) {
      return;
    }
    const highlight = {
      id: crypto.randomUUID(),
      color,
      anchor: createAnchorForSnapshot(await this.app.vault.cachedRead(file), snapshot),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await this.store.addHighlight(file, highlight);
    this.forceEditorDecorationsRefresh(file.path);
    await this.refreshActiveReadingViewHighlights(file.path);
    await this.refreshAnnotations();
    this.toolbar.hide();
    this.clearActiveSelection();
  }
  async createComment() {
    if (this.pdfLayer.isPdfActive()) {
      const note2 = await new CommentModal(this.app, "", "", [], this.getTagSuggestions()).openAndRead();
      if (note2 !== null) {
        await this.pdfLayer.createComment(
          this.settings.defaultHighlightColor,
          note2.content,
          this.settings.defaultAuthor,
          note2.title,
          note2.tags
        );
      }
      this.toolbar.hide();
      return;
    }
    const snapshot = await this.resolveSelection();
    if (!snapshot) {
      new import_obsidian23.Notice("\u8BF7\u5148\u9009\u4E2D\u6587\u672C\u3002");
      return;
    }
    const file = this.app.vault.getAbstractFileByPath(snapshot.filePath);
    if (!(file instanceof import_obsidian23.TFile)) {
      return;
    }
    const note = await new CommentModal(this.app, "", "", [], this.getTagSuggestions()).openAndRead();
    if (note === null) {
      return;
    }
    await this.saveCommentForSnapshot(file, snapshot, note);
    this.toolbar.hide();
    this.clearActiveSelection();
  }
  /**
   * 工具栏「AI 助手」入口：复用 EPUB 的 EpubAiModal（解释/翻译/改写/自定义提问）。
   * 回复不落盘，用户点「存为便签」时预填进 CommentModal，走既有 md 便签流程。
   */
  async openAiForSelection() {
    const snapshot = await this.resolveSelection();
    if (!snapshot) {
      new import_obsidian23.Notice("\u8BF7\u5148\u9009\u4E2D\u6587\u672C\u3002");
      return;
    }
    this.toolbar.hide();
    this.clearActiveSelection();
    new EpubAiModal(this.app, snapshot.selectedText, this.settings, (note) => {
      const file = this.app.vault.getAbstractFileByPath(snapshot.filePath);
      if (!(file instanceof import_obsidian23.TFile)) {
        return;
      }
      void new CommentModal(this.app, "", note, [], this.getTagSuggestions()).openAndRead().then(async (value) => {
        if (value === null) {
          return;
        }
        await this.saveCommentForSnapshot(file, snapshot, value);
      });
    }).open();
  }
  /** 把选区快照 + 用户（或 AI 回复预填后编辑的）笔记保存为 md 便签批注。 */
  async saveCommentForSnapshot(file, snapshot, note) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const comment = {
      id: crypto.randomUUID(),
      anchor: createAnchorForSnapshot(await this.app.vault.cachedRead(file), snapshot),
      title: note.title,
      content: note.content,
      color: this.settings.defaultHighlightColor,
      position: { offsetX: 20, offsetY: 0 },
      collapsed: false,
      author: this.settings.defaultAuthor,
      createdAt: now,
      updatedAt: now,
      replies: [],
      resolved: false,
      ...note.tags.length > 0 ? { tags: [...note.tags] } : {}
    };
    await this.store.addComment(file, comment);
    this.forceEditorDecorationsRefresh(file.path);
    await this.refreshActiveReadingViewHighlights(file.path);
    await this.refreshAnnotations();
  }
  /**
   * 收起当前选区与 Android 系统选择操作条（复制/分享/全选/网页搜索）。
   * 编辑模式下 CM6 选区折叠到光标处；阅读模式清空 DOM 选区；
   * 选区移除后系统条自动收起，工具栏也不会因后续 mouseup 回弹。
   */
  clearActiveSelection() {
    const editor = this.activeEditor()?.editor;
    if (editor) {
      const selected = editor.getSelection();
      if (selected) {
        const cursor = editor.getCursor("to");
        editor.setSelection(cursor);
      }
    }
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) {
      selection.removeAllRanges();
    }
  }
  async refreshActiveReadingViewHighlights(filePath) {
    const file = this.app.vault.getAbstractFileByPath(filePath);
    if (!(file instanceof import_obsidian23.TFile)) {
      return;
    }
    const document2 = this.store.getCachedDocument(filePath) ?? await this.store.getDocument(file);
    const marks = [...document2.highlights, ...document2.comments].filter((item) => !item.orphaned);
    if (!marks.length) {
      return;
    }
    for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
      const view = leaf.view;
      if (!(view instanceof import_obsidian23.MarkdownView) || view.file?.path !== filePath) {
        continue;
      }
      const previewRoot = findPreviewRoot(view);
      if (previewRoot) {
        refreshReadingViewHighlights(previewRoot, marks);
        continue;
      }
      const previewMode = view.previewMode;
      if (previewMode?.rerender) {
        await previewMode.rerender(true);
        const rerenderedRoot = findPreviewRoot(view);
        if (rerenderedRoot) {
          refreshReadingViewHighlights(rerenderedRoot, marks);
        }
      }
    }
  }
  async resolveSelection() {
    const editor = this.activeEditor();
    if (editor?.file) {
      const selectedText2 = editor.editor.getSelection();
      if (selectedText2) {
        const from = editor.editor.posToOffset(editor.editor.getCursor("from"));
        const to = editor.editor.posToOffset(editor.editor.getCursor("to"));
        this.lastSelection = { filePath: editor.file.path, startOffset: from, endOffset: to, selectedText: selectedText2 };
        return this.lastSelection;
      }
    }
    const file = this.app.workspace.getActiveFile();
    const selection = window.getSelection();
    const selectedText = selection?.toString().replace(/\r\n/g, "\n").trim() ?? "";
    if (file && selectedText) {
      const source = await this.app.vault.cachedRead(file);
      const renderContext = selection ? renderedSelectionContext(selection) : null;
      const located = locateRenderedSelectionInSource(
        source,
        selectedText,
        selection ? renderedOccurrenceBeforeSelection(selection, selectedText) : 0,
        selection ? isSelectionInsideCallout(selection) : false,
        renderContext
      );
      if (located) {
        this.lastSelection = {
          filePath: file.path,
          startOffset: located.startOffset,
          endOffset: located.endOffset,
          selectedText
        };
        return this.lastSelection;
      }
    }
    if (file && this.lastSelection?.filePath === file.path && selectedText && this.lastSelection.selectedText.trim() === selectedText) {
      return this.lastSelection;
    }
    if (selectedText) {
      new import_obsidian23.Notice("\u65E0\u6CD5\u5728\u539F\u6587\u4E2D\u5B9A\u4F4D\u8BE5\u9009\u533A\uFF0C\u672A\u521B\u5EFA\u6807\u6CE8\u3002");
    }
    return null;
  }
  activeEditor() {
    const view = this.app.workspace.getActiveViewOfType(import_obsidian23.MarkdownView);
    return view ? { editor: view.editor, file: view.file } : null;
  }
  /**
   * 批注总览「当前文件」范围用的源文件。
   * 视图开在主区域时它自己就是活动 leaf，`getActiveFile()` 会返回 null，
   * 这时回落到最近一次打开的文件（仍要校验文件还在库内，避免展示已删文件的残留）。
   */
  annotationScopeFile() {
    const active = this.app.workspace.getActiveFile();
    if (active) {
      this.lastActiveFile = active;
      return active;
    }
    const remembered = this.lastActiveFile;
    if (!remembered) {
      return null;
    }
    const live = this.app.vault.getAbstractFileByPath(remembered.path);
    return live instanceof import_obsidian23.TFile ? live : null;
  }
  /** 打开批注总览（落点按设置，见 openAnnotationSidebar） */
  async activateSidebar() {
    await this.openAnnotationSidebar();
  }
  /**
   * 打开批注总览视图。默认落点由 settings.annotationViewLocation 决定：
   * sidebar = 右侧栏（历史行为）；main = 主区域标签页（宽度铺满，适合手机读划线）。
   * 视图类型相同，同一时刻只保留一个实例：落点与设置不一致时把现有 leaf 搬过去，
   * 避免两份列表各自刷新、滚动位置互相打架。
   */
  async openAnnotationSidebar(location = this.settings.annotationViewLocation) {
    const desired = location === "main" ? "main" : "right";
    const existing = this.app.workspace.getLeavesOfType(ANNOTATION_SIDEBAR_VIEW)[0];
    if (existing) {
      const current = this.leafHome(existing);
      if (current === "unknown" || current === desired) {
        this.app.workspace.revealLeaf(existing);
        const view = existing.view;
        if (view instanceof AnnotationSidebarView) {
          view.requestRender();
        }
        return;
      }
      const moved = await this.createAnnotationSidebarLeaf(desired);
      if (!moved) {
        return;
      }
      existing.detach();
      this.app.workspace.revealLeaf(moved);
      return;
    }
    const leaf = await this.createAnnotationSidebarLeaf(desired);
    if (leaf) {
      this.app.workspace.revealLeaf(leaf);
    }
  }
  async createAnnotationSidebarLeaf(home) {
    const leaf = home === "main" ? this.app.workspace.getLeaf("tab") : this.app.workspace.getRightLeaf(false);
    if (!leaf) {
      new import_obsidian23.Notice("\u58A8\u5149\u6279\u6CE8\uFF1A\u627E\u4E0D\u5230\u53EF\u7528\u7684\u6807\u7B7E\u9875\uFF0C\u65E0\u6CD5\u6253\u5F00\u6279\u6CE8\u603B\u89C8");
      return null;
    }
    await leaf.setViewState({ type: ANNOTATION_SIDEBAR_VIEW, active: true });
    return leaf;
  }
  /**
   * 判断 leaf 落在哪个区域：沿 parent 链上溯，命中 rightSplit（含手机抽屉）即侧栏。
   * 取不到 parent 链的老宿主返回 unknown，调用方不得据此搬迁。
   */
  leafHome(leaf) {
    if (!("parent" in leaf)) {
      return "unknown";
    }
    const rightSplit = this.app.workspace.rightSplit;
    let node = leaf;
    for (let depth = 0; node && depth < 8; depth += 1) {
      if (node === rightSplit) {
        return "right";
      }
      node = node.parent ?? null;
    }
    return "main";
  }
  async activateBookshelf() {
    let leaf = this.app.workspace.getLeavesOfType(EPUB_BOOKSHELF_VIEW_TYPE)[0];
    if (!leaf) {
      const nextLeaf = this.app.workspace.getRightLeaf(false);
      if (!nextLeaf) {
        return;
      }
      leaf = nextLeaf;
      await leaf.setViewState({ type: EPUB_BOOKSHELF_VIEW_TYPE, active: true });
    }
    this.app.workspace.revealLeaf(leaf);
    const view = leaf.view;
    if (view instanceof EpubBookshelfView) {
      view.refresh();
    }
  }
  async openEpubBook(file) {
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.openFile(file);
    this.app.workspace.revealLeaf(leaf);
  }
  async activateMarkdownStats() {
    let leaf = this.app.workspace.getLeavesOfType(MARKDOWN_STATS_VIEW_TYPE)[0];
    if (!leaf) {
      const nextLeaf = this.app.workspace.getRightLeaf(false);
      if (!nextLeaf) {
        return;
      }
      leaf = nextLeaf;
      await leaf.setViewState({ type: MARKDOWN_STATS_VIEW_TYPE, active: true });
    }
    this.app.workspace.revealLeaf(leaf);
    const view = leaf.view;
    if (view instanceof MarkdownStatsView) {
      view.refresh();
    }
  }
  /**
   * 打开标签总览（主区域标签页）。传 tagKey 时定位到该标签。
   * 已打开则直接切过去并重绘，不重复开 tab。
   */
  async activateTagBoard(tagKey2) {
    let leaf = this.app.workspace.getLeavesOfType(TAG_BOARD_VIEW_TYPE)[0];
    if (!leaf) {
      leaf = this.app.workspace.getLeaf("tab");
      await leaf.setViewState({ type: TAG_BOARD_VIEW_TYPE, active: true });
    }
    this.app.workspace.revealLeaf(leaf);
    const view = leaf.view;
    if (!(view instanceof TagBoardView)) {
      return;
    }
    if (tagKey2) {
      view.focusTag(tagKey2);
    } else {
      await view.render();
    }
  }
  /**
   * 找到已经打开该 Markdown 文件的标签页（含延迟加载的），用于复用而非重复新建。
   * 用 getViewState 而非 view instanceof，能覆盖尚未加载的 deferred 标签页。
   */
  findMarkdownLeaf(file) {
    const matches = [];
    this.app.workspace.iterateAllLeaves((leaf) => {
      const state = leaf.getViewState();
      if (state.type === "markdown" && state.state?.file === file.path) {
        matches.push(leaf);
      }
    });
    return matches[0] ?? null;
  }
  /**
   * 全库 Obsidian 标签：遍历 md 的 metadataCache 缓存逐篇收集。
   * 不走 getTags()（当前 obsidian.d.ts 未暴露该 API），顺带能覆盖 frontmatter 标签。
   * 只读内存缓存，不读文件内容；数量级与 vault 的 md 篇数相同，耗时可忽略。
   */
  getVaultObsidianTags() {
    const tags = [];
    for (const file of this.app.vault.getMarkdownFiles()) {
      tags.push(...this.getFileObsidianTags(file));
    }
    return normalizeTags(tags);
  }
  /**
   * 读取一个 md 文档上的 Obsidian 标签（正文 #tag + frontmatter 的 tags/tag）。
   * 只读 metadataCache，不读文件内容；PDF/EPUB 返回空数组（它们没有 OB 标签）。
   */
  getFileObsidianTags(file) {
    if (!file || file.extension.toLowerCase() !== "md") {
      return [];
    }
    const cache = this.app.metadataCache.getFileCache(file);
    if (!cache) {
      return [];
    }
    const raw = [];
    for (const item of cache.tags ?? []) {
      raw.push(item.tag);
    }
    const fm = cache.frontmatter?.tags ?? cache.frontmatter?.tag;
    if (typeof fm === "string") {
      raw.push(fm);
    } else if (Array.isArray(fm)) {
      for (const value of fm) {
        if (typeof value === "string") {
          raw.push(value);
        }
      }
    }
    return normalizeTags(raw);
  }
  /**
   * 标签补全候选：当前文档 OB 标签（置顶）∪ 已用标签 ∪ OB 全库标签 ∪ 全库 md 文件名。
   * 全部走内存索引与 metadataCache，不读磁盘内容；开关关闭时保持原有两类候选。
   * 每次调用即时重算，因此无需监听 metadataCache 的 changed 事件。
   */
  getTagSuggestions() {
    const existing = this.store.getTagDictionary().map((item) => item.name);
    const basenames = this.app.vault.getMarkdownFiles().map((file) => file.basename);
    if (!this.settings.obTagBridge) {
      return buildTagSuggestions(existing, basenames);
    }
    return buildTagSuggestions(
      existing,
      basenames,
      this.getVaultObsidianTags(),
      this.getFileObsidianTags(this.app.workspace.getActiveFile())
    );
  }
  async openMarkdownNote(file, options) {
    const leaf = this.findMarkdownLeaf(file) ?? this.app.workspace.getLeaf("tab");
    await leaf.openFile(file);
    this.app.workspace.revealLeaf(leaf);
    if (import_obsidian23.Platform.isMobile) {
      this.app.workspace.rightSplit?.collapse();
    }
    if (options?.forceCount) {
      this.ensureMarkdownOpenCounted(file);
    }
  }
  /**
   * 复习卡点击兜底计数：60s 冷却会吃掉 file-open 的计数，导致条目不移出卡片。
   * openFile 之后检查，若刚才没有写入（lastOpenedAt 仍是旧的）则补记一次。
   */
  ensureMarkdownOpenCounted(file) {
    if (!this.settings.mdOpenTracking || file.extension.toLowerCase() !== "md") {
      return;
    }
    const now = Date.now();
    const existing = this.mdOpenStats[file.path];
    if (existing && now - (Date.parse(existing.lastOpenedAt) || 0) < 5e3) {
      return;
    }
    this.mdOpenStats[file.path] = {
      openCount: (existing?.openCount ?? 0) + 1,
      lastOpenedAt: new Date(now).toISOString()
    };
    this.lastCountedPath = file.path;
    this.lastCountedAt = now;
    this.debouncedSaveMdOpenStats();
    this.refreshMarkdownStatsViews();
  }
  /**
   * 打开 EPUB 文件并导航到指定 CFI 位置。
   * 供 EpubGotoHandler（摘录回跳）和 Obsidian 协议处理器调用。
   */
  /**
   * 批注回顾数据源：只取「有自己写的内容」的批注，纯划线不进回顾。
   * 关联数 = 出度（自己指向别人）+ 入度（别人指向自己）；0 就是孤岛，回顾时排最前。
   */
  async collectAnnotationReviewEntries() {
    const documents = await this.store.getIndexedDocuments();
    const entries = [];
    const inbound = /* @__PURE__ */ new Map();
    for (const document2 of documents) {
      for (const comment of document2.comments) {
        entries.push({
          id: comment.id,
          filePath: document2.filePath,
          mode: "md",
          quote: comment.anchor.selectedText,
          content: comment.content,
          createdAt: Date.parse(comment.updatedAt || comment.createdAt) || 0,
          linkCount: comment.relations?.length ?? 0,
          offset: comment.anchor.startOffset
        });
      }
      for (const comment of document2.pdfComments) {
        entries.push({
          id: comment.id,
          filePath: document2.filePath,
          mode: "pdf",
          quote: comment.anchor.selectedText,
          content: comment.content,
          createdAt: Date.parse(comment.updatedAt || comment.createdAt) || 0,
          linkCount: comment.relations?.length ?? 0,
          pageNumber: comment.anchor.pageNumber
        });
      }
      for (const comment of document2.epubComments) {
        entries.push({
          id: comment.id,
          filePath: document2.filePath,
          mode: "epub",
          quote: comment.anchor.selectedText,
          content: comment.note,
          createdAt: Date.parse(comment.createdAt) || 0,
          linkCount: comment.relations?.length ?? 0,
          cfiRange: comment.anchor.cfiRange
        });
      }
      for (const item of [...document2.comments, ...document2.pdfComments, ...document2.epubComments]) {
        for (const relation of item.relations ?? []) {
          const key = `${relation.targetPath}#${relation.targetId}`;
          inbound.set(key, (inbound.get(key) ?? 0) + 1);
        }
      }
    }
    return entries.filter((entry) => entry.content.trim().length > 0).map((entry) => ({
      ...entry,
      linkCount: entry.linkCount + (inbound.get(`${entry.filePath}#${entry.id}`) ?? 0),
      reviewedAt: this.reviewedAtOf(entry.id)
    }));
  }
  async openAnnotationReviewEntry(entry) {
    const file = this.app.vault.getAbstractFileByPath(entry.filePath);
    if (!(file instanceof import_obsidian23.TFile)) {
      new import_obsidian23.Notice(`\u627E\u4E0D\u5230\u6E90\u6587\u4EF6\uFF1A${entry.filePath}`);
      return;
    }
    await this.openKeepingScope(
      () => openAnnotationTarget(
        this.app,
        {
          file,
          offset: entry.offset ?? 0,
          pageNumber: entry.pageNumber ?? null,
          mode: entry.mode,
          cfiRange: entry.cfiRange
        },
        (targetFile, cfi) => this.openEpubAtCfi(targetFile.path, cfi),
        { newTab: true }
      )
    );
    this.markAnnotationReviewed(entry.id);
    this.refreshMarkdownStatsViews();
  }
  /**
   * 关系模型单点：侧栏与三端浮层共用同一个快照。
   * 以前只在侧栏里 new 一个，浮层想显示「相关」就得再建一份，两份快照各自失效必然不一致。
   */
  relationModel() {
    if (!this.relationModelInstance) {
      this.relationModelInstance = new RelationModel(this.store);
    }
    return this.relationModelInstance;
  }
  /** 侧栏渲染前预热（documents 为当前范围；只传一个时模型会自动补拉全库） */
  async prepareRelations(documents) {
    if (!this.settings.contentRelations) {
      return;
    }
    await this.relationModel().prepare(documents);
  }
  invalidateRelations() {
    this.relationModel().invalidate();
  }
  /**
   * 同步取命中：快照未就绪时返回空数组，不阻塞渲染。
   * 手动「相关」来自批注自身的 relations，即使快照没算出来也要在，
   * 否则刚加完的一条会随算法重算一起消失。
   */
  getRelatedCards(card) {
    const auto = this.settings.contentRelations ? this.relationModel().getRelated(card) : [];
    return this.mergeManualHits(card, auto);
  }
  /** 算法命中 + 手动相关合并：手动排前、按目标卡去重（同一条手动关系优先于算法推荐） */
  mergeManualHits(self, auto) {
    const manual = [];
    for (const relation of self.relations) {
      if (relation.type !== "related") {
        continue;
      }
      const target = this.relationModel().findCard(relation.targetPath, relation.targetId);
      manual.push({
        card: target ?? this.staleRelatedCard(relation),
        reasons: [],
        manual: relation
      });
    }
    if (manual.length === 0) {
      return [...auto];
    }
    const keys = new Set(manual.map((hit) => `${hit.card.sourcePath}#${hit.card.id}`));
    return [...manual, ...auto.filter((hit) => !keys.has(`${hit.card.sourcePath}#${hit.card.id}`))];
  }
  /** 目标已删的手动相关：只留一行带文件名的快照，card 标成不可跳（fileOf 取不到即禁用） */
  staleRelatedCard(relation) {
    return {
      id: relation.targetId,
      kind: "highlight",
      mode: relation.targetMode,
      sourcePath: relation.targetPath,
      color: "yellow",
      text: relation.targetQuote ?? "\uFF08\u539F\u6587\u5DF2\u4E0D\u53EF\u7528\uFF09",
      content: "",
      createdAt: relation.createdAt,
      startOffset: relation.targetOffset ?? 0,
      pageNumber: relation.targetPage ?? null,
      isCode: false,
      tags: [],
      relations: [],
      highlight: null,
      note: null
    };
  }
  /** 标签编辑器的「按内容推荐」候选（只从历史里挑，不发明新词） */
  getRecommendedTags(card) {
    if (!this.settings.contentRelations) {
      return [];
    }
    return this.relationModel().getRecommendedTags(card).map((name) => ({ name, kind: "recommended" }));
  }
  /**
   * 按需 AI 推荐标签。只有用户点标签下拉里的「AI 推荐」行才会调用。
   * 关键约束：候选只来自 store 的标签字典，模型输出还要按 tagKey 精确校验回候选表；
   * 不在表里的结果直接丢弃，绝不把 AI 发明的词写进标签体系。
   */
  async suggestTagsForCard(card, force = false) {
    const text = `${card.text} ${card.content}`.trim();
    if (text.length < 8) {
      return [];
    }
    const existing = new Set(card.tags.map((tag) => tagKey(tag)));
    const candidates = this.store.getTagDictionary().map((item) => item.name).filter((name) => !existing.has(tagKey(name))).slice(0, MAX_AI_TAG_CANDIDATES);
    if (candidates.length === 0) {
      return [];
    }
    const cacheKey = `${card.sourcePath}\0${card.id}`;
    const cached = this.aiTagCache.get(cacheKey);
    if (!force && cached && cached.version === this.store.version) {
      return cached.tag && !existing.has(tagKey(cached.tag)) ? [cached.tag] : [];
    }
    const cfg = resolveAiConfig(this.settings);
    if (!isAiConfigured(cfg)) {
      new import_obsidian23.Notice("AI \u52A9\u624B\u8FD8\u6CA1\u914D\u7F6E\u3002\u8BF7\u5230 \u8BBE\u7F6E \u2192 \u7B2C\u4E09\u65B9\u63D2\u4EF6 \u2192 \u58A8\u5149\u6279\u6CE8 \u2192\u300CAI \u52A9\u624B\u300D\u586B\u5199\u670D\u52A1\u5546\u4E0E API Key\u3002");
      throw new Error("AI \u672A\u914D\u7F6E");
    }
    const requestVersion = this.store.version;
    try {
      const raw = await suggestTagWithAi(cfg, text, candidates);
      const tag = parseSuggestedTag(raw, candidates);
      if (this.store.version === requestVersion) {
        this.aiTagCache.set(cacheKey, { version: requestVersion, tag });
      }
      return tag ? [tag] : [];
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      new import_obsidian23.Notice(`AI \u63A8\u8350\u6807\u7B7E\u5931\u8D25\uFF1A${message}`);
      throw error;
    }
  }
  /** 浮层用：命中可能还没算过，先确保全库快照就绪 */
  async relatedHitsFor(card) {
    if (!this.settings.contentRelations) {
      return this.mergeManualHits(card, []);
    }
    await this.relationModel().prepare([]);
    return this.mergeManualHits(card, this.relationModel().getRelated(card));
  }
  /** 关联候选：命中最长短语优先，其后是历史用过的标签；已共享的不再作为候选 */
  relatedCandidates(self, other, reasons) {
    const names = [];
    if (reasons[0]) {
      names.push(reasons[0]);
    }
    for (const suggestion of this.getTagSuggestions()) {
      if (names.length >= 6) {
        break;
      }
      if (suggestion.kind === "used") {
        names.push(suggestion.name);
      }
    }
    return filterSharedCandidates(names, self, other);
  }
  fileOf(path) {
    const file = this.app.vault.getAbstractFileByPath(path);
    return file instanceof import_obsidian23.TFile ? file : null;
  }
  /** 跳到任意卡片那句：md 带 offset、pdf 带页码、epub 走 CFI */
  async jumpToCard(card) {
    const file = this.fileOf(card.sourcePath);
    if (!file) {
      new import_obsidian23.Notice("\u6E90\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728\uFF0C\u65E0\u6CD5\u8DF3\u8F6C");
      return;
    }
    if (card.mode === "epub" && card.cfiRange) {
      await this.openEpubAtCfi(file.path, card.cfiRange);
      return;
    }
    await openAnnotationTarget(
      this.app,
      {
        file,
        offset: card.startOffset,
        pageNumber: card.pageNumber,
        mode: card.mode,
        cfiRange: card.cfiRange
      },
      (targetFile, cfi) => this.openEpubAtCfi(targetFile.path, cfi)
    );
  }
  popoverRelatedState() {
    return {
      isOpen: (cardId) => this.popoverRelatedOpen.has(cardId),
      setOpen: (cardId, open) => {
        if (open) {
          this.popoverRelatedOpen.add(cardId);
        } else {
          this.popoverRelatedOpen.delete(cardId);
        }
      }
    };
  }
  /**
   * 相关区的宿主：命中、跳转、确认关联、断开全部走插件单点。
   * 侧栏与浮层只提供展开态，DOM 在 views/relatedBlock。
   */
  createRelatedHost(self, openState, options) {
    return {
      // 侧栏在渲染前已经 await 过 prepareRelations：直接同步取命中，
      // 避免每张卡再走一次 prepare（并发时会被去重，但仍有 N 次 Promise 往返）。
      // 长列表分批追加可能超过缓存 TTL，因此只认版本号（isCurrent）；
      // 只有中途被写入失效时才回退到异步准备，保证结果不空。
      load: () => options?.prepared && this.relationModel().isCurrent() ? Promise.resolve(this.getRelatedCards(self)) : this.relatedHitsFor(self),
      isOpen: (cardId) => openState?.isOpen(cardId) ?? false,
      setOpen: (cardId, open) => openState?.setOpen(cardId, open),
      fileName: (card) => this.fileOf(card.sourcePath)?.name ?? card.sourcePath,
      canLink: (other) => Boolean(this.fileOf(self.sourcePath) && this.fileOf(other.sourcePath)),
      candidates: (other, reasons) => this.relatedCandidates(self, other, reasons),
      onJump: (target) => void this.jumpToCard(target),
      onConfirm: (other, tag, type) => this.confirmRelationTag(self, other, tag, type),
      onRemoveSharedTag: (other, tag) => this.removeSharedRelationTag(self, other, tag),
      onAddManual: (anchor) => this.openManualRelatedPicker(self, anchor),
      onRemoveManual: (relation) => this.removeManualRelation(self, relation),
      relationTypes: RELATION_TYPES
    };
  }
  /** 手动添加相关：从全库快照挑一条，只写有向关系、不写共享标签 */
  async openManualRelatedPicker(self, anchor) {
    if (!this.relationModel().isCurrent()) {
      try {
        await this.relationModel().prepare([]);
      } catch {
        new import_obsidian23.Notice("\u76F8\u5173\u6279\u6CE8\u7D22\u5F15\u8BFB\u53D6\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5");
        return;
      }
    }
    if (!anchor.isConnected) {
      new import_obsidian23.Notice("\u5217\u8868\u5DF2\u5237\u65B0\uFF0C\u8BF7\u91CD\u65B0\u70B9\u51FB\u300C\u6DFB\u52A0\u76F8\u5173\u300D");
      return;
    }
    const cards = this.relationModel().allCards();
    if (cards.length === 0) {
      new import_obsidian23.Notice("\u5F53\u524D\u5E93\u91CC\u8FD8\u6CA1\u6709\u53EF\u5173\u8054\u7684\u6279\u6CE8");
      return;
    }
    const linked = new Set(self.relations.map((relation) => `${relation.targetPath}#${relation.targetId}`));
    const candidates = cards.filter(
      (card) => !(card.sourcePath === self.sourcePath && card.id === self.id) && !linked.has(`${card.sourcePath}#${card.id}`)
    );
    const byKey = /* @__PURE__ */ new Map();
    const items = candidates.map((card) => {
      const key = `${card.sourcePath}${card.id}`;
      byKey.set(key, card);
      return {
        key,
        text: card.text.replace(/\s+/g, " ").trim().slice(0, 80) || "\uFF08\u65E0\u6458\u5F55\uFF09",
        fileName: this.fileOf(card.sourcePath)?.name ?? card.sourcePath
      };
    });
    if (items.length === 0) {
      new import_obsidian23.Notice("\u6CA1\u6709\u53EF\u6DFB\u52A0\u7684\u6279\u6CE8\uFF1A\u5E93\u91CC\u53EA\u6709\u8FD9\u4E00\u6761\uFF0C\u6216\u5176\u4F59\u6279\u6CE8\u90FD\u5DF2\u5173\u8054");
      return;
    }
    openAnnotationPickerPanel({
      anchor,
      items,
      onPick: (item) => {
        const target = byKey.get(item.key);
        if (target) {
          void this.addManualRelation(self, target);
        }
      }
    });
  }
  async addManualRelation(self, target) {
    const file = this.fileOf(self.sourcePath);
    if (!file) {
      new import_obsidian23.Notice("\u6E90\u6587\u4EF6\u7F3A\u5931\uFF0C\u65E0\u6CD5\u6DFB\u52A0\u76F8\u5173\u6761\u76EE");
      return;
    }
    try {
      await this.store.addRelation(file, self.id, {
        targetPath: target.sourcePath,
        targetId: target.id,
        targetMode: target.mode,
        type: "related",
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        ...relationAnchorOf(target)
      });
      this.invalidateRelations();
      new import_obsidian23.Notice("\u5DF2\u6DFB\u52A0\u76F8\u5173\u6761\u76EE");
      const inPlace = await this.refreshRelationCardsInPlace([self.id]);
      await this.refreshAnnotations({ lightweight: inPlace });
    } catch (error) {
      console.warn("yh-inklight: \u6DFB\u52A0\u76F8\u5173\u6761\u76EE\u5931\u8D25", error);
      new import_obsidian23.Notice("\u6DFB\u52A0\u76F8\u5173\u6761\u76EE\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5199\u5165\u6743\u9650\u6216\u540C\u6B65\u72B6\u6001");
    }
  }
  /** 移除手动相关：与解除关系一致双侧断链，避免对方卡片留下孤儿行 */
  async removeManualRelation(self, relation) {
    await this.removeRelationFor(self.sourcePath, self.id, relation);
    this.invalidateRelations();
  }
  /** 卡片的标签 refs：高亮与其笔记共享同一份标签数组，写入时两者都要覆盖 */
  tagRefsOf(card) {
    const refs = [];
    if (card.highlight) {
      refs.push({ filePath: card.sourcePath, annotationId: card.highlight.id });
    }
    if (card.note) {
      refs.push({ filePath: card.sourcePath, annotationId: card.note.id });
    }
    return refs;
  }
  /**
   * 活读一张卡的最新标签（高亮与其笔记的并集）。
   * 渲染快照可能滞后于其他入口的写入，确认关联必须以落盘数据为准取并集，否则会覆盖掉新标签。
   * 返回 null 表示该侧不可用（源文件或批注缺失，已给 Notice）。
   */
  async readLiveTags(card, action) {
    const file = this.fileOf(card.sourcePath);
    if (!file) {
      new import_obsidian23.Notice(`\u6E90\u6587\u4EF6\u7F3A\u5931\uFF0C\u65E0\u6CD5${action}`);
      return null;
    }
    const refs = this.tagRefsOf(card);
    const document2 = await this.store.getDocument(file);
    const live = [];
    let found = false;
    for (const ref of refs) {
      const annotation = findAnnotationById(document2, ref.annotationId);
      if (annotation) {
        found = true;
        live.push(...annotation.tags ?? []);
      }
    }
    if (!found) {
      new import_obsidian23.Notice(`\u8BE5\u6279\u6CE8\u5DF2\u4E0D\u5B58\u5728\uFF0C\u65E0\u6CD5${action}`);
      return null;
    }
    return { refs, live };
  }
  /**
   * 确认关联：把一个共享标签写入两侧；选了关系类型再落一条有向关系。
   * 先活读两侧最新标签取并集再覆盖，绝不拿渲染快照覆盖。
   */
  async confirmRelationTag(self, other, rawTag, relationType = null) {
    const tag = normalizeTag(rawTag);
    if (!tag) {
      return;
    }
    const preparedSelf = await this.readLiveTags(self, "\u5EFA\u7ACB\u5173\u8054");
    if (!preparedSelf) {
      return;
    }
    const preparedOther = await this.readLiveTags(other, "\u5EFA\u7ACB\u5173\u8054");
    if (!preparedOther) {
      return;
    }
    try {
      await this.store.setTags(preparedSelf.refs, unionTags(preparedSelf.live, [tag]));
      await this.store.setTags(preparedOther.refs, unionTags(preparedOther.live, [tag]));
      const selfFile = this.fileOf(self.sourcePath);
      if (relationType && selfFile) {
        await this.store.addRelation(selfFile, self.id, {
          targetPath: other.sourcePath,
          targetId: other.id,
          targetMode: other.mode,
          type: relationType,
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          ...relationAnchorOf(other)
        });
      }
      this.invalidateRelations();
      const label = RELATION_TYPES.find(([type]) => type === relationType)?.[1];
      new import_obsidian23.Notice(label ? `\u5DF2\u5EFA\u7ACB\u300C${label}\u300D\u5173\u7CFB\uFF0C\u5E76\u5171\u4EAB\u6807\u7B7E\u300C${tag}\u300D` : `\u5DF2\u7528\u300C${tag}\u300D\u5173\u8054\u4E24\u4FA7\u6279\u6CE8`);
      const inPlace = await this.refreshRelationCardsInPlace([self.id, other.id]);
      await this.refreshAnnotations({ lightweight: inPlace });
    } catch (error) {
      console.warn("yh-inklight: \u5199\u5165\u5173\u8054\u6807\u7B7E\u5931\u8D25", error);
      new import_obsidian23.Notice("\u5173\u8054\u6807\u7B7E\u5199\u5165\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5199\u5165\u6743\u9650\u6216\u540C\u6B65\u72B6\u6001");
    }
  }
  /** 断开关联：把该标签从两侧移除；其他批注上的同名标签不受影响（setTags 只动指定 refs） */
  async removeSharedRelationTag(self, other, rawTag) {
    const key = tagKey(rawTag);
    if (!key) {
      return;
    }
    const preparedSelf = await this.readLiveTags(self, "\u65AD\u5F00\u5173\u8054");
    if (!preparedSelf) {
      return;
    }
    const preparedOther = await this.readLiveTags(other, "\u65AD\u5F00\u5173\u8054");
    if (!preparedOther) {
      return;
    }
    try {
      await this.store.setTags(
        preparedSelf.refs,
        unionTags(preparedSelf.live).filter((item) => tagKey(item) !== key)
      );
      await this.store.setTags(
        preparedOther.refs,
        unionTags(preparedOther.live).filter((item) => tagKey(item) !== key)
      );
      const selfFile = this.fileOf(self.sourcePath);
      if (selfFile) {
        await this.store.removeRelation(selfFile, self.id, other.sourcePath, other.id);
      }
      const otherFile = this.fileOf(other.sourcePath);
      if (otherFile) {
        await this.store.removeRelation(otherFile, other.id, self.sourcePath, self.id);
      }
      this.invalidateRelations();
      new import_obsidian23.Notice(`\u5DF2\u65AD\u5F00\u5173\u8054\u6807\u7B7E\u300C${rawTag}\u300D`);
      const inPlace = await this.refreshRelationCardsInPlace([self.id, other.id]);
      await this.refreshAnnotations({ lightweight: inPlace });
    } catch (error) {
      console.warn("yh-inklight: \u65AD\u5F00\u5173\u8054\u6807\u7B7E\u5931\u8D25", error);
      new import_obsidian23.Notice("\u65AD\u5F00\u5173\u8054\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5199\u5165\u6743\u9650\u6216\u540C\u6B65\u72B6\u6001");
    }
  }
  /**
   * 卡片动作「打开导出笔记」：索引里的 derivedNotePath 是唯一真相。
   * 侧栏与三端浮层共用这一条，避免各写一份之后有的入口失效。
   */
  async openDerivedNote(sourcePath) {
    const notePath = this.store.getExportRecord(sourcePath).notePath;
    if (!notePath) {
      new import_obsidian23.Notice("\u8FD9\u6761\u6279\u6CE8\u8FD8\u6CA1\u6709\u5BFC\u51FA\u8FC7");
      return;
    }
    const file = this.app.vault.getAbstractFileByPath(notePath);
    if (!(file instanceof import_obsidian23.TFile)) {
      new import_obsidian23.Notice(`\u627E\u4E0D\u5230\u5BFC\u51FA\u7B14\u8BB0\uFF1A${notePath}`);
      return;
    }
    await this.openFileInNewTab(file);
  }
  /**
   * 程序化「查看批注目标」时打开文件但不污染「当前文件」范围视角。
   * leaf.openFile 会触发 file-open，把 lastActiveFile 改写成目标文件；总览跳出去看书
   * 再回来，annotationScopeFile() 回落到那本书 → 列表内容整个换成书的批注、滚动位置丢失。
   * 所有「从总览/卡片跳去查看目标」的入口都应走这里；用户手动打开的文件照常更新视角。
   * finally 兜底清守卫：openFile 抛错时守卫卡死会吞掉下一次手动打开的视角更新。
   */
  async openKeepingScope(job) {
    this.suppressScopeFileOnce = true;
    if (this.suppressTimer !== null) {
      window.clearTimeout(this.suppressTimer);
      this.suppressTimer = null;
    }
    try {
      await job();
    } finally {
      this.suppressTimer = window.setTimeout(() => {
        this.suppressTimer = null;
        this.suppressScopeFileOnce = false;
      }, 150);
    }
  }
  /**
   * 新建标签页打开并确保真的切过去。
   * openFile 的 active 默认值是「本 leaf 是否等于当前活动 leaf」——从侧栏/标签总览点按钮时
   * 活动 leaf 是它们自己，文件会静默装进后台标签页；getLeaf("tab") 也只会插入、不激活。
   * 所以必须显式 active + revealLeaf，否则表现就是「点了没反应」。
   * 导出笔记/原子卡也属于「查看批注目标」的程序化打开，同样不改 lastActiveFile。
   */
  async openFileInNewTab(file) {
    const leaf = this.app.workspace.getLeaf("tab");
    await this.openKeepingScope(() => leaf.openFile(file, { active: true }));
    await this.app.workspace.revealLeaf(leaf);
  }
  /**
   * 卡片动作「提炼成卡片」：正文只放用户自己写的那句，出处与标签进 frontmatter。
   * 不做 AI 代写、不批量生成——「用自己的话重写」才是内化发生的那一步。
   */
  async createAtomCardFor(card) {
    const file = this.app.vault.getAbstractFileByPath(card.sourcePath);
    if (!(file instanceof import_obsidian23.TFile)) {
      new import_obsidian23.Notice("\u627E\u4E0D\u5230\u6E90\u6587\u4EF6\uFF0C\u65E0\u6CD5\u63D0\u70BC");
      return;
    }
    try {
      const result = await this.store.createAtomCard(
        file,
        {
          annotationId: card.id,
          mode: card.mode,
          quote: card.text,
          content: card.content,
          noteType: card.noteType,
          tags: card.tags
        },
        this.settings.atomCardFolder
      );
      if (result.status === "empty") {
        new import_obsidian23.Notice("\u8FD9\u6761\u6279\u6CE8\u8FD8\u6CA1\u5199\u4E0B\u81EA\u5DF1\u7684\u60F3\u6CD5\uFF0C\u63D0\u70BC\u4E0D\u51FA\u5361\u7247");
        return;
      }
      const target = this.app.vault.getAbstractFileByPath(result.path);
      if (target instanceof import_obsidian23.TFile) {
        await this.openFileInNewTab(target);
      }
      new import_obsidian23.Notice(
        result.status === "created" ? `\u5DF2\u63D0\u70BC\u6210\u5361\u7247\uFF1A${result.path}\uFF08\u6B64\u540E\u5361\u7247\u72EC\u7ACB\u751F\u957F\uFF0C\u4E0D\u518D\u4E0E\u6279\u6CE8\u540C\u6B65\uFF09` : `\u8FD9\u5F20\u5361\u7247\u5DF2\u5B58\u5728\uFF1A${result.path}\uFF08\u5DF2\u4E0E\u6279\u6CE8\u5206\u53C9\uFF0C\u4E0D\u4F1A\u81EA\u52A8\u540C\u6B65\uFF09`
      );
    } catch (error) {
      console.warn("yh-inklight: \u751F\u6210\u539F\u5B50\u5361\u5931\u8D25", error);
      new import_obsidian23.Notice("\u751F\u6210\u5361\u7247\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5199\u5165\u6743\u9650\u6216\u540C\u6B65\u72B6\u6001");
    }
  }
  /** 卡片动作「关系跳转」：按关系里存的锚点快照定位，不必回查目标文档 */
  async jumpToRelationTarget(relation) {
    const file = this.app.vault.getAbstractFileByPath(relation.targetPath);
    if (!(file instanceof import_obsidian23.TFile)) {
      new import_obsidian23.Notice("\u76EE\u6807\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728\uFF0C\u53EF\u70B9 \xD7 \u89E3\u9664\u8FD9\u6761\u5173\u7CFB");
      return;
    }
    if (relation.targetMode === "epub" && relation.targetCfi) {
      await this.openKeepingScope(() => this.openEpubAtCfi(file.path, relation.targetCfi));
      return;
    }
    await this.openKeepingScope(
      () => openAnnotationTarget(
        this.app,
        {
          file,
          offset: relation.targetOffset ?? 0,
          pageNumber: relation.targetPage ?? null,
          mode: relation.targetMode,
          cfiRange: relation.targetCfi
        },
        (targetFile, cfi) => this.openEpubAtCfi(targetFile.path, cfi),
        { newTab: true }
      )
    );
  }
  /** 卡片动作「解除关系」：两侧一起断，只删一侧会在对方卡片上留下孤儿行 */
  async removeRelationFor(sourcePath, annotationId, relation) {
    const file = this.app.vault.getAbstractFileByPath(sourcePath);
    if (!(file instanceof import_obsidian23.TFile)) {
      return;
    }
    try {
      await this.store.removeRelation(file, annotationId, relation.targetPath, relation.targetId);
      const target = this.app.vault.getAbstractFileByPath(relation.targetPath);
      if (target instanceof import_obsidian23.TFile) {
        await this.store.removeRelation(target, relation.targetId, sourcePath, annotationId);
      }
      new import_obsidian23.Notice("\u5DF2\u89E3\u9664\u5173\u7CFB");
      const inPlace = await this.refreshRelationCardsInPlace([annotationId, relation.targetId]);
      await this.refreshAnnotations({ lightweight: inPlace });
    } catch (error) {
      console.warn("yh-inklight: \u89E3\u9664\u5173\u7CFB\u5931\u8D25", error);
      new import_obsidian23.Notice("\u89E3\u9664\u5173\u7CFB\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5199\u5165\u6743\u9650\u6216\u540C\u6B65\u72B6\u6001");
    }
  }
  /** 孤儿块检查：删批注后导出块会留下，这里只报告不删除，避免误删用户写在块内的内容 */
  async checkOrphanBlocks() {
    const report = await this.store.findOrphanBlocks();
    if (report.length === 0) {
      new import_obsidian23.Notice("\u5BFC\u51FA\u7B14\u8BB0\u91CC\u6CA1\u6709\u5B64\u513F\u5757");
      return;
    }
    const total = report.reduce((sum, item) => sum + item.blockIds.length, 0);
    console.log("yh-inklight: \u5B64\u513F\u5757\u62A5\u544A", report);
    new import_obsidian23.Notice(`\u53D1\u73B0 ${total} \u4E2A\u5B64\u513F\u5757\uFF08\u6279\u6CE8\u5DF2\u5220\u9664\uFF0C\u5BFC\u51FA\u5757\u4ECD\u5728\uFF09\uFF0C\u660E\u7EC6\u89C1\u5F00\u53D1\u8005\u63A7\u5236\u53F0`);
  }
  /**
   * 统一回链跳转：解析 `obsidian://inklight` 参数后复用 openAnnotationTarget，
   * 保证「导出笔记里点回链」与「侧栏点卡片」走同一条定位逻辑，不会两套行为漂移。
   * md 的 startOffset 是裸字符下标，原文上方改过字就会偏，先用携带的原文片段就近校正。
   */
  async openSourceLink(params) {
    const target = parseSourceLinkParams(params);
    if (!target) {
      new import_obsidian23.Notice("\u56DE\u94FE\u53C2\u6570\u7F3A\u5931\uFF0C\u65E0\u6CD5\u5B9A\u4F4D\u539F\u6587");
      return;
    }
    const file = this.app.vault.getAbstractFileByPath(target.file);
    if (!(file instanceof import_obsidian23.TFile)) {
      new import_obsidian23.Notice(`\u627E\u4E0D\u5230\u6E90\u6587\u4EF6\uFF1A${target.file}`);
      return;
    }
    if (target.mode === "epub" && target.cfi) {
      await this.openKeepingScope(() => this.openEpubAtCfi(file.path, target.cfi));
      return;
    }
    let offset = target.offset ?? 0;
    if (target.mode === "md") {
      offset = refineOffset(await this.app.vault.cachedRead(file), offset, target.quote);
    }
    await this.openKeepingScope(
      () => openAnnotationTarget(
        this.app,
        {
          file,
          offset,
          pageNumber: target.page,
          mode: target.mode,
          cfiRange: target.cfi ?? void 0
        },
        (targetFile, cfi) => this.openEpubAtCfi(targetFile.path, cfi),
        { newTab: true }
      )
    );
  }
  async openEpubAtCfi(filePath, cfi) {
    const file = this.app.vault.getAbstractFileByPath(filePath);
    if (!(file instanceof import_obsidian23.TFile) || file.extension.toLowerCase() !== "epub") {
      new import_obsidian23.Notice("\u65E0\u6CD5\u627E\u5230\u5BF9\u5E94\u7684\u7535\u5B50\u4E66\u6587\u4EF6");
      return;
    }
    const existing = findOpenEpubLeaf(this.app, file);
    if (existing) {
      await this.app.workspace.revealLeaf(existing);
    } else {
      const leaf = this.app.workspace.getLeaf("tab");
      await leaf.openFile(file, { active: true });
      await this.app.workspace.revealLeaf(leaf);
    }
    this.navigateEpubToCfi(file, cfi);
  }
  /**
   * 在**已打开**的 EPUB 视图里导航到指定 CFI（openEpubAtCfi 打开/复用之后才调它）。
   *
   * 它不会打开任何文件：找不到该书的 leaf 时只会重试到超时。
   * 因此**视图层一律调用 openEpubAtCfi**——历史上侧栏与标签总览误传了本方法，
   * 书没打开时点击跳转就是「完全没反应、也不报错」。故此处保持 private，
   * 让「视图直接调它」在编译期就失败。
   */
  navigateEpubToCfi(file, cfi) {
    const matchesFile = (leaf) => {
      const viewFile = leaf.view?.file?.path;
      if (viewFile === file.path) {
        return true;
      }
      const state = leaf.getViewState().state;
      return state?.file === file.path;
    };
    let attempts = 0;
    const tryNavigate = () => {
      const leaves = this.app.workspace.getLeavesOfType(EPUB_READER_VIEW_TYPE2).filter(matchesFile);
      const activeLeaf = this.app.workspace.activeLeaf;
      const epubLeaf = leaves.find((leaf) => leaf === activeLeaf) ?? leaves[0];
      const epubView = epubLeaf?.view;
      if (typeof epubView?.navigateToCfi === "function") {
        epubView.navigateToCfi(cfi);
        return;
      }
      if (++attempts < 40) {
        window.setTimeout(tryNavigate, 200);
      } else {
        new import_obsidian23.Notice("\u6CA1\u80FD\u5B9A\u4F4D\u5230\u8FD9\u6761\u6279\u6CE8\uFF1A\u9605\u8BFB\u89C6\u56FE\u5C1A\u672A\u5C31\u7EEA\uFF0C\u8BF7\u518D\u70B9\u4E00\u6B21\u8DF3\u8F6C");
      }
    };
    window.setTimeout(tryNavigate, 200);
  }
  async handleAnnotationClick(event) {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    const mark = target.closest(".yh-highlight, .yh-reading-highlight");
    if (!mark) {
      return;
    }
    const annotationId = mark.dataset.yhId;
    const file = this.app.workspace.getActiveFile();
    if (!annotationId || !(file instanceof import_obsidian23.TFile)) {
      return;
    }
    const doc = this.store.getCachedDocument(file.path) ?? await this.store.getDocument(file);
    const primary = doc.comments.find((comment) => comment.id === annotationId) ?? doc.highlights.find((highlight) => highlight.id === annotationId);
    if (!primary) {
      unwrapStaleHighlight(mark);
      return;
    }
    const sameAnchorComments = doc.comments.filter((comment) => {
      return comment.id !== primary.id && !comment.orphaned && comment.anchor.startOffset === primary.anchor.startOffset && comment.anchor.endOffset === primary.anchor.endOffset;
    });
    event.preventDefault();
    event.stopPropagation();
    this.showMarkdownAnnotationCard(file, doc, primary, sameAnchorComments, mark.getBoundingClientRect());
  }
  /**
   * 点击 Markdown 高亮弹出的详情卡片：卡片数据取 buildCards（与侧栏同源），
   * 内容与动作行由 views/cardBody 统一产出，本方法只给回调。
   */
  showMarkdownAnnotationCard(file, document2, annotation, extras, rect) {
    this.popoverCard?.dismiss();
    const comment = "content" in annotation ? annotation : null;
    const highlight = comment ? null : annotation;
    const cards = buildCards(document2);
    const cardData = cards.find((item) => item.id === annotation.id) ?? cards.find(
      (item) => item.startOffset === annotation.anchor.startOffset && item.text === annotation.anchor.selectedText
    );
    if (!cardData) {
      return;
    }
    const card = new AnnotationCard(cardData, {
      fileName: file.name,
      app: this.app,
      component: this,
      onEdit: comment ? () => void this.editMarkdownComment(file, comment) : void 0,
      onAddNote: highlight ? () => void this.addNoteToMarkdownHighlight(file, highlight) : void 0,
      onDelete: () => void this.deleteMarkdownAnnotation(file, annotation.id),
      onTagsChange: (next) => this.saveMarkdownAnnotationTags(file, annotation.id, next),
      tagSuggestions: () => this.getTagSuggestions(),
      onRequestAiTag: (force) => this.suggestTagsForCard(cardData, force),
      onOpenExport: () => void this.openDerivedNote(cardData.sourcePath),
      // 与侧栏同一门槛：只要自己写了内容（不限类型），否则不渲染按钮（浮层不给空卡开口子）
      ...canExtractAtomCard(cardData) ? { onAtomCard: () => void this.createAtomCardFor(cardData) } : {},
      onJumpRelation: (relation) => void this.jumpToRelationTarget(relation),
      onRemoveRelation: (relation) => void this.removeRelationFor(cardData.sourcePath, cardData.id, relation),
      related: this.createRelatedHost(cardData, this.popoverRelatedState()),
      extraActions: extras.length > 0 ? [{ label: `\u540C\u6BB5\u53E6\u6709 ${extras.length} \u6761\u6279\u6CE8`, onClick: () => void this.activateSidebar() }] : void 0,
      onDismiss: () => {
        if (this.popoverCard === card) {
          this.popoverCard = null;
        }
      }
    });
    card.show({ avoid: toPopoverRect(rect), isMobile: import_obsidian23.Platform.isMobile });
    this.popoverCard = card;
  }
  /** 「编辑」：复用便签弹窗改内容/类型/标签，保存后才落盘 */
  async editMarkdownComment(file, comment) {
    try {
      const value = await new CommentModal(
        this.app,
        comment.title ?? "",
        comment.content,
        normalizeTags(comment.tags ?? []),
        this.getTagSuggestions()
      ).openAndRead();
      if (value === null) {
        return;
      }
      await this.store.updateCommentContent(file, comment.id, value.content, value.title);
      if (!sameTagList(value.tags, comment.tags ?? [])) {
        await this.store.setTags([{ filePath: file.path, annotationId: comment.id }], value.tags);
      }
      await this.afterMarkdownAnnotationChange(file);
    } catch (error) {
      console.error("yh-inklight: markdown annotation edit failed", error);
      new import_obsidian23.Notice("\u6279\u6CE8\u4FDD\u5B58\u5931\u8D25");
    }
  }
  /** 「添加笔记」：给已有纯划线补一条同锚点的便签，锚点直接复用划线本身 */
  async addNoteToMarkdownHighlight(file, highlight) {
    try {
      const value = await new CommentModal(this.app, "", "", [], this.getTagSuggestions()).openAndRead();
      if (value === null) {
        return;
      }
      const now = (/* @__PURE__ */ new Date()).toISOString();
      await this.store.addComment(file, {
        id: crypto.randomUUID(),
        highlightId: highlight.id,
        anchor: highlight.anchor,
        title: value.title,
        content: value.content,
        color: highlight.color,
        position: { offsetX: 20, offsetY: 0 },
        collapsed: false,
        author: this.settings.defaultAuthor,
        createdAt: now,
        updatedAt: now,
        replies: [],
        resolved: false,
        ...value.tags.length > 0 ? { tags: [...value.tags] } : {}
      });
      await this.afterMarkdownAnnotationChange(file);
    } catch (error) {
      console.error("yh-inklight: markdown note creation failed", error);
      new import_obsidian23.Notice("\u7B14\u8BB0\u4FDD\u5B58\u5931\u8D25");
    }
  }
  async deleteMarkdownAnnotation(file, annotationId) {
    try {
      await this.store.removeAnnotation(file, annotationId);
      await this.afterMarkdownAnnotationChange(file);
    } catch (error) {
      console.error("yh-inklight: markdown annotation deletion failed", error);
      new import_obsidian23.Notice("\u6807\u6CE8\u5220\u9664\u5931\u8D25");
    }
  }
  async saveMarkdownAnnotationTags(file, annotationId, tags) {
    try {
      await this.store.setTags([{ filePath: file.path, annotationId }], tags);
      await this.refreshAnnotations();
    } catch (error) {
      console.error("yh-inklight: markdown annotation tags update failed", error);
      new import_obsidian23.Notice("\u6807\u7B7E\u4FDD\u5B58\u5931\u8D25");
      throw error;
    }
  }
  /** md 批注增删改后的统一收尾：编辑模式装饰、阅读模式高亮、侧栏/标签板都要跟着变 */
  async afterMarkdownAnnotationChange(file) {
    this.forceEditorDecorationsRefresh(file.path);
    await this.refreshActiveReadingViewHighlights(file.path);
    await this.refreshAnnotations();
  }
  async renderReadingHighlights(element, context) {
    if (!context.sourcePath) {
      return;
    }
    await sleep2(100);
    const file = this.app.vault.getAbstractFileByPath(context.sourcePath);
    if (!(file instanceof import_obsidian23.TFile)) {
      return;
    }
    await this.store.getDocument(file);
    const root = element.closest(".markdown-embed") ?? element.closest(".markdown-preview-view") ?? element;
    installReadingViewHighlights({
      root,
      context,
      installKey: context.sourcePath,
      getMarks: () => {
        const doc = this.store.getCachedDocument(file.path);
        if (!doc) {
          return [];
        }
        return [...doc.highlights, ...doc.comments].filter((item) => !item.orphaned);
      }
    });
  }
};
function locateRenderedSelectionInSource(source, selectedText, occurrenceIndex, preferRendered, renderContext) {
  const bestExact = pickBestCandidate(
    collectExactCandidates(source, selectedText),
    source,
    renderContext,
    occurrenceIndex,
    0.4
  );
  if (bestExact) {
    return bestExact;
  }
  const bestFolded = pickBestCandidate(
    collectFoldedCandidates(source, selectedText),
    source,
    renderContext,
    occurrenceIndex,
    0.4
  );
  if (bestFolded) {
    return bestFolded;
  }
  const bestStripped = pickBestCandidate(
    collectStrippedCandidates(source, selectedText),
    source,
    renderContext,
    occurrenceIndex,
    0.4
  );
  if (bestStripped) {
    return bestStripped;
  }
  if (preferRendered) {
    const rendered = locateSelectionIgnoringQuoteMarkers(source, selectedText, occurrenceIndex);
    if (rendered) {
      return rendered;
    }
  }
  return locateSelectionIgnoringQuoteMarkers(source, selectedText, occurrenceIndex);
}
function collectExactCandidates(source, selectedText) {
  const candidates = [];
  if (!selectedText) {
    return candidates;
  }
  let cursor = source.indexOf(selectedText);
  while (cursor >= 0) {
    candidates.push({ startOffset: cursor, endOffset: cursor + selectedText.length });
    cursor = source.indexOf(selectedText, cursor + 1);
  }
  return candidates;
}
function collectFoldedCandidates(source, selectedText) {
  const candidates = [];
  const foldedSource = foldWhitespaceWithMap(source);
  const foldedSelected = foldWhitespaceWithMap(selectedText);
  if (!foldedSelected.text) {
    return candidates;
  }
  let cursor = foldedSource.text.indexOf(foldedSelected.text);
  while (cursor >= 0) {
    const endIndex = cursor + foldedSelected.text.length - 1;
    const start = foldedSource.map[cursor];
    const end = foldedSource.map[endIndex] + 1;
    if (start !== void 0 && end !== void 0 && start < end) {
      candidates.push({ startOffset: start, endOffset: end });
    }
    cursor = foldedSource.text.indexOf(foldedSelected.text, cursor + 1);
  }
  return candidates;
}
function collectStrippedCandidates(source, selectedText) {
  const candidates = [];
  const strippedSource = stripWithMap(source);
  const strippedSelected = stripWithMap(selectedText);
  if (!strippedSelected.text) {
    return candidates;
  }
  let cursor = strippedSource.text.indexOf(strippedSelected.text);
  while (cursor >= 0) {
    const endIndex = cursor + strippedSelected.text.length - 1;
    const start = strippedSource.map[cursor];
    const end = strippedSource.map[endIndex] + 1;
    if (start !== void 0 && end !== void 0 && start < end) {
      candidates.push({ startOffset: start, endOffset: end });
    }
    cursor = strippedSource.text.indexOf(strippedSelected.text, cursor + 1);
  }
  return candidates;
}
function pickBestCandidate(candidates, source, renderContext, occurrenceIndex, threshold) {
  if (!candidates.length) {
    return null;
  }
  if (candidates.length === 1) {
    return candidates[0];
  }
  if (!renderContext) {
    return candidates[Math.min(Math.max(occurrenceIndex, 0), candidates.length - 1)];
  }
  let best = null;
  let bestScore = -1;
  for (const candidate of candidates) {
    const score = candidateContextScore(source, candidate, renderContext);
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  if (!best || bestScore < threshold) {
    return null;
  }
  return best;
}
function candidateContextScore(source, candidate, context) {
  const before = source.slice(Math.max(0, candidate.startOffset - context.prefix.length), candidate.startOffset);
  const after = source.slice(candidate.endOffset, candidate.endOffset + context.suffix.length);
  return strippedScore(context.prefix, before, "suffix") * 0.5 + strippedScore(context.suffix, after, "prefix") * 0.5;
}
function renderedSelectionContext(selection) {
  if (!selection.rangeCount) {
    return null;
  }
  const range = selection.getRangeAt(0);
  const root = selectionRoot(range);
  if (!root) {
    return null;
  }
  const before = document.createRange();
  before.selectNodeContents(root);
  before.setEnd(range.startContainer, range.startOffset);
  const prefix = before.toString().replace(/\r\n/g, "\n").slice(-30);
  before.detach();
  const after = document.createRange();
  after.selectNodeContents(root);
  after.setStart(range.endContainer, range.endOffset);
  const suffix = after.toString().replace(/\r\n/g, "\n").slice(0, 30);
  after.detach();
  return { prefix, suffix };
}
function createAnchorForSnapshot(source, snapshot) {
  const anchor = createTextAnchor(source, snapshot.startOffset, snapshot.endOffset);
  const selectedText = snapshot.selectedText.replace(/\r\n/g, "\n").trim();
  const sourceText = anchor.selectedText.replace(/\r\n/g, "\n").trim();
  if (!selectedText || selectedText === sourceText) {
    return anchor;
  }
  return {
    ...anchor,
    selectedText
  };
}
function sleep2(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
function findPreviewRoot(view) {
  const previewMode = view.previewMode;
  return view.containerEl.querySelector(".markdown-preview-view") ?? view.containerEl.querySelector(".markdown-preview-section") ?? view.containerEl.querySelector(".mod-preview") ?? previewMode?.containerEl?.querySelector(".markdown-preview-section") ?? previewMode?.containerEl ?? null;
}
function unwrapStaleHighlight(mark) {
  const parent = mark.parentNode;
  if (!parent) {
    mark.remove();
    return;
  }
  while (mark.firstChild) {
    parent.insertBefore(mark.firstChild, mark);
  }
  parent.removeChild(mark);
  parent.normalize();
}
function locateSelectionIgnoringQuoteMarkers(source, selectedText, occurrenceIndex = 0) {
  const normalizedSelection = selectedText.replace(/\r\n/g, "\n");
  const sourceToRendered = [];
  let rendered = "";
  let lineStart = true;
  let quotePrefix = false;
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    if (lineStart && char === ">") {
      quotePrefix = true;
      lineStart = false;
      index += 1;
      continue;
    }
    if (quotePrefix && char === " ") {
      quotePrefix = false;
      index += 1;
      continue;
    }
    if (!quotePrefix && char === "[" && source.slice(index).match(/^\[![\w-]+\]/)) {
      while (index < source.length && source[index] !== "\n") {
        index += 1;
      }
      quotePrefix = false;
      continue;
    }
    quotePrefix = false;
    rendered += char;
    sourceToRendered.push(index);
    lineStart = char === "\n";
    index += 1;
  }
  const renderedStart = nthIndexOf(rendered, normalizedSelection, occurrenceIndex);
  if (renderedStart < 0) {
    return null;
  }
  const renderedEnd = renderedStart + normalizedSelection.length - 1;
  return {
    startOffset: sourceToRendered[renderedStart],
    endOffset: sourceToRendered[renderedEnd] + 1
  };
}
function renderedOccurrenceBeforeSelection(selection, selectedText) {
  if (!selection.rangeCount || !selectedText) {
    return 0;
  }
  const range = selection.getRangeAt(0);
  const root = selectionRoot(range);
  if (!root) {
    return 0;
  }
  const before = document.createRange();
  before.selectNodeContents(root);
  before.setEnd(range.startContainer, range.startOffset);
  const beforeText = before.toString().replace(/\r\n/g, "\n");
  before.detach();
  return countOccurrences(beforeText, selectedText);
}
function selectionRoot(range) {
  const container = range.commonAncestorContainer instanceof HTMLElement ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement;
  return container?.closest(".markdown-preview-view") ?? container?.closest(".markdown-preview-section") ?? container?.closest(".mod-preview") ?? null;
}
function isSelectionInsideCallout(selection) {
  if (!selection.rangeCount) {
    return false;
  }
  const range = selection.getRangeAt(0);
  const container = range.commonAncestorContainer instanceof HTMLElement ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement;
  return Boolean(container?.closest(".callout, .callout-content"));
}
function countOccurrences(source, target) {
  if (!target) {
    return 0;
  }
  let count = 0;
  let cursor = source.indexOf(target);
  while (cursor >= 0) {
    count += 1;
    cursor = source.indexOf(target, cursor + target.length);
  }
  return count;
}
function nthIndexOf(source, target, occurrenceIndex) {
  if (!target) {
    return -1;
  }
  let cursor = source.indexOf(target);
  let seen = 0;
  while (cursor >= 0) {
    if (seen >= occurrenceIndex) {
      return cursor;
    }
    seen += 1;
    cursor = source.indexOf(target, cursor + target.length);
  }
  return -1;
}
function sameTagList(a3, b3) {
  const left = normalizeTags(a3);
  const right = normalizeTags(b3);
  return left.length === right.length && left.every((tag, index) => tag === right[index]);
}
var CommentModal = class extends import_obsidian23.Modal {
  constructor(app, initialTitle, initialContent, initialTags = [], tagSuggestions = []) {
    super(app);
    this.initialTitle = initialTitle;
    this.initialContent = initialContent;
    this.tagSuggestions = tagSuggestions;
    this.value = null;
    this.tags = initialTags;
  }
  openAndRead() {
    this.open();
    return new Promise((resolve) => {
      this.resolve = resolve;
    });
  }
  onOpen() {
    this.contentEl.empty();
    this.contentEl.createEl("h2", { text: "\u4FBF\u7B7E" });
    const titleRow = this.contentEl.createDiv({ cls: "yh-modal-row" });
    titleRow.createEl("label", { cls: "yh-modal-label", text: "\u7C7B\u578B" });
    const title = titleRow.createEl("select", { cls: "yh-modal-select" });
    for (const option of NOTE_TITLE_OPTIONS) {
      title.createEl("option", { text: option.label, attr: { value: option.value } });
    }
    title.value = normalizedNoteTitle(this.initialTitle);
    const contentRow = this.contentEl.createDiv({ cls: "yh-modal-row" });
    contentRow.createEl("label", { cls: "yh-modal-label", text: "\u7B14\u8BB0" });
    const input = contentRow.createEl("textarea", {
      cls: "yh-modal-textarea",
      attr: { rows: "8", placeholder: "\u5199\u4E0B\u4F60\u7684\u60F3\u6CD5..." }
    });
    input.value = this.initialContent;
    const tagRow = this.contentEl.createDiv({ cls: "yh-modal-row yh-modal-tags" });
    tagRow.createEl("label", { cls: "yh-modal-label", text: "\u6807\u7B7E" });
    const tagField = tagRow.createDiv({ cls: "yh-modal-tag-field" });
    renderTagInput(tagField, {
      tags: this.tags,
      suggestions: this.tagSuggestions,
      placeholder: "\u8F93\u5165\u6807\u7B7E\uFF0C\u56DE\u8F66\u786E\u8BA4",
      onChange: (tags) => {
        this.tags = tags;
      }
    });
    const actions = this.contentEl.createDiv({ cls: "yh-modal-actions" });
    const cancel = actions.createEl("button", { text: "\u53D6\u6D88", cls: "yh-modal-cancel", attr: { type: "button" } });
    const save = actions.createEl("button", { text: "\u4FDD\u5B58", cls: "yh-modal-save", attr: { type: "button" } });
    const cancelValue = () => {
      this.value = null;
      this.close();
    };
    const saveValue = () => {
      this.value = {
        title: title.value.trim(),
        content: input.value.trim(),
        tags: [...this.tags]
      };
      this.close();
    };
    cancel.addEventListener("click", cancelValue);
    save.addEventListener("click", saveValue);
    input.addEventListener("keydown", (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        saveValue();
      }
      if (event.key === "Escape") {
        event.preventDefault();
        cancelValue();
      }
    });
  }
  onClose() {
    this.resolve?.(this.value);
  }
};
function normalizedNoteTitle(value) {
  return NOTE_TITLE_OPTIONS.some((option) => option.value === value) ? value : NOTE_TITLE_OPTIONS[0].value;
}
