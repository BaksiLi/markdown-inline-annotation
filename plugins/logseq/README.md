# logseq-furigana-ruby

Logseq plugin for **Inline Annotation**: ruby/furigana, over/under glosses,
bouten, overlines, and underlines using `[base]^^(ruby)` and
`[base]^_(under)`.

![Inline Annotation showcase](./assets/logseq_showcase.png)

The portable grammar and `ia-*` HTML class contract live in the
[Inline Annotation spec](https://github.com/BaksiLi/markdown-inline-annotation/blob/main/SPEC.md).
The plugin bundles the shared parser for inline markup and supplies the
Logseq macros, conversion commands, and live DOM rendering.

## First annotation

1. In Logseq Marketplace, search for **Furigana Ruby (^^ Syntax)**, then
   install and enable it.
2. Paste `[漢字]^^(かんじ)` into a bullet and leave the block to see the reading.
3. For multiple readings in the same bullet, paste both as Logseq macros.

```text
{{renderer :ruby, 漢字, かんじ}} and {{renderer :ruby, 東京, とうきょう}}
```

Logseq may interpret multiple `^^(...)` expressions in one block as highlights.
Right-click the bullet and use **Inline Annotation → Logseq macro** to convert a
representable block. **Inline Annotation → Markdown** converts it back.

## Syntax

| Input | Meaning |
| --- | --- |
| `[base]^^(ruby)` | ruby or gloss above |
| `[base]^_(gloss)` | ruby or gloss below |
| `base^^(ruby)` | abbreviated base |
| `[北京]^^(ペキン\|Beijing)` | annotation above and below |
| `[base]^^(over)^_(under)` | chained two-slot annotation |
| `[[護]^^(まも)れ]^_(プロテゴ)` | nested or overlapping annotation |
| `[春夏秋冬]^^(はる なつ あき ふゆ)` | per-character reading |
| `[漢字]^^(..)` | bouten above |
| `[漢字]^_(..)` | dotted emphasis below |
| `[base]^^(.-)` | solid overline |
| `[base]^_(.-)` | solid underline |
| `[base]^_(.~)` | wavy underline |
| `[base]^_(.=)` | double underline |
| `[artefact]^^((semi-)formal artefact)` | balanced parentheses inside a gloss |

Escaped `\|`, `\(`, `\)`, `\[`, and `\]` stay literal when the Logseq parser has not
already consumed the backslash. See the
[full showcase](./assets/logseq_inline_annotation.md) for copyable examples.

Parentheses inside annotation text must balance.
Unbalanced input stays literal.
Older converter output such as `[base]^^((semi-\)formal artefact)` needs either
natural paired parentheses (`[base]^^((semi-)formal artefact)`) or both sides
escaped (`[base]^^(\(semi-\)formal artefact)`).
To preserve the old split of `[base]^^(a(b)c)`, write `[base]^^(a\(b)c)`.
Conversion to markup now escapes both parentheses.
The Logseq host limitations below still apply.

## Logseq Macros

Macros avoid conflicts with Logseq's own Markdown parser:

```text
{{renderer :ruby, 漢字, かんじ}}
{{renderer :ruby, base, under, under}}
{{renderer :ruby, 北京, ペキン|Beijing}}
```

The plugin provides three slash commands for the current or selected blocks:

- `Ruby → markup`: convert macros or generated HTML back to Inline Annotation source.
- `Ruby → macro`: convert source or generated HTML to editable Logseq macros.
- `Ruby → HTML (one-way)`: convert macros or source to portable rendered HTML.

Conversion protects inline and fenced code blocks.

## Styling

The plugin uses the canonical Inline Annotation stylesheet with a little more
vertical room for Logseq's editor. These defaults can be adjusted with a custom
CSS snippet:

```css
body {
  --ia-rt-font-size: 0.625em;
  --ia-rt-line-height: 1.35;
  --ia-rt-padding-inline: 0.1em;
  --ia-rt-padding-block: 0;
  --ia-ruby-gap: 0.04em;
  --ia-underline-offset: 0.18em;
}
```

## Host Limitations

Logseq parses a block before plugins see it. Several `^^(...)` expressions in
one bullet can therefore be interpreted as Logseq highlight syntax. This is a
host conflict, not part of the Inline Annotation grammar. Use macros or the
conversion commands when a block triggers it.

Logseq may also remove a backslash before the plugin runs, so a literal escaped
pipe can become a slot separator. Macro syntax is the reliable form for that
case.

For rendered DOM, the plugin may join adjacent plain text nodes or
attribute-free spans. It does not join across emphasis, highlight, links, code,
or other semantic elements, because doing so would discard Logseq decoration.
An expression fully contained inside one formatted run can still render.

## Development

```bash
npm ci
npm run test --workspace plugins/logseq
npm run build --workspace plugins/logseq
npm run dev --workspace plugins/logseq
```

The test suite runs the shared HTML corpus, shared segment-boundary fixtures,
Logseq conversion workflows, and parser-specific cases.

Run these commands from the monorepo root. The shared release workflow attaches
`logseq-furigana-ruby.zip` to each bare-version release together with the other
integrations. See the [release guide](../../README.md#release).

For manual installation:

1. Run `npm run build --workspace plugins/logseq` from the repository root.
2. Enable Developer mode in Logseq under Settings → Advanced.
3. Choose Plugins → Load unpacked plugin and select `plugins/logseq`.

## Ecosystem

- [Inline Annotation spec and markdown-it package](https://github.com/BaksiLi/markdown-inline-annotation/tree/main/packages/markdown-it)
- [Inline Ruby Annotation for Obsidian](https://community.obsidian.md/plugins/inline-annotation)
- [Inline Annotation for VS Code](https://marketplace.visualstudio.com/items?itemName=baksili.vscode-inline-annotation)
- [Original proposal](https://blog.baksili.codes/markdown-ruby)

## License

MIT — Baksi Li
