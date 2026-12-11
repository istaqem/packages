import { toHijri } from '@istaqem/hijri';

import { METHOD_RULES, type MethodId, type PrayerKey, PRAYERS } from './methods';
import { type DayRules, type NightRule, prayerTimesOn, toMinute } from './times';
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
 * @returns The IANA zone name, or `undefined`: the phone's own clock is then used.
 */
export function placeZone(place: Place | null | undefined): string | undefined {
  return isValidZone(place?.timeZone) ? place.timeZone : undefined;
}

/**
 * The calendar day it is at the place.
 *
 * @param place The place: its `timeZone` decides the day (the phone's clock without one).
 * @param at The instant. Default: now.
 */
export function placeToday(place: Place, at = new Date()): Ymd {
  return zoneDay(at, placeZone(place));
}

/**
 * Whether Dhuhr at that moment is Jumu'ah: Friday at the place.
 *
 * @param at The instant.
 * @param timeZone The place's IANA zone. Without one, or with one the phone does not know: the phone's clock.
 */
export function isJumuah(at: Date, timeZone?: string): boolean {
  return zoneParts(at, timeZone).weekday === 5;
}

/** The method each country's own authority or mosques follow, by ISO 3166 code. */
const METHOD_BY_REGION = new Map<string, MethodId>([
  ['DZ', 'algeria'],
  ['MA', 'morocco'],
  ['TN', 'tunisia'],
  ['FR', 'france'],
  ['BE', 'france'],
  ['SA', 'UmmAlQura'],
  ['EG', 'Egyptian'],
  ['PK', 'Karachi'],
  ['IN', 'Karachi'],
  ['BD', 'Karachi'],
  ['AF', 'Karachi'],
  ['TR', 'Turkey'],
  ['AE', 'Dubai'],
  ['KW', 'Kuwait'],
  ['QA', 'Qatar'],
  ['SG', 'Singapore'],
  ['MY', 'Singapore'],
  ['ID', 'Singapore'],
  ['US', 'NorthAmerica'],
  ['CA', 'NorthAmerica'],
  ['GB', 'MoonsightingCommittee'],
]);
/** Where the Hanafi Asr is the usual one. Turkey is not in the list: the Diyanet timetable uses the standard Asr. */
const HANAFI_REGIONS = ['PK', 'IN', 'BD', 'AF'];

/**
 * A sensible default method and school for a region: the device's, or the place's country.
 *
 * @param region ISO 3166 two-letter code in capitals ("DZ"). Unknown or missing: the Muslim World League, Shafi'i.
 */
export function defaultMethodFor(region?: string | null): { method: MethodId; madhab: MadhabId } {
  const code = region ?? '';
  return {
    method: METHOD_BY_REGION.get(code) ?? 'MuslimWorldLeague',
    madhab: HANAFI_REGIONS.includes(code) ? 'hanafi' : 'shafi',
  };
}

/** Above this latitude, north or south, summer twilight can last the whole night. */
const HIGH_LATITUDE = 48;

/**
 * Whether the day falls in Ramadan on the Umm al-Qura calendar, without any local sighting adjustment: the
 * calculation settings don't carry one.
 */
function inRamadan(ymd: Ymd): boolean {
  return toHijri(ymd.year, ymd.month, ymd.day)?.hm === 9;
}

/** The rules in force on one day at one latitude: the method's, with the user's settings applied. */
function rulesFor(settings: CalcSettings, latitude: number, ymd: Ymd): DayRules {
  const method = METHOD_RULES[settings.method];
  if (!method) throw new RangeError(`Unknown calculation method: ${String(settings.method)}`);
  // Umm al-Qura puts Isha 120 minutes after Maghrib in Ramadan (90 the rest of the year).
  const ramadanIsha = settings.method === 'UmmAlQura' && inRamadan(ymd);
  // "auto": far from the equator, north or south, Fajr and Isha are held to a share of the night that grows with
  // the method's angle (angle / 60, the "angle-based" rule most timetables use). It leaves a reached angle almost
  // untouched (Paris at 12° in June: 8 minutes), takes over smoothly when the angle is not reached, and never
  // jumps from one day to the next. A seventh of the night, used before, cut in as early as March (London Fajr
  // 20 minutes late, Paris 37 in June).
  const far = Math.abs(latitude) > HIGH_LATITUDE;
  const fallback: NightRule = far ? 'twilightangle' : 'middleofthenight';
  /** The user's own minutes (whole, within the limit) on top of the authority's. */
  const minutesFor = (key: PrayerKey) => {
    const own = settings.prayerOffsets?.[key];
    const offset = own ? Math.max(-OFFSET_LIMIT, Math.min(OFFSET_LIMIT, Math.round(own))) : 0;
    return offset + (method.adjust?.[key] ?? 0);
  };
  return {
    fajrAngle: method.fajrAngle,
    ishaAngle: method.ishaAngle,
    ishaInterval: ramadanIsha ? 120 : (method.ishaInterval ?? 0),
    asrShadow: settings.madhab === 'hanafi' ? 2 : 1,
    nightRule: settings.highLatitude === 'auto' ? fallback : settings.highLatitude,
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

const valid = (d: Date) => !isNaN(d.getTime());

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
  const night = (nextFajr.getTime() - times.maghrib.getTime()) / 1000;
  const midnight = toMinute(times.maghrib.getTime() + (night / 2) * 1000);
  const lastThird = toMinute(times.maghrib.getTime() + night * (2 / 3) * 1000);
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
 */
export function computeDay(place: Place, settings: CalcSettings, at: Date): DayTimes {
  return computeDayOn(place, settings, placeToday(place, at));
}

/**
 * The same clock time `days` later (or earlier) on the phone's calendar.
 *
 * @returns A new Date: the one passed in is not changed.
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
  const end = prayer === 'isha' ? day.midnight : day.times[PRAYERS[PRAYERS.indexOf(prayer) + 1]];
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
 * @returns Degrees clockwise from true north, from 0 (included) to 360.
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

/** The great-circle distance between two points, in km, on a sphere of 6371 km (the Earth's mean radius). */
export function distanceKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Great-circle distance from a place to the Kaaba, in km. */
export function distanceToKaaba(place: Place): number {
  return distanceKm(place, KAABA);
}
