import type { InlineAnnotationModel } from "markdown-it-inline-annotation/core";
import type { InlineAnnotationLivePreviewRange } from "./live-preview-ranges";

interface DocumentRange {
  from: number;
  to: number;
}

export const MARKDOWN_FORMATTING_KINDS = ["em", "strong", "strikethrough"] as const;
export type MarkdownFormattingKind = (typeof MARKDOWN_FORMATTING_KINDS)[number];

/** A host formatting marker such as `*`, `__`, or `~~`. One `***` run can be several kinds. */
export interface MarkdownFormattingDelimiter extends DocumentRange {
  kinds: readonly MarkdownFormattingKind[];
}

export interface MarkdownFormattingReset extends DocumentRange {
  kind: MarkdownFormattingKind;
}

export type InlineAnnotationLivePreviewDecorationPlan =
  | {
      type: "replace";
      from: number;
      to: number;
      model: InlineAnnotationModel;
    }
  | {
      type: "reset-formatting";
      from: number;
      to: number;
      // The annotation source whose `*`, `_`, or `~` may open formatting in the host parser.
      annotation: DocumentRange;
    };

type FormattingResetPlan = Extract<InlineAnnotationLivePreviewDecorationPlan, { type: "reset-formatting" }>;

export function planInlineAnnotationLivePreviewDecorations(
  ranges: readonly InlineAnnotationLivePreviewRange[],
  lineEnd: number,
  revealedFormatting?: DocumentRange
): InlineAnnotationLivePreviewDecorationPlan[] {
  const plans: InlineAnnotationLivePreviewDecorationPlan[] = [];
  if (revealedFormatting !== undefined && revealedFormatting.from < lineEnd) {
    plans.push({ type: "reset-formatting", from: revealedFormatting.from, to: lineEnd, annotation: revealedFormatting });
  }

  for (const range of ranges) {
    plans.push({
      type: "replace",
      from: range.from,
      to: range.to,
      model: range.model,
    });
    if (range.resetMarkdownFormattingAfter && range.to < lineEnd) {
      plans.push({
        type: "reset-formatting",
        from: range.to,
        to: lineEnd,
        annotation: { from: range.from, to: range.to },
      });
    }
  }

  return plans;
}

/**
 * Narrows a reset plan to the formatting the host opened inside the annotation source and
 * closed after it. `delimiters` are the host's formatting markers on the line in document
 * order. Markers of one kind pair as opener and closer, so a later `*italic*` written by the
 * user keeps its style.
 */
export function limitFormattingResets(
  plan: FormattingResetPlan,
  delimiters: readonly MarkdownFormattingDelimiter[]
): MarkdownFormattingReset[] {
  return MARKDOWN_FORMATTING_KINDS.flatMap((kind) => {
    const reset = limitFormattingReset(
      plan,
      delimiters.filter((delimiter) => delimiter.kinds.includes(kind))
    );
    return reset ? [{ ...reset, kind }] : [];
  });
}

function limitFormattingReset(plan: FormattingResetPlan, delimiters: readonly DocumentRange[]): DocumentRange | undefined {
  const { annotation } = plan;
  for (let opener = 0; opener < delimiters.length; opener += 2) {
    const start = delimiters[opener].from;
    if (start < annotation.from) continue;
    if (start >= annotation.to) return;
    const closer = delimiters[opener + 1];
    if (closer !== undefined && closer.from < annotation.to) continue;
    const to = Math.min(closer?.to ?? plan.to, plan.to);
    return to > plan.from ? { from: plan.from, to } : undefined;
  }
  return;
}
