import type { Extension, Range } from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView, ViewPlugin, type ViewUpdate, WidgetType } from "@codemirror/view";
import { hasInlineAnnotation, type InlineAnnotationModel } from "markdown-it-inline-annotation/core";
import { editorLivePreviewField } from "obsidian";
import { limitFormattingResets, type MarkdownFormattingDelimiter } from "./live-preview-decoration-plan";
import { collectLivePreviewFormattingDelimiters, collectLivePreviewHostRanges } from "./live-preview-host-ranges";
import { planInlineAnnotationLivePreviewLine } from "./live-preview-line";
import { renderAnnotation } from "./render-dom";

class InlineAnnotationWidget extends WidgetType {
  constructor(private readonly model: InlineAnnotationModel) {
    super();
  }

  eq(other: InlineAnnotationWidget): boolean {
    return this.model.source === other.model.source;
  }

  toDOM(view: EditorView): HTMLElement {
    // Create in the editor's own document so popout windows keep working.
    const document = view.dom.ownerDocument;
    const element = document.createDocumentFragment().createSpan({ cls: "ia-live-preview-widget" });
    element.append(renderAnnotation(this.model, document));
    return element;
  }

  ignoreEvent(): boolean {
    return false;
  }
}

function livePreviewEnabled(view: EditorView): boolean {
  return view.state.field(editorLivePreviewField, false) === true;
}

interface LivePreviewDecorations {
  widgets: DecorationSet;
  // Marks that undo host formatting leaked from an annotation. They have to wrap the host's
  // formatting elements, since a child cannot remove a parent's line-through.
  resets: DecorationSet;
}

const noDecorations: LivePreviewDecorations = { widgets: Decoration.none, resets: Decoration.none };

function buildDecorations(view: EditorView): LivePreviewDecorations {
  if (!livePreviewEnabled(view)) return noDecorations;

  const widgets: Range<Decoration>[] = [];
  const resets: Range<Decoration>[] = [];
  const selections = view.state.selection.ranges.map((range) => ({ from: range.from, to: range.to }));
  const seenLines = new Set<number>();

  for (const visibleRange of view.visibleRanges) {
    const firstLine = view.state.doc.lineAt(visibleRange.from);
    const lastLine = view.state.doc.lineAt(visibleRange.to);

    for (let lineNumber = firstLine.number; lineNumber <= lastLine.number; lineNumber++) {
      const line = view.state.doc.line(lineNumber);
      if (seenLines.has(line.from)) continue;
      seenLines.add(line.from);

      const text = line.text;
      if (!hasInlineAnnotation(text)) continue;
      const hostSkipRanges = collectLivePreviewHostRanges({
        view,
        text,
        lineFrom: line.from,
        lineTo: line.to,
      });
      // Collected on the first reset plan of the line. A line the host has not parsed yet
      // carries no host formatting, so it needs no reset.
      let formattingDelimiters: MarkdownFormattingDelimiter[] | undefined;
      for (const plan of planInlineAnnotationLivePreviewLine({
        text,
        selections,
        baseOffset: line.from,
        lineEnd: line.to,
        hostSkipRanges,
      })) {
        if (plan.type === "replace") {
          widgets.push(
            Decoration.replace({
              widget: new InlineAnnotationWidget(plan.model),
              inclusive: false,
            }).range(plan.from, plan.to)
          );
          continue;
        }
        formattingDelimiters ??= collectLivePreviewFormattingDelimiters(view, line.from, line.to) ?? [];
        for (const reset of limitFormattingResets(plan, formattingDelimiters)) {
          resets.push(
            Decoration.mark({
              class: `ia-live-preview-reset-${reset.kind}`,
            }).range(reset.from, reset.to)
          );
        }
      }
    }
  }

  return { widgets: Decoration.set(widgets, true), resets: Decoration.set(resets, true) };
}

class InlineAnnotationLivePreviewPlugin {
  decorations: LivePreviewDecorations;

  constructor(view: EditorView) {
    this.decorations = buildDecorations(view);
  }

  update(update: ViewUpdate): void {
    const livePreviewChanged = update.startState.field(editorLivePreviewField, false) !== update.state.field(editorLivePreviewField, false);
    if (update.docChanged || update.selectionSet || update.viewportChanged || livePreviewChanged) {
      this.decorations = buildDecorations(update.view);
    }
  }
}

// Obsidian supplies CodeMirror at runtime. Builds older than `outerDecorations` nest the reset
// marks like regular decorations, where they still undo italics and bold.
const resetDecorations = EditorView.outerDecorations ?? EditorView.decorations;

export function inlineAnnotationLivePreviewExtension(): Extension {
  return ViewPlugin.fromClass(InlineAnnotationLivePreviewPlugin, {
    decorations: (plugin) => plugin.decorations.widgets,
    provide: (plugin) =>
      resetDecorations.of((view) => view.plugin(plugin)?.decorations.resets ?? Decoration.none),
  });
}
