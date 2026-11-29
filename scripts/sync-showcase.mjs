import { readFileSync, writeFileSync } from "node:fs";
import { readJson, root } from "./lib.mjs";

// docs/examples/showcase.json is the canonical demo. Each host demo page keeps
// the generated block between its markers, shown as source beside the result.
const sections = readJson("docs/examples/showcase.json");
const check = process.argv.includes("--check");

const isOneLine = (value) => typeof value === "string" && value.trim() !== "" && !/[\r\n]/.test(value);
if (!Array.isArray(sections) || !sections.length || sections.some((section) =>
  !isOneLine(section.title) ||
  (section.syntax !== undefined && !isOneLine(section.syntax)) ||
  !Array.isArray(section.examples) || !section.examples.length ||
  section.examples.some((source) => !isOneLine(source) || source.includes("`")))) {
  throw new Error("Each showcase section needs a title and one-line examples without backticks");
}

const heading = ({ title, syntax }) => (syntax ? `${title} \`${syntax}\`` : title);
const sourceBesideResult = (source) => `\`${source}\` ${source}`;

// Paragraph-based hosts get one heading per section and one paragraph per example.
const paragraphs = sections
  .map((section) => [`### ${heading(section)}`, ...section.examples.map(sourceBesideResult)].join("\n\n"))
  .join("\n\n");

// Logseq nests the examples as child blocks under each section heading block.
const outline = sections
  .flatMap((section) => [
    `  - ### ${heading(section)}`,
    ...section.examples.map((source) => `    - ${sourceBesideResult(source)}`),
  ])
  .join("\n");

for (const { file, indent, body } of [
  { file: "plugins/obsidian/examples/obsidian-showcase.md", indent: "", body: paragraphs },
  { file: "plugins/logseq/examples/logseq-smoke.md", indent: "  ", body: outline },
]) {
  const path = `${root}/${file}`;
  const source = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
  const begin = `${indent}<!-- BEGIN SHARED SHOWCASE -->\n`;
  const end = `${indent}<!-- END SHARED SHOWCASE -->`;
  const startAt = source.indexOf(begin);
  const endAt = source.indexOf(end, startAt + begin.length);
  if (startAt === -1 || endAt === -1) throw new Error(`Missing showcase markers in ${file}`);

  const expected = source.slice(0, startAt + begin.length) + body + "\n" + source.slice(endAt);
  if (expected === source) continue;
  if (check) throw new Error(`${file} is out of date. Run npm run examples:sync.`);
  writeFileSync(path, expected);
}
