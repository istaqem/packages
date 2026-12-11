/**
 * The names of the 114 surahs as the Istaqem app shows them: in Arabic, in Latin letters, and what the name
 * means in English, French, Spanish and Russian.
 */
import { NAMES_ARABIC, NAMES_EN, NAMES_ES, NAMES_FR, NAMES_RU, NAMES_TRANSLITERATED } from './data';
import { SURAH_COUNT } from './quran';
import { check } from './tables';

/** A language the surah names come in: Arabic, English, French, Spanish or Russian. */
export type SurahNameLang = 'ar' | 'en' | 'fr' | 'es' | 'ru';

/** The names of one surah. */
export interface SurahName {
  /** Surah number, 1 to 114. */
  surah: number;
  /** The Arabic name, without the word "surah" and without vowel marks: "البقرة". */
  arabic: string;
  /** The name in Latin letters: "Al-Baqarah". */
  transliteration: string;
  /** What the name means, in English: "The Cow". */
  en: string;
  /** What the name means, in French: "La vache". */
  fr: string;
  /** What the name means, in Spanish: "La Vaca". */
  es: string;
  /** What the name means, in Russian: "Корова". */
  ru: string;
}

const list = (names: string) => names.split('|');
const ARABIC = list(NAMES_ARABIC);
const TRANSLITERATED = list(NAMES_TRANSLITERATED);
const MEANINGS: Record<Exclude<SurahNameLang, 'ar'>, string[]> = {
  en: list(NAMES_EN),
  fr: list(NAMES_FR),
  es: list(NAMES_ES),
  ru: list(NAMES_RU),
};

/**
 * The names of a surah.
 *
 * @param surah Surah number, 1 to 114.
 * @returns Its Arabic name, its name in Latin letters and what the name means in four languages.
 * @throws RangeError when the surah does not exist.
 * @remarks The usual title is the Arabic name for Arabic readers and the transliteration for everyone else,
 *   with the meaning as a second line. Sources spell a few Arabic names differently (with or without a hamza)
 *   and transliterate in their own ways; these are the spellings the Istaqem app uses.
 * @example
 * ```ts
 * surahName(2); // → { surah: 2, arabic: 'البقرة', transliteration: 'Al-Baqarah', en: 'The Cow', fr: 'La vache', es: 'La Vaca', ru: 'Корова' }
 * surahName(36).transliteration; // → 'Ya-Sin'
 * ```
 */
export function surahName(surah: number): SurahName {
  check('Surah', surah, SURAH_COUNT);
  const i = surah - 1;
  return {
    surah,
    arabic: ARABIC[i],
    transliteration: TRANSLITERATED[i],
    en: MEANINGS.en[i],
    fr: MEANINGS.fr[i],
    es: MEANINGS.es[i],
    ru: MEANINGS.ru[i],
  };
}

/**
 * The names of every surah, in the order of the mushaf.
 *
 * @returns 114 items, Al-Fatihah first (a new list on every call).
 * @remarks The list to draw a surah index from, or to search by name. Join it with `allSurahs` by the `surah`
 *   number when you also want verse counts.
 * @example
 * ```ts
 * surahNames().length; // → 114
 * surahNames()[17].transliteration; // → 'Al-Kahf'
 * ```
 */
export function surahNames(): SurahName[] {
  return ARABIC.map((_, i) => surahName(i + 1));
}

/**
 * A surah's name for a reader of one language.
 *
 * @param surah Surah number, 1 to 114.
 * @param lang The reader's language.
 * @returns The Arabic name for `'ar'`; for the other languages, what the name means in that language.
 * @throws RangeError when the surah does not exist.
 * @remarks The meaning is a gloss, not the surah's title: show it beside the transliteration
 *   (`surahName(surah).transliteration`), not instead of it. Some names are left untranslated in a language
 *   (Al-A'raf in French).
 * @example
 * ```ts
 * surahNameIn(18, 'ar'); // → 'الكهف'
 * surahNameIn(18, 'en'); // → 'The Cave'
 * surahNameIn(18, 'fr'); // → 'La caverne'
 * ```
 */
export function surahNameIn(surah: number, lang: SurahNameLang): string {
  check('Surah', surah, SURAH_COUNT);
  return lang === 'ar' ? ARABIC[surah - 1] : MEANINGS[lang][surah - 1];
}
