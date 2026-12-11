/**
 * Timetables: the times of many days in one call. A month on a mosque's wall, a Ramadan calendar, a year's chart.
 */
import { type CalcSettings, computeDayOn, type DayTimes, type Place } from './prayer';
import { shiftYmd, type Ymd } from './timezone';

/** Days in each month of a common year. */
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/**
 * The number of days in a month of the Gregorian calendar.
 *
 * @param year The full year (2026).
 * @param month 1 (January) to 12.
 * @returns 28 to 31.
 * @throws RangeError when the year is not a whole number or the month is not 1 to 12.
 * @example
 * ```ts
 * daysInMonth(2026, 2); // → 28
 * daysInMonth(2028, 2); // → 29
 * daysInMonth(2026, 12); // → 31
 * ```
 */
export function daysInMonth(year: number, month: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Not a month of the Gregorian calendar: ${String(year)}-${String(month)}`);
  }
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return month === 2 && leap ? 29 : MONTH_LENGTHS[month - 1];
}

/**
 * The prayer times of several days in a row at a place.
 *
 * @param place Where: only `latitude` and `longitude` are read.
 * @param settings The method, the school, the high-latitude rule and the user's minutes.
 * @param from The first day, as the place's calendar has it.
 * @param count How many days, the first included. 0 gives an empty list.
 * @returns One {@link DayTimes} for each day, in order. Days on which the sun does not give a time list it in
 *   `missing`, exactly as `computeDayOn` does.
 * @throws RangeError when `count` is not a whole number of 0 or more, and for a method or a high-latitude rule
 *   that does not exist.
 * @remarks For a week ahead, a Ramadan calendar (the first day and the month's length come from your Hijri
 *   calendar) or a year's chart. For a calendar month there is {@link computeMonth}. A year is 365 calls of the
 *   solar calculation: a few tens of milliseconds, but work it out once and keep it, not on every render.
 * @example
 * ```ts
 * const algiers = { latitude: 36.7538, longitude: 3.0588, timeZone: 'Africa/Algiers' };
 * const settings = { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' } as const;
 *
 * const week = computeDays(algiers, settings, { year: 2026, month: 12, day: 29 }, 7);
 * week.length; // → 7
 * week[0].ymd; // → { year: 2026, month: 12, day: 29 }
 * week[6].ymd; // → { year: 2027, month: 1, day: 4 }
 * ```
 */
export function computeDays(place: Place, settings: CalcSettings, from: Ymd, count: number): DayTimes[] {
  if (!Number.isInteger(count) || count < 0) throw new RangeError(`Not a number of days: ${String(count)}`);
  return Array.from({ length: count }, (_, index) => computeDayOn(place, settings, shiftYmd(from, index)));
}

/**
 * The prayer times of every day of a Gregorian month at a place: a monthly timetable.
 *
 * @param place Where: only `latitude` and `longitude` are read.
 * @param settings The method, the school, the high-latitude rule and the user's minutes.
 * @param year The full year (2026).
 * @param month 1 (January) to 12.
 * @returns One {@link DayTimes} for each day of the month, in order: `result[0]` is the 1st.
 * @throws RangeError when the year is not a whole number or the month is not 1 to 12, and for a method or a
 *   high-latitude rule that does not exist.
 * @remarks The month is 1 to 12, not JavaScript's 0 to 11: `computeMonth(place, settings, 2026, 12)` is December.
 *   The times are instants: format each with the place's time zone. On a row whose `missing` is not empty (inside
 *   the polar circles), show a dash for those times.
 * @example
 * ```ts
 * const algiers = { latitude: 36.7538, longitude: 3.0588, timeZone: 'Africa/Algiers' };
 * const settings = { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' } as const;
 * const clock = (time: Date) => time.toLocaleTimeString('en-GB', { timeZone: 'Africa/Algiers', hour: '2-digit', minute: '2-digit' });
 *
 * const december = computeMonth(algiers, settings, 2026, 12);
 * december.length; // → 31
 * clock(december[0].times.fajr); // → '06:10'
 * clock(december[30].times.fajr); // → '06:27'
 * ```
 */
export function computeMonth(place: Place, settings: CalcSettings, year: number, month: number): DayTimes[] {
  return computeDays(place, settings, { year, month, day: 1 }, daysInMonth(year, month));
}
