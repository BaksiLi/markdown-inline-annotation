Inline Annotation 0.8.6 keeps syntax v2 and focuses on how annotations look in
running text and how quickly a new user reaches a first rendered example.

- Readings stay centered over their own characters. Nested annotations keep
  each reading with its base, and adjacent readings no longer touch. Annotated
  lines grow less, so a paragraph keeps the rhythm of the surrounding text.
- Dots below a base use real emphasis marks when nothing else claims the
  marks above it.
- Obsidian adds **Show syntax examples** to the command palette and plugin
  settings. It previews the shared showcase and offers each example's Markdown
  to copy. Live Preview no longer lets a revealed `^_(` start a stray emphasis
  span. The plugin passes Obsidian's official ESLint and Stylelint rules.
- Logseq renders `{{renderer :ruby, ...}}` macros through the shared core, so
  macros and Markdown produce the same HTML. Its guide covers the macro path
  for several annotations in one block.
- VS Code loads the canonical stylesheet in Markdown preview and ships with an
  icon.
- The shared showcase adds Hangul, Vietnamese Chữ Nôm, and nested examples
  and is synchronized to every demo page.

The release includes both npm tarballs, the Logseq ZIP, the Obsidian plugin
assets, the VS Code VSIX, and SHA-256 checksums.
