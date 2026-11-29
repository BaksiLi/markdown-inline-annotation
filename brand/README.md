# Inline Annotation brand

The cat is drawn from Markdown punctuation by Baksi Li. These files are the
shared icon, the syntax mark, and a badge for projects that support the syntax.

## Badge

Projects that render Inline Annotation can show this badge on their homepage or
README.

| Light | Dark |
| --- | --- |
| ![Supports Inline Annotation](badge-light.svg) | ![Supports Inline Annotation](badge-dark.svg) |

```markdown
[![Supports Inline Annotation](https://raw.githubusercontent.com/BaksiLi/markdown-inline-annotation/main/brand/badge-light.svg)](https://github.com/BaksiLi/markdown-inline-annotation)
```

The HTML version follows the reader's light or dark theme.

```html
<a href="https://github.com/BaksiLi/markdown-inline-annotation">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/BaksiLi/markdown-inline-annotation/main/brand/badge-dark.svg">
    <img alt="Supports Inline Annotation" height="40" src="https://raw.githubusercontent.com/BaksiLi/markdown-inline-annotation/main/brand/badge-light.svg">
  </picture>
</a>
```

A project qualifies when it renders `[base]^^(over)` and `[base]^_(under)` and
passes the shared cases in [`fixtures/`](../fixtures/).

## Icon and mark

| File | Use |
| --- | --- |
| [`icon.svg`](icon.svg) | Host plugin and extension icons. The cat with `M↓` on a cream plate. |
| [`mark-light.svg`](mark-light.svg), [`mark-dark.svg`](mark-dark.svg) | The syntax itself: specification, badge, posters, and avatars. The cat's head alone. |

Each feature of the face is a punctuation mark, with `>` ears, `]` forehead, `.` eyes, `=` nose,
`~` whiskers, and `()` cheeks. Keep the shapes as drawn. Do not stretch, rotate,
outline, or add shadows.

The face has two size tiers. These files are drawn for 96 px and larger, with
narrow, half-closed eyes. Below 96 px the eyes open to a rounder shape and the
strokes thicken so the face still reads, as in the badge.

## Colour

| Name | Light | Dark | Use |
| --- | --- | --- | --- |
| Cream | `#F8F2D0` | `#2A2722` | Icon plate |
| Ink | `#141414` | `#F3EEE4` | Strokes and text |
| Vermilion | `#C23B22` | `#E8664D` | Ears on the mark, and `SUPPORTS` on the badge |
| Paper | `#FBF8F3` | `#1E1C19` | Badge background |

## Type

The badge and wordmark use Jost Medium (SIL Open Font License), converted to
outlines so the SVGs need no installed fonts.

## Naming

Write the name as **Inline Annotation**. Package names stay lowercase, for
example `markdown-it-inline-annotation`. *Ruby* is the general term for
annotations set beside text. *Furigana* is its Japanese use for kana readings.
