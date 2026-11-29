# Changelog

## 0.8.6

- Keep nested readings with their bases at every nesting depth and stop
  adjacent readings from touching. Reduce the vertical padding of readings so annotated lines keep the
  paragraph rhythm.
- Draw dots below a base with `text-emphasis` when no marks are drawn above.
- Keep inline emphasis marks off the ruby text of a mixed ruby when
  `inlineStyles` is on.
- Check annotation token metadata with a type guard.

## 0.8.5

- Split the scanner, models, HTML renderer, and DOM renderer. Export the
  shared DOM renderer as `markdown-it-inline-annotation/dom`.
- Avoid repeated scanning on long malformed input and preserve the host's
  code, links, image labels, and other Markdown boundaries.
- Keep a standalone ESM core for the browser playground and SilverBullet.

## 0.8.0

- Move development and releases to the Inline Annotation monorepo.
- Preserve syntax v2, package names, and plugin IDs; use the shared 0.8.0 release line.

## 0.4.0

- Support balanced parentheses in annotation text within Inline Annotation v2,
  including nested pairs, chained slots, and exact source ranges.
- **Source compatibility:** replace the earlier first-unescaped-`)` delimiter
  rule with strict balancing.
  Escape a standalone `(` as `\(` to preserve an earlier split, and escape both
  parentheses when migrating old converter output that escaped only `)`.
  Unbalanced input stays unmatched rather than falling back to the old rule.
- Add tag-triggered npm trusted publishing and GitHub releases after the full
  release check.

## 0.3.4

- Mark Inline Annotation v2 stable and freeze its syntax, model, source-range,
  and `ia-*` class contracts.
- Add `fixtures/models.json` with exact UTF-16, zero-based, end-exclusive parser
  models and export it for adapter conformance suites.
- Document adapter ownership, integration profiles, offset conversion, and the
  port verification checklist.

## 0.3.3

- Mark the `markdown-it` peer dependency as optional. Consumers of the `/core`
  parser and renderer no longer install markdown-it; plugin consumers still
  provide their host markdown-it instance.
- Preserve markdown-it strikethrough, backslash escapes, and reserved extension
  markers before Inline Annotation expressions.
- Add `fixtures/segment-boundaries.json` to define contiguous, transparent, and
  semantic rich-text run behavior across adapters.
- Extend the release check with a packed core-only install that verifies
  `markdown-it` is absent.

## 0.3.2

- Render overline + underline line marks with independent wrapper spans so each
  side can keep its own style. For example, `[漢字]^^(.-)^_(.~)` now renders a
  solid overline plus a wavy underline instead of letting one
  `text-decoration-style` affect both lines.

## 0.3.1

- Add `findInlineAnnotationModels` and
  `findInlineAnnotationModelsBeforeMarkdown` for adapters and lint tooling that
  need all non-overlapping source models in a span.
- Keep the single-match model APIs unchanged.

## 0.3.0

- Add a reusable annotation model API for editor adapters:
  `findInlineAnnotationModel`, `findInlineAnnotationModelBeforeMarkdown`, and
  `renderInlineAnnotationModelToHtml`.
- Expose source ranges for the whole expression, base, and positioned slots, so
  hosts such as Obsidian Live Preview can build decorations without reparsing
  generated HTML.
- Surface extra pipe levels as visible overflow text instead of silently
  dropping them (`[a]^^(x|y|z)` renders `x`, `y`, and visible `|z`).
- Classify shared fixtures as `semantic`, `rendering-policy`, or `host-skip`,
  and keep semantic capacity cases independent from space-alignment policy.
- Add fixture schema metadata, non-normative diagnostic IDs, and explicit
  checklist coverage for extra pipe overflow (`[a]^^(x|y|z)`).
- Keep the existing HTML renderer and markdown-it plugin backed by the same
  model path.

## 0.2.1

- Add `spaceAlignment` rendering policy: `"always"` keeps the existing
  per-character behavior, `"off"` always renders group ruby, and `"auto"` keeps
  plain ASCII glosses grouped while preserving phonetic per-character readings
  such as `[取り返す]^^(と り かえ す)`.
- Keep the older `enableSpaceAlignment` boolean as a compatibility alias.

## 0.2.0

Implements Inline Annotation **v2** (see `SPEC.md`; rationale and migration in
`docs/v2-rationale.md`, archived v1 in `docs/SPEC-v1.md`). v2 is almost a superset
of v1.

- **Symmetric line marks.** `.-`, `.~`, `.=` now render as an overline in the over
  slot (`[title]^^(.-)`, classes `ia-overline` / `ia-overline-wavy` / `ia-overline-double`)
  and an underline in the under slot, instead of being literal ruby text over the
  base. The only breaking change: escape the leading dot (`[x]^^(\.-)`) for the old
  literal-text behavior. Over + under line marks combine into a single
  `text-decoration-line` declaration so both lines render.
- **Pipe overflow renders as text.** A chained operator after a pipe-saturated
  annotation (`[a]^^(x|y)^_(z)`) is left in the stream and rendered as literal text
  instead of being silently dropped.
- **Alignment is a rendering enhancement.** Documented as non-semantic; the
  conformance corpus asserts semantics, not per-character DOM, so hosts may render
  group or per-character ruby and stay conformant.
- Fix ruby-plus-line mixed rendering placing the ruby on the wrong side
  (`[語]^^(よみ|.-)` now correctly renders ruby above + underline below).
- Internal: `renderAnnotation` resolves an expression into positioned slots and
  classifies each (`ruby` / `bouten` / `line`) before rendering, replacing the
  branchy decoration handling.

## 0.1.2

- Add `enableSpaceAlignment` to let integrations disable automatic per-character ruby alignment for space-separated annotations.
- Document that space alignment is a rendering policy, not a mandatory parse rule.
- Update implementation status for the VS Code preview adapter.

## 0.1.1

- Add a shared host-neutral conformance fixture corpus at `fixtures/html-render.json` and export it as `markdown-it-inline-annotation/fixtures/html-render.json`.
- Add the `markdown-it-inline-annotation/core` subpath export for integrations that only need the parser/HTML renderer.
- Add a minimal generated playground at `examples/playground.html`, backed by the core renderer and shared fixtures.
- Add `npm run check:release` to run tests, regenerate examples, verify package self-reference exports, check whitespace, and dry-run package contents before publishing.
- Harden playground fixture embedding so safety test data such as `</script>` cannot break the generated module script.
- Fix nested double ruby rendering: the over slot now sets `ruby-position:over` explicitly, so a nested over-ruby inside an under-ruby no longer inherits `under` and drops both annotations below the base (e.g. `[[護]^^(まも)れ]^_(プロテゴ)`, `[李太白]^^(Lǐ Tài Bái|ㄌㄧˇ ㄊㄞˋ ㄅㄞˊ)`).
- Add a canonical reference stylesheet at `markdown-it-inline-annotation/styles.css` for class-mode (`inlineStyles: false`) rendering.
- `examples/before-after.html` is now generated from live parser output via `npm run build:examples` instead of being hand-authored.

## 0.1.0

Initial public preview of `markdown-it-inline-annotation`.

- Adds bracketed and abbreviated Inline Annotation syntax.
- Supports over/under ruby, two-slot pipe notation, mixed chaining, nested spans, per-character alignment, and auto-hidden matching characters.
- Supports bouten (`..`) and underline modifiers (`.-`, `.~`, `.=`), including mixed ruby plus decoration cases.
- Adds escaped pipe and escaped close-paren handling.
- Provides CommonJS, ESM, and TypeScript declaration outputs.
- Documents the shared Inline Annotation spec and Logseq compatibility baseline.
