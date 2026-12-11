const ARABIC_ZERO = 0x0660;
const PERSIAN_ZERO = 0x06f0;
const EASTERN_DIGIT = /[\u0660-\u0669\u06F0-\u06F9]/g;
/** The Arabic thousands separator (٬). */
const GROUP = '\u066C';
/** The Arabic decimal separator (٫). */
const DECIMAL = '\u066B';
/** The Arabic letter mark: keeps a minus sign on the right side of its number in right-to-left text. */
const LETTER_MARK = '\u061C';

/** The ten Arabic-Indic digits (٠ to ٩), in order: `ARABIC_DIGITS[3]` is ٣. */
export const ARABIC_DIGITS: readonly string[] = [
  '\u0660',
  '\u0661',
  '\u0662',
  '\u0663',
  '\u0664',
  '\u0665',
  '\u0666',
  '\u0667',
  '\u0668',
  '\u0669',
];

/** The ten Persian digits (۰ to ۹), in order: `PERSIAN_DIGITS[4]` is ۴. Unicode calls them Extended Arabic-Indic. */
export const PERSIAN_DIGITS: readonly string[] = [
  '\u06F0',
  '\u06F1',
  '\u06F2',
  '\u06F3',
  '\u06F4',
  '\u06F5',
  '\u06F6',
  '\u06F7',
  '\u06F8',
  '\u06F9',
];

/**
 * A number or a text with its Western digits (0 to 9) written as Arabic-Indic digits (٠ to ٩).
 *
 * @param value A number, or a text that contains digits ("12:30", "Page 5").
 * @returns The text with every Western digit replaced. Everything else is unchanged: letters, the minus sign,
 *   the decimal point, spaces.
 * @remarks Use it for verse numbers, page numbers, clocks and dates you have already formatted. It does not
 *   change separators: for an amount with Arabic thousands and decimal separators use
 *   {@link formatArabicNumber}. Persian digits (۰ to ۹) are left alone: pass the text through
 *   {@link toLatinDigits} first. Not every Arabic reader expects these digits: the Maghreb writes 0 to 9, so
 *   make it a setting.
 * @example
 * ```ts
 * toArabicDigits(255); // → '٢٥٥'
 * toArabicDigits('12:30'); // → '١٢:٣٠'
 * toArabicDigits(-3.5); // → '-٣.٥'
 * ```
 */
export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => ARABIC_DIGITS[Number(digit)]);
}

/**
 * A number or a text with its Western digits (0 to 9) written as Persian digits (۰ to ۹).
 *
 * @param value A number, or a text that contains digits.
 * @returns The text with every Western digit replaced. Everything else is unchanged.
 * @remarks The Persian digits are a different set of characters from the Arabic-Indic ones, and ۴, ۵ and ۶ are
 *   drawn differently from ٤, ٥ and ٦. Use this set for Persian text and
 *   {@link toArabicDigits} for Arabic. Arabic-Indic digits in the input are left alone: pass the text through
 *   {@link toLatinDigits} first.
 * @example
 * ```ts
 * toPersianDigits(1447); // → '۱۴۴۷'
 * toPersianDigits('12:30'); // → '۱۲:۳۰'
 * ```
 */
export function toPersianDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

/**
 * A text with its Arabic-Indic (٠ to ٩) and Persian (۰ to ۹) digits written as Western digits (0 to 9).
 *
 * @param text Any text, usually something a person typed.
 * @returns The text with every Eastern digit replaced. Everything else is unchanged, the Arabic decimal and
 *   thousands separators included.
 * @remarks Call it on everything typed into a number field or a search box before `Number()` or a `\d` pattern:
 *   an Arabic keyboard gives ٢٥٥, and `Number('٢٥٥')` is `NaN`. For a whole formatted number with separators
 *   use {@link parseArabicNumber}.
 * @example
 * ```ts
 * toLatinDigits('٢:٢٥٥'); // → '2:255'
 * toLatinDigits('۱۴۴۷'); // → '1447'
 * Number(toLatinDigits('٤٢')); // → 42
 * ```
 */
export function toLatinDigits(text: string): string {
  return text.replace(EASTERN_DIGIT, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code - (code >= PERSIAN_ZERO ? PERSIAN_ZERO : ARABIC_ZERO));
  });
}

/** How {@link formatArabicNumber} writes a number. */
export interface ArabicNumberOptions {
  /** The most digits after the decimal separator, from 0 to 20; the number is rounded to that. Default 3. */
  maximumFractionDigits?: number;
  /** Whether thousands are separated (١٬٢٣٤). Default true. */
  grouping?: boolean;
}

/** The digits of a positive number as it is written in full, without an exponent. */
function plainDecimal(positive: number): { whole: string; fraction: string } {
  const [mantissa, exponent] = String(positive).split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  const digits = whole + fraction;
  const point = whole.length + Number(exponent ?? 0);
  if (point <= 0) return { whole: '0', fraction: '0'.repeat(-point) + digits };
  if (point >= digits.length) return { whole: digits + '0'.repeat(point - digits.length), fraction: '' };
  return { whole: digits.slice(0, point), fraction: digits.slice(point) };
}

/** A string of digits plus one: "199" gives "200", "99" gives "100". */
function increment(digits: string): string {
  const nines = digits.match(/9*$/)![0].length;
  const head = digits.slice(0, digits.length - nines);
  const raised = head ? head.slice(0, -1) + String(Number(head.slice(-1)) + 1) : '1';
  return raised + '0'.repeat(nines);
}

/**
 * A number written the Arabic way: Arabic-Indic digits, the Arabic thousands separator (٬) and the Arabic decimal
 * separator (٫). The same text as `Intl.NumberFormat('ar-EG')` gives, computed without `Intl`, so it is the same
 * on every JavaScript engine.
 *
 * @param value The number.
 * @param options The most fraction digits (default 3) and whether to group thousands (default true).
 * @returns The formatted number. Halves round away from zero and trailing zeros are dropped. A negative number
 *   starts with the Arabic letter mark (U+061C) and a minus sign, so the sign stays on the right side of the
 *   number in right-to-left text.
 * @throws RangeError when the value is `NaN` or infinite, or `maximumFractionDigits` is not a whole number
 *   from 0 to 20.
 * @remarks Use it for amounts and counts shown to readers who use Arabic-Indic digits (a Zakat amount, a number
 *   of verses). For a number inside a text you formatted yourself (a clock, a verse reference) use
 *   {@link toArabicDigits}, which leaves separators alone. {@link parseArabicNumber} reads the result back.
 * @example
 * ```ts
 * formatArabicNumber(1234567.891); // → '١٬٢٣٤٬٥٦٧٫٨٩١'
 * formatArabicNumber(6236); // → '٦٬٢٣٦'
 * formatArabicNumber(6236, { grouping: false }); // → '٦٢٣٦'
 * formatArabicNumber(2.5); // → '٢٫٥'
 * formatArabicNumber(84.999, { maximumFractionDigits: 2 }); // → '٨٥'
 * ```
 */
export function formatArabicNumber(value: number, options: ArabicNumberOptions = {}): string {
  const { maximumFractionDigits = 3, grouping = true } = options;
  if (!Number.isFinite(value)) throw new RangeError(`formatArabicNumber: ${value} is not a finite number`);
  if (!Number.isInteger(maximumFractionDigits) || maximumFractionDigits < 0 || maximumFractionDigits > 20) {
    throw new RangeError(`formatArabicNumber: maximumFractionDigits must be a whole number from 0 to 20, got ${maximumFractionDigits}`);
  }
  const plain = plainDecimal(Math.abs(value));
  const kept = plain.whole + plain.fraction.slice(0, maximumFractionDigits);
  // Half away from zero, on the decimal digits as written (what Intl does), not on the binary value.
  const roundUp = plain.fraction.charAt(maximumFractionDigits) >= '5';
  const rounded = roundUp ? increment(kept) : kept;
  const places = Math.min(plain.fraction.length, maximumFractionDigits);
  const whole = rounded.slice(0, rounded.length - places);
  const fraction = rounded.slice(rounded.length - places).replace(/0+$/, '');
  const grouped = grouping ? whole.replace(/\B(?=(\d{3})+$)/g, GROUP) : whole;
  const sign = value < 0 || Object.is(value, -0) ? `${LETTER_MARK}-` : '';
  return toArabicDigits(sign + grouped + (fraction ? DECIMAL + fraction : ''));
}

/**
 * The number a formatted Arabic text stands for: the reverse of {@link formatArabicNumber}.
 *
 * @param text A number in Arabic-Indic, Persian or Western digits, with or without the Arabic thousands separator
 *   (٬), with the Arabic decimal separator (٫) or a full stop, and with an optional minus sign in front.
 * @returns The number, or `NaN` when the text is not a number written that way.
 * @remarks Spaces and the Arabic letter mark are ignored. A Western comma is not accepted, because it is a
 *   decimal mark in some languages and a thousands mark in others: decide that in your app. Check the result
 *   with `Number.isNaN` before using it.
 * @example
 * ```ts
 * parseArabicNumber('١٬٢٣٤٫٥'); // → 1234.5
 * parseArabicNumber('٦٢٣٦'); // → 6236
 * parseArabicNumber('۱۴۴۷'); // → 1447
 * parseArabicNumber('12.5'); // → 12.5
 * parseArabicNumber('1,234'); // → NaN
 * ```
 */
export function parseArabicNumber(text: string): number {
  const plain = toLatinDigits(text)
    .replace(/[\u061C\u066C\s]/g, '')
    .replace(/\u066B/g, '.');
  return /^-?\d+(\.\d+)?$/.test(plain) ? Number(plain) : NaN;
}
