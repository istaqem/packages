/**
 * The night and the fast: the middle and the last third of the night, counted from sunset to dawn, and the times
 * a day of fasting turns on (imsak, Fajr and the iftar at Maghrib).
 */
import type { DayTimes } from './prayer';
import { toMinute } from './times';

/** A night, from sunset to dawn, and the two moments counted inside it: what {@link nightParts} returns. */
export interface NightParts {
  /** Sunset (Maghrib): where the night starts. */
  start: Date;
  /** The Fajr that ends it. */
  end: Date;
  /** Halfway from sunset to Fajr, to the minute: the middle of the night, the end of Isha's preferred time. */
  midnight: Date;
  /** Two thirds of the way from sunset to Fajr, to the minute: the start of the last third of the night. */
  lastThird: Date;
}

/**
 * The middle and the last third of a night that runs from a sunset to the Fajr after it.
 *
 * @param sunset When the night starts: Maghrib.
 * @param fajr When it ends: the next day's Fajr.
 * @returns The night's two ends as given, with its middle and the start of its last third, each brought to the
 *   whole minute. All Invalid Dates when either end is one (no sunset inside the polar circles).
 * @remarks `computeDayOn` already gives `midnight` and `lastThird` for the night that follows each day: use those
 *   when the times come from this package. Call this when the two times come from elsewhere (a mosque's printed
 *   timetable, an API). The night here is counted to Fajr, not to sunrise, and "midnight" is its middle: it is
 *   not 00:00 on the clock. The mistake to avoid is passing the same day's Fajr: it must be the one after the
 *   sunset.
 * @example
 * ```ts
 * const night = nightParts(new Date('2026-12-05T16:34:00Z'), new Date('2026-12-06T05:14:00Z'));
 * night.midnight.toISOString(); // → '2026-12-05T22:54:00.000Z'
 * night.lastThird.toISOString(); // → '2026-12-06T01:01:00.000Z'
 * ```
 */
export function nightParts(sunset: Date, fajr: Date): NightParts {
  /** The night, in seconds. */
  const night = (fajr.getTime() - sunset.getTime()) / 1000;
  return {
    start: sunset,
    end: fajr,
    midnight: toMinute(sunset.getTime() + (night / 2) * 1000),
    lastThird: toMinute(sunset.getTime() + night * (2 / 3) * 1000),
  };
}

/** Minutes before Fajr that timetables print as imsak where that practice is followed: the Istaqem app's default. */
export const IMSAK_MINUTES = 10;

/**
 * Imsak: the time, a few minutes before Fajr, at which some timetables have the fasting person stop eating.
 *
 * @param fajr The day's Fajr.
 * @param minutes Minutes before Fajr. Default: {@link IMSAK_MINUTES} (10). With 0, imsak is Fajr itself.
 * @returns The instant, or an Invalid Date when Fajr is one.
 * @remarks Imsak is a margin of caution that some countries print and others do not: the fast itself starts at
 *   Fajr. Let the user choose the minutes (the Istaqem app offers 0, 5, 10, 15 and 20) and say on screen that the
 *   time is a precaution, not the limit.
 * @example
 * ```ts
 * const fajr = new Date('2026-02-19T05:02:00Z');
 * imsakTime(fajr).toISOString(); // → '2026-02-19T04:52:00.000Z'
 * imsakTime(fajr, 15).toISOString(); // → '2026-02-19T04:47:00.000Z'
 * imsakTime(fajr, 0).toISOString(); // → '2026-02-19T05:02:00.000Z'
 * ```
 */
export function imsakTime(fajr: Date, minutes = IMSAK_MINUTES): Date {
  return new Date(fajr.getTime() - minutes * 60_000);
}

/** The times one day of fasting turns on: what {@link fastingTimes} returns. */
export interface FastingTimes {
  /** The precaution before Fajr (see {@link imsakTime}). */
  imsak: Date;
  /** Fajr: the fast starts. */
  fajr: Date;
  /** Maghrib: the fast ends, the time of the iftar. */
  iftar: Date;
  /** Milliseconds from Fajr to Maghrib. NaN when the sun gives no Fajr or no Maghrib that day. */
  duration: number;
}

/**
 * The times of a day of fasting: imsak, Fajr and the iftar.
 *
 * @param day The day's times, from `computeDayOn`.
 * @param imsakMinutes Minutes before Fajr shown as imsak. Default: {@link IMSAK_MINUTES} (10).
 * @returns Imsak, Fajr, the iftar (Maghrib, with the minutes the method and the user add to it) and the length of
 *   the fast from Fajr to Maghrib.
 * @remarks For a Ramadan timetable, map it over `computeDays(place, settings, firstDay, length)`. Which days are
 *   Ramadan is a question for the Hijri calendar and the local sighting: this package does not answer it (see
 *   `@istaqem/hijri`). Inside the polar circles a day can have no Maghrib: check `duration` (or `isValidTime`)
 *   before showing the row.
 * @example
 * ```ts
 * const algiers = { latitude: 36.7538, longitude: 3.0588, timeZone: 'Africa/Algiers' };
 * const settings = { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' } as const;
 * const fast = fastingTimes(computeDayOn(algiers, settings, { year: 2026, month: 2, day: 19 }));
 * fast.imsak; // → 05:55 in Algiers
 * fast.fajr; // → 06:05
 * fast.iftar; // → 18:35
 * fast.duration / 60_000; // → 750 (12 h 30 min)
 * ```
 */
export function fastingTimes(day: DayTimes, imsakMinutes = IMSAK_MINUTES): FastingTimes {
  const { fajr, maghrib } = day.times;
  return { imsak: imsakTime(fajr, imsakMinutes), fajr, iftar: maghrib, duration: maghrib.getTime() - fajr.getTime() };
}
