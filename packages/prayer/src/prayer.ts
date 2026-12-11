import { METHOD_RULES, type MethodId, type PrayerKey, PRAYERS, RAMADAN_ISHA_INTERVAL } from './methods';
import { nightParts } from './night';
import { isUmmAlQuraRamadan } from './ramadan';
import { HANAFI_REGIONS, METHOD_BY_REGION } from './regions';
import { type DayRules, type NightRule, prayerTimesOn } from './times';
import { isValidZone, shiftYmd, type Ymd, ymdDate, zoneDay, zoneParts } from './timezone';

/** Prayers that get an alert (sunrise is shown but is not a prayer). */
export const ALERT_PRAYERS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/**
 * The school that sets the start of Asr: when a shadow is as long as its object plus the noon shadow ('shafi',
 * also the Maliki and Hanbali view), or twice as long ('hanafi').
 */
export type MadhabId = 'shafi' | 'hanafi';

/**
 * What holds Fajr and Isha back where twilight lasts deep into the night: one of the three rules, or 'auto',
 * which picks by latitude (the angle-based rule beyond 48° north or south, half the night elsewhere).
 */
export type HighLatId = 'auto' | NightRule;

/** The user's calculation settings: what {@link computeDayOn} needs besides the place and the day. */
export interface CalcSettings {
  /** The authority whose angles and timetable minutes are followed (see {@link METHOD_RULES}). */
  method: MethodId;
  /** The school for Asr. */
  madhab: MadhabId;
  /** The limit on Fajr and Isha at high latitudes. The Moonsighting Committee method has its own and ignores it. */
  highLatitude: HighLatId;
  /**
   * The user's own minutes added to each time, to match the local mosque. Rounded to whole minutes and kept
   * within ±{@link OFFSET_LIMIT}.
   */
  prayerOffsets?: Partial<Record<PrayerKey, number>>;
}

/** The most minutes, either way, a user offset can move a time. Larger values are brought back to it. */
export const OFFSET_LIMIT = 30;

/** Beyond this latitude, north or south, summer twilight can last the whole night: where 'auto' changes rule. */
export const AUTO_HIGH_LATITUDE = 48;

/** A place on Earth, with what the app knows about it. */
export interface Place {
  /** Degrees north of the equator (south negative). */
  latitude: number;
  /** Degrees east of Greenwich (west negative). */
  longitude: number;
  /** The name to show ("Algiers"). */
  name?: string;
  /** ISO 3166 country code, when known (picks the default calculation method). */
  country?: string;
  /** How it was set: GPS, or chosen by hand (city search or coordinates). */
  source?: 'gps' | 'manual';
  /** IANA time zone of the place ("Asia/Riyadh"): its day and its clock. Unset: the phone's. */
  timeZone?: string;
}

/**
 * The place's time zone, when it has one the phone knows.
 *
 * @param place The place, or nothing when the user has not chosen one yet.
 * @returns The IANA zone name, or `undefined`: the phone's own clock is then used.
 * @remarks Pass the result to whatever formats a time (`toLocaleTimeString`, `Intl.DateTimeFormat`): it is safe
 *   there, where a zone name the device does not know would throw. Do not read `place.timeZone` directly for that.
 * @example
 * ```ts
 * placeZone({ latitude: 21.4225, longitude: 39.8262, timeZone: 'Asia/Riyadh' }); // → 'Asia/Riyadh'
 * placeZone({ latitude: 21.4225, longitude: 39.8262, timeZone: 'Mars/Olympus' }); // → undefined
 * placeZone(null); // → undefined
 * ```
 */
export function placeZone(place: Place | null | undefined): string | undefined {
  return isValidZone(place?.timeZone) ? place.timeZone : undefined;
}

/**
 * The calendar day it is at the place.
 *
 * @param place The place: its `timeZone` decides the day (the phone's clock without one).
 * @param at The instant. Default: now.
 * @returns The year, month and day on the place's calendar.
 * @remarks Use it to find "today" for {@link computeDayOn}, a timetable or a log. `new Date().getDate()` gives
 *   the phone's day, which is the wrong one for a place in another time zone for part of every day.
 * @example
 * ```ts
 * const makkah = { latitude: 21.4225, longitude: 39.8262, timeZone: 'Asia/Riyadh' };
 * // 21:30 UTC is 00:30 the next day in Makkah.
 * placeToday(makkah, new Date('2026-12-05T21:30:00Z')); // → { year: 2026, month: 12, day: 6 }
 * ```
 */
export function placeToday(place: Place, at = new Date()): Ymd {
  return zoneDay(at, placeZone(place));
}

/**
 * Whether Dhuhr at that moment is Jumu'ah: Friday at the place.
 *
 * @param at The instant.
 * @param timeZone The place's IANA zone. Without one, or with one the phone does not know: the phone's clock.
 * @returns True when it is Friday on that clock.
 * @remarks Give it the instant of the prayer (`day.times.dhuhr`), not "now", to label a time in a list.
 * @example
 * ```ts
 * // Thursday 21:30 UTC is already Friday 00:30 in Makkah.
 * isJumuah(new Date('2026-12-03T21:30:00Z'), 'Asia/Riyadh'); // → true
 * isJumuah(new Date('2026-12-03T21:30:00Z'), 'Africa/Algiers'); // → false
 * ```
 */
export function isJumuah(at: Date, timeZone?: string): boolean {
  return zoneParts(at, timeZone).weekday === 5;
}

/**
 * A sensible default method and school for a region: the device's, or the place's country.
 *
 * @param region ISO 3166 two-letter code in capitals ("DZ"). Unknown or missing: the Muslim World League, Shafi'i.
 * @returns The method the country's authority or mosques follow, and the school for Asr.
 * @remarks Use it for the first run, before the user has chosen. Spread it into the settings and add the
 *   high-latitude rule: `{ ...defaultMethodFor('DZ'), highLatitude: 'auto' }`. Once the user has picked a method,
 *   keep theirs: do not call this again when the place changes unless they never touched the setting.
 * @example
 * ```ts
 * defaultMethodFor('DZ'); // → { method: 'algeria', madhab: 'shafi' }
 * defaultMethodFor('PK'); // → { method: 'Karachi', madhab: 'hanafi' }
 * defaultMethodFor('BR'); // → { method: 'MuslimWorldLeague', madhab: 'shafi' }
 * defaultMethodFor(); // → { method: 'MuslimWorldLeague', madhab: 'shafi' }
 * ```
 */
export function defaultMethodFor(region?: string | null): { method: MethodId; madhab: MadhabId } {
  const code = region ?? '';
  return {
    method: METHOD_BY_REGION.get(code) ?? 'MuslimWorldLeague',
    madhab: HANAFI_REGIONS.includes(code) ? 'hanafi' : 'shafi',
  };
}

/**
 * A user's minutes for one prayer as the calculation applies them: whole, and within ±{@link OFFSET_LIMIT}.
 *
 * @param minutes What the user set. Missing, 0 or not a number: no change.
 * @returns The whole minutes added to the time, from −30 to 30.
 * @remarks `computeDayOn` does this by itself to `prayerOffsets`. Call it when you store or show an offset, so
 *   that the figure on the settings screen is the one the times really move by.
 * @example
 * ```ts
 * clampOffset(2); // → 2
 * clampOffset(12.6); // → 13
 * clampOffset(45); // → 30
 * clampOffset(-90); // → -30
 * clampOffset(undefined); // → 0
 * ```
 */
export function clampOffset(minutes?: number | null): number {
  return minutes ? Math.max(-OFFSET_LIMIT, Math.min(OFFSET_LIMIT, Math.round(minutes))) : 0;
}

/**
 * The high-latitude rule in force at a latitude: what 'auto' stands for there.
 *
 * "auto": far from the equator, north or south, Fajr and Isha are held to a share of the night that grows with
 * the method's angle (angle / 60, the "angle-based" rule most timetables use). It leaves a reached angle almost
 * untouched (Paris at 12° in June: 8 minutes), takes over smoothly when the angle is not reached, and never
 * jumps from one day to the next. A seventh of the night, used before, cut in as early as March (London Fajr
 * 20 minutes late, Paris 37 in June).
 *
 * @param highLatitude The setting.
 * @param latitude Degrees north of the equator (south negative).
 * @returns `'twilightangle'` beyond {@link AUTO_HIGH_LATITUDE}° and `'middleofthenight'` elsewhere for `'auto'`;
 *   any other setting as it is.
 * @remarks For a settings screen that says which rule 'auto' means for the user's place. The Moonsighting
 *   Committee method does not read the rule at all (see `MethodInfo.seasonal`).
 * @example
 * ```ts
 * nightRuleFor('auto', 36.75); // → 'middleofthenight' (Algiers)
 * nightRuleFor('auto', 51.5); // → 'twilightangle' (London)
 * nightRuleFor('auto', -53.2); // → 'twilightangle' (Punta Arenas)
 * nightRuleFor('seventhofthenight', 51.5); // → 'seventhofthenight'
 * ```
 */
export function nightRuleFor(highLatitude: HighLatId, latitude: number): NightRule {
  if (highLatitude !== 'auto') return highLatitude;
  return Math.abs(latitude) > AUTO_HIGH_LATITUDE ? 'twilightangle' : 'middleofthenight';
}

/** The rules in force on one day at one latitude: the method's, with the user's settings applied. */
function rulesFor(settings: CalcSettings, latitude: number, ymd: Ymd): DayRules {
  const method = METHOD_RULES[settings.method];
  if (!method) throw new RangeError(`Unknown calculation method: ${String(settings.method)}`);
  // Umm al-Qura puts Isha 120 minutes after Maghrib in Ramadan (90 the rest of the year).
  const ramadanIsha = settings.method === 'UmmAlQura' && isUmmAlQuraRamadan(ymd);
  /** The user's own minutes (whole, within the limit) on top of the authority's. */
  const minutesFor = (key: PrayerKey) => clampOffset(settings.prayerOffsets?.[key]) + (method.adjust?.[key] ?? 0);
  return {
    fajrAngle: method.fajrAngle,
    ishaAngle: method.ishaAngle,
    ishaInterval: ramadanIsha ? RAMADAN_ISHA_INTERVAL : (method.ishaInterval ?? 0),
    asrShadow: settings.madhab === 'hanafi' ? 2 : 1,
    nightRule: nightRuleFor(settings.highLatitude, latitude),
    seasonal: method.seasonal ?? false,
    roundUp: method.roundUp ?? false,
    minutes: {
      fajr: minutesFor('fajr'),
      sunrise: minutesFor('sunrise'),
      dhuhr: minutesFor('dhuhr'),
      asr: minutesFor('asr'),
      maghrib: minutesFor('maghrib'),
      isha: minutesFor('isha'),
    },
  };
}

/**
 * Whether a time exists: a prayer the sun does not give that day is an Invalid Date.
 *
 * @param time A time from `DayTimes.times`, a `midnight`, a `lastThird`, or anything else.
 * @returns True for a Date that holds an instant. False for an Invalid Date and for anything that is not a Date.
 * @remarks Check before you format, compare or schedule a time for a place inside the polar circles.
 *   `DayTimes.missing` lists the same prayers by name; this is for one value at hand.
 * @example
 * ```ts
 * const tromso = { latitude: 69.6492, longitude: 18.9553, timeZone: 'Europe/Oslo' };
 * const polarNight = computeDayOn(tromso, settings, { year: 2026, month: 12, day: 21 });
 * isValidTime(polarNight.times.fajr); // → true
 * isValidTime(polarNight.times.maghrib); // → false: the sun does not set, it never rose
 * isValidTime(undefined); // → false
 * ```
 */
export function isValidTime(time: unknown): time is Date {
  return time instanceof Date && !isNaN(time.getTime());
}

const valid = isValidTime;

/** The prayer times of one calendar day at a place. */
export interface DayTimes {
  /** The day, as a Date at the phone's local noon with the place's year, month and day (see ymdDate). */
  date: Date;
  /** The day, as the place's calendar has it. */
  ymd: Ymd;
  /** Prayers in `missing` hold an Invalid Date: never format, compare or schedule them. */
  times: Record<PrayerKey, Date>;
  /** The middle of the night, halfway from Maghrib to the next day's Fajr: the end of Isha's time. */
  midnight: Date;
  /** The start of the last third of the night, two thirds of the way from Maghrib to the next day's Fajr. */
  lastThird: Date;
  /**
   * Times the sun doesn't give that day (inside the polar circles: no sunrise or no sunset, so no Maghrib).
   * Fajr and Isha fall back to the high-latitude rule at the nearest latitude where the sun rises and sets.
   */
  missing: PrayerKey[];
}

/**
 * The prayer times of one calendar day at a place. Pure: any day, past or future, e.g. a whole Ramadan
 * timetable. The device's clock and time zone play no part in the times.
 *
 * @param place Where: only `latitude` and `longitude` are read.
 * @param settings The method, the school, the high-latitude rule and the user's minutes.
 * @param ymd The day, as the place's calendar has it.
 * @returns The six times as instants, the middle and the last third of the night that follows, and the times the
 *   sun does not give that day. With Umm al-Qura, Isha is 120 minutes after Maghrib on the days of Ramadan of the
 *   Umm al-Qura calendar (known from 1937 to 2077).
 * @throws RangeError for a method or a high-latitude rule that does not exist.
 * @remarks The function everything else is built on. Use {@link computeDay} when you have an instant and not a
 *   day, `computeMonth` or `computeDays` for a table, and {@link currentAndNext} for "which prayer is it now".
 *   The times are instants: format them with the place's time zone, not the phone's. The common mistake is to
 *   build `ymd` from `new Date()` on a phone that is not in the place's time zone: use {@link placeToday}.
 * @example
 * ```ts
 * const algiers = { latitude: 36.7538, longitude: 3.0588, country: 'DZ', timeZone: 'Africa/Algiers' };
 * const settings = { ...defaultMethodFor(algiers.country), highLatitude: 'auto' as const };
 * const clock = (time: Date) => time.toLocaleTimeString('en-GB', { timeZone: algiers.timeZone, hour: '2-digit', minute: '2-digit' });
 *
 * const day = computeDayOn(algiers, settings, { year: 2026, month: 12, day: 5 });
 * clock(day.times.fajr); // → '06:13'
 * clock(day.times.maghrib); // → '17:34'
 * clock(day.midnight); // → '23:54'
 * day.missing; // → []
 * ```
 */
export function computeDayOn(place: Place, settings: CalcSettings, ymd: Ymd): DayTimes {
  const { latitude, longitude } = place;
  const rules = rulesFor(settings, latitude, ymd);
  const times = prayerTimesOn(ymd, latitude, longitude, rules);
  // Polar day or night: Fajr and Isha from the nearest latitude where the sun still rises and sets.
  const polar = !valid(times.fajr) || !valid(times.isha);
  if (polar) {
    const near = prayerTimesOn(ymd, latitude, longitude, rules, true);
    if (!valid(times.fajr) && valid(near.fajr)) times.fajr = near.fajr;
    if (!valid(times.isha) && valid(near.isha)) times.isha = near.isha;
  }
  // The night runs from Maghrib to the next day's Fajr, taken the way today's was (from the nearest latitude
  // when today needed it, with today's rules). No sunset or no next Fajr: Invalid Dates, shown as "—".
  const nextFajr = prayerTimesOn(shiftYmd(ymd, 1), latitude, longitude, rules, polar).fajr;
  const { midnight, lastThird } = nightParts(times.maghrib, nextFajr);
  return {
    date: ymdDate(ymd),
    ymd,
    times,
    midnight,
    lastThird,
    missing: PRAYERS.filter((key) => !valid(times[key])),
  };
}

/**
 * The prayer times of the day an instant falls on at the place: {@link computeDayOn} for {@link placeToday}.
 *
 * @param place Where. Its `timeZone` decides which calendar day `at` falls on (the phone's clock without one).
 * @param settings The method, the school, the high-latitude rule and the user's minutes.
 * @param at The instant.
 * @returns That day's times, as {@link computeDayOn} gives them.
 * @throws RangeError for a method or a high-latitude rule that does not exist.
 * @remarks For "today's times" on a screen. For the prayer in progress and the next one, use
 *   {@link currentAndNext}: after Isha, the next prayer is on another day than the one this returns.
 * @example
 * ```ts
 * const makkah = { latitude: 21.4225, longitude: 39.8262, timeZone: 'Asia/Riyadh' };
 * // 00:30 on 6 December in Makkah, still the 5th in UTC:
 * computeDay(makkah, settings, new Date('2026-12-05T21:30:00Z')).ymd; // → { year: 2026, month: 12, day: 6 }
 * ```
 */
export function computeDay(place: Place, settings: CalcSettings, at: Date): DayTimes {
  return computeDayOn(place, settings, placeToday(place, at));
}

/**
 * The same clock time `days` later (or earlier) on the phone's calendar.
 *
 * @param date The date to start from.
 * @param days Days to add: negative to go back.
 * @returns A new Date: the one passed in is not changed.
 * @remarks For Dates that stand for a day on the phone's calendar (what {@link ymdDate} makes). For a calendar
 *   day itself, use {@link shiftYmd}: it has no clock and no time zone to get wrong.
 * @example
 * ```ts
 * addDays(new Date(2026, 11, 31, 12), 1); // → 1 January 2027, 12:00 on the phone's clock
 * addDays(new Date(2026, 2, 1, 12), -1); // → 28 February 2026, 12:00
 * ```
 */
export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/**
 * The prayer currently in progress and the next one. Taken from yesterday's, today's and tomorrow's times in the
 * order they happen: far north in summer Maghrib and Isha fall after midnight, on the next calendar day.
 *
 * @param place Where, with its `timeZone` when it has one.
 * @param settings The method, the school, the high-latitude rule and the user's minutes.
 * @param now The instant. Default: now.
 * @returns `today` (the day's times), `current` (the last time that has passed, sunrise included) with the
 *   instant it started (`currentStart`), and `next` (the first one still to come). Times the sun does not give
 *   are skipped.
 * @throws RangeError for a method or a high-latitude rule that does not exist.
 * @remarks The call behind a "next prayer" card. `current` and `next` count sunrise as a time: after sunrise and
 *   before Dhuhr, `current` is `'sunrise'`. For the next of the five prayers only, use `nextPrayer`. Do not
 *   look for the next prayer in `today.times` yourself: after Isha there is none left there.
 * @example
 * ```ts
 * const live = currentAndNext(algiers, settings, new Date('2026-12-05T13:00:00+01:00'));
 * live.current; // → 'dhuhr'
 * live.currentStart; // → 12:40 in Algiers
 * live.next.key; // → 'asr'
 * live.next.time; // → 15:13 in Algiers
 * ```
 */
export function currentAndNext(place: Place, settings: CalcSettings, now = new Date()) {
  const today = computeDay(place, settings, now);
  const days = [-1, 0, 1].map((shift) => (shift ? computeDayOn(place, settings, shiftYmd(today.ymd, shift)) : today));
  const all = days
    .flatMap((day) => PRAYERS.map((key) => ({ key, time: day.times[key] })))
    .filter((entry) => valid(entry.time))
    .sort((a, b) => a.time.getTime() - b.time.getTime());
  // Dhuhr exists every day, so yesterday's is always behind and tomorrow's always ahead.
  const before = all.filter((entry) => entry.time <= now);
  const current = before[before.length - 1] ?? { key: 'isha' as PrayerKey, time: days[0].times.isha };
  const next = all.find((entry) => entry.time > now) ?? { key: 'dhuhr' as PrayerKey, time: days[2].times.dhuhr };
  return { today, current: current.key, currentStart: current.time, next };
}

/**
 * When one of a day's six times starts and when it ends.
 *
 * @param prayer The time.
 * @param day The day's times, from {@link computeDayOn}.
 * @returns `start` (the time itself) and `end`: the next time of the day, and for Isha the middle of the night.
 *   Either is an Invalid Date when the sun does not give it that day.
 * @remarks The end is where the next time begins: sunrise for Fajr, Asr for Dhuhr, Maghrib for Asr, Isha for
 *   Maghrib. Isha's end here is the middle of the night, the end of its preferred time; it can still be prayed
 *   until Fajr, so do not show it as "missed" after `end`. "Sunrise" has a window too (until Dhuhr) because it is
 *   one of the six times, but it is not a prayer.
 * @example
 * ```ts
 * const day = computeDayOn(algiers, settings, { year: 2026, month: 12, day: 5 });
 * prayerWindow('dhuhr', day); // → { start: <12:40>, end: <15:13> }: until Asr
 * prayerWindow('isha', day); // → { start: <18:58>, end: <23:54> }: until the middle of the night
 * ```
 */
export function prayerWindow(prayer: PrayerKey, day: DayTimes): { start: Date; end: Date } {
  const end = prayer === 'isha' ? day.midnight : day.times[PRAYERS[PRAYERS.indexOf(prayer) + 1]];
  return { start: day.times[prayer], end };
}

/**
 * What the prayer drawer shows for one prayer, `offset` days from today. Between midnight and Fajr, Isha (on
 * today's drawer) is last night's: its adhan and its end come from yesterday's times, and it is "in progress"
 * only until its end (the middle of the night), though it can still be marked until Fajr.
 *
 * @param prayer The prayer of the drawer.
 * @param offset Days from today (0 for today's drawer). Only today's Isha is ever taken from last night.
 * @param today The times of the day shown.
 * @param yesterday The times of the day before, worked out only when they are needed.
 * @param now The instant.
 * @returns `day` and `time` (the day the prayer belongs to and its adhan), `end` (the next time, or the middle
 *   of the night for Isha), `known` (false for a time the sun does not give), `started`, `running` (started and
 *   not yet ended) and `lastNight` (the Isha shown is last night's).
 * @remarks For a detail view of one prayer on one day. For a yes or no about any instant, `isInPrayerWindow` is
 *   simpler. Pass `yesterday` as a function: it is only called between midnight and Fajr.
 * @example
 * ```ts
 * const today = computeDayOn(algiers, settings, { year: 2026, month: 12, day: 5 });
 * const yesterday = () => computeDayOn(algiers, settings, { year: 2026, month: 12, day: 4 });
 *
 * const dhuhr = prayerOnSheet('dhuhr', 0, today, yesterday, new Date('2026-12-05T13:00:00+01:00'));
 * dhuhr.running; // → true
 * dhuhr.end; // → 15:13 in Algiers (Asr)
 *
 * // At 01:00 the Isha on screen is last night's, and its time ended at the middle of the night:
 * const isha = prayerOnSheet('isha', 0, today, yesterday, new Date('2026-12-05T01:00:00+01:00'));
 * isha.lastNight; // → true
 * isha.running; // → false
 * ```
 */
export function prayerOnSheet(
  prayer: PrayerKey,
  offset: number,
  today: DayTimes,
  yesterday: () => DayTimes,
  now: Date,
): { day: DayTimes; time: Date; end: Date; known: boolean; started: boolean; running: boolean; lastNight: boolean } {
  const lastNight = prayer === 'isha' && offset === 0 && valid(today.times.fajr) && now < today.times.fajr;
  const day = lastNight ? yesterday() : today;
  const time = day.times[prayer];
  const known = valid(time);
  const { end } = prayerWindow(prayer, day);
  const started = known && now >= time;
  const running = started && (!valid(end) || now < end);
  return { day, time, end, known, started, running, lastNight };
}

/**
 * Between the adhan and the iqama of the current prayer: the time the mosque starts the prayer.
 *
 * @param live What {@link currentAndNext} returned.
 * @param minutes Minutes from the adhan to the iqama, for each prayer that has one.
 * @param now The instant. Default: now.
 * @returns The prayer, its adhan and its iqama; null outside that window, for sunrise, or when the user set no
 *   iqama for that prayer.
 * @remarks Use it to switch a "next prayer" card to "prayer now, iqama at …" for a few minutes. The minutes are
 *   the mosque's, set by the user: the package has no default for them.
 * @example
 * ```ts
 * const now = new Date('2026-12-05T13:00:00+01:00');
 * const live = currentAndNext(algiers, settings, now);
 * iqamaWindow(live, { dhuhr: 25 }, now); // → { key: 'dhuhr', adhan: <12:40>, iqama: <13:05> }
 * iqamaWindow(live, { dhuhr: 15 }, now); // → null: the iqama was at 12:55
 * iqamaWindow(live, {}, now); // → null: no iqama set
 * ```
 */
export function iqamaWindow(
  live: ReturnType<typeof currentAndNext>,
  minutes: Partial<Record<PrayerKey, number>>,
  now = new Date(),
): { key: PrayerKey; adhan: Date; iqama: Date } | null {
  const gap = minutes[live.current] ?? 0;
  if (live.current === 'sunrise' || gap <= 0) return null;
  const iqama = new Date(live.currentStart.getTime() + gap * 60_000);
  return now < iqama ? { key: live.current, adhan: live.currentStart, iqama } : null;
}

/**
 * The Kaaba. Two readings a few metres apart, both kept so that neither figure changes: the bearing uses the
 * point adhan-js uses, the distance the one this package had from the start.
 */
const KAABA_FOR_BEARING = { latitude: 21.4225241, longitude: 39.8261818 };
const KAABA = { latitude: 21.422487, longitude: 39.826206 };

/**
 * The direction of the Kaaba from a place, along the great circle. A compass shows magnetic north: see
 * {@link magneticDeclination} to turn its reading into a true heading.
 *
 * @param place Where: only `latitude` and `longitude` are read.
 * @returns Degrees clockwise from true north, from 0 (included) to 360.
 * @remarks The bearing is from true north. A phone's raw compass reading is from magnetic north: turn it with
 *   `trueHeading` first, or the needle is off by the declination (2° in Algiers, more than 10° in Moscow). It is
 *   the shortest way over the globe, which on a flat map does not look like a straight line: from North America
 *   the Qibla is to the north-east.
 * @example
 * ```ts
 * qiblaBearing({ latitude: 36.7538, longitude: 3.0588 }); // → 105.41… (Algiers: east-south-east)
 * qiblaBearing({ latitude: 40.7128, longitude: -74.006 }); // → 58.48… (New York: north-east)
 * ```
 */
export function qiblaBearing(place: Place): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const latitude = toRad(place.latitude);
  const east = toRad(KAABA_FOR_BEARING.longitude) - toRad(place.longitude);
  const bearing = Math.atan2(
    Math.sin(east),
    Math.cos(latitude) * Math.tan(toRad(KAABA_FOR_BEARING.latitude)) - Math.sin(latitude) * Math.cos(east),
  );
  const degrees = (bearing * 180) / Math.PI;
  return degrees - 360 * Math.floor(degrees / 360);
}

/**
 * The great-circle distance between two points, in km, on a sphere of 6371 km (the Earth's mean radius).
 *
 * @param a One point, in degrees.
 * @param b The other.
 * @returns Kilometres along the surface. Good to about 0.5%: the Earth is not quite a sphere.
 * @remarks For "how far has the user moved" or "which city is nearest". For the distance to the Kaaba there is
 *   {@link distanceToKaaba}.
 * @example
 * ```ts
 * const algiers = { latitude: 36.7538, longitude: 3.0588 };
 * const oran = { latitude: 35.6969, longitude: -0.6331 };
 * distanceKm(algiers, oran); // → 351.37…
 * distanceKm(algiers, algiers); // → 0
 * ```
 */
export function distanceKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Great-circle distance from a place to the Kaaba, in km.
 *
 * @param place Where: only `latitude` and `longitude` are read.
 * @returns Kilometres along the surface of a sphere of 6371 km.
 * @remarks It is a number, not a text: round it and convert it to miles where your users read miles
 *   (1 mile is 1.609344 km).
 * @example
 * ```ts
 * distanceToKaaba({ latitude: 36.7538, longitude: 3.0588 }); // → 3926.25… (Algiers)
 * ```
 */
export function distanceToKaaba(place: Place): number {
  return distanceKm(place, KAABA);
}
