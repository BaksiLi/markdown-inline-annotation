import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

assert.equal(pkg.contributes?.["markdown.markdownItPlugins"], true);
assert.ok(!pkg.contributes?.["markdown.previewScripts"], "preview scripts are intentionally out of scope");
assert.deepEqual(pkg.contributes?.["markdown.previewStyles"], ["./dist/inline-annotation.css"]);
assert.equal(
  readFileSync(new URL("../dist/inline-annotation.css", import.meta.url), "utf8"),
  readFileSync(new URL("../../../packages/markdown-it/styles/inline-annotation.css", import.meta.url), "utf8"),
  "dist/inline-annotation.css must match the canonical core stylesheet"
);
assert.equal(pkg.main, "./dist/extension.js");
assert.equal(pkg.dependencies?.["markdown-it-inline-annotation"], `^${JSON.parse(readFileSync(new URL("../../../packages/markdown-it/package.json", import.meta.url), "utf8")).version}`);
assert.ok(!pkg.dependencies?.["markdown-it"], "do not depend on markdown-it directly at runtime");
assert.ok(existsSync(new URL("../dist/extension.js", import.meta.url)), "dist/extension.js must exist");
assert.ok(existsSync(new URL("../README.md", import.meta.url)), "README.md must exist");
assert.ok(existsSync(new URL("../LICENSE", import.meta.url)), "LICENSE must exist");
assert.ok(existsSync(new URL(`../${pkg.icon}`, import.meta.url)), "the Marketplace icon must exist");

console.log("VS Code package manifest checks passed");
