/**
 * The `@example` blocks of the doc comments, run: what a comment says a call gives (`// →`) is what it gives.
 * The examples of the newer modules are checked in their own test files (compass, sun, night, now, timetable,
 * methods, settings); the ones here belong to the functions the package had from the start. Change a comment and
 * its line here together.
 */
import {
  addDays,
  ALERT_PRAYERS,
  alertBudget,
  computeDay,
  computeDayOn,
  currentAndNext,
  defaultMethodFor,
  differsFromDevice,
  distanceKm,
  distanceToKaaba,
  fitPending,
  iqamaWindow,
  isJumuah,
  isValidZone,
  magneticDeclination,
  parseCoordinate,
  placeToday,
  placeZone,
  planPrayerAlerts,
  prayerOnSheet,
  qiblaBearing,
  sameYmd,
  shiftYmd,
  validCoordinates,
  ymdDate,
  zoneDay,
  zoneMidnight,
  zoneOffset,
  zoneParts,
} from '../src';
import { hm } from './support/places';

const algiers = { latitude: 36.7538, longitude: 3.0588, country: 'DZ', timeZone: 'Africa/Algiers' };
const makkah = { latitude: 21.4225, longitude: 39.8262, timeZone: 'Asia/Riyadh' };
const settings = { ...defaultMethodFor(algiers.country), highLatitude: 'auto' as const };
const DEC5 = { year: 2026, month: 12, day: 5 };

describe('examples: places and days', () => {
  test('placeZone, placeToday, isJumuah', () => {
    expect(placeZone(makkah)).toBe('Asia/Riyadh');
    expect(placeZone({ ...makkah, timeZone: 'Mars/Olympus' })).toBeUndefined();
    expect(placeZone(null)).toBeUndefined();
    expect(placeToday(makkah, new Date('2026-12-05T21:30:00Z'))).toEqual({ year: 2026, month: 12, day: 6 });
    expect(isJumuah(new Date('2026-12-03T21:30:00Z'), 'Asia/Riyadh')).toBe(true);
    expect(isJumuah(new Date('2026-12-03T21:30:00Z'), 'Africa/Algiers')).toBe(false);
  });

  test('defaultMethodFor', () => {
    expect(defaultMethodFor('DZ')).toEqual({ method: 'algeria', madhab: 'shafi' });
    expect(defaultMethodFor('PK')).toEqual({ method: 'Karachi', madhab: 'hanafi' });
    expect(defaultMethodFor('BR')).toEqual({ method: 'MuslimWorldLeague', madhab: 'shafi' });
    expect(defaultMethodFor()).toEqual({ method: 'MuslimWorldLeague', madhab: 'shafi' });
  });

  test('computeDayOn, computeDay, addDays', () => {
    const day = computeDayOn(algiers, settings, DEC5);
    expect([hm(day.times.fajr), hm(day.times.maghrib), hm(day.midnight), day.missing]).toEqual(['06:13', '17:34', '23:54', []]);
    expect(computeDay(makkah, settings, new Date('2026-12-05T21:30:00Z')).ymd).toEqual({ year: 2026, month: 12, day: 6 });
    const newYear = addDays(new Date(2026, 11, 31, 12), 1);
    expect([newYear.getFullYear(), newYear.getMonth() + 1, newYear.getDate(), newYear.getHours()]).toEqual([2027, 1, 1, 12]);
    const february = addDays(new Date(2026, 2, 1, 12), -1);
    expect([february.getFullYear(), february.getMonth() + 1, february.getDate(), february.getHours()]).toEqual([2026, 2, 28, 12]);
  });

  test('the zone functions', () => {
    expect([isValidZone('Asia/Riyadh'), isValidZone('Mars/Olympus'), isValidZone(undefined)]).toEqual([true, false, false]);
    expect(zoneOffset(new Date('2026-07-01T12:00:00Z'), 'Europe/Paris')).toBe(120);
    expect(zoneOffset(new Date('2026-01-01T12:00:00Z'), 'America/New_York')).toBe(-300);
    expect(zoneOffset(new Date('2026-01-01T12:00:00Z'), 'Mars/Olympus')).toBeNull();
    expect(zoneParts(new Date('2026-12-05T22:30:00Z'), 'Asia/Riyadh')).toEqual({
      year: 2026,
      month: 12,
      day: 6,
      hour: 1,
      minute: 30,
      weekday: 0,
    });
    expect(zoneDay(new Date('2026-12-05T22:30:00Z'), 'Asia/Riyadh')).toEqual({ year: 2026, month: 12, day: 6 });
    expect(zoneDay(new Date('2026-12-05T22:30:00Z'), 'America/New_York')).toEqual({ year: 2026, month: 12, day: 5 });
    expect(shiftYmd({ year: 2026, month: 12, day: 31 }, 1)).toEqual({ year: 2027, month: 1, day: 1 });
    expect(shiftYmd({ year: 2028, month: 3, day: 1 }, -1)).toEqual({ year: 2028, month: 2, day: 29 });
    const date = ymdDate(DEC5);
    expect([date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours()]).toEqual([2026, 12, 5, 12]);
    expect([sameYmd(DEC5, { ...DEC5 }), sameYmd(DEC5, { ...DEC5, day: 6 })]).toEqual([true, false]);
    expect(zoneMidnight(DEC5, 'Asia/Riyadh').toISOString()).toBe('2026-12-04T21:00:00.000Z');
    expect(zoneMidnight({ year: 2026, month: 3, day: 29 }, 'Europe/Paris').toISOString()).toBe('2026-03-28T23:00:00.000Z');
  });

  test('differsFromDevice, on a device set to Algiers time (as the tests are)', () => {
    const noon = new Date('2026-12-05T12:00:00Z');
    expect(-noon.getTimezoneOffset()).toBe(60);
    expect([differsFromDevice('Asia/Riyadh', noon), differsFromDevice('Africa/Lagos', noon), differsFromDevice(undefined)]).toEqual([
      true,
      false,
      false,
    ]);
  });

  test('parseCoordinate and validCoordinates', () => {
    expect([parseCoordinate('36.75'), parseCoordinate('٣٦٫٧٥'), parseCoordinate('36,75'), parseCoordinate('−3.05')]).toEqual([
      36.75, 36.75, 36.75, -3.05,
    ]);
    expect([parseCoordinate(''), parseCoordinate('36 45')]).toEqual([NaN, NaN]);
    expect([validCoordinates(36.75, 3.05), validCoordinates(91, 0), validCoordinates(36.75, NaN)]).toEqual([true, false, false]);
  });
});

describe('examples: now', () => {
  const now = new Date('2026-12-05T13:00:00+01:00');

  test('currentAndNext and iqamaWindow', () => {
    const live = currentAndNext(algiers, settings, now);
    expect([live.current, hm(live.currentStart), live.next.key, hm(live.next.time)]).toEqual(['dhuhr', '12:40', 'asr', '15:13']);
    const window = iqamaWindow(live, { dhuhr: 25 }, now);
    expect(window && [window.key, hm(window.adhan), hm(window.iqama)]).toEqual(['dhuhr', '12:40', '13:05']);
    expect(iqamaWindow(live, { dhuhr: 15 }, now)).toBeNull();
    expect(iqamaWindow(live, {}, now)).toBeNull();
  });

  test('prayerOnSheet', () => {
    const today = computeDayOn(algiers, settings, DEC5);
    const yesterday = () => computeDayOn(algiers, settings, { year: 2026, month: 12, day: 4 });
    const dhuhr = prayerOnSheet('dhuhr', 0, today, yesterday, now);
    expect([dhuhr.running, hm(dhuhr.end)]).toEqual([true, '15:13']);
    const isha = prayerOnSheet('isha', 0, today, yesterday, new Date('2026-12-05T01:00:00+01:00'));
    expect([isha.lastNight, isha.running]).toEqual([true, false]);
  });
});

describe('examples: Qibla', () => {
  test('qiblaBearing, distanceKm, distanceToKaaba', () => {
    expect(qiblaBearing(algiers).toFixed(2)).toBe('105.41');
    expect(qiblaBearing({ latitude: 40.7128, longitude: -74.006 }).toFixed(2)).toBe('58.48');
    expect(distanceKm(algiers, { latitude: 35.6969, longitude: -0.6331 }).toFixed(2)).toBe('351.37');
    expect(distanceKm(algiers, algiers)).toBe(0);
    expect(distanceToKaaba(algiers).toFixed(2)).toBe('3926.25');
  });

  test('magneticDeclination', () => {
    const date = new Date('2026-12-05T12:00:00Z');
    expect(magneticDeclination(36.7538, 3.0588, date).toFixed(2)).toBe('2.16');
    expect(magneticDeclination(55.7558, 37.6173, date).toFixed(2)).toBe('12.16');
    expect(magneticDeclination(47.6062, -122.3321, date).toFixed(2)).toBe('14.85');
  });
});

describe('examples: alerts', () => {
  test('alertBudget', () => {
    expect(alertBudget({ prayers: 5, early: false, reserved: 3, hijri: 2 })).toEqual({ days: 10, keepHijri: true });
    expect(alertBudget({ prayers: 5, early: true, reserved: 6, hijri: 2 })).toEqual({ days: 5, keepHijri: true });
    expect(alertBudget({ prayers: 5, early: true, reserved: 13, hijri: 2 })).toEqual({ days: 5, keepHijri: false });
  });

  test('planPrayerAlerts', () => {
    const plan = planPrayerAlerts({
      place: { latitude: 36.7538, longitude: 3.0588, timeZone: 'Africa/Algiers' },
      calc: { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' },
      prayers: ALERT_PRAYERS,
      leadMinutes: 10,
      days: 2,
      now: new Date('2026-12-05T13:00:00+01:00').getTime(),
    });
    expect([plan.length, plan[0].id, plan[1].id]).toEqual([16, 'prayer:2026-12-5:asr:early', 'prayer:2026-12-5:asr:at']);
  });

  test('fitPending', () => {
    const requests = [
      { identifier: 'prayer:2026-12-5:asr:early' },
      { identifier: 'prayer:2026-12-5:asr:at' },
      { identifier: 'prayer:2026-12-5:maghrib:early' },
      { identifier: 'prayer:2026-12-5:maghrib:at' },
    ];
    const fitted = fitPending(requests, 1, 1, 4);
    expect(fitted.hijri).toBe(0);
    expect(fitted.requests.map((request) => request.identifier)).toEqual([
      'prayer:2026-12-5:asr:early',
      'prayer:2026-12-5:asr:at',
      'prayer:2026-12-5:maghrib:at',
    ]);
    expect(requests).toHaveLength(4);
  });
});
