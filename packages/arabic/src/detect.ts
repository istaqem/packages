import { ARABIC_BLOCKS, ARABIC_LETTERS, HEBREW_LETTERS } from './ranges';

const IN_ARABIC_BLOCKS = new RegExp(`[${ARABIC_BLOCKS}]`);
const ARABIC_LETTER = new RegExp(`[${ARABIC_LETTERS}]`);
const RTL_LETTER = new RegExp(`[${ARABIC_LETTERS}${HEBREW_LETTERS}]`);
/** Basic Latin letters, Latin-1 letters (without × and ÷), Latin Extended-A and B, Latin Extended Additional. */
const LATIN_LETTER = /[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u1E00-\u1EFF]/;
/** Scripts without capital letters that are written left to right: Indic, Thai, Georgian, kana, CJK, Hangul. */
const UNCASED_LTR = /[\u0900-\u1FFF\u3040-\uD7FF]/;

/** The script {@link scriptOf} finds a character in. */
export type Script = 'arabic' | 'latin' | 'other';

/** The direction a text is laid out in, as {@link textDirection} returns it: right to left, or left to right. */
export type Direction = 'rtl' | 'ltr';

/** A letter that has a capital or a small form: Latin, Cyrillic, Greek, Armenian. */
const isCased = (char: string) => char.toLowerCase() !== char.toUpperCase();

/**
 * Whether a character is an Arabic letter: a letter of the Arabic script, in any of its Unicode blocks.
 *
 * @param char One character. Of a longer string only the first character is read.
 * @returns True for the letters (ا to ي, the alif wasla, the Persian, Urdu and other extended letters, and the
 *   presentation forms such as ﻻ). False for diacritics, digits, punctuation, the tatweel, the small waw and
 *   small ya of the Quran script, anything not Arabic and the empty string.
 * @remarks Use {@link isArabicMark} for diacritics and {@link scriptOf} when digits and punctuation should
 *   count as Arabic too.
 * @example
 * ```ts
 * isArabicLetter('ب'); // → true
 * isArabicLetter('ٱ'); // → true
 * isArabicLetter('٣'); // → false
 * isArabicLetter('ـ'); // → false
 * isArabicLetter('b'); // → false
 * ```
 */
export function isArabicLetter(char: string): boolean {
  return ARABIC_LETTER.test(char.charAt(0));
}

/**
 * The script a character belongs to: `'arabic'`, `'latin'` or `'other'`.
 *
 * @param char One character. Of a longer string only the first character is read.
 * @returns `'arabic'` for every character of the Arabic blocks of Unicode (letters, diacritics, Arabic-Indic and
 *   Persian digits, Arabic punctuation, presentation forms); `'latin'` for the Latin letters A to Z and their
 *   accented and extended forms; `'other'` for everything else: spaces, Western digits, common punctuation,
 *   other scripts and the empty string.
 * @remarks Use it to pick a font or a line height per run of text. Western digits and spaces are `'other'`: they
 *   belong to no script, so keep them with the run before them.
 * @example
 * ```ts
 * scriptOf('ب'); // → 'arabic'
 * scriptOf('٣'); // → 'arabic'
 * scriptOf('،'); // → 'arabic'
 * scriptOf('é'); // → 'latin'
 * scriptOf('3'); // → 'other'
 * scriptOf('я'); // → 'other'
 * ```
 */
export function scriptOf(char: string): Script {
  const first = char.charAt(0);
  if (IN_ARABIC_BLOCKS.test(first)) return 'arabic';
  return LATIN_LETTER.test(first) ? 'latin' : 'other';
}

/**
 * Whether a text has at least one Arabic character: a letter, a diacritic, an Arabic digit or Arabic punctuation.
 *
 * @param text Any text.
 * @returns True as soon as one character is in the Arabic blocks of Unicode.
 * @remarks Use it to decide how to treat a search query (Arabic folding or Latin folding) or whether a string
 *   needs the Arabic font. A string of Arabic-Indic digits alone ("١٢٣") counts. For "is this text Arabic, not
 *   mixed" use {@link isArabic}.
 * @example
 * ```ts
 * hasArabic('Surah الفاتحة'); // → true
 * hasArabic('Al-Fatihah'); // → false
 * hasArabic('١٢٣'); // → true
 * ```
 */
export function hasArabic(text: string): boolean {
  return IN_ARABIC_BLOCKS.test(text);
}

/**
 * Whether a text is written in Arabic only: it has at least one Arabic letter and no letter of a script with
 * capitals (Latin, Cyrillic, Greek, Armenian).
 *
 * @param text Any text.
 * @returns True for Arabic words with or without diacritics, digits (of any kind), punctuation and spaces around
 *   them. False for mixed text, for text without an Arabic letter and for the empty string.
 * @remarks Use it to choose between an Arabic and a Latin layout for a whole string (a title, a name). Letters
 *   of scripts that have no capitals (Hebrew, Chinese) are not noticed, so "عربي 中文" is true: the check is
 *   meant to tell Arabic from the languages written with Latin or Cyrillic letters.
 * @example
 * ```ts
 * isArabic('بِسْمِ اللَّهِ'); // → true
 * isArabic('سورة 2، آية 255'); // → true
 * isArabic('Surah الفاتحة'); // → false
 * isArabic('123'); // → false
 * ```
 */
export function isArabic(text: string): boolean {
  let seen = false;
  for (const char of text) {
    if (ARABIC_LETTER.test(char)) seen = true;
    else if (!IN_ARABIC_BLOCKS.test(char) && isCased(char)) return false;
  }
  return seen;
}

/**
 * The direction to lay a text out in, decided by its first letter: `'rtl'` when it is Arabic or Hebrew, `'ltr'`
 * when it is a letter of another script.
 *
 * @param text Any text.
 * @param fallback What to answer when the text has no letter at all (digits, punctuation, empty). Default `'ltr'`.
 * @returns `'rtl'` or `'ltr'`.
 * @remarks This is the first-strong-character rule browsers apply to `dir="auto"`. Digits (Western and
 *   Arabic-Indic), diacritics, punctuation, spaces and emoji decide nothing. Use it for user-typed or mixed
 *   content (a search box, a note, a translated title); for your own interface follow the app's language
 *   instead. The common mistake is to test the whole string with {@link hasArabic}: "iPhone في الجزائر" has
 *   Arabic in it but starts left to right.
 * @example
 * ```ts
 * textDirection('بسم الله'); // → 'rtl'
 * textDirection('Surah الفاتحة'); // → 'ltr'
 * textDirection('2:255 آية الكرسي'); // → 'rtl'
 * textDirection('123'); // → 'ltr'
 * textDirection('١٢٣', 'rtl'); // → 'rtl'
 * ```
 */
export function textDirection(text: string, fallback: Direction = 'ltr'): Direction {
  for (const char of text) {
    if (RTL_LETTER.test(char)) return 'rtl';
    if (isCased(char) || UNCASED_LTR.test(char)) return 'ltr';
  }
  return fallback;
}
