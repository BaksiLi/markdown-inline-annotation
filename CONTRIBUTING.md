# Contributing to Inline Annotation

## Report a rendering problem

Include the smallest Markdown example that reproduces the issue, the host and
plugin versions, and the expected and actual results. For Obsidian, say whether
it happens in Reading view or Live Preview. For Logseq, include the complete
bullet so we can see whether its Markdown parser changes the expression.

## Check a change

Run these commands from the repository root with Node.js 22.13 or newer, or
Node.js 24. Obsidian's lint plugin does not support Node.js 23.

```sh
npm ci
npm run check
```

Use `npm run check -- --pack` for changes to packaging. See the
[release guide](docs/RELEASING.md) for release and scanner checks.

- For syntax changes, update the [specification](SPEC.md) and the relevant
  [conformance fixtures](fixtures/).
- For host compatibility changes, add coverage in the affected integration
  and describe the host boundary. See the [adapter guide](docs/ADAPTERS.md).
- For demo changes, edit the [shared showcase](docs/examples/showcase.json)
  and run `npm run examples:sync`.
