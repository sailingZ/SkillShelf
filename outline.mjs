import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import { toString } from "mdast-util-to-string";

const markdown = unified().use(remarkParse).use(remarkGfm);

export function splitBody(text) {
  const metadata =
    text.match(/^---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/)?.[0] || "";
  return { metadata, body: text.slice(metadata.length) };
}

const clean = (s) => s.replace(/\s+/g, " ").trim();
const key = (s) =>
  clean(s)
    .replace(/[*_~\x60#]/g, "")
    .toLowerCase();
const plain = (node) => clean(toString(node, { includeHtml: false }));
function compact(s, n) {
  const chars = Array.from(s);
  if (chars.length <= n) return s;
  const part = chars.slice(0, n).join("");
  const cut = Math.max(
    ...["，", "；", "。", ", ", "; ", " "].map((x) => part.lastIndexOf(x)),
  );
  return (cut > part.length * 0.6 ? part.slice(0, cut) : part) + "…";
}

// Work on prose blocks, so examples inside fenced code cannot create headings.
function prose(node, parts) {
  if (node.type === "paragraph" || node.type === "tableRow") {
    const text =
      node.type === "tableRow"
        ? node.children.map(plain).join(" · ")
        : plain(node);
    if (text) parts.push(text);
  } else if (node.children)
    for (const child of node.children) prose(child, parts);
}

function extract(parts, title) {
  // Score full sentences across the section. Prefer text related to the heading
  // and early explanatory sentences over unrelated warnings or code snippets.
  const terms =
    title
      .slice(0, 128)
      .toLowerCase()
      .match(/[\u3400-\u9fff]{2,}|[a-z0-9]{3,}/g) || [];
  const keywords = new Set(
    terms.flatMap((t) =>
      /^[a-z0-9]/.test(t)
        ? [t]
        : Array.from({ length: t.length - 1 }, (_, i) => t.slice(i, i + 2)),
    ),
  );
  let best = "",
    high = -Infinity,
    n = 0;
  for (const part of parts) {
    for (const raw of part.split(/(?<=[。！？；])|(?<=[.!?;])\s+/u)) {
      const s = clean(raw.replace(/^[-•]\s+/, ""));
      if (!s || /^https?:\/\/\S+$/.test(s)) continue;
      const lower = s.toLowerCase();
      let overlap = 0;
      for (const word of keywords)
        if (lower.includes(word) && ++overlap === 2) break;
      const score =
        4 / Math.sqrt(++n) +
        overlap * 1.6 +
        (/必须|优先|仅当|禁止|不得|不要|先.{1,20}再|只允许|避免|默认|仅在|前核对|\b(must|always|never|only|avoid)\b/i.test(
          s,
        )
          ? 1.5
          : 0) +
        (s.length >= 15 && s.length <= 66 ? 2 : 0) -
        (/[:：]$/.test(s) || s.length < 8 ? 4 : 0) -
        (/^(?:[a-z]:[\\/]|https?:|\.\/|[{}[<])/i.test(s) || /\w{14,}/.test(s)
          ? 2
          : 0);
      if (score > high) {
        best = s;
        high = score;
      }
    }
  }
  return compact(best, /[\u3400-\u9fff]/u.test(best) ? 60 : 100);
}

export function outline(text, points = []) {
  const nodes = markdown.parse(splitBody(text).body).children;
  const headings = nodes.filter((n) => n.type === "heading");
  const root =
    headings.length > 0 &&
    headings[0].depth === 1 &&
    headings.slice(1).every((n) => n.depth > 1);
  const paragraphs = !headings.length || (root && headings.length === 1);
  const sections = [];
  let current;
  for (const node of nodes) {
    if (node.type === "heading") {
      current = {
        title: plain(node),
        depth: node.depth,
        line: node.position.start.line,
        parts: [],
        root: root && node === headings[0],
      };
      sections.push(current);
    } else if (!current || paragraphs) {
      const blocks = node.type === "list" ? node.children : [node];
      for (const block of blocks) {
        const parts = [];
        prose(block, parts);
        if (parts.length)
          sections.push({
            depth: 1,
            line: block.position.start.line,
            parts,
            paragraph: true,
            title: "",
          });
      }
    } else prose(node, current.parts);
  }
  // Without section headings, group adjacent paragraphs across the entire text.
  let list = sections.filter((s) => !s.root && !s.paragraph);
  if (paragraphs) {
    const blocks = sections.filter((x) => x.paragraph);
    const size = Math.max(1, Math.ceil(blocks.length / 6));
    for (let i = 0; i < blocks.length; i += size) {
      const batch = blocks.slice(i, i + size);
      list.push({ ...batch[0], parts: batch.flatMap((x) => x.parts) });
    }
    if (headings.length && list.length <= 1)
      list = [{ ...sections.find((x) => x.root), parts: list[0]?.parts || [] }];
  } else {
    const intro = sections.filter(
      (x) => (x.paragraph || x.root) && x.parts.length,
    );
    if (intro.length)
      list.unshift({
        ...intro[0],
        depth: list[0].depth,
        title: "引言",
        parts: intro.flatMap((x) => x.parts),
      });
  }
  const pointMap = new Map();
  for (const p of points)
    if (p && typeof p.heading === "string" && typeof p.point === "string") {
      const k = key(p.heading);
      if (!pointMap.has(k)) pointMap.set(k, []);
      pointMap.get(k).push(clean(p.point));
    }
  // A missing match must never shift the synopsis of a duplicated heading.
  const counts = new Map();
  for (const row of list)
    counts.set(key(row.title), (counts.get(key(row.title)) || 0) + 1);
  for (const [k, values] of pointMap)
    if (counts.get(k) !== values.length) pointMap.delete(k);
  const stack = [];
  let main = 0;
  return list
    .map((s) => {
      while (stack.length && stack.at(-1).depth >= s.depth) stack.pop();
      const parent = stack.at(-1);
      const number = parent
        ? parent.number + "." + ++parent.children
        : String(++main);
      const title = s.title || "";
      const point = title && pointMap.get(key(title))?.shift();
      const row = {
        line: s.line,
        title,
        level: stack.length,
        number,
        point: point || extract(s.parts, title),
        ai: !!point,
      };
      stack.push({ depth: s.depth, number, children: 0 });
      return row;
    })
    .filter((row) => row.title || row.point);
}

// Only use source positions from the sanitized Markdown tree. No generated URL or fragment.
export function markPositions() {
  return (tree) => {
    function mark(node) {
      if (node.type !== "element") return;
      if (node.position?.start?.line)
        node.properties["data-reader-line"] = node.position.start.line;
      if (node.tagName === "ul" || node.tagName === "ol")
        node.children.forEach(mark);
    }
    tree.children.forEach(mark);
  };
}
