import {
  computeDayOn,
  fastingTimes,
  IMSAK_MINUTES,
  imsakTime,
  isValidTime,
  nightParts,
  PRAYERS,
  prayerWindow,
  shiftYmd,
  type Ymd,
} from '../src';
import { ALGERIA, ALGIERS, GRID_PLACES, hm, LONDON, TROMSO } from './support/places';

const DEC5: Ymd = { year: 2026, month: 12, day: 5 };

describe('nightParts', () => {
  test('the middle and the last third of a night', () => {
    const night = nightParts(new Date('2026-12-05T16:34:00Z'), new Date('2026-12-06T05:14:00Z'));
    expect(night.start.toISOString()).toBe('2026-12-05T16:34:00.000Z');
    expect(night.end.toISOString()).toBe('2026-12-06T05:14:00.000Z');
    expect(night.midnight.toISOString()).toBe('2026-12-05T22:54:00.000Z');
    expect(night.lastThird.toISOString()).toBe('2026-12-06T01:01:00.000Z');
  });

  test('to the nearest minute', () => {
    // A night of 601 minutes: its middle is at 300.5 (rounded up), its last third starts at 400.67.
    const night = nightParts(new Date('2026-01-01T17:00:00Z'), new Date('2026-01-02T03:01:00Z'));
    expect(night.midnight.toISOString()).toBe('2026-01-01T22:01:00.000Z');
    expect(night.lastThird.toISOString()).toBe('2026-01-01T23:41:00.000Z');
  });

  test('it is what computeDayOn gives for the night after each day, everywhere', () => {
    for (const place of GRID_PLACES) {
      for (const ymd of [DEC5, { year: 2026, month: 6, day: 21 }]) {
        const today = computeDayOn(place, ALGERIA, ymd);
        if (today.missing.length) continue;
        const tomorrow = computeDayOn(place, ALGERIA, shiftYmd(ymd, 1));
        const night = nightParts(today.times.maghrib, tomorrow.times.fajr);
        expect(night.midnight).toEqual(today.midnight);
        expect(night.lastThird).toEqual(today.lastThird);
      }
    }
  });

  test('no sunset, no night', () => {
    const night = nightParts(new Date(NaN), new Date('2026-12-06T05:14:00Z'));
    expect([isValidTime(night.midnight), isValidTime(night.lastThird)]).toEqual([false, false]);
    const endless = nightParts(new Date('2026-12-05T16:34:00Z'), new Date(NaN));
    expect([isValidTime(endless.midnight), isValidTime(endless.lastThird)]).toEqual([false, false]);
  });
});

describe('imsakTime', () => {
  const fajr = new Date('2026-02-19T05:02:00Z');

  test('ten minutes before Fajr unless told otherwise', () => {
    expect(IMSAK_MINUTES).toBe(10);
    expect(imsakTime(fajr).toISOString()).toBe('2026-02-19T04:52:00.000Z');
    expect(imsakTime(fajr, 15).toISOString()).toBe('2026-02-19T04:47:00.000Z');
    expect(imsakTime(fajr, 0).toISOString()).toBe('2026-02-19T05:02:00.000Z');
  });

  test('no Fajr, no imsak; the Fajr passed in is not changed', () => {
    expect(isValidTime(imsakTime(new Date(NaN)))).toBe(false);
    imsakTime(fajr, 20);
    expect(fajr.toISOString()).toBe('2026-02-19T05:02:00.000Z');
  });
});

describe('fastingTimes', () => {
  test('a day of Ramadan 1447 in Algiers', () => {
    const day = computeDayOn(ALGIERS, ALGERIA, { year: 2026, month: 2, day: 19 });
    const fast = fastingTimes(day);
    expect([hm(fast.imsak), hm(fast.fajr), hm(fast.iftar), fast.duration / 60_000]).toEqual(['05:55', '06:05', '18:35', 750]);
    expect(fast.fajr).toBe(day.times.fajr);
    expect(fast.iftar).toBe(day.times.maghrib);
    expect(hm(fastingTimes(day, 20).imsak)).toBe('05:45');
    expect(hm(fastingTimes(day, 0).imsak)).toBe('06:05');
  });

  test('a day without a sunset has no iftar and no length', () => {
    const fast = fastingTimes(computeDayOn(TROMSO, ALGERIA, { year: 2026, month: 6, day: 21 }));
    expect(isValidTime(fast.iftar)).toBe(false);
    expect(fast.duration).toBeNaN();
    expect(isValidTime(fast.imsak)).toBe(isValidTime(fast.fajr));
  });
});

describe('prayerWindow and isValidTime', () => {
  const day = computeDayOn(ALGIERS, ALGERIA, DEC5);

  test('each time runs until the next, and Isha until the middle of the night', () => {
    expect(PRAYERS.map((key) => `${key} ${hm(prayerWindow(key, day).start)}–${hm(prayerWindow(key, day).end)}`)).toEqual([
      'fajr 06:13–07:45',
      'sunrise 07:45–12:40',
      'dhuhr 12:40–15:13',
      'asr 15:13–17:34',
      'maghrib 17:34–18:58',
      'isha 18:58–23:54',
    ]);
    expect(prayerWindow('isha', day).end).toBe(day.midnight);
  });

  test('times the sun does not give stay Invalid Dates', () => {
    const polar = computeDayOn(
      TROMSO,
      { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude: 'auto' },
      { year: 2026, month: 12, day: 21 },
    );
    expect(isValidTime(polar.times.fajr)).toBe(true);
    expect(isValidTime(polar.times.maghrib)).toBe(false);
    expect(isValidTime(prayerWindow('asr', polar).end)).toBe(false);
    expect(isValidTime(prayerWindow('isha', polar).end)).toBe(false);
  });

  test('isValidTime: only a Date that holds an instant', () => {
    expect(isValidTime(new Date(0))).toBe(true);
    for (const value of [new Date(NaN), undefined, null, 0, '2026-12-05', {}]) expect(isValidTime(value)).toBe(false);
  });

  test('Isha after midnight in a London summer still ends at the middle of its own night', () => {
    const june = computeDayOn(
      LONDON,
      { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude: 'twilightangle' },
      { year: 2026, month: 6, day: 21 },
    );
    const { start, end } = prayerWindow('isha', june);
    expect([hm(start, 'Europe/London'), hm(end, 'Europe/London')]).toEqual(['23:27', hm(june.midnight, 'Europe/London')]);
  });
});
