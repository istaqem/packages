import {
  addDays,
  ALERT_PRAYERS,
  type CalcSettings,
  computeDay,
  computeDayOn,
  currentAndNext,
  defaultMethodFor,
  distanceKm,
  distanceToKaaba,
  type HighLatId,
  iqamaWindow,
  isJumuah,
  type MethodId,
  METHODS,
  OFFSET_LIMIT,
  type Place,
  placeToday,
  placeZone,
  PRAYERS,
  prayerOnSheet,
  qiblaBearing,
} from '../src';
import { ALGERIA, ALGIERS, algiers, hm, LONDON, MAKKAH, OSLO, PARIS, TROMSO } from './support/places';

const DEC5 = { year: 2026, month: 12, day: 5 };
const DEC4 = { year: 2026, month: 12, day: 4 };

describe('computeDayOn', () => {
  test('Algiers, Algerian ministry method (18°/17°, +2 Dhuhr, +3 Maghrib)', () => {
    const day = computeDayOn(ALGIERS, ALGERIA, DEC5);
    expect(PRAYERS.map((k) => hm(day.times[k]))).toEqual(['06:13', '07:45', '12:40', '15:13', '17:34', '18:58']);
    expect(hm(day.midnight)).toBe('23:54');
    expect(day.missing).toEqual([]);
  });

  test('Makkah, Umm al-Qura (Isha 90 min after Maghrib)', () => {
    const day = computeDayOn(MAKKAH, { method: 'UmmAlQura', madhab: 'shafi', highLatitude: 'auto' }, DEC5);
    const times = PRAYERS.map((k) => hm(day.times[k], 'Asia/Riyadh'));
    expect(times).toEqual(['05:23', '06:44', '12:11', '15:17', '17:38', '19:08']);
    expect(day.times.isha.getTime() - day.times.maghrib.getTime()).toBe(90 * 60_000);
  });

  test('Hanafi Asr comes later than Shafi Asr', () => {
    const shafi = computeDayOn(ALGIERS, ALGERIA, DEC5);
    const hanafi = computeDayOn(ALGIERS, { ...ALGERIA, madhab: 'hanafi' }, DEC5);
    expect(hanafi.times.asr.getTime()).toBeGreaterThan(shafi.times.asr.getTime());
    expect(hanafi.times.dhuhr.getTime()).toBe(shafi.times.dhuhr.getTime());
  });

  test("the user's own minutes move only that prayer", () => {
    const base = computeDayOn(ALGIERS, ALGERIA, DEC5);
    const moved = computeDayOn(ALGIERS, { ...ALGERIA, prayerOffsets: { maghrib: 5 } }, DEC5);
    expect(moved.times.maghrib.getTime() - base.times.maghrib.getTime()).toBe(5 * 60_000);
    expect(moved.times.isha.getTime()).toBe(base.times.isha.getTime());
  });

  test.each(PRAYERS)('times run in order through the day (%s present)', (key) => {
    const day = computeDayOn(ALGIERS, ALGERIA, DEC5);
    const i = PRAYERS.indexOf(key);
    if (i > 0) expect(day.times[key].getTime()).toBeGreaterThan(day.times[PRAYERS[i - 1]].getTime());
  });

  test('the middle of the night falls between Maghrib and the next Fajr', () => {
    const day = computeDayOn(ALGIERS, ALGERIA, DEC5);
    const next = computeDayOn(ALGIERS, ALGERIA, { year: 2026, month: 12, day: 6 });
    expect(day.midnight.getTime()).toBeGreaterThan(day.times.maghrib.getTime());
    expect(day.midnight.getTime()).toBeLessThan(next.times.fajr.getTime());
    expect(day.lastThird.getTime()).toBeGreaterThan(day.midnight.getTime());
  });

  test('Oslo at midsummer: Fajr and Isha still exist (high-latitude rule)', () => {
    const day = computeDayOn(
      OSLO,
      { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude: 'auto' },
      { year: 2026, month: 6, day: 21 },
    );
    expect(day.missing).toEqual([]);
    expect(day.times.fajr.getTime()).toBeLessThan(day.times.sunrise.getTime());
    expect(day.times.isha.getTime()).toBeGreaterThan(day.times.maghrib.getTime());
  });

  test('Tromsø in polar night: no sunrise or Maghrib, but Fajr and Isha from the nearest latitude', () => {
    const day = computeDayOn(
      TROMSO,
      { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude: 'auto' },
      { year: 2026, month: 12, day: 21 },
    );
    expect(day.missing).toEqual(expect.arrayContaining(['sunrise', 'maghrib']));
    expect(day.missing).not.toContain('fajr');
    expect(day.missing).not.toContain('isha');
    expect(hm(day.midnight)).toBe('NaN');
  });
});

describe('currentAndNext', () => {
  test('after midnight the current prayer is last night’s Isha and the next is Fajr', () => {
    const live = currentAndNext(ALGIERS, ALGERIA, algiers('2026-12-05T00:31:00'));
    expect(live.current).toBe('isha');
    expect(hm(live.currentStart)).toBe(hm(computeDayOn(ALGIERS, ALGERIA, DEC4).times.isha));
    expect(live.next.key).toBe('fajr');
    expect(hm(live.next.time)).toBe('06:13');
  });

  test('at the adhan the prayer becomes current', () => {
    const maghrib = computeDayOn(ALGIERS, ALGERIA, DEC5).times.maghrib;
    expect(currentAndNext(ALGIERS, ALGERIA, maghrib).current).toBe('maghrib');
    expect(currentAndNext(ALGIERS, ALGERIA, new Date(maghrib.getTime() - 1000)).current).toBe('asr');
  });
});

describe('iqamaWindow', () => {
  test('only between the adhan and the iqama, and never for sunrise', () => {
    const dhuhr = computeDayOn(ALGIERS, ALGERIA, DEC5).times.dhuhr;
    const at = (min: number) => new Date(dhuhr.getTime() + min * 60_000);
    const live = currentAndNext(ALGIERS, ALGERIA, at(5));
    expect(iqamaWindow(live, { dhuhr: 10 }, at(5))?.key).toBe('dhuhr');
    expect(iqamaWindow(live, { dhuhr: 10 }, at(10))).toBeNull();
    expect(iqamaWindow(live, {}, at(5))).toBeNull();
    const sunrise = computeDayOn(ALGIERS, ALGERIA, DEC5).times.sunrise;
    const morning = currentAndNext(ALGIERS, ALGERIA, new Date(sunrise.getTime() + 60_000));
    expect(iqamaWindow(morning, { sunrise: 10 } as never, new Date(sunrise.getTime() + 60_000))).toBeNull();
  });
});

describe('iqamaWindow, right now', () => {
  test('the window is open until the iqama, counted from the current prayer’s adhan', () => {
    const live = { ...currentAndNext(ALGIERS, ALGERIA), current: 'dhuhr' as const, currentStart: new Date(Date.now() - 60_000) };
    expect(iqamaWindow(live, { dhuhr: 10 })).toMatchObject({ key: 'dhuhr', adhan: live.currentStart });
    // Half a minute after the adhan: already past.
    expect(iqamaWindow(live, { dhuhr: 0.5 })).toBeNull();
  });
});

describe('prayerOnSheet (Isha drawer between midnight and Fajr)', () => {
  const today = computeDayOn(ALGIERS, ALGERIA, DEC5);
  const yesterday = () => computeDayOn(ALGIERS, ALGERIA, DEC4);

  test('before the middle of the night: last night’s Isha, in progress', () => {
    const lastMidnight = yesterday().midnight;
    const sheet = prayerOnSheet('isha', 0, today, yesterday, new Date(lastMidnight.getTime() - 5 * 60_000));
    expect(sheet.lastNight).toBe(true);
    expect(sheet.day.ymd).toEqual(DEC4);
    expect(sheet.running).toBe(true);
  });

  test('after the middle of the night: still last night’s Isha, no longer "Now", its end already passed', () => {
    const now = algiers('2026-12-05T00:31:00');
    const sheet = prayerOnSheet('isha', 0, today, yesterday, now);
    expect(sheet.lastNight).toBe(true);
    expect(sheet.time.getTime()).toBe(yesterday().times.isha.getTime());
    expect(sheet.end.getTime()).toBeLessThan(now.getTime());
    expect(sheet.running).toBe(false);
    expect(sheet.started).toBe(true);
  });

  test('after Fajr: today’s Isha, not started yet', () => {
    const sheet = prayerOnSheet('isha', 0, today, yesterday, algiers('2026-12-05T10:00:00'));
    expect(sheet.lastNight).toBe(false);
    expect(sheet.day.ymd).toEqual(DEC5);
    expect(sheet.started).toBe(false);
  });

  test('other prayers and other days are never shifted', () => {
    expect(prayerOnSheet('fajr', 0, today, yesterday, algiers('2026-12-05T00:31:00')).lastNight).toBe(false);
    expect(prayerOnSheet('isha', 1, today, yesterday, algiers('2026-12-05T00:31:00')).lastNight).toBe(false);
  });

  test('Dhuhr is in progress until Asr', () => {
    const sheet = prayerOnSheet('dhuhr', 0, today, yesterday, algiers('2026-12-05T14:00:00'));
    expect(sheet.running).toBe(true);
    expect(prayerOnSheet('dhuhr', 0, today, yesterday, algiers('2026-12-05T16:00:00')).running).toBe(false);
  });
});

describe('settings', () => {
  const MWL: CalcSettings = { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude: 'auto' };
  const JUN21 = { year: 2026, month: 6, day: 21 };

  test('a method that does not exist is refused, with its name', () => {
    expect(() => computeDayOn(ALGIERS, { ...ALGERIA, method: 'Tehran' as MethodId }, DEC5)).toThrow(RangeError);
    expect(() => computeDayOn(ALGIERS, { ...ALGERIA, method: 'Tehran' as MethodId }, DEC5)).toThrow('Tehran');
  });

  test('a high-latitude rule that does not exist is refused', () => {
    expect(() => computeDayOn(ALGIERS, { ...ALGERIA, highLatitude: 'never' as HighLatId }, DEC5)).toThrow(RangeError);
  });

  test.each(METHODS)('%s gives six times in order at Algiers, on whole minutes', (method) => {
    const day = computeDayOn(ALGIERS, { ...ALGERIA, method }, DEC5);
    const instants = PRAYERS.map((key) => day.times[key].getTime());
    expect(day.missing).toEqual([]);
    expect(instants).toEqual([...instants].sort((a, b) => a - b));
    expect(instants.map((ms) => ms % 60_000)).toEqual([0, 0, 0, 0, 0, 0]);
  });

  test('the user’s minutes are rounded to whole minutes and held to the limit', () => {
    const base = computeDayOn(ALGIERS, ALGERIA, DEC5);
    const moved = computeDayOn(
      ALGIERS,
      { ...ALGERIA, prayerOffsets: { fajr: 45, sunrise: -90, dhuhr: 12.6, asr: -0.4, maghrib: NaN, isha: -7 } },
      DEC5,
    );
    const minutes = PRAYERS.map((key) => (moved.times[key].getTime() - base.times[key].getTime()) / 60_000);
    expect(minutes).toEqual([OFFSET_LIMIT, -OFFSET_LIMIT, 13, 0, 0, -7]);
  });

  test('Umm al-Qura: Isha 120 minutes after Maghrib through Ramadan, 90 before and after', () => {
    const calc: CalcSettings = { method: 'UmmAlQura', madhab: 'shafi', highLatitude: 'auto' };
    const gap = (year: number, month: number, day: number) => {
      const { times } = computeDayOn(MAKKAH, calc, { year, month, day });
      return (times.isha.getTime() - times.maghrib.getTime()) / 60_000;
    };
    // Ramadan 1447 on the Umm al-Qura calendar: 18 February to 19 March 2026.
    expect([gap(2026, 2, 17), gap(2026, 2, 18), gap(2026, 3, 5), gap(2026, 3, 19), gap(2026, 3, 20)]).toEqual([90, 120, 120, 120, 90]);
  });

  test('Qatar keeps its 90 minutes in Ramadan: the longer Isha is Umm al-Qura’s alone', () => {
    const { times } = computeDayOn(MAKKAH, { method: 'Qatar', madhab: 'shafi', highLatitude: 'auto' }, { year: 2026, month: 3, day: 5 });
    expect(times.isha.getTime() - times.maghrib.getTime()).toBe(90 * 60_000);
  });

  test('Singapore rounds up where the others round to the nearest minute: Dhuhr is never earlier', () => {
    const place: Place = { latitude: 1.3521, longitude: 103.8198, timeZone: 'Asia/Singapore' };
    for (let day = 1; day <= 28; day++) {
      const ymd = { year: 2026, month: 2, day };
      // Karachi has the same minute added to Dhuhr, and rounds to the nearest.
      const up = computeDayOn(place, { method: 'Singapore', madhab: 'shafi', highLatitude: 'auto' }, ymd).times.dhuhr.getTime();
      const nearest = computeDayOn(place, { method: 'Karachi', madhab: 'shafi', highLatitude: 'auto' }, ymd).times.dhuhr.getTime();
      expect([0, 60_000]).toContain(up - nearest);
    }
  });

  describe('"auto" picks the high-latitude rule from the latitude', () => {
    const same = (place: Place, rule: HighLatId) =>
      expect(computeDayOn(place, MWL, JUN21).times).toEqual(computeDayOn(place, { ...MWL, highLatitude: rule }, JUN21).times);

    test('beyond 48° north: the angle-based share of the night', () => {
      for (const place of [PARIS, LONDON, OSLO]) same(place, 'twilightangle');
      expect(computeDayOn(LONDON, MWL, JUN21).times.fajr).not.toEqual(
        computeDayOn(LONDON, { ...MWL, highLatitude: 'middleofthenight' }, JUN21).times.fajr,
      );
    });

    test('beyond 48° south too', () => {
      const ushuaia: Place = { latitude: -54.8019, longitude: -68.303 };
      const DEC21 = { year: 2026, month: 12, day: 21 };
      expect(computeDayOn(ushuaia, MWL, DEC21).times).toEqual(
        computeDayOn(ushuaia, { ...MWL, highLatitude: 'twilightangle' }, DEC21).times,
      );
      expect(computeDayOn(ushuaia, MWL, DEC21).times.fajr).not.toEqual(
        computeDayOn(ushuaia, { ...MWL, highLatitude: 'middleofthenight' }, DEC21).times.fajr,
      );
    });

    test('up to 48° (included): half the night', () => {
      same(ALGIERS, 'middleofthenight');
      same({ latitude: 48, longitude: 11.5 }, 'middleofthenight');
      same({ latitude: -48, longitude: 11.5 }, 'middleofthenight');
    });
  });

  test('Paris in June at 12°: the angle is reached, and "auto" moves Fajr by minutes only', () => {
    const france: CalcSettings = { method: 'france', madhab: 'shafi', highLatitude: 'auto' };
    const auto = computeDayOn(PARIS, france, JUN21).times.fajr.getTime();
    const bare = computeDayOn(PARIS, { ...france, highLatitude: 'middleofthenight' }, JUN21).times.fajr.getTime();
    expect((auto - bare) / 60_000).toBeGreaterThanOrEqual(0);
    expect((auto - bare) / 60_000).toBeLessThanOrEqual(10);
  });

  test('ALERT_PRAYERS are the five prayers: everything but sunrise', () => {
    expect(ALERT_PRAYERS).toEqual(PRAYERS.filter((key) => key !== 'sunrise'));
  });
});

describe('the place’s own day', () => {
  test('placeZone: the place’s zone when the phone knows it', () => {
    expect(placeZone(MAKKAH)).toBe('Asia/Riyadh');
    expect(placeZone({ latitude: 0, longitude: 0 })).toBeUndefined();
    expect(placeZone({ latitude: 0, longitude: 0, timeZone: 'Mars/Olympus_Mons' })).toBeUndefined();
    expect(placeZone(null)).toBeUndefined();
    expect(placeZone(undefined)).toBeUndefined();
  });

  test('placeToday: the calendar day at the place, not on the phone', () => {
    const at = new Date('2026-12-05T21:30:00Z'); // 22:30 in Algiers, 00:30 the next day in Makkah
    expect(placeToday(MAKKAH, at)).toEqual({ year: 2026, month: 12, day: 6 });
    expect(placeToday(ALGIERS, at)).toEqual(DEC5);
    // No zone: the phone's clock (Algiers in these tests).
    expect(placeToday({ latitude: 21.4225, longitude: 39.8262 }, at)).toEqual(DEC5);
    const now = placeToday(ALGIERS);
    expect(now.year).toBeGreaterThanOrEqual(2026);
  });

  test('computeDay is computeDayOn for the day the instant falls on at the place', () => {
    const calc: CalcSettings = { method: 'UmmAlQura', madhab: 'shafi', highLatitude: 'auto' };
    const at = new Date('2026-12-05T21:30:00Z');
    const day = computeDay(MAKKAH, calc, at);
    expect(day.ymd).toEqual({ year: 2026, month: 12, day: 6 });
    expect(day).toEqual(computeDayOn(MAKKAH, calc, { year: 2026, month: 12, day: 6 }));
    // `date` carries the place's year, month and day at the phone's local noon.
    expect([day.date.getFullYear(), day.date.getMonth() + 1, day.date.getDate(), day.date.getHours()]).toEqual([2026, 12, 6, 12]);
  });

  test('isJumuah: Friday at the place', () => {
    // Thursday 3 December 2026, 21:30 UTC: already Friday in Makkah, still Thursday in Algiers.
    const at = new Date('2026-12-03T21:30:00Z');
    expect(isJumuah(at, 'Asia/Riyadh')).toBe(true);
    expect(isJumuah(at, 'Africa/Algiers')).toBe(false);
    expect(isJumuah(at)).toBe(false);
    expect(isJumuah(new Date('2026-12-04T11:30:00Z'))).toBe(true);
    expect(isJumuah(new Date('2026-12-05T11:30:00Z'), 'Asia/Riyadh')).toBe(false);
  });

  test('addDays keeps the clock time and crosses months and years', () => {
    const from = new Date(2026, 11, 30, 18, 45);
    const later = addDays(from, 3);
    expect([later.getFullYear(), later.getMonth() + 1, later.getDate(), later.getHours(), later.getMinutes()]).toEqual([
      2027, 1, 2, 18, 45,
    ]);
    expect(addDays(from, -30).getDate()).toBe(30);
    expect(addDays(from, -30).getMonth() + 1).toBe(11);
    // The Date passed in is not changed.
    expect(from.getDate()).toBe(30);
  });
});

describe('defaultMethodFor', () => {
  test.each([
    ['DZ', 'algeria', 'shafi'],
    ['MA', 'morocco', 'shafi'],
    ['TN', 'tunisia', 'shafi'],
    ['FR', 'france', 'shafi'],
    ['BE', 'france', 'shafi'],
    ['SA', 'UmmAlQura', 'shafi'],
    ['EG', 'Egyptian', 'shafi'],
    ['PK', 'Karachi', 'hanafi'],
    ['IN', 'Karachi', 'hanafi'],
    ['BD', 'Karachi', 'hanafi'],
    ['AF', 'Karachi', 'hanafi'],
    // The Diyanet timetable uses the standard Asr.
    ['TR', 'Turkey', 'shafi'],
    ['AE', 'Dubai', 'shafi'],
    ['KW', 'Kuwait', 'shafi'],
    ['QA', 'Qatar', 'shafi'],
    ['SG', 'Singapore', 'shafi'],
    ['MY', 'Singapore', 'shafi'],
    ['ID', 'Singapore', 'shafi'],
    ['US', 'NorthAmerica', 'shafi'],
    ['CA', 'NorthAmerica', 'shafi'],
    ['GB', 'MoonsightingCommittee', 'shafi'],
  ])('%s: %s, %s', (region, method, madhab) => {
    expect(defaultMethodFor(region)).toEqual({ method, madhab });
  });

  test.each([undefined, null, '', 'ZZ', 'dz'])('%p: the Muslim World League', (region) => {
    expect(defaultMethodFor(region)).toEqual({ method: 'MuslimWorldLeague', madhab: 'shafi' });
  });

  // Regression (8 Dec 2026): the table was a plain object, so a "region" named like something every object
  // inherits ("constructor", "toString") came back with a function in place of a method.
  test.each(['constructor', 'toString', '__proto__', 'hasOwnProperty'])('%p is no region: the Muslim World League', (region) => {
    expect(defaultMethodFor(region)).toEqual({ method: 'MuslimWorldLeague', madhab: 'shafi' });
  });

  test('every default is a method the package offers', () => {
    for (const region of ['DZ', 'MA', 'TN', 'FR', 'SA', 'EG', 'PK', 'TR', 'AE', 'KW', 'QA', 'SG', 'US', 'GB', 'ZZ']) {
      expect(METHODS).toContain(defaultMethodFor(region).method);
    }
  });
});

describe('where the sun gives no times', () => {
  const calc: CalcSettings = { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude: 'auto' };
  const DEC21 = { year: 2026, month: 12, day: 21 };
  const polarNight = computeDayOn(TROMSO, calc, DEC21);

  test('Tromsø under the midnight sun: the same, Fajr and Isha from the nearest latitude', () => {
    const day = computeDayOn(TROMSO, calc, { year: 2026, month: 6, day: 21 });
    expect(day.missing).toEqual(['sunrise', 'maghrib']);
    expect(day.times.fajr.getTime()).toBeLessThan(day.times.dhuhr.getTime());
    expect(day.times.isha.getTime()).toBeGreaterThan(day.times.asr.getTime());
    expect(hm(day.lastThird)).toBe('NaN');
  });

  test('27 November 2026 is the last day the sun rises: the night that follows it still has its middle', () => {
    const last = computeDayOn(TROMSO, calc, { year: 2026, month: 11, day: 27 });
    expect(last.missing).toEqual([]);
    expect(last.midnight.getTime()).toBeGreaterThan(last.times.maghrib.getTime());
    expect(last.lastThird.getTime()).toBeGreaterThan(last.midnight.getTime());
    const first = computeDayOn(TROMSO, calc, { year: 2026, month: 11, day: 28 });
    expect(first.missing).toEqual(['sunrise', 'maghrib']);
    expect(hm(first.midnight)).toBe('NaN');
  });

  test('a prayer the sun does not give is not known, started or in progress on its sheet', () => {
    const noon = new Date('2026-12-21T12:00:00Z');
    const sheet = prayerOnSheet('maghrib', 0, polarNight, () => polarNight, noon);
    expect(sheet).toMatchObject({ known: false, started: false, running: false, lastNight: false });
  });

  test('Isha with no middle of the night to end it stays in progress once it has started', () => {
    expect(hm(polarNight.midnight)).toBe('NaN');
    const after = new Date(polarNight.times.isha.getTime() + 60_000);
    expect(prayerOnSheet('isha', 0, polarNight, () => polarNight, after)).toMatchObject({ known: true, started: true, running: true });
  });

  test('currentAndNext skips the missing times', () => {
    const live = currentAndNext(TROMSO, calc, new Date('2026-12-21T12:00:00Z'));
    expect(['dhuhr', 'asr']).toContain(live.current);
    expect(live.next.key).not.toBe('maghrib');
    expect(live.next.time.getTime()).toBeGreaterThan(Date.parse('2026-12-21T12:00:00Z'));
  });

  test('a place without coordinates: nothing to show, and nothing thrown', () => {
    const nowhere: Place = { latitude: NaN, longitude: NaN };
    const day = computeDayOn(nowhere, calc, DEC21);
    expect(day.missing).toEqual(PRAYERS);
    const live = currentAndNext(nowhere, calc, new Date('2026-12-21T12:00:00Z'));
    expect(live.current).toBe('isha');
    expect(live.next.key).toBe('dhuhr');
    expect(hm(live.currentStart)).toBe('NaN');
    expect(hm(live.next.time)).toBe('NaN');
    expect(iqamaWindow(live, { isha: 10 }, new Date('2026-12-21T12:00:00Z'))).toBeNull();
  });

  test('currentAndNext defaults to now', () => {
    const live = currentAndNext(ALGIERS, ALGERIA);
    expect(PRAYERS).toContain(live.current);
    expect(live.next.time.getTime()).toBeGreaterThan(Date.now() - 1000);
    expect(live.currentStart.getTime()).toBeLessThanOrEqual(Date.now());
  });
});

describe('Qibla', () => {
  // Reference: great-circle initial bearing and haversine distance, worked out separately (105.41°, 3926 km).
  test('bearing and distance from Algiers', () => {
    expect(qiblaBearing(ALGIERS)).toBeCloseTo(105.41, 1);
    expect(Math.round(distanceToKaaba(ALGIERS))).toBe(3926);
  });

  test('the bearing is the start of the great circle to the Kaaba (the navigator’s formula)', () => {
    const KAABA = { latitude: 21.4225241, longitude: 39.8261818 };
    const rad = (degrees: number) => (degrees * Math.PI) / 180;
    const initialBearing = (from: { latitude: number; longitude: number }) => {
      const east = rad(KAABA.longitude - from.longitude);
      const y = Math.sin(east) * Math.cos(rad(KAABA.latitude));
      const x =
        Math.cos(rad(from.latitude)) * Math.sin(rad(KAABA.latitude)) -
        Math.sin(rad(from.latitude)) * Math.cos(rad(KAABA.latitude)) * Math.cos(east);
      return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
    };
    for (const place of [
      ALGIERS,
      PARIS,
      LONDON,
      OSLO,
      TROMSO,
      { latitude: -33.8688, longitude: 151.2093 },
      { latitude: 40.7128, longitude: -74.006 },
      { latitude: -6.2088, longitude: 106.8456 },
    ]) {
      expect(qiblaBearing(place)).toBeCloseTo(initialBearing(place), 8);
    }
  });

  test('due south from the north of the Kaaba, due north from its south, east and west along its parallel’s great circle', () => {
    expect(qiblaBearing({ latitude: 60, longitude: 39.8261818 })).toBeCloseTo(180, 6);
    expect(qiblaBearing({ latitude: -30, longitude: 39.8261818 })).toBeCloseTo(0, 6);
    expect(qiblaBearing({ latitude: 0, longitude: 0 })).toBeGreaterThan(0);
    expect(qiblaBearing({ latitude: 0, longitude: 0 })).toBeLessThan(90);
    expect(qiblaBearing({ latitude: 0, longitude: 80 })).toBeGreaterThan(270);
  });

  test('distanceKm: nothing to itself, a quarter of the globe along the equator, the same both ways', () => {
    expect(distanceKm(ALGIERS, ALGIERS)).toBe(0);
    expect(distanceKm({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 90 })).toBeCloseTo((6371 * Math.PI) / 2, 6);
    expect(distanceKm(ALGIERS, MAKKAH)).toBeCloseTo(distanceKm(MAKKAH, ALGIERS), 9);
    expect(distanceToKaaba({ latitude: 21.422487, longitude: 39.826206 })).toBe(0);
    // Algiers to Paris: about 1,345 km.
    expect(distanceKm(ALGIERS, PARIS)).toBeGreaterThan(1335);
    expect(distanceKm(ALGIERS, PARIS)).toBeLessThan(1355);
  });
});
