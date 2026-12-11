/**
 * The shapes a renderer asks for, built on the spans of the detector: runs with their offsets, the coloured ranges
 * alone, the rule under one position, the verse word by word, and runs that keep their joined letter forms when
 * each is drawn on its own.
 */
import { type TajweedOptions, type TajweedRule, tajweedRules, type TajweedSpan, tajweedSpans } from './tajweed';

/** A run of the verse in one colour, with where it sits in the verse. */
export interface TajweedSegment extends TajweedSpan {
  /** Where the run starts in the verse (index of a UTF-16 code unit, as for `String.slice`). */
  start: number;
  /** Where it ends, exclusive: `verse.slice(start, end)` is `text`. */
  end: number;
}

/** A coloured stretch of the verse, by its offsets alone. */
export interface TajweedRange {
  /** Where the stretch starts in the verse (index of a UTF-16 code unit). */
  start: number;
  /** Where it ends, exclusive. */
  end: number;
  /** The rule of every letter in it. */
  rule: TajweedRule;
}

/**
 * Spans with their offsets: each one says where it starts and ends in the text they make together.
 *
 * @param spans Spans in the order of the text, as `tajweedSpans` gives them.
 * @returns New objects, one per span, with `start` and `end` added. The spans you passed are not changed.
 * @remarks Use it on spans you already have. From a verse, {@link tajweedSegments} does both steps. The offsets
 * count from the first span, so pass all the spans of the text, not a slice of them.
 * @example
 * ```ts
 * import { segmentsOf, tajweedSpans } from '@istaqem/tajweed';
 *
 * segmentsOf(tajweedSpans(112, 2, 'ٱللَّهُ ٱلصَّمَدُ'))[1];
 * // → { text: 'لَّهُ ', rule: null, start: 2, end: 8 }
 * ```
 */
export function segmentsOf(spans: readonly TajweedSpan[]): TajweedSegment[] {
  const out: TajweedSegment[] = [];
  spans.forEach((span) => {
    const start = out.length ? out[out.length - 1].end : 0;
    out.push({ text: span.text, rule: span.rule, start, end: start + span.text.length });
  });
  return out;
}

/**
 * A verse as contiguous segments that cover all of it, each with its rule (or null) and its offsets: what a
 * renderer needs to draw the verse with one `map`.
 *
 * @param surah Surah number, from 1.
 * @param ayah Ayah number within the surah, from 1.
 * @param verse The text of that verse in the KFGQPC Uthmanic Hafs text.
 * @param options `only` keeps the rules you list; `merge: false` gives every coloured letter its own segment.
 * @returns The segments in the order of the text: the first starts at 0, each starts where the one before ends,
 * and the last ends at `verse.length`. An empty text gives an empty list.
 * @remarks Use it instead of `tajweedSpans` when positions matter: a stable React key (`start`), hit-testing,
 * drawing on a canvas, mapping a tap back to the verse. When you only need the texts and rules, `tajweedSpans` is
 * the same list without the offsets.
 * @example
 * ```ts
 * import { tajweedSegments } from '@istaqem/tajweed';
 *
 * tajweedSegments(112, 2, 'ٱللَّهُ ٱلصَّمَدُ');
 * // → [ { text: 'ٱل', rule: 'silent', start: 0, end: 2 },
 * //     { text: 'لَّهُ ', rule: null, start: 2, end: 8 },
 * //     { text: 'ٱل', rule: 'silent', start: 8, end: 10 },
 * //     { text: 'صَّمَ', rule: null, start: 10, end: 15 },
 * //     { text: 'دُ', rule: 'qalqalah', start: 15, end: 17 } ]
 * ```
 */
export function tajweedSegments(surah: number, ayah: number, verse: string, options: TajweedOptions = {}): TajweedSegment[] {
  return segmentsOf(tajweedSpans(surah, ayah, verse, options));
}

/**
 * The coloured stretches of a verse alone, as offsets: no text and no plain runs.
 *
 * @param surah Surah number, from 1.
 * @param ayah Ayah number within the surah, from 1.
 * @param verse The text of that verse in the KFGQPC Uthmanic Hafs text.
 * @param options `only` keeps the rules you list; `merge: false` gives every coloured letter its own range.
 * @returns The ranges in the order of the text; an empty list when nothing is coloured.
 * @remarks For a renderer that takes the whole string and a list of styled ranges: attributed strings on iOS,
 * spannables on Android, the CSS Custom Highlight API, a text layout on a canvas. To draw nested text elements,
 * use {@link tajweedSegments} instead.
 * @example
 * ```ts
 * import { tajweedRanges } from '@istaqem/tajweed';
 *
 * tajweedRanges(112, 2, 'ٱللَّهُ ٱلصَّمَدُ');
 * // → [ { start: 0, end: 2, rule: 'silent' },
 * //     { start: 8, end: 10, rule: 'silent' },
 * //     { start: 15, end: 17, rule: 'qalqalah' } ]
 * ```
 */
export function tajweedRanges(surah: number, ayah: number, verse: string, options: TajweedOptions = {}): TajweedRange[] {
  return tajweedSegments(surah, ayah, verse, options).flatMap(({ start, end, rule }) => (rule ? [{ start, end, rule }] : []));
}

/**
 * The rule of the letter at a position of a verse.
 *
 * @param surah Surah number, from 1.
 * @param ayah Ayah number within the surah, from 1.
 * @param verse The whole verse in the KFGQPC Uthmanic Hafs text.
 * @param index A position in `verse` (index of a UTF-16 code unit): on the letter or on any of its marks.
 * @returns The rule of that letter, or null when the letter is plain, the position is a space, or it is outside
 * the verse.
 * @remarks For "what is this colour?" when a reader taps a letter: pass the offset your text view reports. Pass
 * the whole verse, not the tapped word, or the rules that depend on the neighbouring words are lost. For many
 * positions of one verse, call `tajweedRules` once and search its clusters yourself.
 * @example
 * ```ts
 * import { tajweedRuleAt } from '@istaqem/tajweed';
 *
 * tajweedRuleAt(112, 2, 'ٱللَّهُ ٱلصَّمَدُ', 16); // → 'qalqalah': the damma of the last dal
 * tajweedRuleAt(112, 2, 'ٱللَّهُ ٱلصَّمَدُ', 7); // → null: the space
 * ```
 */
export function tajweedRuleAt(surah: number, ayah: number, verse: string, index: number): TajweedRule | null {
  const { clusters, rules } = tajweedRules(surah, ayah, verse);
  const at = clusters.findIndex((cluster) => index >= cluster.start && index < cluster.end);
  return at < 0 ? null : rules[at];
}

/**
 * Spans grouped by word: for each word of the text, the spans that make it up. A span that runs over several
 * words is cut where the words are.
 *
 * @param spans Spans in the order of the text, as `tajweedSpans` gives them.
 * @returns One list of spans per word, in order; the spaces themselves are left out. An empty list of spans gives
 * one empty word.
 * @remarks For a page that is set word by word (justified lines, a word that can be tapped or highlighted while
 * it is recited). Only the plain space separates words: a no-break space stays inside its word, which keeps a
 * sign such as the rub' al-hizb with the word it is tied to. Two spaces in a row give an empty word between them.
 * @example
 * ```ts
 * import { spansByWord, tajweedSpans } from '@istaqem/tajweed';
 *
 * spansByWord(tajweedSpans(112, 2, 'ٱللَّهُ ٱلصَّمَدُ'));
 * // → [ [ { text: 'ٱل', rule: 'silent' }, { text: 'لَّهُ', rule: null } ],
 * //     [ { text: 'ٱل', rule: 'silent' }, { text: 'صَّمَ', rule: null }, { text: 'دُ', rule: 'qalqalah' } ] ]
 * ```
 */
export function spansByWord(spans: readonly TajweedSpan[]): TajweedSpan[][] {
  const words: TajweedSpan[][] = [[]];
  for (const span of spans)
    span.text.split(' ').forEach((part, i) => {
      if (i > 0) words.push([]);
      if (part) words[words.length - 1].push({ text: part, rule: span.rule });
    });
  return words;
}

/**
 * A verse word by word: for each word, its spans.
 *
 * @param surah Surah number, from 1.
 * @param ayah Ayah number within the surah, from 1.
 * @param verse The text of that verse in the KFGQPC Uthmanic Hafs text.
 * @param options `only` keeps the rules you list; `merge: false` gives every coloured letter its own span.
 * @returns One list of spans per word, as {@link spansByWord} cuts them.
 * @remarks The rules are worked out on the whole verse first and cut into words after, so a letter that depends
 * on the next word (a tanween merged into it) keeps its colour. Never call `tajweedSpans` on one word at a time.
 * @example
 * ```ts
 * import { tajweedWords } from '@istaqem/tajweed';
 *
 * const words = tajweedWords(112, 2, 'ٱللَّهُ ٱلصَّمَدُ');
 * words.length; // → 2
 * words[1][2]; // → { text: 'دُ', rule: 'qalqalah' }
 * ```
 */
export function tajweedWords(surah: number, ayah: number, verse: string, options: TajweedOptions = {}): TajweedSpan[][] {
  return spansByWord(tajweedSpans(surah, ayah, verse, options));
}

type Ranges = readonly (readonly [number, number])[];

const inRanges = (ranges: Ranges) => (char: string) => {
  const code = char.codePointAt(0) ?? 0;
  return ranges.some(([from, to]) => code >= from && code <= to);
};

/** Letters that join on both sides (beh, jeem, seen, ain, feh … yeh, tatweel). */
const isDualJoining = inRanges([
  [0x626, 0x626],
  [0x628, 0x628],
  [0x62a, 0x62e],
  [0x633, 0x63a],
  [0x640, 0x647],
  [0x649, 0x64a],
  [0x66e, 0x66f],
  [0x6a1, 0x6a1],
  [0x6cc, 0x6cc],
]);
/** Letters that join to the letter before them only: alef, dal, reh, waw, teh marbuta. */
const joinsBack = inRanges([
  [0x622, 0x625],
  [0x627, 0x627],
  [0x629, 0x629],
  [0x62f, 0x632],
  [0x648, 0x648],
  [0x671, 0x671],
]);
/** Combining marks: transparent to joining. */
const isTransparent = inRanges([
  [0x610, 0x61a],
  [0x64b, 0x65f],
  [0x670, 0x670],
  [0x6d6, 0x6ed],
]);

const ZWJ = String.fromCodePoint(0x200d);
const lastLetter = (text: string) => [...text].reverse().find((char) => !isTransparent(char)) ?? '';
const firstLetter = (text: string) => [...text].find((char) => !isTransparent(char)) ?? '';
const joins = (before: string, after: string) =>
  isDualJoining(lastLetter(before)) && (isDualJoining(firstLetter(after)) || joinsBack(firstLetter(after)));

/**
 * Spans that keep their joined letter forms when each is drawn as a separate run: a zero-width joiner is added on
 * both sides of every boundary where the two letters really connect.
 *
 * @param spans The spans of one word or of one line, in order.
 * @returns The spans, with U+200D added to the texts where it is needed. A span that needs none is returned as it
 * is; nothing you passed is changed.
 * @remarks Use it only where the text engine shapes each coloured run on its own, so that a letter loses its
 * joined form where the colour changes: React Native on Android does, and so does a canvas that draws run by run.
 * iOS and browsers shape across runs and do not need it. The result is for display only: the joiners are invisible
 * but they are characters, so do not copy, search or measure offsets in the joined text.
 * @example
 * ```ts
 * import { tajweedSpans, withJoiners } from '@istaqem/tajweed';
 *
 * const spans = withJoiners(tajweedSpans(112, 2, 'ٱللَّهُ ٱلصَّمَدُ'));
 * spans[0].text.endsWith('\u200D'); // → true: the silent lam joins the lam after it
 * spans[1].text.startsWith('\u200D'); // → true
 * spans[3].text.endsWith('\u200D'); // → true: the meem joins the dal
 * ```
 */
export function withJoiners(spans: readonly TajweedSpan[]): TajweedSpan[] {
  return spans.map((span, i) => {
    const prev = spans[i - 1]?.text;
    const next = spans[i + 1]?.text;
    const head = prev && joins(prev, span.text) ? ZWJ : '';
    const tail = next && joins(span.text, next) ? ZWJ : '';
    return head || tail ? { ...span, text: head + span.text + tail } : span;
  });
}
