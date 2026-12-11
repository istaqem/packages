import { ARABIC_LETTERS, ARABIC_MARKS } from './ranges';

const ARABIC_LETTER = new RegExp(`[${ARABIC_LETTERS}]`);
const ARABIC_LETTER_ALL = new RegExp(`[${ARABIC_LETTERS}]`, 'g');
/** A run of Arabic letters with what may sit inside a word: marks, the tatweel, the zero-width (non-)joiner. */
const ARABIC_WORD = new RegExp(`[${ARABIC_LETTERS}${ARABIC_MARKS}\u0640\u200C\u200D]+`, 'g');
/**
 * What stays with the character before it: the Arabic marks, the marks of the extended Arabic blocks, Latin
 * combining accents, and the zero-width joiner and non-joiner.
 */
const EXTENDS = new RegExp(`[${ARABIC_MARKS}\u0897-\u089F\u08CA-\u08E1\u08E3-\u08FF\u0300-\u036F\u200C\u200D]`);

/**
 * A text split into the units a reader sees as one character: each letter together with the diacritics on it.
 *
 * @param text Any text.
 * @returns The clusters in order. Joined, they give back the text. A mark with no letter before it (at the very
 *   start) is a cluster of its own.
 * @remarks Use it whenever you would have indexed, sliced, reversed or counted a string character by
 *   character: `'بِسْمِ'.length` is 6, but there are 3 letters to reveal, colour or animate. Slicing between a
 *   letter and its shadda or vowel leaves a mark floating on the wrong letter. The split is the same as
 *   `Intl.Segmenter`'s grapheme clusters for Arabic text, with one difference: the Quran script's small waw and
 *   small ya (U+06E5, U+06E6) stay with the letter before them, as the other recitation marks do. It works on
 *   engines without `Intl.Segmenter` (Hermes). It does not join emoji sequences or Indic syllables.
 * @example
 * ```ts
 * graphemes('بِسْمِ'); // → ['بِ', 'سْ', 'مِ']
 * graphemes('اللَّهُ').length; // → 4
 * graphemes('Ṣalāh'.normalize('NFD')).length; // → 5
 * ```
 */
export function graphemes(text: string): string[] {
  const clusters: string[] = [];
  for (const char of text) {
    if (clusters.length && EXTENDS.test(char)) clusters[clusters.length - 1] += char;
    else clusters.push(char);
  }
  return clusters;
}

/**
 * The Arabic words of a text, as they are written (with their diacritics).
 *
 * @param text Any text.
 * @returns The words in order. A word is a run of Arabic letters with the marks and the tatweel inside it; spaces,
 *   digits, punctuation, verse-end signs and words of other scripts separate words and are not returned. A pause
 *   mark standing alone between two words is not a word.
 * @remarks Use it to reveal a verse word by word, or to count words. A particle written joined to the next word
 *   (وَ, بِ, لِ) is part of that word, as on the page. The words come out as written: fold each one
 *   ({@link foldArabic}) to compare them.
 * @example
 * ```ts
 * arabicWords('بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ'); // → ['بِسْمِ', 'اللَّهِ', 'الرَّحْمَنِ', 'الرَّحِيمِ']
 * arabicWords('قال: «نعم»، ثم ذهب.'); // → ['قال', 'نعم', 'ثم', 'ذهب']
 * arabicWords('Surah 2، آية ٢٥٥'); // → ['آية']
 * ```
 */
export function arabicWords(text: string): string[] {
  return (text.match(ARABIC_WORD) ?? []).filter((word) => ARABIC_LETTER.test(word));
}

/**
 * How many Arabic words a text has.
 *
 * @param text Any text.
 * @returns The number of words {@link arabicWords} finds: zero for a text without Arabic letters.
 * @remarks Words are counted as written, so a joined particle does not count on its own (وَٱللَّهُ is one word).
 *   Published word counts of the Quran differ with the counting convention and the edition; this function
 *   counts what is in the string you give it and claims nothing more.
 * @example
 * ```ts
 * wordCount('بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ'); // → 4
 * wordCount('سبحان الله، والحمد لله'); // → 4
 * wordCount('Subhan Allah'); // → 0
 * ```
 */
export function wordCount(text: string): number {
  return arabicWords(text).length;
}

/**
 * How many Arabic letters a text has, ignoring diacritics, the tatweel, digits, punctuation and spaces.
 *
 * @param text Any text.
 * @returns The number of Arabic letter characters. A letter with a shadda counts once.
 * @remarks It counts letters as they are written in the string: a doubled letter (shadda) is one, a hamza on
 *   its seat (أ) is one, and a letter the Quran script writes only as a small sign above the line (the
 *   superscript alif of ٱلرَّحۡمَٰنِ, the small waw and ya) is not counted. Scholars' letter counts of the Quran
 *   follow other conventions; do not present this number as one of them.
 * @example
 * ```ts
 * letterCount('بِسْمِ'); // → 3
 * letterCount('اللَّهُ'); // → 4
 * letterCount('رمضـــان 1447'); // → 5
 * ```
 */
export function letterCount(text: string): number {
  return (text.match(ARABIC_LETTER_ALL) ?? []).length;
}
