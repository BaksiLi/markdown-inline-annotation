import showcase from "../../../docs/examples/showcase.json";
import { renderInlineAnnotationsInElement } from "./postprocessor";

export function renderSyntaxExamples(container: HTMLElement): void {
  container.createEl("p", {
    text: "Copy an example into a note and switch to Reading view. In Live Preview, move the cursor outside the annotation to see it render.",
  });
  for (const section of showcase) {
    container.createEl("h3", { text: section.syntax ? `${section.title} ${section.syntax}` : section.title });
    const list = container.createEl("ul", { cls: "ia-examples" });
    for (const source of section.examples) {
      const example = list.createEl("li");
      const preview = example.createEl("p", { text: source });
      renderInlineAnnotationsInElement(preview);
      const markdown = example.createEl("textarea", {
        attr: { "aria-label": `Markdown for ${source}`, readonly: true, rows: 1, wrap: "off", spellcheck: "false" },
      });
      markdown.value = source;
    }
  }
}
