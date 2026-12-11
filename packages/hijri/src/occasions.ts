/**
 * The days a Hijri calendar marks beyond the nine events: the white days of each month, the first ten days of
 * Dhu al-Hijjah, the occasion a home screen shows for a day, and the two seasons (Ramadan, Eid al-Adha).
 */
import { type GregorianRange, stepHijriMonth } from './arithmetic';
import { daysFrom, noonOf } from './days';
import { gregorianFor, hijriFor, type HijriDate } from './hijri';

/**
 * The white days: the 13th, 14th and 15th of every Hijri month, the days around the full moon.
 *
 * @example
 * ```ts
 * import { WHITE_DAYS } from '@istaqem/hijri';
 *
 * WHITE_DAYS; // → [13, 14, 15]
 * ```
 */
export const WHITE_DAYS: readonly number[] = [13, 14, 15];

/** The white days of one Hijri month on the Gregorian calendar, as {@link nextWhiteDays} returns them. */
export interface WhiteDays extends GregorianRange {
  /** Hijri year of the month. */
  year: number;
  /** The Hijri month, 1 to 12. */
  month: number;
  /** Whole days from `from` to the 13th: 0 from the 13th to the 15th. */
  daysUntil: number;
}

/**
 * Whether a Hijri day is one of the white days.
 *
 * @param hijri The Hijri day.
 * @returns `true` on the 13th, 14th and 15th of any month.
 * @remarks Only the day of the month is read: the function says nothing about what is done on these days in a
 *   given month.
 * @example
 * ```ts
 * import { isWhiteDay } from '@istaqem/hijri';
 *
 * isWhiteDay({ year: 1448, month: 7, day: 14 }); // → true
 * isWhiteDay({ year: 1448, month: 7, day: 16 }); // → false
 * ```
 */
export function isWhiteDay(hijri: HijriDate): boolean {
  return hijri.day >= 13 && hijri.day <= 15;
}

/**
 * The white days of a Hijri month on the Gregorian calendar.
 *
 * @param year Hijri year, 1356 to 1500.
 * @param month 1 (Muharram) to 12 (Dhu al-Hijjah).
 * @param offset Sighting adjustment in days, as in {@link hijriFor}.
 * @returns The 13th and the 15th at local noon, and 3 days. Invalid Dates outside the table.
 * @example
 * ```ts
 * import { whiteDaysOf } from '@istaqem/hijri';
 *
 * const days = whiteDaysOf(1448, 7);
 * days.start.toDateString(); // → 'Tue Dec 22 2026'
 * days.end.toDateString(); // → 'Thu Dec 24 2026'
 * ```
 */
export function whiteDaysOf(year: number, month: number, offset = 0): GregorianRange {
  return { start: gregorianFor({ year, month, day: 13 }, offset), end: gregorianFor({ year, month, day: 15 }, offset), days: 3 };
}

/**
 * The white days that are on, or the next ones to come.
 *
 * @param from Today: its local year, month and day are read.
 * @param offset Sighting adjustment in days, as in {@link hijriFor}.
 * @returns This month's white days until the 15th has passed, then next month's: the Hijri year and month, the
 *   13th and the 15th at local noon, and the days until the 13th (0 while they last).
 * @remarks For a reminder the evening before, schedule it on the day before `start`.
 * @example
 * ```ts
 * import { nextWhiteDays } from '@istaqem/hijri';
 *
 * const next = nextWhiteDays(new Date(2026, 11, 8)); // 28 Jumada al-Akhirah 1448
 * [next.year, next.month, next.daysUntil]; // → [1448, 7, 14]
 * next.start.toDateString(); // → 'Tue Dec 22 2026'
 * nextWhiteDays(new Date(2026, 11, 23)).daysUntil; // → 0 (14 Rajab)
 * ```
 */
export function nextWhiteDays(from: Date, offset = 0): WhiteDays {
  const today = hijriFor(from, offset);
  const { year, month } = stepHijriMonth(today.year, today.month, today.day > 15 ? 1 : 0);
  const range = whiteDaysOf(year, month, offset);
  return { ...range, year, month, daysUntil: Math.max(0, daysFrom(noonOf(from), range.start)) };
}

/**
 * Whether a Hijri day is in the first ten days of Dhu al-Hijjah.
 *
 * @param hijri The Hijri day.
 * @returns `true` from 1 to 10 Dhu al-Hijjah: the ninth is the Day of Arafah and the tenth Eid al-Adha.
 * @example
 * ```ts
 * import { isFirstTenOfDhulHijjah } from '@istaqem/hijri';
 *
 * isFirstTenOfDhulHijjah({ year: 1448, month: 12, day: 3 }); // → true
 * isFirstTenOfDhulHijjah({ year: 1448, month: 12, day: 11 }); // → false
 * ```
 */
export function isFirstTenOfDhulHijjah(hijri: HijriDate): boolean {
  return hijri.month === 12 && hijri.day >= 1 && hijri.day <= 10;
}

/**
 * What a day can be marked as on a home screen. `lastTen` is the last ten nights of Ramadan, `dhulHijjah` the
 * first days of Dhu al-Hijjah before Arafah, `jumuah` a Friday.
 */
export type HijriOccasion =
  'ramadan' | 'lastTen' | 'eidFitr' | 'dhulHijjah' | 'arafah' | 'eidAdha' | 'newYear' | 'ashura' | 'whiteDays' | 'jumuah';

/**
 * The occasion to mark a day with, the way the Istaqem home screen does.
 *
 * @param hijri The Hijri day, as {@link hijriFor} gives it.
 * @param weekday The day of the week, 0 (Sunday) to 6, as `Date.getDay()` gives it. Give it to have a Friday
 *   with no other occasion marked as `jumuah`; leave it out and Fridays are not marked.
 * @returns One occasion, the first that applies in this order: Ramadan (`lastTen` from the 21st), Eid al-Fitr
 *   (1 to 3 Shawwal), the first days of Dhu al-Hijjah (1 to 8), the Day of Arafah (9), Eid al-Adha (10 to 13),
 *   the new year (1 Muharram), Ashura (9 and 10 Muharram), the white days (13 to 15, when nothing above applies), then
 *   Friday. `null` on an ordinary day.
 * @remarks This is wider than {@link eventOn}: it marks spans of days (the days after each Eid, the whole of
 *   Ramadan) and gives one answer per day, for a banner or a greeting. For a calendar grid that marks the exact
 *   dates of the year, use {@link eventOn}. The Mawlid and mid-Sha'ban are in {@link EVENTS} but are not marked
 *   here.
 * @example
 * ```ts
 * import { hijriFor, occasionOn } from '@istaqem/hijri';
 *
 * occasionOn({ year: 1448, month: 9, day: 12 }); // → 'ramadan'
 * occasionOn({ year: 1448, month: 9, day: 27 }); // → 'lastTen'
 * occasionOn({ year: 1448, month: 10, day: 2 }); // → 'eidFitr'
 * occasionOn({ year: 1448, month: 7, day: 14 }); // → 'whiteDays'
 *
 * const friday = new Date(2026, 11, 11);
 * occasionOn(hijriFor(friday), friday.getDay()); // → 'jumuah'
 * occasionOn(hijriFor(friday)); // → null
 * ```
 */
export function occasionOn(hijri: HijriDate, weekday?: number): HijriOccasion | null {
  if (hijri.month === 9) return hijri.day >= 21 ? 'lastTen' : 'ramadan';
  if (hijri.month === 10 && hijri.day <= 3) return 'eidFitr';
  if (hijri.month === 12 && hijri.day <= 8) return 'dhulHijjah';
  if (hijri.month === 12 && hijri.day === 9) return 'arafah';
  if (hijri.month === 12 && hijri.day <= 13) return 'eidAdha';
  if (hijri.month === 1 && hijri.day === 1) return 'newYear';
  if (hijri.month === 1 && (hijri.day === 9 || hijri.day === 10)) return 'ashura';
  if (isWhiteDay(hijri)) return 'whiteDays';
  if (weekday === 5) return 'jumuah';
  return null;
}

/** A season of the Hijri year an app can change its look for: Ramadan, or the days of Eid al-Adha. */
export type HijriSeason = 'ramadan' | 'adha';

/**
 * The season a Hijri day belongs to, if any.
 *
 * @param hijri The Hijri day.
 * @returns `'ramadan'` on every day of Ramadan; `'adha'` from the Day of Arafah to 13 Dhu al-Hijjah (9 to 13);
 *   `null` on any other day.
 * @remarks Istaqem switches its theme with this. To do something once per season, keep a key made of the season
 *   and the Hijri year (`ramadan-1448`), and compare it with the one you stored.
 * @example
 * ```ts
 * import { seasonOn } from '@istaqem/hijri';
 *
 * seasonOn({ year: 1448, month: 9, day: 1 }); // → 'ramadan'
 * seasonOn({ year: 1448, month: 12, day: 9 }); // → 'adha'
 * seasonOn({ year: 1448, month: 12, day: 14 }); // → null
 * ```
 */
export function seasonOn(hijri: HijriDate): HijriSeason | null {
  if (hijri.month === 9) return 'ramadan';
  if (hijri.month === 12 && hijri.day >= 9 && hijri.day <= 13) return 'adha';
  return null;
}
