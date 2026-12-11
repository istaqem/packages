/**
 * Arabic diacritics: harakat, tanwin, shadda, sukun, superscript alif and the Quranic annotation marks. Written as
 * escapes, because editors reorder or drop combining marks typed in a character class. The signs that stand
 * between words stay: the end of ayah (U+06DD), the rub' al-hizb (U+06DE) and the sajdah sign (U+06E9).
 */
const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g;
/** The same set, to test one text (no `g` flag: a global pattern remembers where it stopped). */
const HAS_TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/;
/** The Quranic annotation signs: pause marks, small letters, and the end of ayah, rub' al-hizb and sajdah signs. */
const QURAN_MARKS = /[\u06D6-\u06ED]/g;
const TATWEEL = /\u0640/g;
/** Zero-width space, joiner and non-joiner, and the left-to-right and right-to-left marks. */
const INVISIBLE = /[\u200B-\u200F]/g;
/** Latin accents, once `normalize('NFD')` has split them from their letters. */
const COMBINING = /[\u0300-\u036F]/g;
const SPACES = /\s+/g;

/**
 * The text without its Arabic diacritics: harakat, tanwin, shadda, sukun, the superscript alif and the Quranic
 * annotation marks (pause signs, small letters). Letters are kept as they are, so a hamza on its seat, the alif
 * wasla, the tatweel and everything that is not Arabic stay.
 *
 * @param text Any text. What is not an Arabic mark is left alone.
 * @returns The text without the marks. Nothing else changes, spaces included.
 * @remarks Use it to show a text without vowels (a "diacritics off" setting) or to copy it plainly. To compare
 *   texts for a search use {@link foldForSearch} or {@link foldArabic}, which also unify the letter forms. The
 *   three signs that stand between words stay (end of ayah U+06DD, rub' al-hizb U+06DE, sajdah U+06E9): add
 *   {@link stripQuranMarks} to remove them too. A pause mark that stood alone between two spaces leaves both
 *   spaces behind.
 * @example
 * ```ts
 * stripTashkeel('بِسْمِ اللَّهِ'); // → 'بسم الله'
 * stripTashkeel('ٱلرَّحۡمَٰنِ'); // → 'ٱلرحمن'
 * stripTashkeel('Allah 123'); // → 'Allah 123'
 * ```
 */
export function stripTashkeel(text: string): string {
  return text.replace(TASHKEEL, '');
}

/**
 * Whether a text has at least one Arabic diacritic: one of the marks {@link stripTashkeel} removes.
 *
 * @param text Any text.
 * @returns True when a harakah, tanwin, shadda, sukun, superscript alif or Quranic annotation mark is in it.
 * @remarks Use it to decide whether a "show diacritics" switch means anything for a text, or whether a typed
 *   query was vocalised.
 * @example
 * ```ts
 * hasTashkeel('بِسْمِ'); // → true
 * hasTashkeel('بسم'); // → false
 * hasTashkeel('Ramadán'); // → false
 * ```
 */
export function hasTashkeel(text: string): boolean {
  return HAS_TASHKEEL.test(text);
}

/**
 * Whether a character is an Arabic diacritic: one of the marks {@link stripTashkeel} removes.
 *
 * @param char One character. Of a longer string only the first character is read.
 * @returns True for a harakah, tanwin, shadda, sukun, the superscript alif and the Quranic annotation marks; false
 *   for letters, digits, the tatweel, the signs between words and the empty string.
 * @example
 * ```ts
 * isArabicMark('\u064E'); // → true (fatha)
 * isArabicMark('ب'); // → false
 * isArabicMark('ـ'); // → false (tatweel)
 * ```
 */
export function isArabicMark(char: string): boolean {
  return HAS_TASHKEEL.test(char.charAt(0));
}

/**
 * The text without the tatweel (ـ, U+0640), the line that stretches a word: "اللـــه" becomes "الله".
 *
 * @param text Any text.
 * @returns The text without any tatweel. Letters and marks are untouched.
 * @remarks {@link stripTashkeel} keeps the tatweel, because it is not a diacritic; {@link foldArabic} removes
 *   it. In the Uthmanic Quran text a tatweel can carry a mark (a small alif over it): remove it only for
 *   comparison, not for display.
 * @example
 * ```ts
 * stripTatweel('اللـــه'); // → 'الله'
 * stripTatweel('رمضـان كريـم'); // → 'رمضان كريم'
 * ```
 */
export function stripTatweel(text: string): string {
  return text.replace(TATWEEL, '');
}

/**
 * The text without the Quranic annotation signs (U+06D6 to U+06ED): the pause marks, the small letters, and the
 * end of ayah, rub' al-hizb and sajdah signs. The ordinary diacritics (harakat, shadda, sukun) stay.
 *
 * @param text Any text, usually a verse in the Uthmanic script.
 * @returns The text without those signs.
 * @remarks Use it after {@link stripTashkeel} when the three signs that stand between words must go too. On its
 *   own it leaves a verse vocalised but without its recitation marks. It also removes the Uthmanic sukun
 *   (U+06E1), so the result is not a correctly vocalised text in the ordinary script.
 * @example
 * ```ts
 * stripQuranMarks('ٱللَّهِ أَكۡبَرُۗ'); // → 'ٱللَّهِ أَكبَرُ'
 * stripQuranMarks('\u06DE \u06E9'); // → ' '
 * stripQuranMarks(stripTashkeel('رَيۡبَ\u06DB فِيهِ\u06DB')); // → 'ريب فيه'
 * ```
 */
export function stripQuranMarks(text: string): string {
  return text.replace(QURAN_MARKS, '');
}

/**
 * The text without the characters nobody sees: the zero-width space, joiner and non-joiner, and the left-to-right
 * and right-to-left marks (U+200B to U+200F).
 *
 * @param text Any text.
 * @returns The text without those characters.
 * @remarks Text copied from a web page or typed on some keyboards carries them, and two words that look the same
 *   then compare as different. The zero-width non-joiner is part of correct Persian spelling: remove it to
 *   compare, not to display.
 * @example
 * ```ts
 * stripInvisible('الله\u200F').length; // → 4
 * stripInvisible('می\u200Cخواهم'); // → 'میخواهم'
 * ```
 */
export function stripInvisible(text: string): string {
  return text.replace(INVISIBLE, '');
}

/**
 * The text without the accents of Latin, Cyrillic and Greek letters: "Ramadán" becomes "Ramadan", "Ṣalāh" becomes
 * "Salah". Case is kept.
 *
 * @param text Any text.
 * @returns The text in decomposed form (NFD) without combining accents (U+0300 to U+036F).
 * @remarks Every letter Unicode can split is split: an alif with hamza (أ) comes back as an alif followed by
 *   the hamza mark, which {@link stripTashkeel} then removes. That is how {@link foldForSearch} reads أ as ا.
 *   Letters that are not a base letter plus a sign stay (ß, ø). Russian й and ё become и and е.
 * @example
 * ```ts
 * stripAccents('Ramadán'); // → 'Ramadan'
 * stripAccents('Ṣalāh'); // → 'Salah'
 * stripAccents('Straße'); // → 'Straße'
 * ```
 */
export function stripAccents(text: string): string {
  return text.normalize('NFD').replace(COMBINING, '');
}

/**
 * The text with every run of spaces, tabs and line breaks turned into one space, and none at either end.
 *
 * @param text Any text.
 * @returns The text with single spaces between its words.
 * @remarks Removing marks can leave two spaces where a pause sign stood alone; fold first, then collapse.
 *   {@link foldArabic} and {@link foldUthmani} already do it.
 * @example
 * ```ts
 * collapseSpaces('  بسم   الله\n'); // → 'بسم الله'
 * collapseSpaces(stripTashkeel('رَيْبَ \u06DB فِيهِ')); // → 'ريب فيه'
 * ```
 */
export function collapseSpaces(text: string): string {
  return text.replace(SPACES, ' ').trim();
}
