Inline Annotation 0.8.6 keeps syntax v2 and focuses on how annotations look in
running text and how quickly a new user reaches a first rendered example.

- Readings stay centered over their own characters. Nested annotations keep
  each reading with its base at every depth. With the canonical stylesheet,
  adjacent readings no longer touch and annotated lines grow less, so a
  paragraph keeps the rhythm of the surrounding text.
- Dots below a base use real emphasis marks when nothing else claims the marks
  above it. Logseq keeps its dotted underline. Inline-style output keeps
  emphasis marks off ruby text, as the stylesheet already did.
- Obsidian adds **Show syntax examples** to the command palette and plugin
  settings. It previews the shared showcase and offers each example's Markdown
  to copy. In Live Preview, a `*`, `_`, or `~~` inside an annotation no longer
  italicizes, bolds, or strikes through the rest of the line, and formatting
  written after the annotation keeps its style. CI runs Obsidian's official
  ESLint and Stylelint rules on the plugin. The minimum Obsidian version is
  now 1.5.1.
- Logseq renders `{{renderer :ruby, ...}}` macros through the shared core, so
  a macro and the Markdown it stands for produce the same HTML. A macro whose
  extra comma would drop part of the annotation is left as written. Rendered
  double and per-character readings convert back to Markdown and macros. Its
  guide covers the macro path for several annotations in one block.
- VS Code loads the canonical stylesheet in Markdown preview and ships with an
  icon.
- The shared showcase adds Hangul, Vietnamese Chữ Nôm, and nested examples and
  is synchronized to the Obsidian and Logseq demo pages.

The release includes both npm tarballs, the Logseq ZIP, the Obsidian plugin
assets, the VS Code VSIX, and SHA-256 checksums.
