/**
 * Writing and reading Hijri dates: a date in words in five languages, a span of months, the sortable
 * "1448-09-01" form, parsing, and Arabic-Indic digits.
 */
import { isValidHijriDate } from './arithmetic';
import { gregorianFor, type HijriDate } from './hijri';
import { HIJRI_ERA, type HijriLang, hijriMonthName, weekdayName } from './names';

/** How numbers are written: Western digits (`'latn'`), Arabic-Indic digits (`'arab'`), or your own function. */
export type HijriDigits = 'latn' | 'arab' | ((value: number) => string);

/** The options of {@link formatHijri} and {@link formatHijriRange}. */
export interface HijriFormatOptions {
  /** The language of the month, weekday and era. Default: `'en'`. */
  lang?: HijriLang;
  /**
   * What to write, as a pattern. Default: `'D MMMM YYYY E'` ("1 Ramadan 1448 AH"). The tokens are listed with
   * {@link formatHijri}. {@link formatHijriRange} does not use it.
   */
  pattern?: string;
  /** How the numbers are written. Default: `'latn'`. */
  digits?: HijriDigits;
  /** The sighting adjustment the date was made with: it decides the weekday (`dddd`). Default: 0. */
  offset?: number;
  /** What to return for a date outside the Umm al-Qura table. Default: `'—'`. */
  invalid?: string;
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PATTERN = /\[([^\]]*)\]|dddd|YYYY|MMMM|MM|DD|M|D|E/g;

/**
 * A number or a text with its Western digits written as Arabic-Indic ones (٠١٢٣٤٥٦٧٨٩).
 *
 * @param value The number or the text.
 * @returns The text with every digit 0 to 9 replaced; everything else is left as it is.
 * @remarks Arabic is written with either set of digits depending on the country (Western digits in the Maghreb),
 *   so make it the user's choice, not a consequence of the language.
 * @example
 * ```ts
 * import { toArabicDigits } from '@istaqem/hijri';
 *
 * toArabicDigits(1448); // → '١٤٤٨'
 * toArabicDigits('1 Ramadan 1448'); // → '١ Ramadan ١٤٤٨'
 * ```
 */
export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => ARABIC_DIGITS[Number(digit)]);
}

/**
 * A text with its Arabic-Indic (٠ to ٩) and Persian (۰ to ۹) digits written as Western ones.
 *
 * @param value The text.
 * @returns The text with those digits replaced by 0 to 9; everything else is left as it is.
 * @remarks {@link parseHijri} does this itself. Use it on a number field before `Number()`, which does not read
 *   Arabic-Indic digits.
 * @example
 * ```ts
 * import { toLatinDigits } from '@istaqem/hijri';
 *
 * toLatinDigits('١٤٤٨'); // → '1448'
 * Number(toLatinDigits('٢٩')); // → 29
 * ```
 */
export function toLatinDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15));
}

function writer(digits: HijriDigits = 'latn'): (value: number) => string {
  if (typeof digits === 'function') return digits;
  return digits === 'arab' ? toArabicDigits : String;
}

/**
 * A Hijri date in words, in one of the five languages.
 *
 * @param hijri The date, as {@link hijriFor} gives it.
 * @param options The language, the pattern, the digits, the sighting adjustment and the text for a date outside
 *   the table; see {@link HijriFormatOptions}. Left out: English, `'D MMMM YYYY E'`, Western digits.
 * @returns The date written by the pattern, or `options.invalid` (default "—") when a field of the date is not
 *   a number, as for a day outside the table.
 * @remarks The pattern's tokens: `D` the day, `DD` the day on two digits, `M` the month's number, `MM` on two
 *   digits, `MMMM` the month's name, `YYYY` the year, `E` the era ("AH", "H", "г. х.", "هـ"), `dddd` the name of
 *   the weekday. Text in square brackets is copied as it is (`'[day] D'`); other characters are kept. The
 *   weekday depends on the sighting adjustment, so pass `offset` when you use `dddd`. The digits apply to the
 *   numbers only, so pass a function to write them your own way. For a machine-readable date use
 *   {@link toHijriString}.
 * @example
 * ```ts
 * import { formatHijri } from '@istaqem/hijri';
 *
 * const date = { year: 1448, month: 9, day: 1 };
 * formatHijri(date); // → '1 Ramadan 1448 AH'
 * formatHijri(date, { lang: 'fr' }); // → '1 Ramadan 1448 H'
 * formatHijri(date, { lang: 'ar', digits: 'arab' }); // → '١ رمضان ١٤٤٨ هـ'
 * formatHijri(date, { pattern: 'dddd D MMMM' }); // → 'Monday 1 Ramadan'
 * formatHijri(date, { pattern: 'DD/MM/YYYY' }); // → '01/09/1448'
 * formatHijri({ year: NaN, month: NaN, day: NaN }); // → '—'
 * ```
 */
export function formatHijri(hijri: HijriDate, options: HijriFormatOptions = {}): string {
  const { lang = 'en', pattern = 'D MMMM YYYY E', offset = 0, invalid = '—' } = options;
  if (isNaN(hijri.year + hijri.month + hijri.day)) return invalid;
  const write = writer(options.digits);
  const padded = (value: number) => (value < 10 ? write(0) : '') + write(value);
  return pattern.replace(PATTERN, (token, literal: string | undefined) => {
    if (literal !== undefined) return literal;
    if (token === 'D') return write(hijri.day);
    if (token === 'DD') return padded(hijri.day);
    if (token === 'M') return write(hijri.month);
    if (token === 'MM') return padded(hijri.month);
    if (token === 'MMMM') return hijriMonthName(hijri.month, lang);
    if (token === 'YYYY') return write(hijri.year);
    if (token === 'E') return HIJRI_ERA[lang];
    return weekdayName(gregorianFor(hijri, offset).getDay(), lang);
  });
}

/**
 * The Hijri months between two Hijri dates in words: the title of a Gregorian month's page.
 *
 * @param first The first day of the span.
 * @param last Its last day.
 * @param options The language and the digits ({@link HijriFormatOptions}; the pattern is not used).
 * @returns One month and its year when both days are in the same month ("Rajab 1448"); two months and the year
 *   when they share the year ("Jumada al-Akhirah – Rajab 1448"); both months with their years when the span
 *   crosses 1 Muharram ("Dhu al-Hijjah 1448 – Muharram 1449"). `options.invalid` (default "—") when a field of
 *   either date is not a number.
 * @remarks Get the two ends with {@link hijriSpanOfMonth}. No era is written; add `HIJRI_ERA[lang]` after it if
 *   you want one.
 * @example
 * ```ts
 * import { formatHijriRange, hijriSpanOfMonth } from '@istaqem/hijri';
 *
 * const december = hijriSpanOfMonth(2026, 12);
 * formatHijriRange(december.first, december.last); // → 'Jumada al-Akhirah – Rajab 1448'
 *
 * const june = hijriSpanOfMonth(2027, 6);
 * formatHijriRange(june.first, june.last); // → 'Dhu al-Hijjah 1448 – Muharram 1449'
 * formatHijriRange({ year: 1448, month: 9, day: 1 }, { year: 1448, month: 9, day: 29 }, { lang: 'ar' }); // → 'رمضان 1448'
 * ```
 */
export function formatHijriRange(first: HijriDate, last: HijriDate, options: HijriFormatOptions = {}): string {
  const { lang = 'en', invalid = '—' } = options;
  if (isNaN(first.year + first.month + last.year + last.month)) return invalid;
  const write = writer(options.digits);
  const from = hijriMonthName(first.month, lang);
  const to = hijriMonthName(last.month, lang);
  if (first.month === last.month && first.year === last.year) return `${from} ${write(first.year)}`;
  if (first.year === last.year) return `${from} – ${to} ${write(last.year)}`;
  return `${from} ${write(first.year)} – ${to} ${write(last.year)}`;
}

/**
 * A Hijri date as "YYYY-MM-DD": the form to store, to sort and to use as a key.
 *
 * @param hijri The Hijri date.
 * @returns The date with the month and the day on two digits ("1448-09-01"), or an empty string when a field is
 *   not a number.
 * @remarks Texts in this form sort in date order. It is a Hijri date: do not give it to `new Date()`, which
 *   would read it as a Gregorian day. {@link parseHijri} reads it back.
 * @example
 * ```ts
 * import { toHijriString } from '@istaqem/hijri';
 *
 * toHijriString({ year: 1448, month: 9, day: 1 }); // → '1448-09-01'
 * toHijriString({ year: NaN, month: NaN, day: NaN }); // → ''
 * ```
 */
export function toHijriString(hijri: HijriDate): string {
  return formatHijri(hijri, { pattern: 'YYYY-MM-DD', invalid: '' });
}

/**
 * The Hijri date written in a text such as "1447-09-01".
 *
 * @param text Year, month and day in that order, separated by `-`, `/` or `.`, with or without leading zeros,
 *   in Western, Arabic-Indic or Persian digits. Spaces around it are ignored.
 * @returns The date, or `undefined` when the text is not in that form or the date is not a real day of the Umm
 *   al-Qura table (see {@link isValidHijriDate}).
 * @remarks Use it for a date typed by a user or read from storage; it never throws. The order is always year,
 *   month, day: "01/09/1447" is not read as the first of Ramadan.
 * @example
 * ```ts
 * import { parseHijri } from '@istaqem/hijri';
 *
 * parseHijri('1447-09-01'); // → { year: 1447, month: 9, day: 1 }
 * parseHijri('١٤٤٧/٩/١'); // → { year: 1447, month: 9, day: 1 }
 * parseHijri('1448-09-30'); // → undefined (Ramadan 1448 has 29 days)
 * parseHijri('Ramadan 1447'); // → undefined
 * ```
 */
export function parseHijri(text: string): HijriDate | undefined {
  const match = /^(\d{1,4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(toLatinDigits(text).trim());
  if (!match) return undefined;
  const hijri = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  return isValidHijriDate(hijri) ? hijri : undefined;
}
