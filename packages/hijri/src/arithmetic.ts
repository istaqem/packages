/**
 * Arithmetic on Hijri dates: checking, comparing, adding days, months and years, the lengths and the ends of
 * months and years, the Gregorian days they cover, and the day of the week.
 *
 * Everything counts by the Umm al-Qura table, so it holds from 1356 AH to 1500 AH. Outside the table a date
 * comes back with every field NaN, a number as NaN and a Date as an Invalid Date; nothing throws.
 */
import { addDays, daysFrom } from './days';
import { gregorianFor, hijriFor, type HijriDate, monthLength, noHijriDate } from './hijri';

/** A month of a Hijri year, without a day: what a calendar screen keeps as "the month shown". */
export interface HijriMonth {
  /** Hijri year (AH). */
  year: number;
  /** 1 (Muharram) to 12 (Dhu al-Hijjah). */
  month: number;
}

/** The Gregorian days a Hijri month or year covers. */
export interface GregorianRange {
  /** Its first day, at local noon. */
  start: Date;
  /** Its last day (inclusive), at local noon. */
  end: Date;
  /** How many days it has. */
  days: number;
}

/**
 * Whether a year and a month are a month of the Umm al-Qura table.
 *
 * @param year Hijri year.
 * @param month 1 (Muharram) to 12 (Dhu al-Hijjah).
 * @returns `true` for a whole year from 1356 to 1500 with a whole month from 1 to 12. Never throws.
 * @remarks Use it to switch off the "next month" button at the end of the table. For a full date use
 *   {@link isValidHijriDate}.
 * @example
 * ```ts
 * import { isValidHijriMonth } from '@istaqem/hijri';
 *
 * isValidHijriMonth(1448, 9); // → true
 * isValidHijriMonth(1448, 13); // → false
 * isValidHijriMonth(1501, 1); // → false
 * ```
 */
export function isValidHijriMonth(year: number, month: number): boolean {
  return Number.isInteger(year) && Number.isInteger(month) && !isNaN(monthLength(year, month));
}

/**
 * Whether a Hijri date is a real day of the Umm al-Qura table.
 *
 * @param hijri The date to check.
 * @returns `true` when the year is 1356 to 1500, the month 1 to 12 and the day 1 to the length of that month in
 *   that year, all whole numbers. Never throws.
 * @remarks Check what a user typed before converting it: {@link gregorianFor} does not refuse day 30 of a month
 *   of 29 days, it gives the first of the next month. The dates the package returns for days outside the table
 *   (every field NaN) are not valid.
 * @example
 * ```ts
 * import { isValidHijriDate } from '@istaqem/hijri';
 *
 * isValidHijriDate({ year: 1447, month: 9, day: 30 }); // → true
 * isValidHijriDate({ year: 1448, month: 9, day: 30 }); // → false (Ramadan 1448 has 29 days)
 * isValidHijriDate({ year: 1448, month: 0, day: 1 }); // → false
 * ```
 */
export function isValidHijriDate(hijri: HijriDate): boolean {
  return (
    isValidHijriMonth(hijri.year, hijri.month) &&
    Number.isInteger(hijri.day) &&
    hijri.day >= 1 &&
    hijri.day <= monthLength(hijri.year, hijri.month)
  );
}

/**
 * Which of two Hijri dates comes first.
 *
 * @param a The first date.
 * @param b The second date.
 * @returns -1 when `a` is before `b`, 0 when they are the same day, 1 when `a` is after `b`. NaN when a field
 *   of either is NaN.
 * @remarks It fits `Array.prototype.sort`: `dates.sort(compareHijri)` puts the earliest first. The fields are
 *   compared as numbers, so both dates must be real ones: day 30 of a month of 29 days counts as before the first
 *   of the next month, although {@link gregorianFor} gives the same day for both.
 * @example
 * ```ts
 * import { compareHijri } from '@istaqem/hijri';
 *
 * compareHijri({ year: 1448, month: 9, day: 1 }, { year: 1448, month: 10, day: 1 }); // → -1
 * compareHijri({ year: 1448, month: 9, day: 1 }, { year: 1448, month: 9, day: 1 }); // → 0
 * compareHijri({ year: 1449, month: 1, day: 1 }, { year: 1448, month: 12, day: 29 }); // → 1
 * ```
 */
export function compareHijri(a: HijriDate, b: HijriDate): number {
  return Math.sign(a.year - b.year || a.month - b.month || a.day - b.day);
}

/**
 * Whether two Hijri dates are the same day.
 *
 * @param a The first date.
 * @param b The second date.
 * @returns `true` when year, month and day are equal. Two dates outside the table (NaN fields) are never the same.
 * @remarks Use it to mark today in a grid. `a === b` compares the objects, not the days.
 * @example
 * ```ts
 * import { hijriFor, isSameHijriDate } from '@istaqem/hijri';
 *
 * isSameHijriDate(hijriFor(new Date(2027, 1, 8)), { year: 1448, month: 9, day: 1 }); // → true
 * isSameHijriDate({ year: 1448, month: 9, day: 1 }, { year: 1448, month: 9, day: 2 }); // → false
 * ```
 */
export function isSameHijriDate(a: HijriDate, b: HijriDate): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

/**
 * Days in a Hijri year per Umm al-Qura.
 *
 * @param year Hijri year, 1356 to 1500.
 * @returns 354 or 355 (twelve months of 29 or 30 days), or NaN outside the table. (The published table has two
 *   years of 353 days, 1356 and 1401 AH; they are given as published.)
 * @remarks A Hijri year is ten to twelve days shorter than a Gregorian one, which is why its dates move earlier
 *   each year. Which years have 355 days comes from the table, not from a leap-year rule.
 * @example
 * ```ts
 * import { yearLength } from '@istaqem/hijri';
 *
 * yearLength(1447); // → 355
 * yearLength(1448); // → 355
 * yearLength(1449); // → 354
 * yearLength(1501); // → NaN
 * ```
 */
export function yearLength(year: number): number {
  return Array.from({ length: 12 }, (_, i) => monthLength(year, i + 1)).reduce((sum, days) => sum + days, 0);
}

/**
 * A month a number of months before or after another: the "next month" and "previous month" of a calendar screen.
 *
 * @param year Hijri year of the month you are on.
 * @param month That month, 1 to 12.
 * @param months How many months to move: 1 for the next, -1 for the previous, 12 for the same month next year.
 * @returns The year and month reached. The table is not consulted, so the result can lie outside it: check with
 *   {@link isValidHijriMonth}.
 * @remarks For a full date, with the day kept inside the new month, use {@link addHijriMonths}.
 * @example
 * ```ts
 * import { stepHijriMonth } from '@istaqem/hijri';
 *
 * stepHijriMonth(1448, 12, 1); // → { year: 1449, month: 1 }
 * stepHijriMonth(1448, 1, -1); // → { year: 1447, month: 12 }
 * stepHijriMonth(1448, 6, 12); // → { year: 1449, month: 6 }
 * ```
 */
export function stepHijriMonth(year: number, month: number, months: number): HijriMonth {
  const index = year * 12 + (month - 1) + months;
  const reached = Math.floor(index / 12);
  return { year: reached, month: index - reached * 12 + 1 };
}

/**
 * The Hijri date a number of days before or after another.
 *
 * @param hijri The date to start from.
 * @param days How many days to move; negative goes back.
 * @returns The date reached. Every field is NaN when the start or the result is outside the table.
 * @remarks Days are counted on the table, so month and year ends are crossed correctly whatever the month
 *   lengths. The sighting adjustment plays no part: an adjusted calendar has the same months, a day or two away.
 * @example
 * ```ts
 * import { addHijriDays } from '@istaqem/hijri';
 *
 * addHijriDays({ year: 1448, month: 9, day: 29 }, 1); // → { year: 1448, month: 10, day: 1 }
 * addHijriDays({ year: 1448, month: 1, day: 1 }, -1); // → { year: 1447, month: 12, day: 29 }
 * addHijriDays({ year: 1448, month: 9, day: 1 }, 100); // → { year: 1448, month: 12, day: 13 }
 * ```
 */
export function addHijriDays(hijri: HijriDate, days: number): HijriDate {
  return hijriFor(addDays(gregorianFor(hijri), days));
}

/**
 * The same day of the month a number of months before or after.
 *
 * @param hijri The date to start from.
 * @param months How many months to move; negative goes back.
 * @returns The date reached. When the month reached is shorter than the day asked for (day 30 into a month of
 *   29 days), the day is its last day. Every field is NaN when the month reached is outside the table or a field
 *   of `hijri` is not a number.
 * @remarks Because of that clamping, going forward and back again is not always where you began: 30 Sha'ban plus
 *   one month is 29 Ramadan 1448, and minus one month is 29 Sha'ban. To move a calendar screen by a month, keep a
 *   year and a month and use {@link stepHijriMonth}.
 * @example
 * ```ts
 * import { addHijriMonths } from '@istaqem/hijri';
 *
 * addHijriMonths({ year: 1448, month: 6, day: 13 }, 1); // → { year: 1448, month: 7, day: 13 }
 * addHijriMonths({ year: 1448, month: 8, day: 30 }, 1); // → { year: 1448, month: 9, day: 29 }
 * addHijriMonths({ year: 1448, month: 1, day: 10 }, -1); // → { year: 1447, month: 12, day: 10 }
 * ```
 */
export function addHijriMonths(hijri: HijriDate, months: number): HijriDate {
  const reached = stepHijriMonth(hijri.year, hijri.month, months);
  const day = Math.min(hijri.day, monthLength(reached.year, reached.month));
  return isNaN(day) ? noHijriDate() : { ...reached, day };
}

/**
 * The same day and month a number of Hijri years before or after.
 *
 * @param hijri The date to start from.
 * @param years How many years to move; negative goes back.
 * @returns The date reached, with the day brought back to the month's last day when that month is shorter in the
 *   year reached. Every field is NaN outside the table.
 * @remarks Use it for an anniversary on the Hijri calendar. It is {@link addHijriMonths} with twelve months a
 *   year, and clamps the same way.
 * @example
 * ```ts
 * import { addHijriYears } from '@istaqem/hijri';
 *
 * addHijriYears({ year: 1447, month: 9, day: 1 }, 1); // → { year: 1448, month: 9, day: 1 }
 * addHijriYears({ year: 1447, month: 9, day: 30 }, 1); // → { year: 1448, month: 9, day: 29 }
 * ```
 */
export function addHijriYears(hijri: HijriDate, years: number): HijriDate {
  return addHijriMonths(hijri, years * 12);
}

/**
 * The number of days from one Hijri date to another.
 *
 * @param from The date to count from.
 * @param to The date to count to.
 * @returns Whole days: positive when `to` is later, negative when it is earlier, 0 for the same day. NaN when
 *   either date is outside the table.
 * @remarks Both dates are read on the same calendar, so no sighting adjustment is needed. To count from today to
 *   an event, {@link daysUntilEvent} does it from a `Date`.
 * @example
 * ```ts
 * import { hijriDaysBetween } from '@istaqem/hijri';
 *
 * hijriDaysBetween({ year: 1448, month: 9, day: 1 }, { year: 1448, month: 10, day: 1 }); // → 29
 * hijriDaysBetween({ year: 1448, month: 1, day: 1 }, { year: 1449, month: 1, day: 1 }); // → 355
 * hijriDaysBetween({ year: 1448, month: 9, day: 10 }, { year: 1448, month: 9, day: 1 }); // → -9
 * ```
 */
export function hijriDaysBetween(from: HijriDate, to: HijriDate): number {
  return daysFrom(gregorianFor(from), gregorianFor(to));
}

/**
 * The first day of a Hijri month.
 *
 * @param year Hijri year, 1356 to 1500.
 * @param month 1 (Muharram) to 12 (Dhu al-Hijjah).
 * @returns Day 1 of that month, or a date with every field NaN when the month is not in the table.
 * @remarks For the Gregorian day it falls on, give the result to {@link gregorianFor}, or use
 *   {@link hijriMonthRange} for both ends at once.
 * @example
 * ```ts
 * import { startOfHijriMonth } from '@istaqem/hijri';
 *
 * startOfHijriMonth(1448, 9); // → { year: 1448, month: 9, day: 1 }
 * ```
 */
export function startOfHijriMonth(year: number, month: number): HijriDate {
  return isValidHijriMonth(year, month) ? { year, month, day: 1 } : noHijriDate();
}

/**
 * The last day of a Hijri month.
 *
 * @param year Hijri year, 1356 to 1500.
 * @param month 1 (Muharram) to 12 (Dhu al-Hijjah).
 * @returns Day 29 or 30 of that month, as the table has it, or a date with every field NaN when the month is not
 *   in the table.
 * @remarks Never assume 30: ask this function, or {@link monthLength}.
 * @example
 * ```ts
 * import { endOfHijriMonth } from '@istaqem/hijri';
 *
 * endOfHijriMonth(1448, 9); // → { year: 1448, month: 9, day: 29 }
 * endOfHijriMonth(1447, 9); // → { year: 1447, month: 9, day: 30 }
 * ```
 */
export function endOfHijriMonth(year: number, month: number): HijriDate {
  return isValidHijriMonth(year, month) ? { year, month, day: monthLength(year, month) } : noHijriDate();
}

/**
 * The first day of a Hijri year: 1 Muharram.
 *
 * @param year Hijri year, 1356 to 1500.
 * @returns 1 Muharram of that year, or a date with every field NaN outside the table.
 * @example
 * ```ts
 * import { startOfHijriYear } from '@istaqem/hijri';
 *
 * startOfHijriYear(1448); // → { year: 1448, month: 1, day: 1 }
 * ```
 */
export function startOfHijriYear(year: number): HijriDate {
  return startOfHijriMonth(year, 1);
}

/**
 * The last day of a Hijri year: the last day of Dhu al-Hijjah.
 *
 * @param year Hijri year, 1356 to 1500.
 * @returns 29 or 30 Dhu al-Hijjah of that year, or a date with every field NaN outside the table.
 * @example
 * ```ts
 * import { endOfHijriYear } from '@istaqem/hijri';
 *
 * endOfHijriYear(1447); // → { year: 1447, month: 12, day: 29 }
 * endOfHijriYear(1448); // → { year: 1448, month: 12, day: 30 }
 * ```
 */
export function endOfHijriYear(year: number): HijriDate {
  return endOfHijriMonth(year, 12);
}

/**
 * The Gregorian days a Hijri month covers.
 *
 * @param year Hijri year, 1356 to 1500.
 * @param month 1 (Muharram) to 12 (Dhu al-Hijjah).
 * @param offset Sighting adjustment in days, as in {@link hijriFor}.
 * @returns Its first and last day at local noon and how many days it has. Outside the table both are Invalid
 *   Dates and `days` is NaN.
 * @remarks This is the line under a calendar's title ("8 Feb – 8 Mar 2027"). A Hijri month nearly always lies
 *   across two Gregorian months, so format both ends.
 * @example
 * ```ts
 * import { hijriMonthRange } from '@istaqem/hijri';
 *
 * const ramadan = hijriMonthRange(1448, 9);
 * ramadan.start.toDateString(); // → 'Mon Feb 08 2027'
 * ramadan.end.toDateString(); // → 'Mon Mar 08 2027'
 * ramadan.days; // → 29
 * ```
 */
export function hijriMonthRange(year: number, month: number, offset = 0): GregorianRange {
  const days = monthLength(year, month);
  return { start: gregorianFor({ year, month, day: 1 }, offset), end: gregorianFor({ year, month, day: days }, offset), days };
}

/**
 * The Gregorian days a Hijri year covers.
 *
 * @param year Hijri year, 1356 to 1500.
 * @param offset Sighting adjustment in days, as in {@link hijriFor}.
 * @returns 1 Muharram and the last day of Dhu al-Hijjah at local noon, and the year's length (354 or 355).
 *   Outside the table both are Invalid Dates and `days` is NaN.
 * @example
 * ```ts
 * import { hijriYearRange } from '@istaqem/hijri';
 *
 * const year = hijriYearRange(1448);
 * year.start.toDateString(); // → 'Tue Jun 16 2026'
 * year.end.toDateString(); // → 'Sat Jun 05 2027'
 * year.days; // → 355
 * ```
 */
export function hijriYearRange(year: number, offset = 0): GregorianRange {
  return { start: gregorianFor(startOfHijriYear(year), offset), end: gregorianFor(endOfHijriYear(year), offset), days: yearLength(year) };
}

/**
 * The day of the week a Hijri date falls on.
 *
 * @param hijri The Hijri date.
 * @param offset Sighting adjustment in days, as in {@link hijriFor}: an adjusted calendar puts the same Hijri
 *   date on another weekday.
 * @returns 0 (Sunday) to 6 (Saturday), as `Date.getDay()` counts. NaN outside the table.
 * @remarks Give the result to {@link weekdayName} for the word. The Hijri day begins at sunset the evening
 *   before; this is the weekday of the civil day.
 * @example
 * ```ts
 * import { hijriWeekday } from '@istaqem/hijri';
 *
 * hijriWeekday({ year: 1448, month: 9, day: 1 }); // → 1 (Monday, 8 February 2027)
 * hijriWeekday({ year: 1448, month: 9, day: 1 }, -1); // → 2
 * ```
 */
export function hijriWeekday(hijri: HijriDate, offset = 0): number {
  return gregorianFor(hijri, offset).getDay();
}

/**
 * The number of a day within its Hijri year.
 *
 * @param hijri The Hijri date.
 * @returns 1 for 1 Muharram, up to 354 or 355 for the last day of Dhu al-Hijjah. NaN outside the table.
 * @example
 * ```ts
 * import { dayOfHijriYear } from '@istaqem/hijri';
 *
 * dayOfHijriYear({ year: 1448, month: 1, day: 1 }); // → 1
 * dayOfHijriYear({ year: 1448, month: 9, day: 1 }); // → 238
 * dayOfHijriYear({ year: 1448, month: 12, day: 30 }); // → 355
 * ```
 */
export function dayOfHijriYear(hijri: HijriDate): number {
  return hijriDaysBetween({ year: hijri.year, month: 1, day: 1 }, hijri) + 1;
}
