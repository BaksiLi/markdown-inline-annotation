# Inline Annotation for Marked

Use ruby, interlinear glosses, and line marks in a Marked document.
Install the extension alongside Marked.

```sh
npm install marked marked-inline-annotation markdown-it-inline-annotation
```

Register it once on your Marked instance.

```js
import { Marked } from "marked";
import inlineAnnotation from "marked-inline-annotation";

const md = new Marked(inlineAnnotation());
console.log(md.parse("駅前の[図書館]^^(としょかん)で会いましょう。"));
```

The inline tokenizer consumes a complete annotation at the current cursor.
Marked handles surrounding emphasis, links, code, and raw HTML tags. Marked
also owns GFM table separators, so use a backslash before a slot-separating
pipe in a table cell. Use the bracketed form for bases with spaces or
Markdown punctuation. The abbreviated form recognizes words, ideographs,
and symbols such as emoji. Slot text is literal.

Pass core rendering options such as `spaceAlignment` or `inlineStyles` to
`inlineAnnotation()`. The canonical stylesheet,
`markdown-it-inline-annotation/styles.css`, comes from the core package, which
is why the install line names it directly. The extension supports Marked ^18.2.1. See the
[Inline Annotation specification](https://github.com/BaksiLi/markdown-inline-annotation/blob/main/SPEC.md).
