import { computeDayOn, dayPart, type Place, qiblaBearing, shiftYmd, skyProgress, sunPositionAt, sunTimesOn, type Ymd } from '../src';
import { solarDay, utcInstant } from '../src/solar';
import { ALGERIA, ALGIERS, algiers, GRID_PLACES, MAKKAH, TROMSO } from './support/places';

const DEC5: Ymd = { year: 2026, month: 12, day: 5 };

/**
 * An independent reference: the sun's azimuth by NOAA's solar calculator formulas, as the istaqem.com city pages
 * work it out (web/site/static/js/prayer.js). Degrees clockwise from north.
 */
function noaaAzimuth(date: Date, latitude: number, longitude: number): number {
  const RAD = Math.PI / 180;
  const T = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525;
  const L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C =
    Math.sin(M * RAD) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    Math.sin(2 * M * RAD) * (0.019993 - 0.000101 * T) +
    Math.sin(3 * M * RAD) * 0.000289;
  const om = 125.04 - 1934.136 * T;
  const lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om * RAD);
  const eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om * RAD);
  const decl = Math.asin(Math.sin(eps * RAD) * Math.sin(lam * RAD)) / RAD;
  const y = Math.tan((eps * RAD) / 2) ** 2;
  const eq =
    (4 / RAD) *
    (y * Math.sin(2 * L0 * RAD) -
      2 * e * Math.sin(M * RAD) +
      4 * e * y * Math.sin(M * RAD) * Math.cos(2 * L0 * RAD) -
      0.5 * y * y * Math.sin(4 * L0 * RAD) -
      1.25 * e * e * Math.sin(2 * M * RAD));
  const utcMin = (date.getTime() / 60000) % 1440;
  const ha = ((utcMin + eq + 4 * longitude) / 4 - 180) * RAD;
  const az =
    Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(latitude * RAD) - Math.tan(decl * RAD) * Math.cos(latitude * RAD)) / RAD + 180;
  return (az + 360) % 360;
}

describe('sunTimesOn', () => {
  test('Algiers on 5 December 2026', () => {
    const sun = sunTimesOn(ALGIERS, DEC5);
    expect([sun.sunrise.toISOString(), sun.noon.toISOString(), sun.sunset.toISOString()]).toEqual([
      '2026-12-05T06:45:10.000Z',
      '2026-12-05T11:38:21.000Z',
      '2026-12-05T16:31:21.000Z',
    ]);
    expect(sun.dayLength).toBe(sun.sunset.getTime() - sun.sunrise.getTime());
    expect((sun.dayLength / 60_000).toFixed(2)).toBe('586.18');
    expect(sun.polar).toBeNull();
  });

  test('they are the solar calculation’s own times, and the prayer times are built on them', () => {
    for (const place of GRID_PLACES.filter((p) => Math.abs(p.latitude) < 60)) {
      const sun = sunTimesOn(place, DEC5);
      const solar = solarDay(DEC5, place.latitude, place.longitude);
      expect(sun.sunrise).toEqual(utcInstant(DEC5, solar.sunrise));
      expect(sun.noon).toEqual(utcInstant(DEC5, solar.transit));
      expect(sun.sunset).toEqual(utcInstant(DEC5, solar.sunset));
      // Tunisia's method adds no minutes: its sunrise and Maghrib are the bare ones, to the minute.
      const { times } = computeDayOn(place, { method: 'tunisia', madhab: 'shafi', highLatitude: 'auto' }, DEC5);
      expect(Math.abs(times.sunrise.getTime() - sun.sunrise.getTime())).toBeLessThanOrEqual(30_000);
      expect(Math.abs(times.maghrib.getTime() - sun.sunset.getTime())).toBeLessThanOrEqual(30_000);
      expect(Math.abs(times.dhuhr.getTime() - sun.noon.getTime())).toBeLessThanOrEqual(30_000);
    }
  });

  test('the day is longest at the June solstice in the north, and twelve hours at the equator', () => {
    const length = (place: Place, ymd: Ymd) => sunTimesOn(place, ymd).dayLength / 3_600_000;
    expect(length(ALGIERS, { year: 2026, month: 6, day: 21 })).toBeGreaterThan(14.5);
    expect(length(ALGIERS, { year: 2026, month: 12, day: 21 })).toBeLessThan(9.8);
    expect(length({ latitude: 0, longitude: 0 }, { year: 2026, month: 3, day: 20 })).toBeCloseTo(12.1, 1);
  });

  test('polar night and midnight sun', () => {
    const night = sunTimesOn(TROMSO, { year: 2026, month: 12, day: 21 });
    expect([String(night.sunrise), String(night.sunset), night.polar]).toEqual(['Invalid Date', 'Invalid Date', 'night']);
    expect(night.dayLength).toBeNaN();
    expect(isNaN(night.noon.getTime())).toBe(false);
    const day = sunTimesOn(TROMSO, { year: 2026, month: 6, day: 21 });
    expect([day.polar, day.dayLength]).toEqual(['day', NaN]);
    // The south has them the other way round.
    const mcmurdo = { latitude: -77.85, longitude: 166.67 };
    expect(sunTimesOn(mcmurdo, { year: 2026, month: 12, day: 21 }).polar).toBe('day');
    expect(sunTimesOn(mcmurdo, { year: 2026, month: 6, day: 21 }).polar).toBe('night');
  });
});

describe('sunPositionAt', () => {
  test('Algiers at solar noon: due south, as high as the latitude and the season allow', () => {
    const noon = sunPositionAt(ALGIERS, new Date('2026-12-05T11:38:21Z'));
    expect(noon.altitude.toFixed(1)).toBe('30.8');
    expect(noon.azimuth).toBeCloseTo(180, 1);
  });

  test('at sunrise and sunset the sun’s centre is 50′ below the horizon, wherever and whenever', () => {
    const days: Ymd[] = [
      DEC5,
      { year: 2026, month: 3, day: 20 },
      { year: 2026, month: 6, day: 21 },
      { year: 1999, month: 9, day: 1 },
      { year: 2050, month: 1, day: 15 },
    ];
    let checked = 0;
    for (const place of GRID_PLACES) {
      for (const ymd of days) {
        const sun = sunTimesOn(place, ymd);
        if (sun.polar) continue;
        // The times are cut to the second, in which the sun climbs up to 0.004°; near the polar circles it
        // crosses the horizon at a shallow angle and the correction step of the calculation is coarser.
        const tolerance = Math.abs(place.latitude) > 60 ? 0.15 : 0.02;
        expect(Math.abs(sunPositionAt(place, sun.sunrise).altitude + 50 / 60)).toBeLessThan(tolerance);
        expect(Math.abs(sunPositionAt(place, sun.sunset).altitude + 50 / 60)).toBeLessThan(tolerance);
        // Rising in the east half of the sky, setting in the west half.
        expect(sunPositionAt(place, sun.sunrise).azimuth).toBeLessThan(180);
        expect(sunPositionAt(place, sun.sunset).azimuth).toBeGreaterThan(180);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(150);
  });

  test('at solar noon the sun is on the meridian: north or south, at 90° less the distance from the subsolar latitude', () => {
    for (const place of GRID_PLACES.filter((p) => Math.abs(p.latitude) < 66)) {
      for (const ymd of [DEC5, { year: 2026, month: 6, day: 21 }]) {
        const { noon } = sunTimesOn(place, ymd);
        const { altitude, azimuth } = sunPositionAt(place, noon);
        if (altitude > 89) continue; // overhead: the azimuth means nothing
        const offMeridian = Math.min(Math.abs(azimuth - 180), azimuth, 360 - azimuth);
        expect(offMeridian).toBeLessThan(0.5);
        // The sun's highest point of the day: higher than an hour before and after.
        expect(altitude).toBeGreaterThan(sunPositionAt(place, new Date(noon.getTime() - 3_600_000)).altitude);
        expect(altitude).toBeGreaterThan(sunPositionAt(place, new Date(noon.getTime() + 3_600_000)).altitude);
      }
    }
  });

  test('the azimuth agrees with NOAA’s formulas, as the website computes it, through a whole day', () => {
    let worst = 0;
    for (const place of [
      ALGIERS,
      MAKKAH,
      { latitude: -33.87, longitude: 151.21 },
      { latitude: 51.5, longitude: -0.13 },
      { latitude: 40.71, longitude: -74.01 },
    ]) {
      for (let day: Ymd = { year: 2026, month: 1, day: 10 }; day.year === 2026; day = shiftYmd(day, 45)) {
        for (let hour = 0; hour < 24; hour += 1.5) {
          const at = new Date(Date.UTC(day.year, day.month - 1, day.day, 0, hour * 60));
          const ours = sunPositionAt(place, at);
          if (Math.abs(ours.altitude) > 85) continue;
          const diff = Math.abs(((ours.azimuth - noaaAzimuth(at, place.latitude, place.longitude) + 540) % 360) - 180);
          worst = Math.max(worst, diff);
        }
      }
    }
    expect(worst).toBeLessThan(0.05);
  });

  test('the sun stands over the Kaaba at Makkah’s noon on 28 May: every shadow then points away from the Qibla', () => {
    // 28 May 2026, 09:18 UTC: the well-known moment (the sun's declination equals the Kaaba's latitude).
    const at = new Date('2026-05-28T09:18:00Z');
    expect(sunPositionAt({ latitude: 21.4225, longitude: 39.8262 }, at).altitude).toBeGreaterThan(89.7);
    // Seen from Algiers at that moment, the sun's azimuth is the Qibla's bearing.
    expect(Math.abs(sunPositionAt(ALGIERS, at).azimuth - qiblaBearing(ALGIERS))).toBeLessThan(0.5);
  });

  test('an Invalid Date gives NaN', () => {
    const none = sunPositionAt(ALGIERS, new Date(NaN));
    expect(none.altitude).toBeNaN();
    expect(none.azimuth).toBeNaN();
  });
});

describe('dayPart', () => {
  const { times } = computeDayOn(ALGIERS, ALGERIA, DEC5); // Fajr 06:13, sunrise 07:45, Maghrib 17:34, Isha 18:58
  const part = (clock: string) => dayPart(algiers(`2026-12-05T${clock}:00`), times);

  test('the six parts, in order', () => {
    expect(['05:00', '07:00', '09:00', '13:00', '17:00', '18:00', '20:00'].map(part)).toEqual([
      'night',
      'dawn',
      'morning',
      'day',
      'golden',
      'dusk',
      'night',
    ]);
  });

  test('each limit belongs to the part that starts there', () => {
    expect([part('06:12'), part('06:13')]).toEqual(['night', 'dawn']);
    expect([part('08:04'), part('08:05')]).toEqual(['dawn', 'morning']); // 20 minutes after sunrise
    expect([part('09:44'), part('09:45')]).toEqual(['morning', 'day']); // two hours after sunrise
    expect([part('16:33'), part('16:34')]).toEqual(['day', 'golden']); // an hour before Maghrib
    expect([part('17:33'), part('17:34')]).toEqual(['golden', 'dusk']);
    expect([part('18:57'), part('18:58')]).toEqual(['dusk', 'night']);
  });

  test('a day without a sunrise or a sunset: night after Fajr’s parts are skipped', () => {
    const polar = computeDayOn(
      TROMSO,
      { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude: 'auto' },
      { year: 2026, month: 12, day: 21 },
    ).times;
    expect(dayPart(new Date('2026-12-21T11:00:00Z'), polar)).toBe('dusk');
    expect(dayPart(new Date('2026-12-21T02:00:00Z'), polar)).toBe('night');
    expect(dayPart(new Date('2026-12-21T20:00:00Z'), polar)).toBe('night');
  });
});

describe('skyProgress', () => {
  const sun = {
    prevSunset: new Date('2026-12-04T16:31:00Z'),
    sunrise: new Date('2026-12-05T06:45:00Z'),
    sunset: new Date('2026-12-05T16:31:00Z'),
    nextSunrise: new Date('2026-12-06T06:46:00Z'),
  };

  test('the sun from sunrise to sunset', () => {
    expect(skyProgress(new Date('2026-12-05T06:45:00Z'), sun)).toEqual({ body: 'sun', progress: 0 });
    expect(skyProgress(new Date('2026-12-05T11:38:00Z'), sun)).toEqual({ body: 'sun', progress: 0.5 });
    expect(skyProgress(new Date('2026-12-05T16:30:59Z'), sun).progress).toBeCloseTo(1, 4);
  });

  test('the moon through the night, on either side of midnight', () => {
    expect(skyProgress(new Date('2026-12-05T16:31:00Z'), sun)).toEqual({ body: 'moon', progress: 0 });
    const evening = skyProgress(new Date('2026-12-05T23:38:30Z'), sun);
    expect([evening.body, evening.progress]).toEqual(['moon', 0.5]);
    const beforeDawn = skyProgress(new Date('2026-12-05T06:44:00Z'), sun);
    expect(beforeDawn.body).toBe('moon');
    expect(beforeDawn.progress).toBeCloseTo(0.9988, 4);
  });

  test('outside the span it stays at the ends, and a span that cannot be measured gives 0', () => {
    expect(skyProgress(new Date('2026-12-07T12:00:00Z'), sun)).toEqual({ body: 'moon', progress: 1 });
    expect(skyProgress(new Date('2026-12-03T12:00:00Z'), sun)).toEqual({ body: 'moon', progress: 0 });
    const none = new Date(NaN);
    expect(skyProgress(new Date('2026-12-05T12:00:00Z'), { prevSunset: none, sunrise: none, sunset: none, nextSunrise: none })).toEqual({
      body: 'moon',
      progress: 0,
    });
  });
});
