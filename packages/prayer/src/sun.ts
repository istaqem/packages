/**
 * The sun itself, apart from any prayer convention: when it rises, culminates and sets at a place, how long the
 * day is, where it stands in the sky at an instant, and which part of the day or night an instant falls in.
 * Built on the same solar calculation as the prayer times (solar.ts).
 */
import type { Place } from './prayer';
import { julianDay, solarDay, sunPosition, utcInstant } from './solar';
import type { Ymd } from './timezone';

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const deg = (radians: number) => (radians * 180) / Math.PI;
const wrap = (degrees: number) => degrees - 360 * Math.floor(degrees / 360);

/** The sun over one calendar day at a place: what {@link sunTimesOn} returns. */
export interface SunTimes {
  /** The sun's upper edge comes over the horizon. An Invalid Date on a day without a sunrise. */
  sunrise: Date;
  /** Solar noon: the sun crosses the meridian, at its highest. It exists every day. */
  noon: Date;
  /** The sun's upper edge goes under the horizon. An Invalid Date on a day without a sunset. */
  sunset: Date;
  /** Milliseconds from sunrise to sunset. NaN on a day without one of them. */
  dayLength: number;
  /**
   * Why there is no sunrise or sunset: the sun stays up all day (`'day'`, the midnight sun) or stays down
   * (`'night'`, the polar night). `null` on an ordinary day.
   */
  polar: 'day' | 'night' | null;
}

/**
 * Sunrise, solar noon and sunset on a calendar day at a place, and the length of the day.
 *
 * @param place Where: only `latitude` and `longitude` are read.
 * @param ymd The day, as the place's calendar has it.
 * @returns The three instants, cut to the whole second, the day's length, and whether the day is a polar day or
 *   night.
 * @remarks These are the bare astronomical times: the sun's upper edge on a sea-level horizon, with the usual
 *   allowance for the air's bending of light. The Sunrise, Dhuhr and Maghrib of `computeDayOn` are these, plus
 *   the minutes the method and the user add, rounded to the minute: show those as prayer times and these as
 *   facts about the sun. Do not use `noon` as Dhuhr or `sunset` as the iftar.
 * @example
 * ```ts
 * const algiers = { latitude: 36.7538, longitude: 3.0588, timeZone: 'Africa/Algiers' };
 * const sun = sunTimesOn(algiers, { year: 2026, month: 12, day: 5 });
 * sun.sunrise.toISOString(); // → '2026-12-05T06:45:10.000Z' (07:45 in Algiers)
 * sun.noon.toISOString(); // → '2026-12-05T11:38:21.000Z'
 * sun.sunset.toISOString(); // → '2026-12-05T16:31:21.000Z'
 * sun.dayLength / 60_000; // → 586.18… (9 h 46 min)
 * sun.polar; // → null
 *
 * sunTimesOn({ latitude: 69.6492, longitude: 18.9553 }, { year: 2026, month: 12, day: 21 }).polar; // → 'night'
 * ```
 */
export function sunTimesOn(place: Place, ymd: Ymd): SunTimes {
  const sun = solarDay(ymd, place.latitude, place.longitude);
  const sunrise = utcInstant(ymd, sun.sunrise);
  const sunset = utcInstant(ymd, sun.sunset);
  const dayLength = sunset.getTime() - sunrise.getTime();
  // No sunrise or no sunset: the sun is up all day where its declination and the latitude have the same sign.
  const declination = sunPosition(julianDay(ymd) + 0.5).declination;
  const polar = !isNaN(dayLength) ? null : place.latitude * declination > 0 ? 'day' : 'night';
  return { sunrise, noon: utcInstant(ymd, sun.transit), sunset, dayLength, polar };
}

/** Where the sun stands in the sky: what {@link sunPositionAt} returns. */
export interface SunInSky {
  /** Degrees above the horizon (below it when negative), for the sun's centre, without the air's bending of light. */
  altitude: number;
  /** The compass direction of the sun: degrees clockwise from true north, 0 (included) to 360. */
  azimuth: number;
}

/**
 * Where the sun stands in the sky at an instant, seen from a place.
 *
 * @param place Where: only `latitude` and `longitude` are read.
 * @param at The instant.
 * @returns The sun's altitude and azimuth, in degrees. NaN in both for an Invalid Date.
 * @remarks For a sky drawing, a sun path, or to say when the sun stands in the direction of the Qibla (its
 *   azimuth equals `qiblaBearing(place)`: a shadow then points along the Qibla line). The altitude is geometric:
 *   at sunrise and sunset it reads about −0.83°, not 0, because those are defined by the sun's upper edge seen
 *   through the atmosphere. The azimuth is from true north, like the Qibla's bearing. Good to a few hundredths of
 *   a degree, which is far finer than a phone's compass.
 * @example
 * ```ts
 * const algiers = { latitude: 36.7538, longitude: 3.0588 };
 * const noon = sunPositionAt(algiers, new Date('2026-12-05T11:38:21Z')); // solar noon that day
 * noon.altitude; // → 30.8…: low in the winter sky
 * noon.azimuth; // → 179.99…: due south
 *
 * sunPositionAt(algiers, new Date('2026-12-05T06:45:10Z')).altitude; // → -0.83…: sunrise
 * ```
 */
export function sunPositionAt(place: Place, at: Date): SunInSky {
  // The Julian Day of the instant: days since 1 January 4713 BC, 12h, as astronomers count them.
  const sun = sunPosition(at.getTime() / 86_400_000 + 2440587.5);
  const latitude = rad(place.latitude);
  const declination = rad(sun.declination);
  // How far west of the meridian the sun is (Meeus, chapter 13).
  const hourAngle = rad(wrap(sun.siderealTime + place.longitude - sun.rightAscension));
  const altitude = Math.asin(Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle));
  // Meeus counts the azimuth from the south: half a turn more gives it from the north.
  const fromSouth = Math.atan2(Math.sin(hourAngle), Math.cos(hourAngle) * Math.sin(latitude) - Math.tan(declination) * Math.cos(latitude));
  return { altitude: deg(altitude), azimuth: wrap(deg(fromSouth) + 180) };
}

/**
 * The part of the day an instant falls in, for a sky drawing or a greeting: from the dark before Fajr round to
 * the dark after Isha.
 */
export type DayPart = 'dawn' | 'morning' | 'day' | 'golden' | 'dusk' | 'night';

const MINUTE = 60_000;

/**
 * The part of the day an instant falls in, from that day's prayer times.
 *
 * @param now The instant.
 * @param times The day's Fajr, sunrise, Maghrib and Isha (`computeDayOn(…).times` fits).
 * @returns `'night'` before Fajr and from Isha on; `'dawn'` from Fajr until 20 minutes after sunrise;
 *   `'morning'` for the two hours after sunrise; `'day'` until an hour before Maghrib; `'golden'` for that last
 *   hour; `'dusk'` from Maghrib to Isha.
 * @remarks A matter of presentation, not of worship: the limits (20, 120 and 60 minutes) are the Istaqem app's
 *   choices for its sky, not rulings. Give it the times of the day `now` falls on at the place. With a time the
 *   sun does not give (an Invalid Date), the parts that depend on it are skipped.
 * @example
 * ```ts
 * const { times } = computeDayOn(algiers, settings, { year: 2026, month: 12, day: 5 });
 * // Fajr 06:13, sunrise 07:45, Maghrib 17:34, Isha 18:58
 * dayPart(new Date('2026-12-05T05:00:00+01:00'), times); // → 'night'
 * dayPart(new Date('2026-12-05T07:00:00+01:00'), times); // → 'dawn'
 * dayPart(new Date('2026-12-05T09:00:00+01:00'), times); // → 'morning'
 * dayPart(new Date('2026-12-05T13:00:00+01:00'), times); // → 'day'
 * dayPart(new Date('2026-12-05T17:00:00+01:00'), times); // → 'golden'
 * dayPart(new Date('2026-12-05T18:00:00+01:00'), times); // → 'dusk'
 * ```
 */
export function dayPart(now: Date, times: { fajr: Date; sunrise: Date; maghrib: Date; isha: Date }): DayPart {
  const n = now.getTime();
  if (n < times.fajr.getTime()) return 'night';
  if (n < times.sunrise.getTime() + 20 * MINUTE) return 'dawn';
  if (n < times.sunrise.getTime() + 120 * MINUTE) return 'morning';
  if (n < times.maghrib.getTime() - 60 * MINUTE) return 'day';
  if (n < times.maghrib.getTime()) return 'golden';
  if (n < times.isha.getTime()) return 'dusk';
  return 'night';
}

/**
 * How far the sun is across the day, or the night across its dark hours: the position of the sun or the moon on
 * an arc from one horizon to the other.
 *
 * @param now The instant.
 * @param sun The sunrise and sunset of the day `now` falls on, the sunset of the day before and the sunrise of
 *   the day after.
 * @returns `body`: `'sun'` from sunrise (included) to sunset, `'moon'` the rest of the time. `progress`: 0 at
 *   the start of that day or night, 1 at its end. 0 when the span cannot be measured (a time the sun does not
 *   give).
 * @remarks For drawing, like {@link dayPart}. "Moon" here only means night: whether the moon is really up is
 *   another calculation. Before sunrise the night is the one that began at `prevSunset`; after sunset, the one
 *   that ends at `nextSunrise`.
 * @example
 * ```ts
 * const sun = {
 *   prevSunset: new Date('2026-12-04T16:31:00Z'),
 *   sunrise: new Date('2026-12-05T06:45:00Z'),
 *   sunset: new Date('2026-12-05T16:31:00Z'),
 *   nextSunrise: new Date('2026-12-06T06:46:00Z'),
 * };
 * skyProgress(new Date('2026-12-05T11:38:00Z'), sun); // → { body: 'sun', progress: 0.5 }
 * skyProgress(new Date('2026-12-05T16:31:00Z'), sun); // → { body: 'moon', progress: 0 }
 * skyProgress(new Date('2026-12-05T06:44:00Z'), sun).body; // → 'moon': the last minute of the night before
 * ```
 */
export function skyProgress(
  now: Date,
  sun: { sunrise: Date; sunset: Date; prevSunset: Date; nextSunrise: Date },
): { body: 'sun' | 'moon'; progress: number } {
  const { sunrise, sunset, prevSunset, nextSunrise } = sun;
  const daytime = now >= sunrise && now < sunset;
  const [from, to] = daytime ? [sunrise, sunset] : now >= sunset ? [sunset, nextSunrise] : [prevSunset, sunrise];
  const span = to.getTime() - from.getTime();
  const progress = span > 0 ? Math.min(1, Math.max(0, (now.getTime() - from.getTime()) / span)) : 0;
  return { body: daytime ? 'sun' : 'moon', progress };
}
