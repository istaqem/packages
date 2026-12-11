import { addDays } from './days';
import { daysInMonth, toGregorian, toHijri } from './ummalqura';

/** A day of the Hijri calendar. */
export interface HijriDate {
  /** Hijri year (AH). */
  year: number;
  /** 1 (Muharram) to 12 (Dhu al-Hijjah). */
  month: number;
  /** Day of the month, 1 to 29 or 30. */
  day: number;
}

/**
 * The date that stands for "no such day": every field is NaN. What the functions of this package return for a
 * day outside the Umm al-Qura table.
 */
export function noHijriDate(): HijriDate {
  return { year: NaN, month: NaN, day: NaN };
}

/**
 * The Umm al-Qura date of a Gregorian day.
 *
 * @param date The day: its local year, month and day are read, the time of day does not matter.
 * @param offset Sighting adjustment in days. Where the moon was sighted a day after the Saudi calendar began
 *   the month, pass -1 (the Hijri date is then one day behind); a day before, +1.
 * @returns The Hijri date. Outside the table (1356 to 1500 AH, 14 March 1937 to 16 November 2077), and for an
 *   Invalid Date, every field is NaN.
 * @remarks The start of every Hijri screen: give it today and the user's adjustment. The Hijri day begins at
 *   sunset; this function goes by the civil day, so after Maghrib it still gives the date of the day that is
 *   ending. Give the same `offset` to every other function you call, so they describe one calendar. For plain
 *   numbers without a `Date`, use {@link toHijri}.
 * @example
 * ```ts
 * import { hijriFor } from '@istaqem/hijri';
 *
 * hijriFor(new Date(2026, 11, 8)); // → { year: 1448, month: 6, day: 28 }
 * hijriFor(new Date(2026, 11, 8), -1); // → { year: 1448, month: 6, day: 27 }
 * hijriFor(new Date(1900, 0, 1)); // → { year: NaN, month: NaN, day: NaN }
 * ```
 */
export function hijriFor(date: Date, offset = 0): HijriDate {
  const shifted = addDays(date, offset);
  const h = toHijri(shifted.getFullYear(), shifted.getMonth() + 1, shifted.getDate());
  return h ? { year: h.hy, month: h.hm, day: h.hd } : noHijriDate();
}

/**
 * The Gregorian day of a Hijri date: the opposite of {@link hijriFor}, so
 * `gregorianFor(hijriFor(date, offset), offset)` is the day of `date`.
 *
 * @param hijri The Hijri date. The day is not checked against the month's length: day 30 of a month of 29 days
 *   gives the first day of the next month.
 * @param offset The same sighting adjustment that was given to {@link hijriFor}.
 * @returns A Date at local noon of that day (noon keeps the day the same when the time zone or daylight saving
 *   shifts it by an hour or two). An Invalid Date when the year is outside the table or the month is not 1 to 12.
 * @remarks Check a date a user typed with {@link isValidHijriDate} first: this function does not refuse day 30
 *   of a short month. Read the result with `getFullYear()`, `getMonth()` and `getDate()`, or give it to
 *   `Intl.DateTimeFormat`; do not compare it with a Date at midnight.
 * @example
 * ```ts
 * import { gregorianFor } from '@istaqem/hijri';
 *
 * gregorianFor({ year: 1448, month: 9, day: 1 }).toDateString(); // → 'Mon Feb 08 2027'
 * gregorianFor({ year: 1448, month: 9, day: 1 }, -1).toDateString(); // → 'Tue Feb 09 2027'
 * gregorianFor({ year: 1300, month: 1, day: 1 }).getTime(); // → NaN
 * ```
 */
export function gregorianFor(hijri: HijriDate, offset = 0): Date {
  const g = toGregorian(hijri.year, hijri.month, hijri.day);
  return g ? addDays(new Date(g.gy, g.gm - 1, g.gd, 12), -offset) : new Date(NaN);
}

/**
 * Days in a Hijri month per Umm al-Qura. The sighting adjustment does not change it: an adjusted calendar is the
 * Saudi one moved by whole days.
 *
 * @param year Hijri year, 1356 to 1500.
 * @param month 1 (Muharram) to 12 (Dhu al-Hijjah).
 * @returns 29 or 30, or NaN when the year is outside the table or the month is not 1 to 12. (The published
 *   table has one month of 28 days, Sha'ban 1364 AH in July 1945; it is given as published.)
 * @remarks A month's length is known only from the table: the same month can have 29 days one year and 30 the
 *   next. For the days of a year use {@link yearLength}.
 * @example
 * ```ts
 * import { monthLength } from '@istaqem/hijri';
 *
 * monthLength(1448, 9); // → 29
 * monthLength(1447, 9); // → 30
 * monthLength(1501, 1); // → NaN
 * ```
 */
export function monthLength(year: number, month: number): number {
  return daysInMonth(year, month) ?? NaN;
}
