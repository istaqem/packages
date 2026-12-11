/**
 * What a colour key needs: which rules a text shows, how many letters follow each, and the rows of the key with
 * their words and colours.
 */
import {
  TAJWEED_PALETTES,
  tajweedLabel,
  type TajweedLang,
  tajweedName,
  type TajweedPalette,
  type TajweedScheme,
  type TajweedVision,
} from './rules';
import { TAJWEED_RULES, type TajweedOptions, type TajweedRule, tajweedRules } from './tajweed';

/** How many letters follow each rule: every rule is there, with 0 for one that does not occur. */
export type TajweedRuleCounts = Record<TajweedRule, number>;

/**
 * How many times each rule occurs in a list of rules.
 *
 * @param rules Rules, one per letter, with null for a plain letter: the `rules` of `tajweedRules`, or several of
 * them put end to end.
 * @returns The count of every rule; 0 for a rule that is not in the list. Nulls are not counted.
 * @remarks Use it when you already have the rules. From a verse, {@link ruleCounts} is shorter.
 * @example
 * ```ts
 * import { countRules } from '@istaqem/tajweed';
 *
 * countRules(['silent', 'silent', null, 'qalqalah']);
 * // → { maddLazim: 0, maddWajib: 0, maddJaiz: 0, ghunnah: 0, silent: 2, tafkhim: 0, qalqalah: 1 }
 * ```
 */
export function countRules(rules: readonly (TajweedRule | null)[]): TajweedRuleCounts {
  const of = (rule: TajweedRule) => rules.filter((one) => one === rule).length;
  return {
    maddLazim: of('maddLazim'),
    maddWajib: of('maddWajib'),
    maddJaiz: of('maddJaiz'),
    ghunnah: of('ghunnah'),
    silent: of('silent'),
    tafkhim: of('tafkhim'),
    qalqalah: of('qalqalah'),
  };
}

/**
 * How many letters of a verse follow each rule.
 *
 * @param surah Surah number, from 1.
 * @param ayah Ayah number within the surah, from 1.
 * @param verse The text of that verse in the KFGQPC Uthmanic Hafs text.
 * @param options `only` counts the rules you list and leaves the others at 0.
 * @returns The count of every rule; 0 for a rule the verse does not show.
 * @remarks It counts letters, not runs: the hamzat al-wasl and the lam of "al-" are two silent letters although
 * they are drawn as one span. For a page or a surah, add the verses up with {@link sumRuleCounts}; do not join the
 * verses into one text, which would move the stops.
 * @example
 * ```ts
 * import { ruleCounts } from '@istaqem/tajweed';
 *
 * ruleCounts(112, 2, 'ٱللَّهُ ٱلصَّمَدُ');
 * // → { maddLazim: 0, maddWajib: 0, maddJaiz: 0, ghunnah: 0, silent: 4, tafkhim: 0, qalqalah: 1 }
 * ```
 */
export function ruleCounts(surah: number, ayah: number, verse: string, options: TajweedOptions = {}): TajweedRuleCounts {
  return countRules(tajweedRules(surah, ayah, verse, options).rules);
}

/**
 * Several counts added together: the counts of a page, a surah or a selection.
 *
 * @param counts The counts of each verse, as {@link ruleCounts} gives them.
 * @returns A new object with the sum for every rule; all zeros for an empty list.
 * @example
 * ```ts
 * import { ruleCounts, sumRuleCounts } from '@istaqem/tajweed';
 *
 * const page = sumRuleCounts([ruleCounts(112, 1, 'قُلۡ هُوَ ٱللَّهُ أَحَدٌ'), ruleCounts(112, 2, 'ٱللَّهُ ٱلصَّمَدُ')]);
 * page.silent; // → 6
 * page.qalqalah; // → 2
 * ```
 */
export function sumRuleCounts(counts: readonly TajweedRuleCounts[]): TajweedRuleCounts {
  const of = (rule: TajweedRule) => counts.reduce((sum, one) => sum + one[rule], 0);
  return {
    maddLazim: of('maddLazim'),
    maddWajib: of('maddWajib'),
    maddJaiz: of('maddJaiz'),
    ghunnah: of('ghunnah'),
    silent: of('silent'),
    tafkhim: of('tafkhim'),
    qalqalah: of('qalqalah'),
  };
}

/**
 * The rules that occur at least once, from their counts.
 *
 * @param counts Counts, as {@link ruleCounts} or {@link sumRuleCounts} gives them.
 * @returns The rules with a count above 0, in the order of a colour key.
 * @remarks Use it after {@link sumRuleCounts} to show a key with only the colours a page really has. For one
 * verse, {@link rulesIn} goes straight from the text.
 * @example
 * ```ts
 * import { countRules, rulesWithCount } from '@istaqem/tajweed';
 *
 * rulesWithCount(countRules(['qalqalah', 'silent', 'silent'])); // → ['silent', 'qalqalah']
 * ```
 */
export function rulesWithCount(counts: TajweedRuleCounts): TajweedRule[] {
  return TAJWEED_RULES.filter((rule) => counts[rule] > 0);
}

/**
 * The rules a verse shows, each once.
 *
 * @param surah Surah number, from 1.
 * @param ayah Ayah number within the surah, from 1.
 * @param verse The text of that verse in the KFGQPC Uthmanic Hafs text.
 * @param options `only` looks for the rules you list and no other.
 * @returns The rules in the order of a colour key (not in the order they appear in the verse); an empty list for
 * a verse with no coloured letter.
 * @remarks For a key under one verse that lists only its own colours. When you also want how often, use
 * {@link ruleCounts}.
 * @example
 * ```ts
 * import { rulesIn } from '@istaqem/tajweed';
 *
 * rulesIn(112, 2, 'ٱللَّهُ ٱلصَّمَدُ'); // → ['silent', 'qalqalah']
 * rulesIn(1, 1, 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ'); // → ['silent', 'tafkhim']
 * ```
 */
export function rulesIn(surah: number, ayah: number, verse: string, options: TajweedOptions = {}): TajweedRule[] {
  return rulesWithCount(ruleCounts(surah, ayah, verse, options));
}

/** One row of a colour key: the answer of {@link tajweedLegend}, one per rule. */
export interface TajweedLegendEntry {
  /** The rule. */
  rule: TajweedRule;
  /** Its name alone ("Necessary madd"). */
  name: string;
  /** Its full line in a key ("Necessary madd · 6 counts"). */
  label: string;
  /** Its colour, as a CSS colour string. */
  color: string;
}

/** The language and the colours of a key: the options of {@link tajweedLegend}. */
export interface TajweedLegendOptions {
  /** The language of the words. Default: English. */
  lang?: TajweedLang;
  /** The page the colours are for. Default: light. */
  scheme?: TajweedScheme;
  /** The colour vision the palette is tuned for. Default: `'normal'`. */
  vision?: TajweedVision;
  /** Colours of your own: each one you give replaces the palette's colour for that rule. */
  colors?: Partial<TajweedPalette>;
}

/**
 * The rows of a colour key: for each rule its name, its line of words and its colour, as plain data.
 *
 * @param rules The rules to list, in the order to show them. Default: all seven, in the order of a colour key.
 * @param options The language of the words, and the palette or your own colours.
 * @returns One entry per rule you passed, in the same order.
 * @remarks Draw it with whatever you have: a list in React Native, a `<ul>` on the web. Pass {@link rulesIn} or
 * {@link rulesWithCount} as `rules` for a key that shows only the colours of the text on screen. Give it the same
 * colours as the text, or the key will not match what it explains.
 * @example
 * ```ts
 * import { rulesIn, tajweedLegend } from '@istaqem/tajweed';
 *
 * tajweedLegend(rulesIn(112, 2, 'ٱللَّهُ ٱلصَّمَدُ'), { lang: 'fr', scheme: 'dark' });
 * // → [ { rule: 'silent', name: 'Non prononcé', label: 'Non prononcé', color: '#8E8E93' },
 * //     { rule: 'qalqalah', name: 'Qalqala', label: 'Qalqala', color: '#6CCBFF' } ]
 *
 * tajweedLegend().length; // → 7
 * ```
 */
export function tajweedLegend(rules: readonly TajweedRule[] = TAJWEED_RULES, options: TajweedLegendOptions = {}): TajweedLegendEntry[] {
  const { lang = 'en', scheme = 'light', vision = 'normal', colors } = options;
  const palette = { ...TAJWEED_PALETTES[vision][scheme], ...colors };
  return rules.map((rule) => ({ rule, name: tajweedName(rule, lang), label: tajweedLabel(rule, lang), color: palette[rule] }));
}
