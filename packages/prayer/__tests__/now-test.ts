import {
  ALERT_PRAYERS,
  type CalcSettings,
  computeDayOn,
  currentAndNext,
  currentWindow,
  type DayTimes,
  isInPrayerWindow,
  minutesUntil,
  nextPrayer,
  prayerOnSheet,
  type PrayerKey,
  PRAYERS,
  progressBetween,
} from '../src';
import { ALGERIA, ALGIERS, algiers, hm, LONDON, TROMSO } from './support/places';

const DEC5 = { year: 2026, month: 12, day: 5 };
const LEAGUE: CalcSettings = { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude: 'auto' };

describe('minutesUntil', () => {
  const asr = new Date('2026-12-05T14:13:00Z');

  test('whole minutes, rounded up while there is time left', () => {
    expect(minutesUntil(asr, new Date('2026-12-05T12:00:00Z'))).toBe(133);
    expect(minutesUntil(asr, new Date('2026-12-05T14:12:30Z'))).toBe(1);
    expect(minutesUntil(asr, new Date('2026-12-05T14:12:59.999Z'))).toBe(1);
    expect(minutesUntil(asr, new Date('2026-12-05T14:13:00Z'))).toBe(0);
  });

  test('past the time: 0 for the first minute (never −0), then negative', () => {
    expect(Object.is(minutesUntil(asr, new Date('2026-12-05T14:13:30Z')), 0)).toBe(true);
    expect(minutesUntil(asr, new Date('2026-12-05T14:14:00Z'))).toBe(-1);
    expect(minutesUntil(asr, new Date('2026-12-05T14:20:00Z'))).toBe(-7);
  });

  test('a time the sun does not give: NaN', () => {
    expect(minutesUntil(new Date(NaN), new Date('2026-12-05T14:20:00Z'))).toBeNaN();
  });

  test('"now" is the default', () => {
    expect(minutesUntil(new Date(Date.now() + 10 * 60_000 - 5_000))).toBe(10);
  });
});

describe('progressBetween', () => {
  const dhuhr = new Date('2026-12-05T11:40:00Z');
  const asr = new Date('2026-12-05T14:13:00Z');

  test('from 0 to 1, held at the ends', () => {
    expect(progressBetween(dhuhr, asr, dhuhr)).toBe(0);
    expect(progressBetween(dhuhr, asr, new Date('2026-12-05T12:56:30Z'))).toBe(0.5);
    expect(progressBetween(dhuhr, asr, asr)).toBe(1);
    expect(progressBetween(dhuhr, asr, new Date('2026-12-05T15:00:00Z'))).toBe(1);
    expect(progressBetween(dhuhr, asr, new Date('2026-12-05T10:00:00Z'))).toBe(0);
  });

  test('no span to measure: 0', () => {
    expect(progressBetween(asr, dhuhr, new Date('2026-12-05T12:00:00Z'))).toBe(0);
    expect(progressBetween(asr, asr, asr)).toBe(0);
    expect(progressBetween(new Date(NaN), asr, dhuhr)).toBe(0);
    expect(progressBetween(dhuhr, new Date(NaN), dhuhr)).toBe(0);
  });

  test('"now" is the default', () => {
    expect(progressBetween(new Date(Date.now() - 60_000), new Date(Date.now() + 60_000))).toBeCloseTo(0.5, 2);
  });
});

describe('nextPrayer', () => {
  const next = (clock: string, prayers?: PrayerKey[]) => {
    const found = nextPrayer(ALGIERS, ALGERIA, algiers(clock), prayers);
    return found && `${found.key} ${found.time.toISOString()}`;
  };
  const at = (clock: string) => algiers(clock).toISOString();

  test('the five prayers only: sunrise is passed over', () => {
    expect(next('2026-12-05T07:00:00')).toBe(`dhuhr ${at('2026-12-05T12:40:00')}`);
    expect(next('2026-12-05T05:00:00')).toBe(`fajr ${at('2026-12-05T06:13:00')}`);
    expect(next('2026-12-05T13:00:00')).toBe(`asr ${at('2026-12-05T15:13:00')}`);
  });

  test('after Isha: tomorrow’s Fajr', () => {
    expect(next('2026-12-05T22:00:00')).toBe(`fajr ${at('2026-12-06T06:14:00')}`);
  });

  test('a prayer at this very instant is not "next"', () => {
    expect(next('2026-12-05T15:13:00')).toBe(`maghrib ${at('2026-12-05T17:34:00')}`);
  });

  test('a subset: the next Maghrib, the next sunrise', () => {
    expect(next('2026-12-05T22:00:00', ['maghrib'])).toBe(`maghrib ${at('2026-12-06T17:34:00')}`);
    expect(next('2026-12-05T07:00:00', ['sunrise'])).toBe(`sunrise ${at('2026-12-05T07:45:00')}`);
    expect(next('2026-12-05T07:00:00', [...PRAYERS])).toBe(`sunrise ${at('2026-12-05T07:45:00')}`);
  });

  test('with all six times it is the "next" of currentAndNext', () => {
    for (let hour = 0; hour < 48; hour += 0.75) {
      const now = new Date(algiers('2026-06-20T00:00:00').getTime() + hour * 3_600_000);
      for (const [place, settings] of [
        [ALGIERS, ALGERIA],
        [LONDON, LEAGUE],
      ] as const) {
        expect(nextPrayer(place, settings, now, PRAYERS)).toEqual(currentAndNext(place, settings, now).next);
      }
    }
  });

  test('London in June: an Isha after midnight belongs to the day before, and is found', () => {
    const settings: CalcSettings = { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude: 'middleofthenight' };
    // Isha of 21 June is at 01:02 on the 22nd, London time.
    const found = nextPrayer(LONDON, settings, new Date('2026-06-21T23:30:00Z'));
    expect(found && [found.key, hm(found.time, 'Europe/London')]).toEqual(['isha', '01:02']);
  });

  test('nothing to find: no prayers asked for, or only times the sun does not give', () => {
    expect(nextPrayer(ALGIERS, ALGERIA, algiers('2026-12-05T07:00:00'), [])).toBeNull();
    expect(nextPrayer(TROMSO, LEAGUE, new Date('2026-12-21T12:00:00Z'), ['maghrib'])).toBeNull();
    expect(nextPrayer(TROMSO, LEAGUE, new Date('2026-12-21T12:00:00Z'))?.key).toBe('isha');
  });

  test('"now" and the five prayers are the defaults', () => {
    const found = nextPrayer(ALGIERS, ALGERIA);
    expect(found && ALERT_PRAYERS.includes(found.key) && found.time.getTime() > Date.now() - 1000).toBe(true);
  });
});

describe('isInPrayerWindow', () => {
  const day = computeDayOn(ALGIERS, ALGERIA, DEC5);
  const inside = (prayer: PrayerKey, clock: string) => isInPrayerWindow(prayer, day, algiers(`2026-12-05T${clock}:00`));

  test('from the prayer’s time (included) to the next one (excluded)', () => {
    expect([
      inside('dhuhr', '12:39'),
      inside('dhuhr', '12:40'),
      inside('dhuhr', '13:00'),
      inside('dhuhr', '15:12'),
      inside('dhuhr', '15:13'),
    ]).toEqual([false, true, true, true, false]);
    expect(inside('asr', '13:00')).toBe(false);
    expect([inside('fajr', '06:30'), inside('fajr', '07:45')]).toEqual([true, false]);
  });

  test('Isha until the middle of the night', () => {
    expect([inside('isha', '18:58'), inside('isha', '23:53'), inside('isha', '23:54')]).toEqual([true, true, false]);
  });

  test('exactly one of the six windows holds at any time from Fajr to the middle of the night', () => {
    for (let minute = 0; minute < 24 * 60; minute += 7) {
      const now = new Date(algiers('2026-12-05T00:00:00').getTime() + minute * 60_000);
      const holding = PRAYERS.filter((key) => isInPrayerWindow(key, day, now));
      expect(holding).toHaveLength(now >= day.times.fajr && now < day.midnight ? 1 : 0);
    }
  });

  test('it is the "running" of prayerOnSheet', () => {
    const yesterday = () => computeDayOn(ALGIERS, ALGERIA, { year: 2026, month: 12, day: 4 });
    for (const clock of ['07:00', '12:40', '16:00', '20:00', '23:59']) {
      const now = algiers(`2026-12-05T${clock}:00`);
      for (const key of PRAYERS) expect(isInPrayerWindow(key, day, now)).toBe(prayerOnSheet(key, 0, day, yesterday, now).running);
    }
  });

  test('a prayer the sun does not give is never in progress; one without an end is, from its time on', () => {
    const polar = computeDayOn(TROMSO, LEAGUE, { year: 2026, month: 12, day: 21 });
    expect(isInPrayerWindow('maghrib', polar, new Date('2026-12-21T15:00:00Z'))).toBe(false);
    // Asr has a time, Maghrib (its end) has none.
    expect(isInPrayerWindow('asr', polar, new Date(polar.times.asr.getTime() + 60_000))).toBe(true);
    expect(isInPrayerWindow('asr', polar, new Date(polar.times.asr.getTime() - 60_000))).toBe(false);
  });

  test('"now" is the default', () => {
    const always: DayTimes = { ...day, times: { ...day.times, dhuhr: new Date(0), asr: new Date(8.64e15) } };
    expect(isInPrayerWindow('dhuhr', always)).toBe(true);
  });
});

describe('currentWindow', () => {
  test('Dhuhr in progress, until Asr', () => {
    const window = currentWindow(ALGIERS, ALGERIA, algiers('2026-12-05T13:00:00'));
    expect([window.key, hm(window.start), hm(window.end), window.remaining / 60_000, window.ended]).toEqual([
      'dhuhr',
      '12:40',
      '15:13',
      133,
      false,
    ]);
  });

  test('between sunrise and Dhuhr the time in progress is sunrise', () => {
    const window = currentWindow(ALGIERS, ALGERIA, algiers('2026-12-05T10:00:00'));
    expect([window.key, hm(window.start), hm(window.end)]).toEqual(['sunrise', '07:45', '12:40']);
  });

  test('Isha in the evening: until the middle of the night', () => {
    const window = currentWindow(ALGIERS, ALGERIA, algiers('2026-12-05T20:00:00'));
    expect([window.key, hm(window.start), hm(window.end), window.remaining / 60_000, window.ended]).toEqual([
      'isha',
      '18:58',
      '23:54',
      234,
      false,
    ]);
  });

  test('Isha between the middle of the night and midnight on the clock: ended, nothing left', () => {
    const window = currentWindow(ALGIERS, ALGERIA, algiers('2026-12-05T23:56:00'));
    expect([window.key, hm(window.end), window.remaining, window.ended]).toEqual(['isha', '23:54', 0, true]);
  });

  test('after midnight on the clock, the Isha in progress is last night’s, and so is its end', () => {
    const window = currentWindow(ALGIERS, ALGERIA, algiers('2026-12-05T01:00:00'));
    expect([window.key, window.start.toISOString(), window.end.toISOString(), window.remaining, window.ended]).toEqual([
      'isha',
      algiers('2026-12-04T18:58:00').toISOString(),
      algiers('2026-12-04T23:54:00').toISOString(),
      0,
      true,
    ]);
  });

  test('it agrees with currentAndNext on the key, the start and (but for Isha) the end', () => {
    for (let hour = 0; hour < 24; hour += 0.5) {
      const now = new Date(algiers('2026-12-05T00:00:00').getTime() + hour * 3_600_000);
      const live = currentAndNext(ALGIERS, ALGERIA, now);
      const window = currentWindow(ALGIERS, ALGERIA, now);
      expect([window.key, window.start]).toEqual([live.current, live.currentStart]);
      if (live.current !== 'isha')
        expect([window.end, window.remaining]).toEqual([live.next.time, live.next.time.getTime() - now.getTime()]);
    }
  });

  test('no sunset, no middle of the night: Isha has no end', () => {
    const window = currentWindow(TROMSO, LEAGUE, new Date('2026-12-21T18:00:00Z'));
    expect([window.key, String(window.end), window.ended]).toEqual(['isha', 'Invalid Date', false]);
    expect(window.remaining).toBeNaN();
  });

  test('"now" is the default', () => {
    expect(PRAYERS).toContain(currentWindow(ALGIERS, ALGERIA).key);
  });
});
