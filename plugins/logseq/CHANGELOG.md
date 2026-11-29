# Changelog

## [0.8.6]

- Render Logseq macros through the shared core renderer so a macro and the
  Markdown it stands for produce the same HTML.
- Leave a macro as written when an extra comma leaves an unknown position,
  instead of dropping the rest of the annotation.
- Convert the new grouped double and per-character ruby HTML back to Markdown
  and macros.
- Use the canonical stylesheet with Logseq spacing, including the new ruby
  layout.
- Document the macro path for several annotations in one block.

## [0.8.5]

- Preserve Logseq's original DOM nodes when displaying inline annotations.
  React can now reconcile the affected block when it is edited or rerendered.
- Convert between Markdown and representable Logseq macros from the block
  menu. Preserve escaped readings, code spans, and unsupported source.
- Pin the official Logseq SDK to `@logseq/libs@0.3.6` to update the embedded
  dependencies tracked in [logseq/logseq#13970](https://github.com/logseq/logseq/issues/13970).
- Include the SDK's third-party notices in the plugin ZIP and compare them with
  the installed SDK during packaging verification.

## 0.8.3

- Replace HTML assignment in live DOM rendering with a restricted DOM builder.
  Literal HTML and entity-looking text around annotations remain text.
- Add shared-corpus DOM equivalence and hostile-input regression coverage,
  preserving nesting, formatting boundaries, and abbreviated-base behavior.
- The Logseq SDK's embedded dependency advisories remain unresolved; changing
  dependency overrides alone would not replace its prebundled runtime.

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres
to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## 0.8.0

- Move development and releases to the Inline Annotation monorepo.
- Preserve syntax v2, package names, and plugin IDs; use the shared 0.8.0 release line.

## [0.7.0]

### Changed

- Support the v2 balanced-parenthesis revision in rendering and macro
  conversion, so `^^((semi-)formal artefact)` keeps the full gloss.
- Escape both parentheses when converting macros or HTML back to markup.
- Unbalanced annotation text stays literal; later valid annotations can still
  render or convert.
- **Source compatibility:** old right-only escaped output needs natural
  balanced parentheses or both sides escaped.
  Escape standalone left parentheses to preserve earlier first-close splits.
- Verify release tags, run the test suite before packaging, and make GitHub
  release uploads retryable.

## [0.6.2]

### Fixed

- Replace the broad `innerHTML` fragmented-markup fallback with transparent-run
  DOM handling. Formatting, highlight, link, and code boundaries are now
  preserved instead of being flattened into annotation text.
- Add the shared segment-boundary fixture corpus while retaining support for
  adjacent plain nodes and attribute-free spans.

## [0.6.1]

### Fixed

- Render chained overline + underline line marks as independent wrappers so each
  side keeps its own style, matching `markdown-it-inline-annotation` 0.3.2.
- Add missing class-mode CSS for `ia-overline`, `ia-overline-wavy`, and
  `ia-overline-double`.

## [0.6.0]

### Changed

- Aligned the independent Logseq parser with Inline Annotation v2:
  - `.-`, `.~`, and `.=` are now symmetric line marks. In the over slot they
    render as overlines; in the under slot they render as underlines.
  - Pipe-saturated input such as `[a]^^(x|y)^_(z)` now leaves the chained
    overflow visible instead of silently consuming it.
- Refreshed the vendored shared HTML fixture corpus from
  `markdown-it-inline-annotation` 0.2.0.
- Refreshed the vendored corpus again to include the 0.3.1 fixture taxonomy and
  schema metadata.

## [0.5.1]

### Fixed

- Aligned parser with the shared host-neutral fixture corpus from
  [`markdown-it-inline-annotation`](https://github.com/BaksiLi/markdown-it-inline-annotation) 0.1.1:
  - Nested over-ruby inside an under-ruby now correctly sets `ruby-position:over`
    on the inner slot so both annotations render in the right position
    (e.g. `[[護]^^(まも)れ]^_(プロテゴ)`, `[李太白]^^(Lǐ Tài Bái|ㄌㄧˇ ㄊㄞˋ ㄅㄞˊ)`).
  - Expanded test coverage against the shared conformance corpus.

## [0.5.0]

### Changed

- **BREAKING (custom CSS only):** Migrated the emitted HTML class contract from the
  plugin-specific `ls-ruby-*` prefix to the canonical `ia-*` Inline Annotation
  contract, shared with [`markdown-it-inline-annotation`](https://github.com/BaksiLi/markdown-it-inline-annotation)
  and defined in the [Inline Annotation spec](https://github.com/BaksiLi/markdown-it-inline-annotation/blob/main/SPEC.md):
  - `ls-ruby` → `ia-ruby` (`ia-ruby-over` / `ia-ruby-under` / `ia-ruby-double` / `ia-ruby-mixed`)
  - `ls-ruby-bouten*` → `ia-bouten*`
  - `ls-ruby-underline*` → `ia-underline*`
  - Rendering behaviour is unchanged. Only users who wrote **custom theme CSS**
    targeting `.ls-ruby-*` selectors need to update them to `.ia-*`.

### Fixed

- Annotation-content detection for the `→ markup` / `→ macro` conversions no longer
  relied on a single shared substring; bouten- and underline-only spans
  (`ia-bouten` / `ia-underline`) are now reliably detected.

## [0.4.1]

- Previous release (see git history).
