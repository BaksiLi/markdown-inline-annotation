import { hasInlineAnnotation } from "markdown-it-inline-annotation/core";
import { Modal, Plugin, PluginSettingTab, Setting } from "obsidian";
import { renderSyntaxExamples } from "./examples";
import { inlineAnnotationLivePreviewExtension } from "./live-preview";
import { renderInlineAnnotationsInElement } from "./postprocessor";

export default class InlineAnnotationPlugin extends Plugin {
  onload() {
    let currentSource: { text: string; lines: string[] | null } | undefined;
    this.registerMarkdownPostProcessor((element, context) => {
      if (!hasInlineAnnotation(element.textContent ?? "")) return;
      const info = context.getSectionInfo(element);
      let sectionSource: string | undefined;
      if (info) {
        if (currentSource?.text !== info.text) {
          currentSource = {
            text: info.text,
            lines: /[\\&]/.test(info.text) ? info.text.split(/\r?\n/) : null,
          };
        }
        sectionSource = currentSource.lines?.slice(info.lineStart, info.lineEnd + 1).join("\n");
      }
      renderInlineAnnotationsInElement(element, sectionSource);
    });
    this.registerEditorExtension(inlineAnnotationLivePreviewExtension());

    let examples: SyntaxExamplesModal | undefined;
    const showExamples = () => {
      examples ??= new SyntaxExamplesModal(this.app);
      examples.open();
    };
    this.addCommand({ id: "show-examples", name: "Show syntax examples", callback: showExamples });
    this.addSettingTab(new InlineAnnotationSettingTab(this, showExamples));
    this.register(() => examples?.close());
  }
}

class SyntaxExamplesModal extends Modal {
  onOpen(): void {
    this.setTitle("Inline Annotation examples");
    this.contentEl.empty();
    renderSyntaxExamples(this.contentEl);
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

class InlineAnnotationSettingTab extends PluginSettingTab {
  constructor(plugin: Plugin, private readonly showExamples: () => void) {
    super(plugin.app, plugin);
  }

  getSettingDefinitions() {
    return [{
      name: examplesSettingName,
      desc: examplesSettingDescription,
      action: this.showExamples,
    }];
  }

  display(): void {
    this.containerEl.empty();
    new Setting(this.containerEl)
      .setName(examplesSettingName)
      .setDesc(examplesSettingDescription)
      .addButton((button) => button.setButtonText("Show examples").onClick(this.showExamples));
  }
}

const examplesSettingName = "Syntax examples";
const examplesSettingDescription = "See how annotations look and get Markdown to try in a note.";
