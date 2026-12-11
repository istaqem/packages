/**
 * Tajweed as text for a web page or an e-mail: an HTML string with a `<span>` per coloured run, and the style
 * sheet that goes with the class names. Strings only: no DOM and no framework.
 */
import { TAJWEED_PALETTES, type TajweedPalette } from './rules';
import { TAJWEED_RULES, type TajweedOptions, type TajweedSpan, tajweedSpans } from './tajweed';

/** How the HTML is written: the options of {@link spansToHtml} and {@link tajweedHtml}. */
export interface TajweedHtmlOptions {
  /**
   * What comes before the rule's name in the class of each `<span>`. Default `'tj-'`, which gives
   * `class="tj-qalqalah"`. Not used when `colors` is set.
   */
  classPrefix?: string;
  /**
   * Write the colours in the HTML itself (`style="color:…"`) instead of class names: for an e-mail or any place
   * your style sheet does not reach. A rule you leave out is written as plain text.
   */
  colors?: Partial<TajweedPalette>;
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/**
 * A text made safe to put in HTML, between tags or inside a quoted attribute.
 *
 * @param text Any text.
 * @returns The text with `&`, `<`, `>`, `"` and `'` written as entities. Arabic letters and marks are untouched.
 * @remarks {@link spansToHtml} and {@link tajweedHtml} already call it on everything they write. Call it yourself
 * when you build the markup by hand from spans, and call it once: escaping twice shows `&amp;` to the reader.
 * @example
 * ```ts
 * import { escapeHtml } from '@istaqem/tajweed';
 *
 * escapeHtml('<b>"A" & B</b>'); // → '&lt;b&gt;&quot;A&quot; &amp; B&lt;/b&gt;'
 * ```
 */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => ENTITIES[char]);
}

/**
 * Spans as an HTML string: each coloured run in a `<span>`, plain text as it is, everything escaped.
 *
 * @param spans Spans in the order of the text, as `tajweedSpans` gives them.
 * @param options Class names (the default, with the prefix `tj-`) or inline colours.
 * @returns The HTML, with no wrapping element: put it inside your own `<p dir="rtl" lang="ar">`.
 * @remarks Use it on spans you have already worked on (cut by word, filtered). From a verse, {@link tajweedHtml}
 * does both steps. With class names you also need the rules for them: write your own or take {@link tajweedCss}.
 * @example
 * ```ts
 * import { spansToHtml, type TajweedSpan } from '@istaqem/tajweed';
 *
 * const spans: TajweedSpan[] = [
 *   { text: 'a < b ', rule: null },
 *   { text: 'c', rule: 'qalqalah' },
 * ];
 * spansToHtml(spans); // → 'a &lt; b <span class="tj-qalqalah">c</span>'
 * spansToHtml(spans, { colors: { qalqalah: '#2C97D3' } }); // → 'a &lt; b <span style="color:#2C97D3">c</span>'
 * ```
 */
export function spansToHtml(spans: readonly TajweedSpan[], options: TajweedHtmlOptions = {}): string {
  const { classPrefix = 'tj-', colors } = options;
  return spans
    .map(({ text, rule }) => {
      const body = escapeHtml(text);
      if (!rule) return body;
      if (!colors) return `<span class="${escapeHtml(classPrefix + rule)}">${body}</span>`;
      const color = colors[rule];
      return color ? `<span style="color:${escapeHtml(color)}">${body}</span>` : body;
    })
    .join('');
}

/**
 * A verse as an HTML string with its tajweed: each coloured run in a `<span>`, by class name or with its colour
 * inline.
 *
 * @param surah Surah number, from 1.
 * @param ayah Ayah number within the surah, from 1.
 * @param verse The text of that verse in the KFGQPC Uthmanic Hafs text.
 * @param options How to detect (`only`, `merge`) and how to write (`classPrefix`, `colors`).
 * @returns The HTML of the verse, escaped, with no wrapping element.
 * @remarks The quickest way to a web page, a server-rendered page or an e-mail. Give the element you put it in
 * `dir="rtl"`, `lang="ar"` and a font that has the KFGQPC marks. In React or another framework, map over
 * `tajweedSegments` instead of injecting a string.
 * @example
 * ```ts
 * import { tajweedHtml, tajweedPalette } from '@istaqem/tajweed';
 *
 * tajweedHtml(112, 2, 'ٱللَّهُ ٱلصَّمَدُ');
 * // → '<span class="tj-silent">ٱل</span>لَّهُ <span class="tj-silent">ٱل</span>صَّمَ<span class="tj-qalqalah">دُ</span>'
 *
 * tajweedHtml(112, 2, 'ٱللَّهُ ٱلصَّمَدُ', { only: ['qalqalah'], colors: tajweedPalette() });
 * // → 'ٱللَّهُ ٱلصَّمَ<span style="color:#2C97D3">دُ</span>'
 * ```
 */
export function tajweedHtml(surah: number, ayah: number, verse: string, options: TajweedOptions & TajweedHtmlOptions = {}): string {
  return spansToHtml(tajweedSpans(surah, ayah, verse, options), options);
}

/**
 * The style sheet for the class names of {@link tajweedHtml}: one `color` rule per tajweed rule.
 *
 * @param palette The colours. Default: the light palette of the printed mushafs. A rule you leave out gets no line.
 * @param classPrefix The same prefix you gave {@link tajweedHtml}. Default `'tj-'`.
 * @returns CSS text, one rule per line, in the order of a colour key.
 * @remarks Put it in a `<style>` element or a file once per page. For a dark page, call it again with the dark
 * palette and wrap that in your own `@media (prefers-color-scheme: dark)` or theme selector. The values are
 * written as given: pass colours you trust.
 * @example
 * ```ts
 * import { tajweedCss, tajweedPalette } from '@istaqem/tajweed';
 *
 * tajweedCss().split('\n')[0]; // → '.tj-maddLazim{color:#A0001C}'
 * tajweedCss({ qalqalah: 'blue' }, 'rule-'); // → '.rule-qalqalah{color:blue}'
 *
 * const dark = `@media (prefers-color-scheme: dark){${tajweedCss(tajweedPalette('dark'))}}`;
 * ```
 */
export function tajweedCss(palette: Partial<TajweedPalette> = TAJWEED_PALETTES.normal.light, classPrefix = 'tj-'): string {
  return TAJWEED_RULES.flatMap((rule) => (palette[rule] ? [`.${classPrefix}${rule}{color:${palette[rule]}}`] : [])).join('\n');
}
