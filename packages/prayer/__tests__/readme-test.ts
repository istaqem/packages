/**
 * The examples of README.md, run: what the README says a call returns is what it returns. Change the two together.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import * as api from '../src';
import {
  ALERT_PRAYERS,
  alertBudget,
  type CalcSettings,
  cardinalLabel,
  computeDay,
  computeDayOn,
  computeDays,
  computeMonth,
  currentAndNext,
  currentWindow,
  defaultMethodFor,
  describeMethod,
  distanceToKaaba,
  fastingTimes,
  imsakTime,
  iqamaWindow,
  isFacing,
  isInPrayerWindow,
  isJumuah,
  isValidSettings,
  listMethods,
  magneticDeclination,
  METHOD_RULES,
  methodName,
  METHODS,
  minutesUntil,
  nextPrayer,
  nightParts,
  OFFSET_LIMIT,
  parseCoordinate,
  placeToday,
  planPrayerAlerts,
  PRAYERS,
  progressBetween,
  qiblaBearing,
  turnTo,
  settingsProblems,
  smoothHeading,
  sunPositionAt,
  sunTimesOn,
  trueHeading,
  validCoordinates,
  zoneMidnight,
  zoneOffset,
  zoneParts,
} from '../src';
import { GRID_PLACES } from './support/places';

const algiers = { latitude: 36.7538, longitude: 3.0588, country: 'DZ', timeZone: 'Africa/Algiers' };
const settings = { ...defaultMethodFor(algiers.country), highLatitude: 'auto' as const };
const makkah = { latitude: 21.4225, longitude: 39.8262, timeZone: 'Asia/Riyadh' };
const clockIn = (timeZone: string) => (time: Date) => time.toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' });
const clock = clockIn(algiers.timeZone);
const DEC5 = { year: 2026, month: 12, day: 5 };

describe('README: prayer times', () => {
  test('one day in Algiers', () => {
    expect(settings).toEqual({ method: 'algeria', madhab: 'shafi', highLatitude: 'auto' });
    const day = computeDayOn(algiers, settings, DEC5);
    expect(PRAYERS.map((key) => `${key} ${clock(day.times[key])}`)).toEqual([
      'fajr 06:13',
      'sunrise 07:45',
      'dhuhr 12:40',
      'asr 15:13',
      'maghrib 17:34',
      'isha 18:58',
    ]);
    expect(clock(day.midnight)).toBe('23:54');
    expect(clock(day.lastThird)).toBe('02:01');
    expect(day.missing).toEqual([]);
  });

  test('now: the day, the current prayer and the iqama', () => {
    const now = new Date('2026-12-05T13:00:00+01:00');
    expect(computeDay(algiers, settings, now).ymd).toEqual(DEC5);
    const live = currentAndNext(algiers, settings, now);
    expect([live.current, clock(live.currentStart), live.next.key, clock(live.next.time)]).toEqual(['dhuhr', '12:40', 'asr', '15:13']);
    const window = iqamaWindow(live, { dhuhr: 25 }, now);
    expect(window && [window.key, clock(window.adhan), clock(window.iqama)]).toEqual(['dhuhr', '12:40', '13:05']);
  });
});

describe('README: settings', () => {
  test('the table of methods is METHOD_RULES', () => {
    const degrees = (angle: number) => `${angle}°`;
    const signed = (minutes: number) => (minutes < 0 ? `−${-minutes}` : `+${minutes}`);
    const title = (key: string) => key[0].toUpperCase() + key.slice(1);
    const rows = METHODS.map((method) => {
      const { fajrAngle, ishaAngle, ishaInterval, adjust = {} } = METHOD_RULES[method];
      const added = PRAYERS.filter((key) => adjust[key]).map((key) => `${title(key)} ${signed(adjust[key] ?? 0)}`);
      return [method, degrees(fajrAngle), ishaInterval ? `${ishaInterval} min` : degrees(ishaAngle), added.join(', ')];
    });
    expect(rows).toEqual([
      ['algeria', '18°', '17°', 'Dhuhr +2, Maghrib +3'],
      ['morocco', '19°', '17°', 'Dhuhr +5, Maghrib +5'],
      ['tunisia', '18°', '18°', ''],
      ['france', '12°', '12°', ''],
      ['MuslimWorldLeague', '18°', '17°', 'Dhuhr +1'],
      ['UmmAlQura', '18.5°', '90 min', ''],
      ['Egyptian', '19.5°', '17.5°', 'Dhuhr +1'],
      ['Karachi', '18°', '18°', 'Dhuhr +1'],
      ['Turkey', '18°', '17°', 'Sunrise −7, Dhuhr +5, Asr +4, Maghrib +7'],
      ['Dubai', '18.2°', '18.2°', 'Sunrise −3, Dhuhr +3, Asr +3, Maghrib +3'],
      ['Kuwait', '18°', '17.5°', ''],
      ['Qatar', '18°', '90 min', ''],
      ['Singapore', '20°', '18°', 'Dhuhr +1'],
      ['NorthAmerica', '15°', '15°', 'Dhuhr +1'],
      ['MoonsightingCommittee', '18°', '18°', 'Dhuhr +5, Maghrib +3'],
    ]);
    expect(METHOD_RULES.Singapore.roundUp).toBe(true);
    expect(METHOD_RULES.MoonsightingCommittee.seasonal).toBe(true);
    expect(METHODS.filter((method) => METHOD_RULES[method].roundUp || METHOD_RULES[method].seasonal)).toEqual([
      'Singapore',
      'MoonsightingCommittee',
    ]);
  });

  test('Umm al-Qura in and out of Ramadan', () => {
    const ummAlQura = { method: 'UmmAlQura', madhab: 'shafi', highLatitude: 'auto' } as const;
    const riyadh = clockIn('Asia/Riyadh');
    const ramadan = computeDayOn(makkah, ummAlQura, { year: 2026, month: 3, day: 5 }).times;
    expect([riyadh(ramadan.maghrib), riyadh(ramadan.isha)]).toEqual(['18:26', '20:26']);
    const december = computeDayOn(makkah, ummAlQura, DEC5).times;
    expect([riyadh(december.maghrib), riyadh(december.isha)]).toEqual(['17:38', '19:08']);
  });

  test('the high-latitude rules in London on 21 June 2026', () => {
    const london = { latitude: 51.5074, longitude: -0.1278, timeZone: 'Europe/London' };
    const here = clockIn('Europe/London');
    const fajrAndIsha = (highLatitude: CalcSettings['highLatitude']) => {
      const { times } = computeDayOn(
        london,
        { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude },
        { year: 2026, month: 6, day: 21 },
      );
      return [here(times.fajr), here(times.isha)];
    };
    expect(fajrAndIsha('middleofthenight')).toEqual(['01:02', '01:02']);
    expect(fajrAndIsha('seventhofthenight')).toEqual(['03:40', '22:25']);
    expect(fajrAndIsha('twilightangle')).toEqual(['02:31', '23:27']);
    expect(fajrAndIsha('auto')).toEqual(['02:31', '23:27']);
  });

  test('the user’s own minutes', () => {
    const day = computeDayOn(algiers, { ...settings, prayerOffsets: { maghrib: 2, isha: -5 } }, DEC5);
    expect([clock(day.times.maghrib), clock(day.times.isha)]).toEqual(['17:36', '18:53']);
    expect(OFFSET_LIMIT).toBe(30);
  });
});

describe('README: polar regions', () => {
  test('Tromsø in the polar night', () => {
    const tromso = { latitude: 69.6492, longitude: 18.9553, timeZone: 'Europe/Oslo' };
    const league = { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude: 'auto' } as const;
    const polarNight = computeDayOn(tromso, league, { year: 2026, month: 12, day: 21 });
    const oslo = clockIn('Europe/Oslo');
    expect(polarNight.missing).toEqual(['sunrise', 'maghrib']);
    expect([oslo(polarNight.times.fajr), oslo(polarNight.times.isha)]).toEqual(['06:28', '16:44']);
    expect(String(polarNight.midnight)).toBe('Invalid Date');
  });
});

describe('README: a place’s own clock', () => {
  test('the day and the clock of the place', () => {
    expect(placeToday(makkah, new Date('2026-12-05T21:30:00Z'))).toEqual({ year: 2026, month: 12, day: 6 });
    expect(zoneParts(new Date('2026-12-05T22:30:00Z'), 'Asia/Riyadh')).toEqual({
      year: 2026,
      month: 12,
      day: 6,
      hour: 1,
      minute: 30,
      weekday: 0,
    });
    expect(zoneOffset(new Date('2026-07-01T12:00:00Z'), 'Europe/Paris')).toBe(120);
    expect(zoneMidnight({ year: 2026, month: 3, day: 29 }, 'Europe/Paris').toISOString()).toBe('2026-03-28T23:00:00.000Z');
    expect(isJumuah(new Date('2026-12-03T21:30:00Z'), 'Asia/Riyadh')).toBe(true);
  });
});

describe('README: Qibla', () => {
  test('bearing, distance and the compass', () => {
    expect(qiblaBearing(algiers).toFixed(2)).toBe('105.41');
    expect(distanceToKaaba(algiers).toFixed(2)).toBe('3926.25');
    const declination = magneticDeclination(algiers.latitude, algiers.longitude, new Date('2026-12-05T12:00:00Z'));
    expect(declination.toFixed(2)).toBe('2.16');
    expect((qiblaBearing(algiers) - declination).toFixed(2)).toBe('103.25');
  });

  test('coordinates typed by hand', () => {
    expect(parseCoordinate('٣٦٫٧٥')).toBe(36.75);
    expect(validCoordinates(36.75, 3.05)).toBe(true);
  });
});

describe('README: planning alerts', () => {
  test('the budget and the plan', () => {
    expect(alertBudget({ prayers: 5, early: true, reserved: 6, hijri: 2 })).toEqual({ days: 5, keepHijri: true });
    const plan = planPrayerAlerts({
      place: algiers,
      calc: settings,
      prayers: ALERT_PRAYERS,
      leadMinutes: 10,
      days: 2,
      now: new Date('2026-12-05T13:00:00+01:00').getTime(),
    });
    expect(plan).toHaveLength(16);
    expect([plan[0].id, plan[1].id]).toEqual(['prayer:2026-12-5:asr:early', 'prayer:2026-12-5:asr:at']);
  });
});

describe('README: how it is checked', () => {
  test('the parity grid has the 46 places it says, from Antarctica to Svalbard', () => {
    expect(GRID_PLACES).toHaveLength(46);
    expect(Math.min(...GRID_PLACES.map((place) => place.latitude))).toBeLessThan(-77);
    expect(Math.max(...GRID_PLACES.map((place) => place.latitude))).toBeGreaterThan(78);
    expect(new Set(GRID_PLACES.map((place) => place.name)).size).toBe(46);
  });
});

describe('README: timetables, the night and the fast', () => {
  test('a month and a week', () => {
    const december = computeMonth(algiers, settings, 2026, 12);
    expect([december.length, clock(december[0].times.fajr), clock(december[30].times.fajr)]).toEqual([31, '06:10', '06:27']);
    expect(computeDays(algiers, settings, { year: 2026, month: 12, day: 29 }, 7)[6].ymd).toEqual({ year: 2027, month: 1, day: 4 });
  });

  test('a day of fasting, and a night from two times', () => {
    const fast = fastingTimes(computeDayOn(algiers, settings, { year: 2026, month: 2, day: 19 }));
    expect([clock(fast.imsak), clock(fast.fajr), clock(fast.iftar), fast.duration / 60_000]).toEqual(['05:55', '06:05', '18:35', 750]);
    expect(clock(imsakTime(fast.fajr, 15))).toBe('05:50');
    const night = nightParts(new Date('2026-12-05T16:34:00Z'), new Date('2026-12-06T05:14:00Z'));
    expect([night.midnight.toISOString(), night.lastThird.toISOString()]).toEqual(['2026-12-05T22:54:00.000Z', '2026-12-06T01:01:00.000Z']);
  });
});

describe('README: now', () => {
  test('the window, the next prayer and the time left', () => {
    const at = new Date('2026-12-05T13:00:00+01:00');
    const day = computeDayOn(algiers, settings, DEC5);
    const window = currentWindow(algiers, settings, at);
    expect([window.key, clock(window.start), clock(window.end), window.remaining / 60_000]).toEqual(['dhuhr', '12:40', '15:13', 133]);
    expect(nextPrayer(algiers, settings, new Date('2026-12-05T07:00:00+01:00'))?.key).toBe('dhuhr');
    const afterIsha = nextPrayer(algiers, settings, new Date('2026-12-05T22:00:00+01:00'));
    expect(afterIsha && [afterIsha.key, afterIsha.time.toISOString()]).toEqual([
      'fajr',
      new Date('2026-12-06T06:14:00+01:00').toISOString(),
    ]);
    expect(minutesUntil(day.times.asr, at)).toBe(133);
    expect(progressBetween(day.times.dhuhr, day.times.asr, at).toFixed(2)).toBe('0.13');
    expect(isInPrayerWindow('dhuhr', day, at)).toBe(true);
  });
});

describe('README: methods described, settings checked', () => {
  test('describeMethod, listMethods and methodName', () => {
    expect(describeMethod('UmmAlQura')).toMatchObject({
      id: 'UmmAlQura',
      name: 'Umm al-Qura, Makkah',
      regions: ['SA'],
      fajrAngle: 18.5,
      ishaAngle: null,
      ishaInterval: 90,
      ramadanIshaInterval: 120,
    });
    expect(listMethods('fr')[0].name).toBe('Algérie (Ministère des Affaires religieuses)');
    expect(methodName('Turkey', 'ar')).toBe('رئاسة الشؤون الدينية، تركيا');
  });

  test('isValidSettings and settingsProblems', () => {
    expect(isValidSettings({ method: 'Karachi', madhab: 'hanafi', highLatitude: 'auto' })).toBe(true);
    expect(settingsProblems({ method: 'Tehran', madhab: 'shafi', highLatitude: 'auto' })).toEqual([
      { field: 'method', message: 'Unknown calculation method: Tehran' },
    ]);
  });
});

describe('README: a compass, and the sun', () => {
  test('turning to the Qibla', () => {
    const declination = magneticDeclination(algiers.latitude, algiers.longitude, new Date('2026-12-05T12:00:00Z'));
    const bearing = qiblaBearing(algiers);
    const heading = trueHeading(88, declination);
    expect(heading.toFixed(2)).toBe('90.16');
    expect(turnTo(bearing, heading).toFixed(2)).toBe('15.25');
    expect(isFacing(bearing, heading)).toBe(false);
    expect(isFacing(bearing, bearing + 4)).toBe(true);
    expect([cardinalLabel(bearing), cardinalLabel(bearing, 'ar')]).toEqual(['E', 'ق']);
    expect(smoothHeading(smoothHeading(null, 358), 4).heading.toFixed(1)).toBe('0.1');
  });

  test('the sun over Algiers', () => {
    const sun = sunTimesOn(algiers, DEC5);
    expect([sun.sunrise.toISOString(), sun.noon.toISOString(), sun.sunset.toISOString()]).toEqual([
      '2026-12-05T06:45:10.000Z',
      '2026-12-05T11:38:21.000Z',
      '2026-12-05T16:31:21.000Z',
    ]);
    expect((sun.dayLength / 3_600_000).toFixed(2)).toBe('9.77');
    const sky = sunPositionAt(algiers, sun.noon);
    expect([sky.altitude.toFixed(2), sky.azimuth.toFixed(1)]).toEqual(['30.85', '180.0']);
  });
});

describe('README: what is inside', () => {
  test('the table names every function the package exports, and nothing else', () => {
    const readme = readFileSync(join(__dirname, '../README.md'), 'utf8');
    const table = readme.slice(readme.indexOf('## What is inside'), readme.indexOf('## How it is checked'));
    const listed = [...table.matchAll(/`(\w+)`/g)].map((match) => match[1]).sort();
    const exported = Object.entries(api)
      .filter(([, value]) => typeof value === 'function')
      .map(([name]) => name)
      .sort();
    expect(listed).toEqual(exported);
  });
});
