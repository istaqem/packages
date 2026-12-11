/**
 * "Now" helpers that format nothing: how long until a time, how far through a wait, which of the five prayers
 * comes next, and whether an instant is inside a prayer's time. Numbers and Dates out; the words are yours.
 */
import type { PrayerKey } from './methods';
import {
  ALERT_PRAYERS,
  type CalcSettings,
  computeDay,
  computeDayOn,
  currentAndNext,
  type DayTimes,
  isValidTime,
  type Place,
  prayerWindow,
} from './prayer';
import { shiftYmd } from './timezone';

/**
 * Whole minutes from an instant to a time.
 *
 * @param time The time waited for.
 * @param now The instant. Default: now.
 * @returns Minutes left, rounded up: 1 from the last minute until the time itself, then 0. Negative once the
 *   time has passed (−1 a full minute after it). NaN when `time` is an Invalid Date.
 * @remarks For "Asr in 14 min" or to decide whether a reminder is due. It rounds up so that the figure never
 *   reads 0 while there is still time to wait. For a running clock with seconds, subtract the timestamps
 *   yourself (`time.getTime() - now.getTime()`).
 * @example
 * ```ts
 * const asr = new Date('2026-12-05T14:13:00Z');
 * minutesUntil(asr, new Date('2026-12-05T12:00:00Z')); // → 133
 * minutesUntil(asr, new Date('2026-12-05T14:12:30Z')); // → 1
 * minutesUntil(asr, new Date('2026-12-05T14:13:00Z')); // → 0
 * minutesUntil(asr, new Date('2026-12-05T14:20:00Z')); // → -7
 * ```
 */
export function minutesUntil(time: Date, now = new Date()): number {
  const minutes = Math.ceil((time.getTime() - now.getTime()) / 60_000);
  // Math.ceil gives −0 for the last minute after the time: plain 0 reads and compares better.
  return minutes === 0 ? 0 : minutes;
}

/**
 * How far an instant is between two times, from 0 to 1: the fill of a progress ring from one prayer to the next.
 *
 * @param start Where the wait began (the current prayer's time).
 * @param end Where it ends (the next prayer's time).
 * @param now The instant. Default: now.
 * @returns 0 at or before `start`, 1 at or after `end`, the share in between. 0 when `end` is not after `start`
 *   or when either is an Invalid Date.
 * @remarks Feed it `live.currentStart` and `live.next.time` from `currentAndNext`, or an adhan and its iqama
 *   from `iqamaWindow`.
 * @example
 * ```ts
 * const dhuhr = new Date('2026-12-05T11:40:00Z');
 * const asr = new Date('2026-12-05T14:13:00Z');
 * progressBetween(dhuhr, asr, new Date('2026-12-05T11:40:00Z')); // → 0
 * progressBetween(dhuhr, asr, new Date('2026-12-05T12:56:30Z')); // → 0.5
 * progressBetween(dhuhr, asr, new Date('2026-12-05T15:00:00Z')); // → 1
 * ```
 */
export function progressBetween(start: Date, end: Date, now = new Date()): number {
  const remaining = end.getTime() - now.getTime();
  const span = end.getTime() - start.getTime();
  return span > 0 ? Math.min(1, Math.max(0, 1 - remaining / span)) : 0;
}

/**
 * The next prayer after an instant, across midnight: by default the next of the five prayers, sunrise left out.
 *
 * @param place Where, with its `timeZone` when it has one.
 * @param settings The method, the school, the high-latitude rule and the user's minutes.
 * @param now The instant. Default: now.
 * @param prayers The times that count. Default: the five prayers ({@link ALERT_PRAYERS}).
 * @returns The prayer and its time, or `null` when none of `prayers` has a time in the days around `now`
 *   (an empty list, or only times the sun does not give).
 * @throws RangeError for a method or a high-latitude rule that does not exist.
 * @remarks `currentAndNext().next` counts sunrise as a time, which is right for a card that shows all six. Use
 *   this for "the next prayer" in the strict sense, or for the next of a subset (`['fajr']` for the next Fajr,
 *   `['maghrib']` for the next iftar). It looks at yesterday's, today's and tomorrow's times, so after Isha it
 *   gives tomorrow's Fajr, and a far-north Isha that falls after midnight is found on the day it belongs to.
 * @example
 * ```ts
 * const algiers = { latitude: 36.7538, longitude: 3.0588, timeZone: 'Africa/Algiers' };
 * const settings = { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' } as const;
 *
 * nextPrayer(algiers, settings, new Date('2026-12-05T07:00:00+01:00'));
 * // → { key: 'dhuhr', time: <12:40> }: sunrise at 07:45 is not a prayer
 * nextPrayer(algiers, settings, new Date('2026-12-05T22:00:00+01:00'));
 * // → { key: 'fajr', time: <06:14 on the 6th> }
 * nextPrayer(algiers, settings, new Date('2026-12-05T22:00:00+01:00'), ['maghrib']);
 * // → { key: 'maghrib', time: <17:34 on the 6th> }
 * ```
 */
export function nextPrayer(
  place: Place,
  settings: CalcSettings,
  now = new Date(),
  prayers: readonly PrayerKey[] = ALERT_PRAYERS,
): { key: PrayerKey; time: Date } | null {
  const today = computeDay(place, settings, now);
  const days = [-1, 0, 1].map((shift) => (shift ? computeDayOn(place, settings, shiftYmd(today.ymd, shift)) : today));
  const ahead = days
    .flatMap((day) => prayers.map((key) => ({ key, time: day.times[key] })))
    .filter((entry) => isValidTime(entry.time) && entry.time > now)
    .sort((a, b) => a.time.getTime() - b.time.getTime());
  return ahead[0] ?? null;
}

/**
 * Whether an instant is inside a prayer's time on a given day: from its start until the next time begins.
 *
 * @param prayer The prayer.
 * @param day The day's times, from `computeDayOn`.
 * @param at The instant. Default: now.
 * @returns True from the prayer's time (included) to its end (excluded): the next time of the day, and the
 *   middle of the night for Isha. False when the sun does not give the prayer that day. When it gives the prayer
 *   but not its end, true from the prayer's time on.
 * @remarks The day must be the one the prayer belongs to. Between midnight and Fajr, last night's Isha belongs to
 *   yesterday: pass yesterday's times, or use `prayerOnSheet`, which does that for you. Isha's window here ends at
 *   the middle of the night (its preferred time); it may still be prayed until Fajr.
 * @example
 * ```ts
 * const day = computeDayOn(algiers, settings, { year: 2026, month: 12, day: 5 }); // Dhuhr 12:40, Asr 15:13
 * isInPrayerWindow('dhuhr', day, new Date('2026-12-05T13:00:00+01:00')); // → true
 * isInPrayerWindow('dhuhr', day, new Date('2026-12-05T15:13:00+01:00')); // → false: Asr has started
 * isInPrayerWindow('asr', day, new Date('2026-12-05T13:00:00+01:00')); // → false: not yet
 * ```
 */
export function isInPrayerWindow(prayer: PrayerKey, day: DayTimes, at = new Date()): boolean {
  const { start, end } = prayerWindow(prayer, day);
  return isValidTime(start) && at >= start && (!isValidTime(end) || at < end);
}

/** The time in progress at an instant and how long it has left: what {@link currentWindow} returns. */
export interface CurrentWindow {
  /** The time in progress: the last of the six that has passed (sunrise included). */
  key: PrayerKey;
  /** When it started. */
  start: Date;
  /** When it ends: the next time, or the middle of the night for Isha. An Invalid Date when the sun gives none. */
  end: Date;
  /** Milliseconds from the instant to `end`: 0 once it has passed, NaN when there is no `end`. */
  remaining: number;
  /** The instant is at or past `end`: Isha after the middle of the night, when it may still be prayed until Fajr. */
  ended: boolean;
}

/**
 * The time in progress at an instant at a place: when it started, when it ends and how long is left.
 *
 * @param place Where, with its `timeZone` when it has one.
 * @param settings The method, the school, the high-latitude rule and the user's minutes.
 * @param now The instant. Default: now.
 * @returns The current time's key, its start, its end and the milliseconds left.
 * @throws RangeError for a method or a high-latitude rule that does not exist.
 * @remarks For "Dhuhr, 2 h 13 min left". The end is the start of the next time, and for Isha the middle of the
 *   night that follows it: past that, `ended` is true and `remaining` is 0, though Isha can be prayed until Fajr.
 *   Between sunrise and Dhuhr the key is `'sunrise'`: no prayer is in progress then, so do not label it as one.
 * @example
 * ```ts
 * const window = currentWindow(algiers, settings, new Date('2026-12-05T13:00:00+01:00'));
 * window.key; // → 'dhuhr'
 * window.start; // → 12:40 in Algiers
 * window.end; // → 15:13 (Asr)
 * window.remaining / 60_000; // → 133
 * window.ended; // → false
 * ```
 */
export function currentWindow(place: Place, settings: CalcSettings, now = new Date()): CurrentWindow {
  const live = currentAndNext(place, settings, now);
  const end = live.current === 'isha' ? ishaEnd(place, settings, live) : live.next.time;
  const ended = isValidTime(end) && now >= end;
  return {
    key: live.current,
    start: live.currentStart,
    end,
    remaining: ended ? 0 : end.getTime() - now.getTime(),
    ended,
  };
}

/** The middle of the night that follows the Isha in progress: today's, or last night's between midnight and Fajr. */
function ishaEnd(place: Place, settings: CalcSettings, live: ReturnType<typeof currentAndNext>): Date {
  const { today } = live;
  if (today.times.isha.getTime() === live.currentStart.getTime()) return today.midnight;
  return computeDayOn(place, settings, shiftYmd(today.ymd, -1)).midnight;
}
