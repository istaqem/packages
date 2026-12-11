import { julianDay, solarDay, sunPosition, utcInstant } from '../src/solar';

const day = (year: number, month: number, d: number) => ({ year, month, day: d });

describe('julianDay', () => {
  // Jean Meeus, "Astronomical Algorithms", chapter 7: the worked example (Sputnik 1, 4 October 1957) and the table
  // that follows it, each taken at 0h of the day.
  test.each([
    [day(2000, 1, 1), 2451544.5],
    [day(1999, 1, 1), 2451179.5],
    [day(1987, 1, 27), 2446822.5],
    [day(1987, 6, 19), 2446965.5],
    [day(1988, 1, 27), 2447187.5],
    [day(1988, 6, 19), 2447331.5],
    [day(1957, 10, 4), 2436115.5],
    [day(1900, 1, 1), 2415020.5],
    [day(1600, 1, 1), 2305447.5],
    [day(1600, 12, 31), 2305812.5],
  ])('%o is JD %d', (ymd, expected) => {
    expect(julianDay(ymd)).toBe(expected);
  });

  test('counts every day once, through February of leap and common years', () => {
    expect(julianDay(day(2028, 3, 1)) - julianDay(day(2028, 2, 28))).toBe(2);
    expect(julianDay(day(2026, 3, 1)) - julianDay(day(2026, 2, 28))).toBe(1);
    expect(julianDay(day(2100, 3, 1)) - julianDay(day(2100, 2, 28))).toBe(1);
    expect(julianDay(day(2027, 1, 1)) - julianDay(day(2026, 1, 1))).toBe(365);
  });
});

describe('sunPosition', () => {
  // Meeus, example 25.a: 13 October 1992 at 0h (JD 2448908.5). Apparent right ascension 13h 13m 31.4s
  // (198.38083°), apparent declination −7° 47′ 06″ (−7.78507°).
  test('Meeus, example 25.a', () => {
    const sun = sunPosition(2448908.5);
    expect(sun.rightAscension).toBeCloseTo(198.38083, 4);
    expect(sun.declination).toBeCloseTo(-7.78507, 4);
  });

  // Meeus, example 12.a: 10 April 1987 at 0h UT (JD 2446895.5). Apparent sidereal time at Greenwich
  // 13h 10m 46.1351s (197.692230°). The short nutation series used here is good to about 0.0001°.
  test('Meeus, example 12.a: apparent sidereal time at Greenwich', () => {
    expect(sunPosition(2446895.5).siderealTime).toBeCloseTo(197.69223, 3);
  });

  test('the sun stands over the tropics at the solstices and over the equator at the equinoxes', () => {
    expect(sunPosition(julianDay(day(2026, 6, 21)) + 0.5).declination).toBeCloseTo(23.44, 1);
    expect(sunPosition(julianDay(day(2026, 12, 21)) + 0.5).declination).toBeCloseTo(-23.44, 1);
    expect(Math.abs(sunPosition(julianDay(day(2026, 3, 20)) + 0.5).declination)).toBeLessThan(0.3);
    expect(Math.abs(sunPosition(julianDay(day(2026, 9, 23)) + 0.5).declination)).toBeLessThan(0.3);
  });

  test('right ascension stays between 0 and 360 all year', () => {
    for (let n = 0; n < 366; n++) {
      const { rightAscension } = sunPosition(julianDay(day(2028, 1, 1)) + n);
      expect(rightAscension).toBeGreaterThanOrEqual(0);
      expect(rightAscension).toBeLessThan(360);
    }
  });
});

describe('solarDay', () => {
  test('Algiers, 5 December 2026: noon, sunrise and sunset in UTC hours', () => {
    const sun = solarDay(day(2026, 12, 5), 36.7538, 3.0588);
    // The timetable of the day (UTC+1): sunrise 07:45, solar noon 12:38, sunset 17:31.
    expect(sun.sunrise).toBeCloseTo(6.753, 2);
    expect(sun.transit).toBeCloseTo(11.639, 2);
    expect(sun.sunset).toBeCloseTo(16.523, 2);
    expect(sun.atAltitude(-50 / 60, false)).toBe(sun.sunrise);
    expect(sun.atAltitude(-50 / 60, true)).toBe(sun.sunset);
  });

  test('solar noon is midway between sunrise and sunset, within a minute', () => {
    for (const [latitude, longitude] of [
      [36.75, 3.06],
      [-33.87, 151.21],
      [0, 0],
      [59.91, 10.75],
      [21.42, 39.83],
    ]) {
      for (const month of [1, 4, 7, 10]) {
        const sun = solarDay(day(2026, month, 15), latitude, longitude);
        expect(Math.abs((sun.sunrise + sun.sunset) / 2 - sun.transit)).toBeLessThan(1 / 60);
      }
    }
  });

  test('on the equator at the equinox the day lasts twelve hours and a few minutes (the horizon is −50′)', () => {
    const sun = solarDay(day(2026, 3, 20), 0, 0);
    const length = sun.sunset - sun.sunrise;
    expect(length).toBeGreaterThan(12);
    expect(length).toBeLessThan(12.2);
    // The equation of time: on 20 March the sun is about seven and a half minutes late.
    expect(sun.transit).toBeCloseTo(12 + 7.5 / 60, 1);
  });

  test('times follow one another: dawn, sunrise, noon, Asr, the later Asr, sunset, dusk', () => {
    const sun = solarDay(day(2026, 12, 5), 36.7538, 3.0588);
    const order = [sun.atAltitude(-18, false), sun.sunrise, sun.transit, sun.asr(1), sun.asr(2), sun.sunset, sun.atAltitude(-17, true)];
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(order).size).toBe(order.length);
  });

  test('at the start of Asr the shadow is the noon shadow plus one length (or two)', () => {
    const latitude = 36.7538;
    const sun = solarDay(day(2026, 12, 5), latitude, 3.0588);
    const { declination } = sunPosition(julianDay(day(2026, 12, 5)));
    const noonShadow = Math.tan(((latitude - declination) * Math.PI) / 180);
    for (const lengths of [1, 2]) {
      const altitude = (Math.atan(1 / (lengths + noonShadow)) * 180) / Math.PI;
      expect(sun.asr(lengths)).toBe(sun.atAltitude(altitude, true));
    }
  });

  test('east of Greenwich the sun is earlier: four minutes of time for each degree', () => {
    const here = solarDay(day(2026, 5, 1), 30, 10);
    const east = solarDay(day(2026, 5, 1), 30, 25);
    expect(here.transit - east.transit).toBeCloseTo(1, 2);
  });

  test('beside the date line, noon stays on the place’s own calendar day', () => {
    const east = solarDay(day(2026, 6, 21), -16.8, 179.99);
    const west = solarDay(day(2026, 6, 21), -16.8, -179.99);
    // 179.99° east: noon of 21 June is at 0h UTC of the 21st, and sunrise late on the 20th UTC (below 0).
    expect(east.transit).toBeCloseTo(0.03, 1);
    expect(east.sunrise).toBeLessThan(0);
    // 179.99° west: the same sun, a calendar day later.
    expect(west.transit).toBeCloseTo(24.03, 1);
    expect(west.sunrise - east.sunrise).toBeCloseTo(24, 1);
  });

  test('polar night: no sunrise or sunset, but twilight and noon are still there', () => {
    const sun = solarDay(day(2026, 12, 21), 69.6492, 18.9553);
    expect(sun.sunrise).toBeNaN();
    expect(sun.sunset).toBeNaN();
    expect(sun.transit).toBeCloseTo(10.7, 1);
    expect(sun.atAltitude(-6, false)).toBeLessThan(sun.transit);
  });

  test('midnight sun: no sunrise or sunset, and no dusk either', () => {
    const sun = solarDay(day(2026, 6, 21), 69.6492, 18.9553);
    expect(sun.sunrise).toBeNaN();
    expect(sun.sunset).toBeNaN();
    expect(sun.atAltitude(-6, true)).toBeNaN();
    expect(sun.asr(1)).toBeGreaterThan(sun.transit);
  });
});

describe('utcInstant', () => {
  const ymd = day(2026, 12, 5);

  test('hours become an instant of that UTC day', () => {
    expect(utcInstant(ymd, 6.5).toISOString()).toBe('2026-12-05T06:30:00.000Z');
    expect(utcInstant(ymd, 0).toISOString()).toBe('2026-12-05T00:00:00.000Z');
  });

  test('below 0 and above 24 fall on the day before and the day after', () => {
    expect(utcInstant(ymd, -0.5).toISOString()).toBe('2026-12-04T23:30:00.000Z');
    expect(utcInstant(ymd, 25.25).toISOString()).toBe('2026-12-06T01:15:00.000Z');
    expect(utcInstant(day(2026, 12, 31), 24).toISOString()).toBe('2027-01-01T00:00:00.000Z');
  });

  test('seconds are cut, not rounded', () => {
    expect(utcInstant(ymd, 12 + 59.99 / 3600).toISOString()).toBe('2026-12-05T12:00:59.000Z');
    expect(utcInstant(ymd, 12.9999999).toISOString()).toBe('2026-12-05T12:59:59.000Z');
  });

  test('no time: an Invalid Date', () => {
    expect(utcInstant(ymd, NaN).getTime()).toBeNaN();
  });
});
