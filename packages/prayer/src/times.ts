/**
 * The six times of one day at one place, from the sun (solar.ts) and the rules in force that day: the method's
 * angles, the school's Asr, what holds Fajr and Isha back when twilight lasts the whole night, and the minutes
 * added on top. The steps and their order follow adhan-js 4.4.6, so the instants are the same to the millisecond.
 */
import type { PrayerKey } from './methods';
import { type SolarDay, solarDay, utcInstant } from './solar';
import { shiftYmd, type Ymd } from './timezone';

/**
 * How far into the night Fajr and Isha may go where the sun does not sink deep enough for the method's angle:
 * Fajr no earlier than that share of the night before sunrise, Isha no later than that share after sunset.
 * Half the night, a seventh of it, or a share that grows with the angle (angle / 60, the "angle-based" rule).
 */
export type NightRule = 'middleofthenight' | 'seventhofthenight' | 'twilightangle';

/** Everything that decides one day's times, once the user's settings are resolved for that day and place. */
export interface DayRules {
  /** Degrees the sun is below the horizon when Fajr starts. */
  fajrAngle: number;
  /** Degrees the sun is below the horizon when Isha starts. */
  ishaAngle: number;
  /** Minutes from sunset to Isha. Above 0 it replaces `ishaAngle`. */
  ishaInterval: number;
  /** Asr when a shadow is this many times its object, plus the noon shadow: 1 (Shafi'i, Maliki, Hanbali) or 2 (Hanafi). */
  asrShadow: 1 | 2;
  /** The limit on Fajr and Isha. Not read when `seasonal` is set. */
  nightRule: NightRule;
  /** The Moonsighting Committee's seasonal limits in place of `nightRule` (see `MethodRules.seasonal`). */
  seasonal: boolean;
  /** Up to the next whole minute, in place of the nearest. */
  roundUp: boolean;
  /** Minutes added to each time before rounding: the method's and the user's together. */
  minutes: Record<PrayerKey, number>;
}

const valid = (date: Date) => !isNaN(date.getTime());
const addSeconds = (date: Date, seconds: number) => new Date(date.getTime() + seconds * 1000);

/**
 * An instant brought to a whole minute. Only the seconds move: a fraction of a second stays.
 *
 * @param ms The instant, in milliseconds since 1970.
 * @param up Always the next minute, in place of the nearest. A time already on the minute then moves a full
 *   minute (as adhan-js does).
 * @returns The rounded instant, or an Invalid Date for NaN.
 */
export function toMinute(ms: number, up = false): Date {
  const seconds = new Date(ms).getUTCSeconds();
  const shift = up || seconds >= 30 ? 60 - seconds : -seconds;
  return new Date(ms + shift * 1000);
}

/** The share of the night a rule allows between sunrise and Fajr, or sunset and Isha, for a method's angle. */
function nightShare(rule: NightRule, angle: number): number {
  switch (rule) {
    case 'middleofthenight':
      return 1 / 2;
    case 'seventhofthenight':
      return 1 / 7;
    case 'twilightangle':
      return angle / 60;
    default:
      throw new RangeError(`Unknown high-latitude rule: ${String(rule)}`);
  }
}

/** Days before each month in a common year. */
const MONTH_STARTS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

/** Days since the winter solstice of the place's hemisphere (21 December in the north, 21 June in the south). */
function daysSinceWinterSolstice({ year, month, day }: Ymd, latitude: number): number {
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInYear = leap ? 366 : 365;
  const dayOfYear = MONTH_STARTS[month - 1] + day + (leap && month > 2 ? 1 : 0);
  if (latitude >= 0) {
    const days = dayOfYear + 10;
    return days >= daysInYear ? days - daysInYear : days;
  }
  const days = dayOfYear - (leap ? 173 : 172);
  return days < 0 ? days + daysInYear : days;
}

/**
 * The minutes one of the Moonsighting Committee's twilights gains at 55° of latitude, at four points of the year:
 * the winter solstice, 91 and 137 days after it, and the summer solstice.
 */
type SeasonCurve = readonly [winter: number, spring: number, lateSpring: number, summer: number];
/** Dawn before sunrise. Figures published by moonsighting.com (Syed Khalid Shaukat), as carried by adhan-js. */
const MORNING_TWILIGHT: SeasonCurve = [28.65, 19.44, 32.74, 48.1];
/** The "general" evening twilight (between the red and the white glow), the one adhan-js uses by default. */
const EVENING_TWILIGHT: SeasonCurve = [25.6, 2.05, -9.21, 6.14];

/**
 * The Moonsighting Committee's twilight on one day, in minutes from sunrise or sunset: 75 minutes at the equator,
 * more or less with the latitude, on straight lines from one point of the curve to the next and back the same way
 * in the second half of the year.
 */
function seasonalTwilight(curve: SeasonCurve, latitude: number, ymd: Ymd): number {
  const at = (gain: number) => 75 + (gain / 55) * Math.abs(latitude);
  const a = at(curve[0]);
  const b = at(curve[1]);
  const c = at(curve[2]);
  const d = at(curve[3]);
  const days = daysSinceWinterSolstice(ymd, latitude);
  if (days < 91) return a + ((b - a) / 91) * days;
  if (days < 137) return b + ((c - b) / 46) * (days - 91);
  if (days < 183) return c + ((d - c) / 46) * (days - 137);
  if (days < 229) return d + ((c - d) / 46) * (days - 183);
  if (days < 275) return c + ((b - c) / 46) * (days - 229);
  return b + ((a - b) / 91) * (days - 275);
}

/** Half a degree at a time towards the equator, and no further than this latitude. */
const NEAREST_STEP = 0.5;
const NEAREST_LIMIT = 65;

/**
 * Inside the polar circles: the sun on `ymd` and on the day after at the nearest latitude, on the same
 * longitude, where it rises and sets on both days. Null when there is none down to 65°.
 */
function nearestSun(ymd: Ymd, tomorrow: Ymd, latitude: number, longitude: number): [SolarDay, SolarDay] | null {
  const risesAndSets = (sun: SolarDay) => !isNaN(sun.sunrise) && !isNaN(sun.sunset);
  const step = Math.sign(latitude) * NEAREST_STEP;
  for (let near = latitude - step; ; near -= step) {
    const sun = solarDay(ymd, near, longitude);
    const nextSun = solarDay(tomorrow, near, longitude);
    if (risesAndSets(sun) && risesAndSets(nextSun)) return [sun, nextSun];
    // Written so that a latitude that is not a number stops here too.
    if (!(Math.abs(near) >= NEAREST_LIMIT)) return null;
  }
}

/**
 * The six times of one calendar day at one place, as instants.
 *
 * @param ymd The calendar day, as the place has it.
 * @param latitude Degrees north of the equator (south negative).
 * @param longitude Degrees east of Greenwich (west negative).
 * @param rules The rules in force that day.
 * @param nearestLatitude A day on which the sun does not rise or does not set (or does not rise the day after) is
 *   worked out at the nearest latitude where it does, towards the equator on the same longitude: every time then
 *   comes from that latitude.
 * @returns The six instants. A time the sun does not give that day is an Invalid Date.
 * @throws RangeError for a `nightRule` that does not exist.
 */
export function prayerTimesOn(
  ymd: Ymd,
  latitude: number,
  longitude: number,
  rules: DayRules,
  nearestLatitude = false,
): Record<PrayerKey, Date> {
  const tomorrow = shiftYmd(ymd, 1);
  const at = (hours: number) => utcInstant(ymd, hours);

  let sun = solarDay(ymd, latitude, longitude);
  let nextSun = solarDay(tomorrow, latitude, longitude);
  let sunrise = at(sun.sunrise);
  let sunset = at(sun.sunset);
  if (nearestLatitude && (!valid(sunrise) || !valid(sunset) || isNaN(nextSun.sunrise))) {
    const near = nearestSun(ymd, tomorrow, latitude, longitude);
    if (near) {
      [sun, nextSun] = near;
      sunrise = at(sun.sunrise);
      sunset = at(sun.sunset);
    }
  }

  /** The night, in seconds: from sunset to the next sunrise. */
  const night = (utcInstant(tomorrow, nextSun.sunrise).getTime() - sunset.getTime()) / 1000;
  // Only the north: adhan-js has no such rule for the far south.
  const seventhOfNight = rules.seasonal && latitude >= 55;

  // Fajr at the method's angle, but no earlier than the limit; the limit alone when the sun never gets that low.
  // (With no sunrise there is no limit to compare with, and a Fajr the angle gives is kept as it is.)
  let fajr = seventhOfNight ? addSeconds(sunrise, -(night / 7)) : at(sun.atAltitude(-rules.fajrAngle, false));
  const earliestFajr = rules.seasonal
    ? addSeconds(sunrise, Math.round(seasonalTwilight(MORNING_TWILIGHT, latitude, ymd) * -60))
    : addSeconds(sunrise, -(nightShare(rules.nightRule, rules.fajrAngle) * night));
  if (!valid(fajr) || earliestFajr.getTime() > fajr.getTime()) fajr = earliestFajr;

  // Isha the same way after sunset, unless the method counts minutes from sunset.
  let isha: Date;
  if (rules.ishaInterval > 0) {
    isha = addSeconds(sunset, rules.ishaInterval * 60);
  } else {
    isha = seventhOfNight ? addSeconds(sunset, night / 7) : at(sun.atAltitude(-rules.ishaAngle, true));
    const latestIsha = rules.seasonal
      ? addSeconds(sunset, Math.round(seasonalTwilight(EVENING_TWILIGHT, latitude, ymd) * 60))
      : addSeconds(sunset, nightShare(rules.nightRule, rules.ishaAngle) * night);
    if (!valid(isha) || latestIsha.getTime() < isha.getTime()) isha = latestIsha;
  }

  /** The method's and the user's minutes, then the rounding. */
  const finish = (key: PrayerKey, time: Date) => toMinute(time.getTime() + rules.minutes[key] * 60_000, rules.roundUp);
  return {
    fajr: finish('fajr', fajr),
    sunrise: finish('sunrise', sunrise),
    dhuhr: finish('dhuhr', at(sun.transit)),
    asr: finish('asr', at(sun.asr(rules.asrShadow))),
    maghrib: finish('maghrib', sunset),
    isha: finish('isha', isha),
  };
}
