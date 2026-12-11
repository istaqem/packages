/**
 * Where the sun is, and when it crosses a given height in the sky on one day at one place: the astronomy under
 * the prayer times. The formulas are from Jean Meeus, "Astronomical Algorithms" (2nd edition; chapters given
 * beside each step), in the low-accuracy form that is good to a few seconds of time, as adhan-js uses them.
 *
 * The order of the floating-point operations is deliberate. Times are cut to whole seconds further on, so a
 * result that differs in its last bit can land on the other side of a second, and the package promises the same
 * instants as adhan-js 4.4.6 (see __tests__/parity-test.ts). Reorder an expression only with that test green.
 */
import type { Ymd } from './timezone';

// Taken out of Math once: one day's times call these several hundred times, and where looking up a global is slow
// (Jest's sandbox) reading `Math` on every call made the whole calculation about five times slower.
const { abs, acos, asin, atan, atan2, cos, floor, PI, round, sin, tan, trunc } = Math;

const rad = (degrees: number) => (degrees * PI) / 180;
const deg = (radians: number) => (radians * 180) / PI;
/** An angle brought back between 0 (included) and 360. */
const wrap = (degrees: number) => degrees - 360 * floor(degrees / 360);
/** The part of a day count after the whole days, between 0 (included) and 1. */
const fraction = (days: number) => days - floor(days);

/** The Julian Day of J2000.0 (1 January 2000, 12h), the date Meeus's series are counted from. */
const J2000 = 2451545;
/** Degrees the Earth turns in one day against the stars. */
const SIDEREAL_DAY = 360.985647;
/**
 * The height of the sun's centre at sunrise and sunset, in degrees: its upper edge on the horizon (16′ of radius)
 * seen through the air's bending of light (34′).
 */
const HORIZON = -50 / 60;

/**
 * The Julian Day at 0h UTC of a Gregorian calendar day (Meeus, chapter 7): the count of days astronomers use,
 * which turns at noon, so it ends in .5.
 */
export function julianDay({ year, month, day }: Ymd): number {
  // January and February count as months 13 and 14 of the year before.
  const y = month > 2 ? year : year - 1;
  const m = month > 2 ? month : month + 12;
  const century = trunc(y / 100);
  const leapDays = 2 - century + trunc(century / 4);
  return trunc(365.25 * (y + 4716)) + trunc(30.6001 * (m + 1)) + day + leapDays - 1524.5;
}

/** The sun as seen from the Earth's centre at one instant, in degrees. */
export interface SunPosition {
  /** How far north (positive) or south of the celestial equator. */
  declination: number;
  /** Along the celestial equator from the March equinox, 0 to 360. */
  rightAscension: number;
  /** Apparent sidereal time at Greenwich: how far the sky has turned. */
  siderealTime: number;
}

/**
 * The sun's apparent position at a Julian Day (Meeus, chapters 12, 22 and 25).
 *
 * @param julianDate The instant, as a Julian Day with its fraction (`julianDay(ymd)` for 0h UTC; add 0.5 for noon).
 */
export function sunPosition(julianDate: number): SunPosition {
  const days = julianDate - J2000;
  /** Julian centuries since J2000.0. */
  const T = days / 36525;
  const T2 = T ** 2;
  const T3 = T ** 3;

  const meanLongitude = wrap(280.4664567 + 36000.76983 * T + 0.0003032 * T2);
  const moonLongitude = wrap(218.3165 + 481267.8813 * T);
  /** The moon's ascending node, which drives the nutation (the nodding of the Earth's axis). */
  const node = rad(wrap(125.04452 - 1934.136261 * T + 0.0020708 * T2 + T3 / 450000));
  /** The same node from the two-term series chapter 25 uses for its own corrections. */
  const roughNode = rad(125.04 - 1934.136 * T);

  // The sun's true longitude: the mean one plus the equation of the centre (the orbit is an ellipse), then
  // corrected for aberration and nutation to give the apparent one.
  const anomaly = rad(wrap(357.52911 + 35999.05029 * T - 0.0001537 * T2));
  const centre =
    (1.914602 - 0.004817 * T - 0.000014 * T2) * sin(anomaly) + (0.019993 - 0.000101 * T) * sin(2 * anomaly) + 0.000289 * sin(3 * anomaly);
  const longitude = rad(wrap(meanLongitude + centre - 0.00569 - 0.00478 * sin(roughNode)));

  // The tilt of the Earth's axis, and its nutation (in degrees: the series are in arcseconds, hence the 3600).
  const meanObliquity = 23.439291 - 0.013004167 * T - 0.0000001639 * T2 + 0.0000005036 * T3;
  const obliquity = rad(meanObliquity + 0.00256 * cos(roughNode));
  const sunTwice = 2 * rad(meanLongitude);
  const moonTwice = 2 * rad(moonLongitude);
  const nutationInLongitude =
    (-17.2 / 3600) * sin(node) - (1.32 / 3600) * sin(sunTwice) - (0.23 / 3600) * sin(moonTwice) + (0.21 / 3600) * sin(2 * node);
  const nutationInObliquity =
    (9.2 / 3600) * cos(node) + (0.57 / 3600) * cos(sunTwice) + (0.1 / 3600) * cos(moonTwice) - (0.09 / 3600) * cos(2 * node);

  const meanSiderealTime = wrap(280.46061837 + 360.98564736629 * days + 0.000387933 * T2 - T3 / 38710000);

  return {
    declination: deg(asin(sin(obliquity) * sin(longitude))),
    rightAscension: wrap(deg(atan2(cos(obliquity) * sin(longitude), cos(longitude)))),
    // (Times 3600 and back, as adhan-js has it: see the note on the order of the operations above.)
    siderealTime: meanSiderealTime + (nutationInLongitude * 3600 * cos(rad(meanObliquity + nutationInObliquity))) / 3600,
  };
}

/**
 * A value `n` days from the middle one of three taken a day apart (Meeus, chapter 3). With `angles`, the steps
 * between them are read as angles, so a right ascension passing from 359° to 1° is a step of 2°, not −358°.
 */
function interpolate(before: number, at: number, after: number, n: number, angles = false): number {
  const a = angles ? wrap(at - before) : at - before;
  const b = angles ? wrap(after - at) : after - at;
  return at + (n / 2) * (a + b + n * (b - a));
}

/**
 * The sun over one calendar day at one place. Every time is in hours counted from 0h UTC of that day, so far
 * from Greenwich it runs below 0 or above 24 (see `utcInstant`), and is NaN when the sun never gets there.
 */
export interface SolarDay {
  /** Solar noon: the sun crosses the meridian, at its highest. */
  transit: number;
  /** NaN when the sun does not rise that day (polar night) or does not set (polar day). */
  sunrise: number;
  /** NaN when the sun does not set that day (polar day) or does not rise (polar night). */
  sunset: number;
  /**
   * When the sun's centre stands `altitude` degrees above the horizon (below it when negative), before or after
   * solar noon. NaN when it never reaches that height that day.
   */
  atAltitude(altitude: number, afterNoon: boolean): number;
  /**
   * The start of Asr: when a shadow is `shadowLength` times as long as what casts it, plus the shadow it had
   * at noon.
   */
  asr(shadowLength: number): number;
}

/**
 * The sun over one calendar day at one place: Meeus, chapter 15, from the sun's position at 0h UTC on that day,
 * the day before and the day after.
 *
 * @param ymd The calendar day, as the place has it.
 * @param latitude Degrees north of the equator (south negative).
 * @param longitude Degrees east of Greenwich (west negative).
 */
export function solarDay(ymd: Ymd, latitude: number, longitude: number): SolarDay {
  const midnight = julianDay(ymd);
  const sun = sunPosition(midnight);
  const before = sunPosition(midnight - 1);
  const after = sunPosition(midnight + 1);
  const sinLatitude = sin(rad(latitude));
  const cosLatitude = cos(rad(latitude));

  // A first guess at solar noon, as a fraction of the day. Near the date line that fraction can belong to the
  // day before or after: it is kept within half a day of the noon the longitude alone gives.
  let noon = fraction((sun.rightAscension - longitude - sun.siderealTime) / 360);
  const byLongitude = fraction((12 - longitude / 15) / 24);
  if (noon - byLongitude > 0.5) noon -= 1;
  else if (byLongitude - noon > 0.5) noon += 1;

  /** How far west of the meridian the sun is `m` days after 0h UTC (its hour angle), in degrees. */
  const hourAngleAt = (m: number) =>
    wrap(sun.siderealTime + SIDEREAL_DAY * m) +
    longitude -
    wrap(interpolate(before.rightAscension, sun.rightAscension, after.rightAscension, m, true));

  const atAltitude = (altitude: number, afterNoon: boolean) => {
    // How far from noon the sun is at that height, with the declination it has at 0h…
    const sunDeclination = rad(sun.declination);
    const cosHourAngle = (sin(rad(altitude)) - sinLatitude * sin(sunDeclination)) / (cosLatitude * cos(sunDeclination));
    // (beyond ±1 the sun never gets there, and the arc cosine gives NaN)
    const fromNoon = deg(acos(cosHourAngle));
    const m = afterNoon ? noon + fromNoon / 360 : noon - fromNoon / 360;
    // …then one correction with the height it really has at that moment.
    const declination = rad(interpolate(before.declination, sun.declination, after.declination, m));
    const hourAngle = rad(hourAngleAt(m));
    const reached = deg(asin(sinLatitude * sin(declination) + cosLatitude * cos(declination) * cos(hourAngle)));
    const correction = (reached - altitude) / (360 * cos(declination) * cosLatitude * sin(hourAngle));
    return (m + correction) * 24;
  };

  // At noon the hour angle is zero: what is left of it at the first guess, read between −180° and 180°, is how
  // far the guess is off.
  let offNoon = hourAngleAt(noon);
  if (offNoon < -180 || offNoon > 180) offNoon -= 360 * round(offNoon / 360);

  return {
    transit: (noon - offNoon / 360) * 24,
    sunrise: atAltitude(HORIZON, false),
    sunset: atAltitude(HORIZON, true),
    atAltitude,
    asr(shadowLength) {
      const noonShadow = tan(rad(abs(latitude - sun.declination)));
      return atAltitude(deg(atan(1 / (shadowLength + noonShadow))), true);
    },
  };
}

/**
 * The instant `hours` after 0h UTC of a calendar day, cut to the whole second (not rounded).
 *
 * @param ymd The calendar day the hours are counted from.
 * @param hours Hours and their fraction. Below 0 or above 24 they fall on the day before or after.
 * @returns The instant, or an Invalid Date when `hours` is NaN.
 */
export function utcInstant(ymd: Ymd, hours: number): Date {
  const hour = floor(hours);
  const minute = floor((hours - hour) * 60);
  const second = floor((hours - (hour + minute / 60)) * 60 * 60);
  return new Date(Date.UTC(ymd.year, ymd.month - 1, ymd.day, hour, minute, second));
}
