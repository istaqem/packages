const ALEF = '\u0627';
const WAW = '\u0648';
const YA = '\u064A';
const HA = '\u0647';

/** Alif with madda, with hamza above, with hamza below, and alif wasla. */
const ALEF_FORMS = /[\u0622\u0623\u0625\u0671]/g;
/** A hamza on an alif (above or below), on a waw and on a ya. */
const HAMZA_SEATS = /[\u0623\u0625\u0624\u0626]/g;
const LONE_HAMZA = /\u0621/g;
/** Alif maqsura and the Persian ya. */
const YA_FORMS = /[\u0649\u06CC]/g;
const TA_MARBUTA = /\u0629/g;

const SEAT_OF: Record<string, string> = { '\u0623': ALEF, '\u0625': ALEF, '\u0624': WAW, '\u0626': YA };

/**
 * The text with every form of alif written as a bare alif: أ, إ, آ and ٱ all become ا.
 *
 * @param text Any text.
 * @returns The text with one form of alif. Other letters and all marks are untouched.
 * @remarks People type "احمد" for "أحمد" and "القران" for "القرآن": normalise both sides before comparing.
 *   The Quran script's alif wasla (ٱ) is included, so "الله" finds "ٱللَّهِ" once the marks are stripped. It does
 *   not touch a hamza on a waw or a ya: see {@link normalizeHamza}.
 * @example
 * ```ts
 * normalizeAlef('أحمد'); // → 'احمد'
 * normalizeAlef('إسلام آمين'); // → 'اسلام امين'
 * normalizeAlef('ٱلله'); // → 'الله'
 * ```
 */
export function normalizeAlef(text: string): string {
  return text.replace(ALEF_FORMS, ALEF);
}

/**
 * The text with each hamza on a seat written as the seat alone: أ and إ become ا, ؤ becomes و, ئ becomes ي.
 *
 * @param text Any text.
 * @returns The text with the seats bare. A hamza standing alone (ء) stays: see {@link stripHamza}.
 * @remarks Use it when a typed word may lack its hamza ("مومن" for "مؤمن", "بير" for "بئر"). It changes the
 *   spelling, so use it to compare and never to display. The alif with madda (آ) and the alif wasla (ٱ) are
 *   forms of alif, not hamza seats: {@link normalizeAlef} handles them.
 * @example
 * ```ts
 * normalizeHamza('مؤمن'); // → 'مومن'
 * normalizeHamza('بئر'); // → 'بير'
 * normalizeHamza('أسماء'); // → 'اسماء'
 * ```
 */
export function normalizeHamza(text: string): string {
  return text.replace(HAMZA_SEATS, (letter) => SEAT_OF[letter]);
}

/**
 * The text without the hamza that stands alone on the line (ء, U+0621): "سماء" becomes "سما".
 *
 * @param text Any text.
 * @returns The text without lone hamzas. A hamza on a seat (أ, ؤ, ئ) is not touched.
 * @remarks Only for a loose search, where "شيء" should be found by "شي". {@link foldArabic} does it;
 *   {@link foldForSearch} does not.
 * @example
 * ```ts
 * stripHamza('سماء'); // → 'سما'
 * stripHamza('شيء'); // → 'شي'
 * ```
 */
export function stripHamza(text: string): string {
  return text.replace(LONE_HAMZA, '');
}

/**
 * The text with the alif maqsura (ى) and the Persian ya (ی) written as the Arabic ya (ي).
 *
 * @param text Any text.
 * @returns The text with one form of ya.
 * @remarks Many texts write a final ya without its dots ("على" and "علي" look alike), and Persian and Urdu
 *   keyboards give U+06CC for ya. Normalise both sides before comparing. The two words "على" (on) and "علي"
 *   (Ali) become the same: that is the price of a loose search.
 * @example
 * ```ts
 * normalizeYa('على'); // → 'علي'
 * normalizeYa('موسى'); // → 'موسي'
 * ```
 */
export function normalizeYa(text: string): string {
  return text.replace(YA_FORMS, YA);
}

/**
 * The text with the ta marbuta (ة) written as a ha (ه): "رحمة" becomes "رحمه".
 *
 * @param text Any text.
 * @returns The text with every ta marbuta replaced.
 * @remarks Many people type a final ه for ة. Use it on both sides of a loose comparison only: "رحمة" (mercy)
 *   and "رحمه" (he had mercy on him) become the same word.
 * @example
 * ```ts
 * normalizeTaMarbuta('رحمة'); // → 'رحمه'
 * normalizeTaMarbuta('الصلاة'); // → 'الصلاه'
 * ```
 */
export function normalizeTaMarbuta(text: string): string {
  return text.replace(TA_MARBUTA, HA);
}
