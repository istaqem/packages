/**
 * What there is to say about each rule: its words in five languages, how long it is held, and the colours the
 * Istaqem app draws it in. The words are the app's own colour key; the colours are its mushaf page.
 */
import { TAJWEED_RULES, type TajweedRule } from './tajweed';

/** A language the rule names are written in. */
export type TajweedLang = 'en' | 'fr' | 'ar' | 'es' | 'ru';

/**
 * The five languages of the rule names, in the order the Istaqem app lists them.
 *
 * @example
 * ```ts
 * import { TAJWEED_LANGS } from '@istaqem/tajweed';
 *
 * TAJWEED_LANGS; // → ['en', 'fr', 'ar', 'es', 'ru']
 * ```
 */
export const TAJWEED_LANGS: readonly TajweedLang[] = ['en', 'fr', 'ar', 'es', 'ru'];

/**
 * The line of a colour key for each rule, in each language: the name of the rule and, where there is something to
 * add, its length or what it covers. These are the words of the Istaqem app's key.
 *
 * @remarks Read one with {@link tajweedLabel}. For the name alone, see {@link TAJWEED_NAMES}.
 * @example
 * ```ts
 * import { TAJWEED_LABELS } from '@istaqem/tajweed';
 *
 * TAJWEED_LABELS.en.maddLazim; // → 'Necessary madd · 6 counts'
 * TAJWEED_LABELS.ar.qalqalah; // → 'قلقلة'
 * ```
 */
export const TAJWEED_LABELS: Record<TajweedLang, Record<TajweedRule, string>> = {
  en: {
    maddLazim: 'Necessary madd · 6 counts',
    maddWajib: 'Obligatory madd · 4–5 counts',
    maddJaiz: 'Permissible madd · 2, 4 or 5 counts',
    ghunnah: 'Ghunnah · ikhfa, idgham, iqlab',
    silent: 'Not pronounced',
    tafkhim: 'Heavy raa (tafkhim)',
    qalqalah: 'Qalqalah',
  },
  fr: {
    maddLazim: 'Madd nécessaire · 6 temps',
    maddWajib: 'Madd obligatoire · 4–5 temps',
    maddJaiz: 'Madd permis · 2, 4 ou 5 temps',
    ghunnah: 'Ghunna · ikhfa, idgham, iqlab',
    silent: 'Non prononcé',
    tafkhim: 'Ra emphatique (tafkhim)',
    qalqalah: 'Qalqala',
  },
  ar: {
    maddLazim: 'مد لازم 6 حركات',
    maddWajib: 'مد واجب 4 أو 5 حركات',
    maddJaiz: 'مد جائز 2 أو 4 أو 5 حركات',
    ghunnah: 'غنة: إخفاء وإدغام وإقلاب',
    silent: 'ما لا يلفظ',
    tafkhim: 'تفخيم الراء',
    qalqalah: 'قلقلة',
  },
  es: {
    maddLazim: 'Madd necesario · 6 tiempos',
    maddWajib: 'Madd obligatorio · 4–5 tiempos',
    maddJaiz: 'Madd permitido · 2, 4 o 5 tiempos',
    ghunnah: 'Ghunna · ikhfa, idgham, iqlab',
    silent: 'No se pronuncia',
    tafkhim: 'Ra enfática (tafjim)',
    qalqalah: 'Qalqala',
  },
  ru: {
    maddLazim: 'Необходимый мадд · 6 долей',
    maddWajib: 'Обязательный мадд · 4–5 долей',
    maddJaiz: 'Допустимый мадд · 2, 4 или 5 долей',
    ghunnah: 'Гунна · ихфа, идгам, икляб',
    silent: 'Не произносится',
    tafkhim: 'Твёрдая ра (тафхим)',
    qalqalah: 'Калькаля',
  },
};

/**
 * The name of each rule alone, in each language: the opening words of {@link TAJWEED_LABELS}, without the counts.
 *
 * @remarks Read one with {@link tajweedName}. Use the names where space is short (a chip, a tooltip title) and the
 * labels in a key.
 * @example
 * ```ts
 * import { TAJWEED_NAMES } from '@istaqem/tajweed';
 *
 * TAJWEED_NAMES.en.maddLazim; // → 'Necessary madd'
 * TAJWEED_NAMES.ar.ghunnah; // → 'غنة'
 * ```
 */
export const TAJWEED_NAMES: Record<TajweedLang, Record<TajweedRule, string>> = {
  en: {
    maddLazim: 'Necessary madd',
    maddWajib: 'Obligatory madd',
    maddJaiz: 'Permissible madd',
    ghunnah: 'Ghunnah',
    silent: 'Not pronounced',
    tafkhim: 'Heavy raa (tafkhim)',
    qalqalah: 'Qalqalah',
  },
  fr: {
    maddLazim: 'Madd nécessaire',
    maddWajib: 'Madd obligatoire',
    maddJaiz: 'Madd permis',
    ghunnah: 'Ghunna',
    silent: 'Non prononcé',
    tafkhim: 'Ra emphatique (tafkhim)',
    qalqalah: 'Qalqala',
  },
  ar: {
    maddLazim: 'مد لازم',
    maddWajib: 'مد واجب',
    maddJaiz: 'مد جائز',
    ghunnah: 'غنة',
    silent: 'ما لا يلفظ',
    tafkhim: 'تفخيم الراء',
    qalqalah: 'قلقلة',
  },
  es: {
    maddLazim: 'Madd necesario',
    maddWajib: 'Madd obligatorio',
    maddJaiz: 'Madd permitido',
    ghunnah: 'Ghunna',
    silent: 'No se pronuncia',
    tafkhim: 'Ra enfática (tafjim)',
    qalqalah: 'Qalqala',
  },
  ru: {
    maddLazim: 'Необходимый мадд',
    maddWajib: 'Обязательный мадд',
    maddJaiz: 'Допустимый мадд',
    ghunnah: 'Гунна',
    silent: 'Не произносится',
    tafkhim: 'Твёрдая ра (тафхим)',
    qalqalah: 'Калькаля',
  },
};

/**
 * One line of explanation for each rule, in English: what the colour covers.
 *
 * @remarks English only: the app has no longer explanation in its other languages, and none was written for this
 * package. In another language, show {@link tajweedLabel}, which says the same in fewer words.
 * @example
 * ```ts
 * import { TAJWEED_DESCRIPTIONS } from '@istaqem/tajweed';
 *
 * TAJWEED_DESCRIPTIONS.silent; // → 'Not pronounced: hamzat al-wasl, lam shamsiyyah, silent letters, idgham'
 * ```
 */
export const TAJWEED_DESCRIPTIONS: Record<TajweedRule, string> = {
  maddLazim: 'Madd lazim, 6 counts',
  maddWajib: 'Madd wajib muttasil, 4 to 5 counts',
  maddJaiz: 'Madd jaiz munfasil and silah kubra, 2, 4 or 5 counts',
  ghunnah: 'Ghunnah, 2 counts: ikhfa, iqlab, idgham with ghunnah, noon and meem with shaddah',
  silent: 'Not pronounced: hamzat al-wasl, lam shamsiyyah, silent letters, idgham',
  tafkhim: 'Heavy raa',
  qalqalah: 'Qalqalah',
};

/**
 * How many counts (harakat) each rule is held for: one number, or the lengths a reciter may choose from. Empty for
 * the rules that are not about length.
 *
 * @example
 * ```ts
 * import { TAJWEED_COUNTS } from '@istaqem/tajweed';
 *
 * TAJWEED_COUNTS.maddLazim; // → [6]
 * TAJWEED_COUNTS.maddJaiz; // → [2, 4, 5]
 * TAJWEED_COUNTS.qalqalah; // → []
 * ```
 */
export const TAJWEED_COUNTS: Record<TajweedRule, readonly number[]> = {
  maddLazim: [6],
  maddWajib: [4, 5],
  maddJaiz: [2, 4, 5],
  ghunnah: [2],
  silent: [],
  tafkhim: [],
  qalqalah: [],
};

/** The colour of each rule, as CSS colour strings: one palette. */
export type TajweedPalette = Record<TajweedRule, string>;

/** Light or dark: the page the colours are drawn on. */
export type TajweedScheme = 'light' | 'dark';

/**
 * The colour vision a palette is tuned for: `'normal'` is the key of the printed tajweed mushafs, the three others
 * keep the rules apart for a reader with that colour-vision deficiency.
 */
export type TajweedVision = 'normal' | 'deutan' | 'protan' | 'tritan';

/**
 * The palettes of the Istaqem app: for each colour vision, the colours on a light page and on a dark one.
 *
 * `normal` is the key of the printed tajweed mushafs (madd in reds and orange, ghunnah green, the heavy raa dark
 * blue, qalqalah light blue, what is not read grey), lifted on the dark page so that it stays readable. The three
 * others keep the same families and move them until every two rules stay apart for that vision.
 *
 * @remarks Read one with {@link tajweedPalette}. The light palettes are made for cream or white paper and the dark
 * ones for a near-black page: on a coloured background, check the contrast yourself.
 * @example
 * ```ts
 * import { TAJWEED_PALETTES } from '@istaqem/tajweed';
 *
 * TAJWEED_PALETTES.normal.light.ghunnah; // → '#17913A'
 * TAJWEED_PALETTES.normal.dark.ghunnah; // → '#5FD47E'
 * ```
 */
export const TAJWEED_PALETTES: Record<TajweedVision, Record<TajweedScheme, TajweedPalette>> = {
  normal: {
    light: {
      maddLazim: '#A0001C',
      maddWajib: '#E2262F',
      maddJaiz: '#EA7A0C',
      ghunnah: '#17913A',
      silent: '#9C9A94',
      tafkhim: '#1C3D9E',
      qalqalah: '#2C97D3',
    },
    dark: {
      maddLazim: '#FF5C70',
      maddWajib: '#FF8A7A',
      maddJaiz: '#FFB45E',
      ghunnah: '#5FD47E',
      silent: '#8E8E93',
      tafkhim: '#86A8FF',
      qalqalah: '#6CCBFF',
    },
  },
  deutan: {
    light: {
      maddLazim: '#7B0F55',
      maddWajib: '#B70A10',
      maddJaiz: '#DA7000',
      ghunnah: '#1C7C5B',
      silent: '#9C9A94',
      tafkhim: '#163CA4',
      qalqalah: '#1D95D3',
    },
    dark: {
      maddLazim: '#CB395C',
      maddWajib: '#E85215',
      maddJaiz: '#FFB84D',
      ghunnah: '#00CE85',
      silent: '#8E8E93',
      tafkhim: '#6689FF',
      qalqalah: '#5FD0FF',
    },
  },
  protan: {
    light: {
      maddLazim: '#9B050D',
      maddWajib: '#ED176B',
      maddJaiz: '#D0760C',
      ghunnah: '#087353',
      silent: '#9C9A94',
      tafkhim: '#183D9F',
      qalqalah: '#0295D5',
    },
    dark: {
      maddLazim: '#EC0078',
      maddWajib: '#FD2A21',
      maddJaiz: '#E99323',
      ghunnah: '#84FF8E',
      silent: '#8E8E93',
      tafkhim: '#5479F2',
      qalqalah: '#6DCCFF',
    },
  },
  tritan: {
    light: {
      maddLazim: '#A0001C',
      maddWajib: '#846173',
      maddJaiz: '#DD6D00',
      ghunnah: '#027B14',
      silent: '#9C9A94',
      tafkhim: '#1A2E90',
      qalqalah: '#008DFF',
    },
    dark: {
      maddLazim: '#FF5C6F',
      maddWajib: '#90604B',
      maddJaiz: '#FFB45D',
      ghunnah: '#54D982',
      silent: '#8E8E93',
      tafkhim: '#2587FF',
      qalqalah: '#BDC5FF',
    },
  },
};

/**
 * Whether a value is the name of a tajweed rule.
 *
 * @param value Anything: a string read from storage, a query parameter, a `data-` attribute.
 * @returns True for one of the seven names of {@link TAJWEED_RULES}, and TypeScript then knows the type.
 * @remarks Use it on values that come from outside your code before you index a palette or a table of labels
 * with them. Names are case-sensitive: `'Qalqalah'` is not a rule.
 * @example
 * ```ts
 * import { isTajweedRule } from '@istaqem/tajweed';
 *
 * isTajweedRule('qalqalah'); // → true
 * isTajweedRule('ikhfa'); // → false
 * isTajweedRule(null); // → false
 * ```
 */
export function isTajweedRule(value: unknown): value is TajweedRule {
  return typeof value === 'string' && (TAJWEED_RULES as readonly string[]).includes(value);
}

/**
 * The line of a colour key for a rule: its name and, where there is one, its length or what it covers.
 *
 * @param rule The rule.
 * @param lang The language. Default: English.
 * @returns The words, as the Istaqem app shows them in its colour key.
 * @remarks For a key or a legend. Where space is short, use {@link tajweedName}. The Arabic labels write their
 * numbers with Western digits; convert them if your app shows Arabic-Indic digits.
 * @example
 * ```ts
 * import { tajweedLabel } from '@istaqem/tajweed';
 *
 * tajweedLabel('maddWajib'); // → 'Obligatory madd · 4–5 counts'
 * tajweedLabel('maddWajib', 'fr'); // → 'Madd obligatoire · 4–5 temps'
 * tajweedLabel('ghunnah', 'ar'); // → 'غنة: إخفاء وإدغام وإقلاب'
 * ```
 */
export function tajweedLabel(rule: TajweedRule, lang: TajweedLang = 'en'): string {
  return TAJWEED_LABELS[lang][rule];
}

/**
 * The name of a rule alone, without its counts.
 *
 * @param rule The rule.
 * @param lang The language. Default: English.
 * @returns The name: the opening words of {@link tajweedLabel}.
 * @remarks For a chip, a tooltip title or a spoken label. In a key, {@link tajweedLabel} tells the reader more.
 * @example
 * ```ts
 * import { tajweedName } from '@istaqem/tajweed';
 *
 * tajweedName('maddWajib'); // → 'Obligatory madd'
 * tajweedName('qalqalah', 'ru'); // → 'Калькаля'
 * ```
 */
export function tajweedName(rule: TajweedRule, lang: TajweedLang = 'en'): string {
  return TAJWEED_NAMES[lang][rule];
}

/** Everything the package knows about one rule: the answer of {@link tajweedRuleInfo}. */
export interface TajweedRuleInfo {
  /** The rule. */
  rule: TajweedRule;
  /** Its name in the language asked for ({@link tajweedName}). */
  name: string;
  /** Its line in a colour key, in the language asked for ({@link tajweedLabel}). */
  label: string;
  /** What the label adds to the name ("6 counts"), or an empty string when the label is the name. */
  detail: string;
  /** One line of explanation, always in English ({@link TAJWEED_DESCRIPTIONS}). */
  description: string;
  /** The counts it is held for ({@link TAJWEED_COUNTS}); empty for a rule that is not about length. */
  counts: readonly number[];
}

/**
 * Everything there is to say about a rule, in one object: for a detail sheet or a tooltip.
 *
 * @param rule The rule.
 * @param lang The language of the name, the label and the detail. Default: English.
 * @returns The rule's words and counts. `description` is in English whatever the language.
 * @remarks Use it when a reader taps a coloured letter and you show what the colour means. For a whole key, use
 * `tajweedLegend`, which also gives the colours.
 * @example
 * ```ts
 * import { tajweedRuleInfo } from '@istaqem/tajweed';
 *
 * tajweedRuleInfo('maddJaiz');
 * // → { rule: 'maddJaiz',
 * //     name: 'Permissible madd',
 * //     label: 'Permissible madd · 2, 4 or 5 counts',
 * //     detail: '2, 4 or 5 counts',
 * //     description: 'Madd jaiz munfasil and silah kubra, 2, 4 or 5 counts',
 * //     counts: [2, 4, 5] }
 *
 * tajweedRuleInfo('maddLazim', 'ar').detail; // → '6 حركات'
 * ```
 */
export function tajweedRuleInfo(rule: TajweedRule, lang: TajweedLang = 'en'): TajweedRuleInfo {
  const name = tajweedName(rule, lang);
  const label = tajweedLabel(rule, lang);
  return {
    rule,
    name,
    label,
    detail: label.slice(name.length).replace(/^[\s·:]+/, ''),
    description: TAJWEED_DESCRIPTIONS[rule],
    counts: TAJWEED_COUNTS[rule],
  };
}

/**
 * The colours of the seven rules for a page and a colour vision.
 *
 * @param scheme The page: `'light'` or `'dark'`. Default: light.
 * @param vision The colour vision the palette is tuned for. Default: `'normal'`, the key of the printed mushafs.
 * @returns A new object with the colour of each rule: yours to change.
 * @remarks The usual start: take the palette, override a colour or two with a spread, and hand it to your
 * renderer or to `tajweedCss`. The mistake to avoid is using the light palette on a dark page: the dark reds and
 * blues disappear there.
 * @example
 * ```ts
 * import { tajweedPalette } from '@istaqem/tajweed';
 *
 * tajweedPalette().qalqalah; // → '#2C97D3'
 * tajweedPalette('dark').qalqalah; // → '#6CCBFF'
 * tajweedPalette('light', 'deutan').maddLazim; // → '#7B0F55'
 *
 * const mine = { ...tajweedPalette('dark'), silent: '#666666' };
 * ```
 */
export function tajweedPalette(scheme: TajweedScheme = 'light', vision: TajweedVision = 'normal'): TajweedPalette {
  return { ...TAJWEED_PALETTES[vision][scheme] };
}

/**
 * The colour of one rule.
 *
 * @param rule The rule, or null for plain text.
 * @param scheme The page: `'light'` or `'dark'`. Default: light.
 * @param vision The colour vision the palette is tuned for. Default: `'normal'`.
 * @returns The colour as a CSS string, or null for null: plain text keeps the colour of your ink.
 * @remarks Handy inside a `map` over spans, where `span.rule` may be null. When you draw many spans with a palette
 * of your own, index that palette directly instead.
 * @example
 * ```ts
 * import { tajweedColor } from '@istaqem/tajweed';
 *
 * tajweedColor('ghunnah'); // → '#17913A'
 * tajweedColor('ghunnah', 'dark'); // → '#5FD47E'
 * tajweedColor(null); // → null
 * ```
 */
export function tajweedColor(rule: TajweedRule | null, scheme: TajweedScheme = 'light', vision: TajweedVision = 'normal'): string | null {
  return rule ? TAJWEED_PALETTES[vision][scheme][rule] : null;
}
