import { readFileSync, writeFileSync } from "node:fs";
import esbuild from "esbuild";

const prod = process.argv.includes("--prod");
const entitiesLicense = readFileSync(new URL("../LICENSE", import.meta.resolve("entities")), "utf8").trim();
const canonicalStyles = readFileSync(new URL("../../packages/markdown-it/styles/inline-annotation.css", import.meta.url), "utf8");
const hostStyles = readFileSync(new URL("host.css", import.meta.url), "utf8");
writeFileSync(new URL("styles.css", import.meta.url), `${canonicalStyles}\n${hostStyles}`);

await esbuild.build({
  banner: {
    js: `/* Inline Annotation for Obsidian\n\nentities\n${entitiesLicense}\n*/`,
  },
  bundle: true,
  entryPoints: ["src/main.ts"],
  external: ["obsidian", "@codemirror/state", "@codemirror/view", "@codemirror/language"],
  format: "cjs",
  logLevel: "info",
  minify: prod,
  outfile: "main.js",
  sourcemap: prod ? false : "inline",
  target: "es2018",
  treeShaking: true,
});
