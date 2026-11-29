import {
  classifyInlineAnnotationSlot,
  findInlineAnnotationModel,
  findInlineAnnotationModels,
  hasInlineAnnotation,
  renderInlineAnnotationModelToHtml,
  type InlineAnnotationModel,
} from "markdown-it-inline-annotation/core";
import { conversionHtmlRanges, convertOutsideCode, isEscaped } from "./source";

/**
 * Ruby (Furigana) parser implementing the proposal syntax.
 *
 * ## Supported Syntax
 * - **Bracketed**: `[base]^^(annotation)` and `[base]^_(annotation)`
 * - **Abbreviated**: `base^^(annotation)` and `base^_(annotation)`
 * - **Multi-level**: `[base]^^(ann1|ann2)` pipe-separated levels (max 2)
 * - **Chained**: `[base]^^(over)^_(under)` — mixed-operator only
 * - **Bouten**: `[漢字]^^(..)` / `[漢字]^_(..)` — emphasis dots
 * - **Both bouten**: `[漢字]^^(..)^_(..)` — dots above + below (ruby + text-emphasis)
 * - **Line marks**: `[base]^^(.-)` / `[base]^_(.-)` — overline/underline
 * - **Parentheses**: balanced literal parentheses inside annotations
 * - **Escapes**: `\|`, `\(`, `\)`, `\]`, `\\` inside base/annotation
 *
 * Reference: https://blog.baksili.codes/markdown-ruby
 */

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

type RubyOp = "^^" | "^_";

const BOUTEN_PATTERN = "..";
const GENERATED_ANNOTATION_HTML_RE =
  /<(?:ruby|span)\b[^>]*\bclass=(?:"[^"]*\bia-(?:ruby|bouten|underline|overline)\b[^"]*"|'[^']*\bia-(?:ruby|bouten|underline|overline)\b[^']*')/i;

function underlinePatternFromClasses(el: Element): string | null {
  if (el.classList.contains("ia-underline-wavy")) return ".~";
  if (el.classList.contains("ia-underline-double")) return ".=";
  if (el.classList.contains("ia-underline")) return ".-";
  return null;
}

function overlinePatternFromClasses(el: Element): string | null {
  if (el.classList.contains("ia-overline-wavy")) return ".~";
  if (el.classList.contains("ia-overline-double")) return ".=";
  if (el.classList.contains("ia-overline")) return ".-";
  return null;
}

function firstDirectChildByTag(el: Element, tag: string): Element | null {
  const upper = tag.toUpperCase();
  return Array.from(el.children).find((c) => c.tagName === upper) ?? null;
}

function unescape(input: string): string {
  return input.replace(/\\(.)/g, "$1");
}

function escapeMarkupBase(input: string): string {
  return input.replace(/\\/g, "\\\\").replace(/[[\]]|\^(?=(?:\^|_)\()/g, "\\$&");
}

function escapeMarkupAnnotation(input: string): string {
  return input.replace(/\\/g, "\\\\").replace(/[|()]/g, "\\$&");
}

function formatRubyMarkupLevels(base: string, op: RubyOp, levels: string[]): string {
  const slots = levels.map((level) => {
    const escaped = escapeMarkupAnnotation(level);
    return isDecorationPattern(level) ? `\\${escaped}` : escaped;
  }).join("|");
  return `[${escapeMarkupBase(base)}]${op}(${slots})`;
}

function escapeMacroAnnotation(input: string): string {
  return input.replace(/\\/g, "\\\\").replace(/\|/g, "\\|");
}

function isDecorationPattern(raw: string): boolean {
  return classifyInlineAnnotationSlot(raw, "over").kind !== "ruby";
}

function convertAnnotationSlot(
  raw: string,
  escape: (text: string) => string,
  allowDecoration: boolean,
): string {
  const value = unescape(raw);
  const escaped = escape(value);
  return isDecorationPattern(value) && !(allowDecoration && raw === value) ? `\\${escaped}` : escaped;
}

function splitByUnescapedPipe(input: string): string[] {
  const out: string[] = [];
  let buf = "";
  for (let i = 0; i < input.length; i++) {
    if (input[i] === "|" && !isEscaped(input, i)) {
      out.push(buf);
      buf = "";
    } else {
      buf += input[i];
    }
  }
  out.push(buf);
  return out;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function hasRuby(text: string): boolean {
  return hasInlineAnnotation(text);
}

/** True if the string contains rendered Inline Annotation HTML (ruby, bouten, or underline). */
function hasAnnotationHtml(text: string): boolean {
  return /<ruby\b/i.test(text) || GENERATED_ANNOTATION_HTML_RE.test(text);
}

export function hasAnyRubyContent(text: string): boolean {
  return hasRuby(text) || hasAnnotationHtml(text) || text.includes("{{renderer :ruby");
}

const MACRO_RE = /\{\{renderer\s+:ruby,\s*([^,}]+),\s*([^,}]+)(?:,\s*([^}]+))?\}\}/g;

/** Convert annotation source while preserving surrounding Logseq markup verbatim. */
export function rubyToHTML(input: string): string {
  if (!hasRuby(input)) return input;
  let html = "";
  let end = 0;
  for (const model of findInlineAnnotationModels(input)) {
    if (!model.base.raw) continue;
    html += input.slice(end, model.start) + renderInlineAnnotationModelToHtml(model);
    end = model.end;
  }
  return html + input.slice(end);
}

// Source conversion

/**
 * Macro arguments as annotation source, or undefined when the macro carries no annotation.
 * An unknown position usually means an extra comma split the annotation, so the macro is
 * left as written instead of dropping the rest.
 */
function macroToMarkup(base: string, ann: string, pos?: string): string | undefined {
  const trimmedBase = unescape(base.trim());
  const trimmedAnn = ann.trim();
  const position = (pos ?? "").trim().toLowerCase();
  if (!trimmedBase || !trimmedAnn || /[\r\n]/.test(trimmedBase) || /[\r\n]/.test(trimmedAnn)) return;
  if (position !== "" && position !== "over" && position !== "under") return;
  const op = position === "under" ? "^_" : "^^";
  const slots = splitByUnescapedPipe(trimmedAnn);
  const annotation = slots.map((raw) => convertAnnotationSlot(raw, escapeMarkupAnnotation, slots.length === 1)).join("|");
  return "[" + escapeMarkupBase(trimmedBase) + "]" + op + "(" + annotation + ")";
}

function macrosToMarkup(content: string): string {
  return content.replace(MACRO_RE, (match: string, base: string, ann: string, pos?: string) => {
    return macroToMarkup(base, ann, pos) ?? match;
  });
}

function modelToMacro(model: InlineAnnotationModel): string | undefined {
  const base = unescape(model.base.raw);
  const slots = model.slots.map((slot) => slot.raw);
  // The legacy macro cannot encode nested bases, overflow, or mixed marks.
  if (!base || findInlineAnnotationModels(model.base.raw).length || model.overflow.length ||
      (slots.length > 1 && slots.some(isDecorationPattern))) return;

  const annotation = slots.map((raw) => convertAnnotationSlot(raw, escapeMacroAnnotation, true)).join("|");
  if (!annotation.trim() || annotation !== annotation.trim() || base !== base.trim() ||
      /[,}\\]/.test(base) || /[,}]/.test(annotation)) return;

  const position = model.primaryOp === "^_" ? ", under" : "";
  return "{{renderer :ruby, " + base + ", " + annotation + position + "}}";
}

function markupToMacro(input: string): string {
  let output = "";
  let end = 0;
  for (const model of findInlineAnnotationModels(input)) {
    const macro = modelToMacro(model);
    if (!macro) continue;
    output += input.slice(end, model.start) + macro;
    end = model.end;
  }
  return output + input.slice(end);
}

function sourceToHtml(input: string): string {
  let result = "";
  let end = 0;
  for (const match of input.matchAll(MACRO_RE)) {
    const [raw, base, ann, pos] = match;
    result += rubyToHTML(input.slice(end, match.index));
    result += renderMacroRuby([":ruby", base, ann, pos]) ?? raw;
    end = match.index + raw.length;
  }
  return result + rubyToHTML(input.slice(end));
}

interface MarkSlot {
  op: RubyOp;
  pattern: string;
}

function markSlots(element: Element): MarkSlot[] {
  const slots: MarkSlot[] = [];
  const underBouten = element.classList.contains("ia-bouten-under");
  if (element.classList.contains("ia-bouten-over") || (element.classList.contains("ia-bouten") && !underBouten)) {
    slots.push({ op: "^^", pattern: BOUTEN_PATTERN });
  }
  if (underBouten) slots.push({ op: "^_", pattern: BOUTEN_PATTERN });
  const over = overlinePatternFromClasses(element);
  const under = underlinePatternFromClasses(element);
  if (over) slots.push({ op: "^^", pattern: over });
  if (under) slots.push({ op: "^_", pattern: under });
  return slots;
}

function markSuffix(slots: MarkSlot[]): string {
  return slots.map(({ op, pattern }) => op + "(" + pattern + ")").join("");
}

const readingTags = new Set(["RT", "RP", "RTC"]);

function rubyBase(ruby: Element, inner?: Element): string | undefined {
  let base = "";
  for (const child of Array.from(ruby.childNodes)) {
    if (child === inner) continue;
    if (child.nodeType === child.TEXT_NODE) {
      base += child.textContent ?? "";
    } else if (child.nodeType === child.ELEMENT_NODE) {
      const element = child as Element;
      if (readingTags.has(element.tagName)) continue;
      if (element.tagName !== "RB" || element.childElementCount > 0) return;
      base += element.textContent ?? "";
    }
  }
  return base;
}

function rubyReadings(ruby: Element): string[] {
  return Array.from(ruby.children)
    .filter((child) => child.tagName === "RT" || child.tagName === "RTC")
    .map((child) => child.textContent ?? "")
    .filter((level) => level.trim());
}

// The core renderer wraps nested rubies in `span.ia-ruby-group` so each reading
// stays with its base. Earlier versions placed a single inner ruby directly.
function nestedRubies(ruby: Element): { slot: Element; inners: Element[] } | undefined {
  const direct = firstDirectChildByTag(ruby, "ruby");
  if (direct) return { slot: direct, inners: [direct] };
  const group = Array.from(ruby.children).find((child) => child.tagName === "SPAN" && child.classList.contains("ia-ruby-group"));
  if (!group) return;
  const inners = Array.from(group.children);
  const onlyRubies = inners.length > 0 && inners.every((child) => child.tagName === "RUBY") &&
    group.textContent === inners.map((child) => child.textContent).join("");
  return onlyRubies ? { slot: group, inners } : undefined;
}

function rubyMarkup(ruby: Element): string | undefined {
  const nested = nestedRubies(ruby);
  const readings = rubyReadings(ruby);
  if (nested) {
    const { slot, inners } = nested;
    // The macro and two-slot source can express a grouped pair. Leave
    // partially overlapping or otherwise structured HTML in its own form.
    // Several inner rubies are per-character readings, joined again by spaces.
    const innerReadings = inners.map(rubyReadings);
    const bases = inners.map((inner) => rubyBase(inner));
    const op = inners[0].classList.contains("ia-ruby-over") ? "^^" : "^_";
    const perCharacter = inners.length > 1;
    if (bases.some((base) => !base?.trim()) || rubyBase(ruby, slot)?.trim() !== "" || readings.length !== 1 ||
        innerReadings.some((levels) => levels.length !== 1 || (perCharacter && /\s/.test(levels[0]))) ||
        inners.some((inner) => (inner.classList.contains("ia-ruby-over") ? "^^" : "^_") !== op)) return;
    return formatRubyMarkupLevels(bases.join(""), op, [innerReadings.map((levels) => levels[0]).join(" "), readings[0]]);
  }

  const base = rubyBase(ruby);
  if (!base?.trim() || !readings.length || readings.length > 2) return;
  const op = ruby.classList.contains("ia-ruby-under") ? "^_" : "^^";
  const marks = ruby.classList.contains("ia-ruby-mixed") ? markSlots(ruby) : [];
  if (readings.length + marks.length > 2 || marks.some((mark) => mark.op === op)) return;
  return formatRubyMarkupLevels(base, op, readings) + markSuffix(marks);
}

function spanMarkup(span: Element): string | undefined {
  const marks = markSlots(span);
  let innermost = span;
  while (innermost.childNodes.length === 1 && innermost.firstElementChild?.tagName === "SPAN") {
    innermost = innermost.firstElementChild;
    const nestedMarks = markSlots(innermost);
    if (!nestedMarks.length) return;
    marks.push(...nestedMarks);
    if (marks.length > 2) return;
  }
  const base = innermost.textContent ?? "";
  if (innermost.childElementCount || !base.trim() || !marks.length ||
      new Set(marks.map((mark) => mark.op)).size !== marks.length) return;
  return "[" + escapeMarkupBase(base) + "]" + markSuffix(marks);
}

function convertHtmlAndProse(
  source: string,
  convertProse: (text: string) => string,
  convertMarkup?: (markup: string, model: InlineAnnotationModel) => string | undefined,
): string {
  if (!source.includes("<")) return convertProse(source);
  let parser: DOMParser | undefined;
  let output = "";
  let end = 0;
  for (const range of conversionHtmlRanges(source)) {
    const raw = source.slice(range.start, range.end);
    let replacement: string | undefined;
    if (range.annotation && convertMarkup) {
      parser ??= new DOMParser();
      const element = parser.parseFromString(raw, "text/html").body.firstElementChild;
      if (element) {
        const markup = element.tagName === "RUBY" ? rubyMarkup(element) : spanMarkup(element);
        if (markup) {
          const model = findInlineAnnotationModel(markup);
          if (model?.start === 0 && model.end === markup.length) replacement = convertMarkup(markup, model);
        }
      }
    }
    output += convertProse(source.slice(end, range.start)) + (replacement ?? raw);
    end = range.end;
  }
  return output + convertProse(source.slice(end));
}

export function rubyHtmlToMarkup(html: string): string {
  return convertHtmlAndProse(html, (text) => text, (markup) => markup);
}

export function anyToMarkup(content: string): string {
  return convertOutsideCode(content, (prose) => convertHtmlAndProse(prose, macrosToMarkup, (markup) => markup));
}

export function anyToMacro(content: string): string {
  return convertOutsideCode(content, (prose) => convertHtmlAndProse(prose, markupToMacro, (_, model) => modelToMacro(model)));
}

export function anyToHTML(content: string): string {
  return convertOutsideCode(content, (prose) => convertHtmlAndProse(prose, sourceToHtml));
}

// ---------------------------------------------------------------------------
// Macro renderer helper
// ---------------------------------------------------------------------------

export function renderMacroRuby(args: string[]): string | null {
  // Macros and Markdown share the core renderer, so both forms produce the same HTML.
  const markup = macroToMarkup(args[1] ?? "", args[2] ?? "", args[3]);
  if (!markup) return null;
  const model = findInlineAnnotationModel(markup);
  return model ? renderInlineAnnotationModelToHtml(model) : null;
}
