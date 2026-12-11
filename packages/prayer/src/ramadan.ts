/**
 * Whether a Gregorian day falls in Ramadan on the Umm al-Qura calendar of Saudi Arabia: the one thing the prayer
 * times need from the Hijri calendar (the Umm al-Qura method puts Isha 120 minutes after Maghrib in Ramadan).
 *
 * Kept inside this package so that it stands alone. The days are those of the calendar's published table as
 * `@istaqem/hijri` carries it (from hijri-converter by Dhaifallah Alwadani, MIT), cut down to Ramadan: 1356 AH to
 * 1500 AH, 5 November 1937 to 18 August 2077. For anything else about Hijri dates, use `@istaqem/hijri`.
 */
import type { Ymd } from './timezone';

/**
 * 1 Ramadan 1356 AH (5 November 1937), as the table counts days: the Julian day number less 2,400,000 (one more
 * than the modified Julian day).
 */
const FIRST_RAMADAN = 28843;
/** For each year from 1356 AH to 1499 AH: the days from its 1 Ramadan to the next year's, less 353. */
const YEAR_GAPS =
  '022021112211311122111211121112121301121212111221112121211112211211212121121211121212111212121112121111221121121211211221111221211112211112121211';
/** For each year from 1356 AH to 1500 AH: 1 when its Ramadan has 30 days, 0 when it has 29. */
const LONG_RAMADANS =
  '0100111111111010100011101101111111011101010011001110001011110011111011101101011101010111010100010101111001100001011001001111001001110011110101000';

/** Every Ramadan of the table: its first day and the day after its last one, in the table's day count. */
const RAMADANS: readonly (readonly [first: number, end: number])[] = Array.from(LONG_RAMADANS, (long, year) => {
  const first = Array.from(YEAR_GAPS.slice(0, year)).reduce((day, gap) => day + 353 + Number(gap), FIRST_RAMADAN);
  return [first, first + 29 + Number(long)];
});

// Whole-number division that rounds towards zero, as the published day arithmetic expects.
const div = (a: number, b: number) => Math.trunc(a / b);
const mod = (a: number, b: number) => a - Math.trunc(a / b) * b;

/** A Gregorian date in the table's day count: the same arithmetic as `@istaqem/hijri`, so the same day. */
function tableDay({ year, month, day }: Ymd): number {
  const d = div((year + div(month - 8, 6) + 100100) * 1461, 4) + div(153 * mod(month + 9, 12) + 2, 5) + day - 34840408;
  return d - div(div(year + 100100 + div(month - 8, 6), 100) * 3, 4) + 752 - 2400000;
}

/**
 * Whether a Gregorian day falls in Ramadan on the Umm al-Qura calendar, without any local sighting adjustment.
 *
 * @param ymd The Gregorian day.
 * @returns True on the days of Ramadan from 1356 AH to 1500 AH. False on every other day, on days outside the
 *   table (before 5 November 1937 or after 18 August 2077) and for numbers that are not whole.
 */
export function isUmmAlQuraRamadan(ymd: Ymd): boolean {
  if (!Number.isInteger(ymd.year) || !Number.isInteger(ymd.month) || !Number.isInteger(ymd.day)) return false;
  const day = tableDay(ymd);
  return RAMADANS.some(([first, end]) => day >= first && day < end);
}
