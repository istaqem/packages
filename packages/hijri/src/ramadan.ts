/**
 * Ramadan: whether a day is in it, which day it is, its Gregorian days in a given year, and where today stands
 * (in it, or how long until it).
 */
import { daysFrom, noonOf } from './days';
import { gregorianFor, hijriFor, type HijriDate, monthLength } from './hijri';

/**
 * The number of the month of Ramadan in the Hijri year: 9.
 *
 * @example
 * ```ts
 * import { RAMADAN, monthLength } from '@istaqem/hijri';
 *
 * monthLength(1448, RAMADAN); // → 29
 * ```
 */
export const RAMADAN = 9;

/** The Ramadan of one Hijri year on the Gregorian calendar, as {@link ramadanOf} returns it. */
export interface RamadanDates {
  /** Hijri year of this Ramadan. */
  year: number;
  /** 1 Ramadan, Gregorian, at local noon. */
  start: Date;
  /** The last day of Ramadan (29 or 30 Ramadan), Gregorian, at local noon. */
  end: Date;
  /** Days in this Ramadan: 29 or 30. */
  length: number;
}

/** Where a day stands against Ramadan, as {@link ramadanAt} returns it. */
export interface RamadanStatus extends RamadanDates {
  /** The day of Ramadan it is (1 to 30), or `null` outside Ramadan. */
  day: number | null;
  /** Whole days until 1 Ramadan: 0 during Ramadan. */
  daysUntil: number;
  /** Days of Ramadan after this one (0 on its last day), or `null` outside Ramadan. */
  daysLeft: number | null;
}

/**
 * Whether a Hijri day is in Ramadan.
 *
 * @param hijri The Hijri day, as {@link hijriFor} gives it.
 * @returns `true` for every day of the ninth month.
 * @remarks Get `hijri` with the user's sighting adjustment (`hijriFor(today, offset)`): around the start and the
 *   end of the month the adjustment decides the answer. The civil day is what counts here; the night before
 *   1 Ramadan, when tarawih begins, is still Sha'ban by this function.
 * @example
 * ```ts
 * import { hijriFor, isRamadan } from '@istaqem/hijri';
 *
 * isRamadan(hijriFor(new Date(2027, 1, 8))); // → true (1 Ramadan 1448)
 * isRamadan(hijriFor(new Date(2027, 1, 8), -1)); // → false (still 29 Sha'ban where the month began a day later)
 * isRamadan({ year: 1448, month: 10, day: 1 }); // → false
 * ```
 */
export function isRamadan(hijri: HijriDate): boolean {
  return hijri.month === RAMADAN;
}

/**
 * Which day of Ramadan a Hijri day is.
 *
 * @param hijri The Hijri day.
 * @returns 1 to 30 in Ramadan, `null` on any other day.
 * @remarks For the label "Ramadan · day 12". When you also need the days left or the days until Ramadan, one call
 *   to {@link ramadanAt} gives everything.
 * @example
 * ```ts
 * import { ramadanDay } from '@istaqem/hijri';
 *
 * ramadanDay({ year: 1448, month: 9, day: 12 }); // → 12
 * ramadanDay({ year: 1448, month: 8, day: 12 }); // → null
 * ```
 */
export function ramadanDay(hijri: HijriDate): number | null {
  return isRamadan(hijri) ? hijri.day : null;
}

/**
 * Whether a Hijri day is in the last ten nights of Ramadan, as the calendar marks them: from 21 Ramadan to the
 * end of the month.
 *
 * @param hijri The Hijri day.
 * @returns `true` from 21 Ramadan to 29 or 30 Ramadan.
 * @remarks The same span as the `lastTenNights` entry of {@link EVENTS}. A night belongs to the day that follows
 *   it, so the first of these nights begins at Maghrib on 20 Ramadan; this function answers for the civil day.
 * @example
 * ```ts
 * import { isLastTenNights } from '@istaqem/hijri';
 *
 * isLastTenNights({ year: 1448, month: 9, day: 21 }); // → true
 * isLastTenNights({ year: 1448, month: 9, day: 20 }); // → false
 * isLastTenNights({ year: 1448, month: 10, day: 21 }); // → false
 * ```
 */
export function isLastTenNights(hijri: HijriDate): boolean {
  return isRamadan(hijri) && hijri.day >= 21;
}

/**
 * The Ramadan of a Hijri year on the Gregorian calendar.
 *
 * @param year Hijri year, 1356 to 1500.
 * @param offset Sighting adjustment in days, as in {@link hijriFor}.
 * @returns Its first and last day at local noon and its length. Outside the table the dates are Invalid Dates
 *   and the length is NaN.
 * @remarks These are the calendar's dates. Where the month is begun by sighting, the first day is confirmed the
 *   evening before, and can be a day away: say so next to the date, and let the user set the adjustment.
 * @example
 * ```ts
 * import { ramadanOf } from '@istaqem/hijri';
 *
 * const ramadan = ramadanOf(1448);
 * ramadan.start.toDateString(); // → 'Mon Feb 08 2027'
 * ramadan.end.toDateString(); // → 'Mon Mar 08 2027'
 * ramadan.length; // → 29
 * ```
 */
export function ramadanOf(year: number, offset = 0): RamadanDates {
  const length = monthLength(year, RAMADAN);
  return {
    year,
    start: gregorianFor({ year, month: RAMADAN, day: 1 }, offset),
    end: gregorianFor({ year, month: RAMADAN, day: length }, offset),
    length,
  };
}

/**
 * The Ramadan in progress on a day, or the next one, and where that day stands against it.
 *
 * @param date Today: its local year, month and day are read, the time of day does not matter.
 * @param offset Sighting adjustment in days, as in {@link hijriFor}.
 * @returns The dates of that Ramadan ({@link RamadanDates}), the day of Ramadan it is (`null` outside), the days
 *   until it begins (0 during it) and the days left after today (`null` outside). After Ramadan, from 1 Shawwal,
 *   it describes next year's.
 * @remarks One call for a Ramadan screen: a countdown before, "day 12 of 29" during. When "today" is somewhere
 *   other than the phone (a saved city), build `date` from that place's calendar day.
 * @example
 * ```ts
 * import { ramadanAt } from '@istaqem/hijri';
 *
 * const before = ramadanAt(new Date(2026, 11, 8));
 * [before.year, before.day, before.daysUntil, before.daysLeft]; // → [1448, null, 62, null]
 *
 * const during = ramadanAt(new Date(2027, 1, 19));
 * [during.day, during.length, during.daysUntil, during.daysLeft]; // → [12, 29, 0, 17]
 *
 * ramadanAt(new Date(2027, 2, 9)).year; // → 1449 (1 Shawwal: the next Ramadan)
 * ```
 */
export function ramadanAt(date: Date, offset = 0): RamadanStatus {
  const today = hijriFor(date, offset);
  const dates = ramadanOf(today.month > RAMADAN ? today.year + 1 : today.year, offset);
  if (isRamadan(today)) return { ...dates, day: today.day, daysUntil: 0, daysLeft: dates.length - today.day };
  return { ...dates, day: null, daysUntil: Math.max(0, daysFrom(noonOf(date), dates.start)), daysLeft: null };
}
