import { test } from "node:test";
import assert from "node:assert/strict";
import { outline } from "./outline.mjs";
test("hierarchy, code blocks and original heading locations", () => {
  const text =
    "---\r\nname: demo\r\n---\r\n# Title\r\n## First\r\nText.\r\n~~~\r\n## Ignored\r\n~~~\r\n### Detail\r\nMore.\r\n## Last\r\nFinish.";
  const rows = outline(text, [{ heading: "Detail", point: "要点" }]);
  assert.deepEqual(
    rows.map((r) => [r.title, r.number, r.line]),
    [
      ["First", "1", 2],
      ["Detail", "1.1", 7],
      ["Last", "2", 9],
    ],
  );
  assert.equal(rows[1].point, "要点");
  assert.equal(rows[2].point, "Finish.");
});
test("repeated headings never shift partial AI results", () => {
  const text = "## A\nFirst.\n## A\nSecond.";
  assert.deepEqual(
    outline(text, [{ heading: "A", point: "Ambiguous" }]).map((x) => x.point),
    ["First.", "Second."],
  );
  assert.deepEqual(
    outline(text, [
      { heading: "A", point: "一" },
      { heading: "A", point: "二" },
    ]).map((x) => x.point),
    ["一", "二"],
  );
});
test("unnamed paragraphs, lists and Setext headings", () => {
  assert.deepEqual(
    outline("段落。\n\n- one\n- two").map((x) => x.line),
    [1, 3, 4],
  );
  assert.equal(outline("Section\n---\nText")[0].title, "Section");
  assert.deepEqual(outline(""), []);
});
test("uncut middle and last sections", () => {
  const doc =
    "## A\n" +
    "内容。".repeat(16000) +
    "\n## B\n重要信息。\n## C\n" +
    "更多。".repeat(16000) +
    "\n## D\n必须核实数量。";
  assert.equal(outline(doc)[1].point, "重要信息。");
  assert.equal(outline(doc).at(-1).point, "必须核实数量。");
});
