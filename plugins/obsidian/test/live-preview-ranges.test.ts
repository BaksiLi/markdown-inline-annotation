import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { findInlineAnnotationModels } from "markdown-it-inline-annotation/core";
import showcase from "../../../docs/examples/showcase.json";
import { createObsidianWindow } from "./obsidian-dom";
import {
  collectFallbackHostMarkdownRanges,
  mergeSourceRanges,
} from "../src/live-preview-host-syntax";
import {
  collectSyntaxTreeFormattingDelimiters,
  collectLivePreviewHostRanges,
  collectSyntaxTreeHostMarkdownRanges,
} from "../src/live-preview-host-ranges";
import { limitFormattingResets, planInlineAnnotationLivePreviewDecorations } from "../src/live-preview-decoration-plan";
import { planInlineAnnotationLivePreviewLine } from "../src/live-preview-line";
import { findInlineAnnotationLivePreviewRanges } from "../src/live-preview-ranges";
import { renderAnnotation } from "../src/render-dom";

const sharedExamples = showcase.flatMap((section) => section.examples);

function renderRangeHtml(range: ReturnType<typeof findInlineAnnotationLivePreviewRanges>[number]): string {
  const window = createObsidianWindow();
  const root = window.document.createElement("div");
  root.append(renderAnnotation(range.model, window.document));
  return root.innerHTML;
}

test("collects and renders positioned annotations", () => {
  const ranges = findInlineAnnotationLivePreviewRanges("a [漢字]^^(かんじ) b [base]^_(.-)");

  assert.equal(ranges.length, 2);
  assert.equal(ranges[0].from, 2);
  assert.equal(ranges[0].source, "[漢字]^^(かんじ)");
  assert.equal(ranges[0].model.base.raw, "漢字");
  assert.equal(ranges[0].model.slots[0].position, "over");
  assert.equal(ranges[0].resetMarkdownFormattingAfter, false);
  assert.ok(renderRangeHtml(ranges[0]).includes("<rt>かんじ</rt>"));
  assert.equal(ranges[1].source, "[base]^_(.-)");
  assert.equal(ranges[1].resetMarkdownFormattingAfter, true);
  assert.ok(renderRangeHtml(ranges[1]).includes("ia-underline"));
});

test("uses balanced parentheses and reveals the source when editing the gloss", () => {
  const source = "prefix [artefact]^^((semi-)formal artefact) suffix";
  const ranges = findInlineAnnotationLivePreviewRanges(source);
  assert.equal(ranges.length, 1);
  assert.equal(ranges[0].source, "[artefact]^^((semi-)formal artefact)");
  assert.equal(ranges[0].to, source.indexOf(" suffix"));
  assert.equal(ranges[0].model.slots[0].raw, "(semi-)formal artefact");
  assert.ok(renderRangeHtml(ranges[0]).includes("<rt>(semi-)formal artefact</rt>"));

  const cursor = source.indexOf("formal artefact");
  assert.equal(findInlineAnnotationLivePreviewRanges(source, [{ from: cursor, to: cursor }]).length, 0);
});

test("reveals source when the cursor is inside the base", () => {
  const source = "a [漢字]^^(かんじ) b";
  const cursorInside = source.indexOf("漢");
  const ranges = findInlineAnnotationLivePreviewRanges(source, [{ from: cursorInside, to: cursorInside }]);

  assert.equal(ranges.length, 0);
});

test("preserves source character references beside a potential annotation", () => {
  const text = "&#91;字&#93;^^(literal) &amp;^^(literal) and [term]^^(&amp;).";
  const ranges = findInlineAnnotationLivePreviewRanges(text);
  assert.deepEqual(ranges.map((range) => range.source), ["[term]^^(&amp;)"]);
  assert.match(renderRangeHtml(ranges[0]), /<rt>&amp;amp;<\/rt>/);
});

test("preserves overflow after two slots", () => {
  const ranges = findInlineAnnotationLivePreviewRanges("[a]^^(x|y|z)");

  assert.equal(ranges.length, 1);
  assert.deepEqual(ranges[0].model.overflow.map((range) => range.raw), ["|z"]);
  assert.ok(renderRangeHtml(ranges[0]).includes("|z"));
});

test("groups word glosses and aligns phonetic readings", () => {
  const ranges = findInlineAnnotationLivePreviewRanges("[真值]^^(Truth Value) [取り返す]^^(と り かえ す)");

  assert.equal(ranges.length, 2);
  assert.equal(renderRangeHtml(ranges[0]).split("<rt>").length - 1, 1);
  assert.ok(renderRangeHtml(ranges[0]).includes("<rt>Truth Value</rt>"));
  assert.equal(renderRangeHtml(ranges[1]).split("<ruby").length - 1, 4);
});

test("uses document coordinates for cursor filtering", () => {
  const ranges = findInlineAnnotationLivePreviewRanges("[漢字]^^(かんじ)", [{ from: 12, to: 12 }], undefined, 10);

  assert.equal(ranges.length, 0);
});

test("resets Markdown emphasis after an under annotation", () => {
  const source = "[對象]^^(Gegenstand)^_(Object)：任何可以單獨被指稱、作為論元的東西";
  const ranges = findInlineAnnotationLivePreviewRanges(source);

  assert.equal(ranges.length, 1);
  assert.equal(ranges[0].resetMarkdownFormattingAfter, true);
  assert.deepEqual(
    planInlineAnnotationLivePreviewDecorations(ranges, source.length).map((plan) => plan.type),
    ["replace", "reset-formatting"]
  );
});

test("resets emphasis after a reading containing asterisks", () => {
  const ranges = findInlineAnnotationLivePreviewRanges("[term]^^(*gloss)");

  assert.equal(ranges.length, 1);
  assert.equal(ranges[0].resetMarkdownFormattingAfter, true);
});

test("resets emphasis from an under annotation shown as source under the caret", () => {
  const text = "A [學校]^^(학 교)^_(school) after";
  const caret = text.indexOf("[");
  const plans = planInlineAnnotationLivePreviewLine({ text, selections: [{ from: 50 + caret, to: 50 + caret }], baseOffset: 50 });

  assert.deepEqual(plans, [
    {
      type: "reset-formatting",
      from: 50 + caret,
      to: 50 + text.length,
      annotation: { from: 50 + caret, to: 50 + text.indexOf(" after") },
    },
  ]);
});

test("limits a formatting reset to formatting opened inside the annotation", () => {
  const text = "[term]^_(gloss) a_b then *italic*";
  const [plan] = planInlineAnnotationLivePreviewLine({ text, selections: [{ from: 0, to: 0 }] });
  assert.equal(plan.type, "reset-formatting");
  if (plan.type !== "reset-formatting") return;

  const em = (from: number) => ({ from, to: from + 1, kinds: ["em"] as const });
  const opener = em(text.indexOf("_("));
  const closer = em(text.indexOf("_b"));
  const italic = text.indexOf("*italic*");
  const laterEmphasis = [em(italic), em(italic + 7)];

  assert.deepEqual(limitFormattingResets(plan, [opener, closer, ...laterEmphasis]), [
    { from: 0, to: closer.to, kind: "em" },
  ]);
  assert.deepEqual(limitFormattingResets(plan, laterEmphasis), []);
  assert.deepEqual(limitFormattingResets(plan, []), []);
});

test("pairs each formatting kind on its own", () => {
  const plan = { type: "reset-formatting" as const, from: 20, to: 60, annotation: { from: 0, to: 20 } };
  const delimiter = (from: number, ...kinds: ("em" | "strong" | "strikethrough")[]) => ({ from, to: from + 2, kinds });
  const insidePair = [delimiter(9, "em"), delimiter(14, "em")];

  assert.deepEqual(limitFormattingResets(plan, insidePair), []);
  assert.deepEqual(limitFormattingResets(plan, [...insidePair, delimiter(17, "em"), delimiter(40, "em")]), [
    { from: 20, to: 42, kind: "em" },
  ]);
  assert.deepEqual(limitFormattingResets(plan, [delimiter(17, "em")]), [{ from: 20, to: 60, kind: "em" }]);
  assert.deepEqual(
    limitFormattingResets(plan, [
      delimiter(5, "strong"),
      delimiter(10, "strikethrough"),
      delimiter(30, "strikethrough"),
      delimiter(50, "strong"),
    ]),
    [
      { from: 20, to: 52, kind: "strong" },
      { from: 20, to: 32, kind: "strikethrough" },
    ]
  );
  assert.deepEqual(limitFormattingResets(plan, [delimiter(12, "em", "strong"), delimiter(45, "em", "strong")]), [
    { from: 20, to: 47, kind: "em" },
    { from: 20, to: 47, kind: "strong" },
  ]);
});

test("collects formatting markers from the host syntax tree", () => {
  const delimiters = collectSyntaxTreeFormattingDelimiters(
    {
      length: 80,
      iterate({ enter }: { enter: (...args: unknown[]) => void }) {
        enter({ name: "formatting formatting-em em", from: 30, to: 31 });
        enter({ name: "formatting formatting-strong strong", from: 12, to: 14 });
        enter({ name: "formatting formatting-embed", from: 40, to: 43 });
        enter({ name: "formatting_formatting-strikethrough_strikethrough", from: 50, to: 52 });
        enter({ name: "formatting-em", from: 2, to: 3 });
      },
    },
    10,
    60
  );

  assert.deepEqual(delimiters, [
    { from: 12, to: 14, kinds: ["strong"] },
    { from: 30, to: 31, kinds: ["em"] },
    { from: 50, to: 52, kinds: ["strikethrough"] },
  ]);
  assert.equal(collectSyntaxTreeFormattingDelimiters({ length: 20, iterate() {} }, 10, 60), undefined);
});

test("leaves a revealed over-only annotation without an emphasis reset", () => {
  const text = "A [漢字]^^(かんじ) after";
  const caret = text.indexOf("[");

  assert.deepEqual(planInlineAnnotationLivePreviewLine({ text, selections: [{ from: caret, to: caret }] }), []);
});

test("lets the host own code, links, embeds, math, and HTML", () => {
  const ranges = findInlineAnnotationLivePreviewRanges(
    [
      "`[code]^^(ann)`",
      "[link [term]^^(ann)](https://example.com)",
      "![[image [term]^^(ann).png]]",
      "$[math]^^(ann)$",
      "<span title=\"[html]^^(ann)\">",
      "[text]^^(ann)",
    ].join(" ")
  );

  assert.equal(ranges.length, 1);
  assert.equal(ranges[0].source, "[text]^^(ann)");
});

test("uses host-provided ranges", () => {
  const ranges = findInlineAnnotationLivePreviewRanges(
    "skip [a]^^(x) keep [b]^^(y)",
    [],
    undefined,
    0,
    [{ from: 0, to: "skip [a]^^(x)".length }]
  );

  assert.equal(ranges.length, 1);
  assert.equal(ranges[0].source, "[b]^^(y)");
});

test("lets annotations own host ranges contained within their source", () => {
  const source = "[base]^^(over)^_(under)";
  const ranges = findInlineAnnotationLivePreviewRanges(
    source,
    [],
    undefined,
    0,
    [{ from: 0, to: 6 }]
  );

  assert.equal(ranges.length, 1);
  assert.equal(ranges[0].source, source);
});

test("combines editor and fallback ranges without duplicate matches", () => {
  const source = "`[code]^^(ann)` [text]^^(ann)";
  const ranges = findInlineAnnotationLivePreviewRanges(source, [], undefined, 0, [{ from: 0, to: 15 }]);

  assert.equal(ranges.length, 1);
  assert.equal(ranges[0].source, "[text]^^(ann)");
});

test("merges overlapping host ranges", () => {
  assert.deepEqual(mergeSourceRanges([{ from: 6, to: 10 }, { from: 0, to: 4 }, { from: 3, to: 7 }]), [
    { from: 0, to: 10 },
  ]);
  assert.deepEqual(collectFallbackHostMarkdownRanges("`[code]^^(ann)` [text]^^(ann)"), [{ from: 0, to: 15 }]);
});

test("retains protected links after a long unfinished bracket run", () => {
  const source = "[".repeat(8192) + "[字]^^(reading) [label\\] text](/dest_(x)) and [ref][key]";
  const ranges = collectFallbackHostMarkdownRanges(source);
  assert.deepEqual(ranges.map(({ from, to }) => source.slice(from, to)), [
    "[label\\] text](/dest_(x))",
    "[ref][key]",
  ]);
  assert.deepEqual(findInlineAnnotationLivePreviewRanges(source).map((range) => range.source), ["[字]^^(reading)"]);
});

test("recognizes a nested annotation as one outer edit range", () => {
  const ranges = findInlineAnnotationLivePreviewRanges("[[護]^^(まも)れ]^_(プロテゴ)");

  assert.equal(ranges.length, 1);
  assert.equal(ranges[0].source, "[[護]^^(まも)れ]^_(プロテゴ)");
});

test("recognizes examples in the Obsidian showcase", () => {
  const showcase = readFileSync("examples/obsidian-showcase.md", "utf8");
  for (const example of sharedExamples) {
    assert.ok(showcase.includes(example), example);
    const expected = findInlineAnnotationModels(example).map((model) => model.source);
    assert.ok(expected.length > 0, example);
    const actual = findInlineAnnotationLivePreviewRanges(example).map((range) => range.source);
    assert.deepEqual(actual, expected, example);
  }
  const ranges = showcase.split(/\r?\n/).flatMap((line) => findInlineAnnotationLivePreviewRanges(line));
  const sources = ranges.map((range) => range.source);

  assert.ok(sources.includes("[對象]^^(Gegenstand)^_(Object)"));
  assert.ok(sources.includes("[取り返す]^^(と り かえ す)"));
  assert.ok(sources.includes("[a]^^(x|y|z)"));
  assert.ok(!sources.includes("[term]^^(**bold gloss**)"));
  assert.ok(!sources.includes("[code]^^(ann)"));
  assert.ok(!sources.includes("[math]^^(ann)"));
  assert.ok(!sources.includes("[term]^^(ann)"));
});

test("builds decoration plans in document coordinates", () => {
  const plans = planInlineAnnotationLivePreviewLine({
    text: "`[code]^^(ann)` [對象]^^(Gegenstand)^_(Object)：tail",
    baseOffset: 100,
  });

  assert.deepEqual(plans.map((plan) => plan.type), ["replace", "reset-formatting"]);
  assert.equal(plans[0].from, 116);
  assert.ok(plans[0].to > plans[0].from);
  assert.equal(plans[1].to, 100 + "`[code]^^(ann)` [對象]^^(Gegenstand)^_(Object)：tail".length);
});

test("can receive parser-provided ranges or use the fallback", () => {
  const fallbackRanges = collectLivePreviewHostRanges({
    view: {} as never,
    text: "`[code]^^(ann)` [text]^^(ann)",
    lineFrom: 0,
    lineTo: 29,
  });

  assert.deepEqual(fallbackRanges, [{ from: 0, to: 15 }]);

  const customRanges = collectLivePreviewHostRanges(
    {
      view: {} as never,
      text: "[skip]^^(x) [keep]^^(y)",
      lineFrom: 10,
      lineTo: 33,
    },
    ({ text }) => [{ from: 0, to: text.indexOf(" ") }]
  );

  assert.deepEqual(customRanges, [{ from: 0, to: 11 }]);
});

test("clips and normalizes ranges from the host syntax tree", () => {
  const ranges = collectSyntaxTreeHostMarkdownRanges(
    {
      iterate({ enter }: { enter: (...args: unknown[]) => void }) {
        enter({ name: "Document", from: 0, to: 80 });
        enter({ name: "Paragraph", from: 0, to: 80 });
        enter({ name: "InlineCode", from: 5, to: 20 });
        enter({ type: { name: "Link" } }, 30, 55);
        enter({ name: "Emphasis", from: 60, to: 70 });
      },
    },
    10,
    60
  );

  assert.deepEqual(ranges, [
    { from: 0, to: 10 },
    { from: 20, to: 45 },
  ]);
});
