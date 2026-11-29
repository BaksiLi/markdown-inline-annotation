import canonicalStyles from "../../../packages/markdown-it/styles/inline-annotation.css?raw";

// Logseq's editor gives annotations a little more vertical room than the
// portable default. A small gap between adjacent rubies keeps grouped bases
// legible without changing the surrounding line box.
const hostStyles = `
body {
  --ia-rt-line-height: 1.35;
  --ia-rt-padding-block: 0;
  --ia-ruby-gap: 0.04em;
}

.ia-underline,
.ia-bouten-under {
  text-underline-offset: var(--ia-underline-offset) !important;
}

/* Logseq clips text-emphasis drawn below the line. Keep the portable dotted
   underline fallback, but let every other decoration come from the core CSS. */
span.ia-bouten.ia-bouten-under:not(.ia-bouten-over) {
  text-emphasis: none !important;
  -webkit-text-emphasis: none !important;
  text-decoration: underline dotted !important;
  text-underline-offset: var(--ia-underline-offset) !important;
}
`;

export const logseqStyles = `${canonicalStyles}\n${hostStyles}`;
