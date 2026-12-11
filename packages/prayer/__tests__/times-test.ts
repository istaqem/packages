import { shiftYmd } from '../src';
import { type DayRules, type NightRule, prayerTimesOn, toMinute } from '../src/times';

const utc = (iso: string) => new Date(`${iso}Z`).getTime();
const valid = (date: Date) => !isNaN(date.getTime());

/** The Muslim World League's angles, with nothing added. */
const RULES: DayRules = {
  fajrAngle: 18,
  ishaAngle: 17,
  ishaInterval: 0,
  asrShadow: 1,
  nightRule: 'middleofthenight',
  seasonal: false,
  roundUp: false,
  minutes: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
};
const SEASONAL: DayRules = { ...RULES, ishaAngle: 18, seasonal: true };

const ALGIERS = [36.7538, 3.0588] as const;
const EDINBURGH = [55.9533, -3.1883] as const;
const TROMSO = [69.6492, 18.9553] as const;
const DEC5 = { year: 2026, month: 12, day: 5 };
const JUN21 = { year: 2026, month: 6, day: 21 };
const DEC21 = { year: 2026, month: 12, day: 21 };

describe('toMinute', () => {
  test('to the nearest minute: 29 seconds go down, 30 go up', () => {
    expect(toMinute(utc('2026-12-05T17:31:29')).toISOString()).toBe('2026-12-05T17:31:00.000Z');
    expect(toMinute(utc('2026-12-05T17:31:30')).toISOString()).toBe('2026-12-05T17:32:00.000Z');
    expect(toMinute(utc('2026-12-05T17:31:00')).toISOString()).toBe('2026-12-05T17:31:00.000Z');
    expect(toMinute(utc('2026-12-05T23:59:45')).toISOString()).toBe('2026-12-06T00:00:00.000Z');
  });

  test('up: always the next minute, a full minute for a time already on one (as adhan-js does)', () => {
    expect(toMinute(utc('2026-12-05T17:31:01'), true).toISOString()).toBe('2026-12-05T17:32:00.000Z');
    expect(toMinute(utc('2026-12-05T17:31:59'), true).toISOString()).toBe('2026-12-05T17:32:00.000Z');
    expect(toMinute(utc('2026-12-05T17:31:00'), true).toISOString()).toBe('2026-12-05T17:32:00.000Z');
  });

  test('only the seconds move: a fraction of a second stays', () => {
    expect(toMinute(utc('2026-12-05T17:31:29.750')).toISOString()).toBe('2026-12-05T17:31:00.750Z');
  });

  test('no instant: an Invalid Date', () => {
    expect(toMinute(NaN).getTime()).toBeNaN();
  });
});

describe('prayerTimesOn', () => {
  test('six instants on whole minutes, in the order of the day', () => {
    const times = prayerTimesOn(DEC5, ...ALGIERS, RULES);
    const list = [times.fajr, times.sunrise, times.dhuhr, times.asr, times.maghrib, times.isha];
    expect(list.map((time) => time.getTime() % 60_000)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(list.map((time) => time.toISOString().slice(11, 16))).toEqual(['05:13', '06:45', '11:38', '14:13', '16:31', '17:58']);
  });

  test('the added minutes move each time on its own', () => {
    const base = prayerTimesOn(DEC5, ...ALGIERS, RULES);
    const moved = prayerTimesOn(DEC5, ...ALGIERS, { ...RULES, minutes: { fajr: -3, sunrise: 1, dhuhr: 2, asr: 0, maghrib: 3, isha: 30 } });
    const shift = (key: keyof typeof base) => (moved[key].getTime() - base[key].getTime()) / 60_000;
    expect([shift('fajr'), shift('sunrise'), shift('dhuhr'), shift('asr'), shift('maghrib'), shift('isha')]).toEqual([-3, 1, 2, 0, 3, 30]);
  });

  test('the later Asr (two shadow lengths) only moves Asr', () => {
    const one = prayerTimesOn(DEC5, ...ALGIERS, RULES);
    const two = prayerTimesOn(DEC5, ...ALGIERS, { ...RULES, asrShadow: 2 });
    expect(two.asr.getTime()).toBeGreaterThan(one.asr.getTime());
    expect({ ...two, asr: one.asr }).toEqual(one);
  });

  test('an Isha interval counts from sunset and replaces the angle', () => {
    const times = prayerTimesOn(DEC5, ...ALGIERS, { ...RULES, ishaInterval: 90 });
    expect(times.isha.getTime() - times.maghrib.getTime()).toBe(90 * 60_000);
    const other = prayerTimesOn(DEC5, ...ALGIERS, { ...RULES, ishaInterval: 90, ishaAngle: 12 });
    expect(other.isha.getTime()).toBe(times.isha.getTime());
  });

  test('rounding up never gives a time before the nearest-minute one', () => {
    const nearest = prayerTimesOn(DEC5, ...ALGIERS, RULES);
    const up = prayerTimesOn(DEC5, ...ALGIERS, { ...RULES, roundUp: true });
    for (const key of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
      const gap = up[key].getTime() - nearest[key].getTime();
      expect([0, 60_000]).toContain(gap);
    }
  });

  describe('where the sun does not sink to the angle (Edinburgh at midsummer)', () => {
    const night = (rule: NightRule) => {
      const times = prayerTimesOn(JUN21, ...EDINBURGH, { ...RULES, nightRule: rule });
      const nextSunrise = prayerTimesOn(shiftYmd(JUN21, 1), ...EDINBURGH, RULES).sunrise;
      const length = nextSunrise.getTime() - times.maghrib.getTime();
      return {
        fajr: (times.sunrise.getTime() - times.fajr.getTime()) / length,
        isha: (times.isha.getTime() - times.maghrib.getTime()) / length,
      };
    };

    test('half the night: Fajr and Isha meet in the middle', () => {
      expect(night('middleofthenight').fajr).toBeCloseTo(1 / 2, 2);
      expect(night('middleofthenight').isha).toBeCloseTo(1 / 2, 2);
    });

    test('a seventh of the night from sunrise and from sunset', () => {
      expect(night('seventhofthenight').fajr).toBeCloseTo(1 / 7, 2);
      expect(night('seventhofthenight').isha).toBeCloseTo(1 / 7, 2);
    });

    test('the angle-based share: 18/60 of the night for Fajr, 17/60 for Isha', () => {
      expect(night('twilightangle').fajr).toBeCloseTo(18 / 60, 2);
      expect(night('twilightangle').isha).toBeCloseTo(17 / 60, 2);
    });

    test('a rule that does not exist is refused', () => {
      expect(() => prayerTimesOn(JUN21, ...EDINBURGH, { ...RULES, nightRule: 'eighth' as NightRule })).toThrow(RangeError);
    });
  });

  test('an angle reached well inside the limit is left alone, whatever the rule (Algiers in December)', () => {
    // Fajr at 18° is an hour and a half before sunrise; a seventh of that 14-hour night is two hours.
    const half = prayerTimesOn(DEC5, ...ALGIERS, RULES);
    expect(prayerTimesOn(DEC5, ...ALGIERS, { ...RULES, nightRule: 'seventhofthenight' })).toEqual(half);
    expect(prayerTimesOn(DEC5, ...ALGIERS, { ...RULES, nightRule: 'twilightangle' })).toEqual(half);
  });

  test('a seventh of a short night cuts in even where the angle is reached (Algiers in June)', () => {
    const half = prayerTimesOn(JUN21, ...ALGIERS, RULES);
    const seventh = prayerTimesOn(JUN21, ...ALGIERS, { ...RULES, nightRule: 'seventhofthenight' });
    expect(seventh.fajr.getTime()).toBeGreaterThan(half.fajr.getTime());
    expect(seventh.isha.getTime()).toBeLessThan(half.isha.getTime());
    expect({ ...seventh, fajr: half.fajr, isha: half.isha }).toEqual(half);
  });

  describe('the Moonsighting Committee’s seasonal limits', () => {
    test('take the place of the night rule', () => {
      const times = prayerTimesOn(JUN21, ...ALGIERS, SEASONAL);
      for (const nightRule of ['seventhofthenight', 'twilightangle', 'not a rule' as NightRule] as const) {
        expect(prayerTimesOn(JUN21, ...ALGIERS, { ...SEASONAL, nightRule })).toEqual(times);
      }
    });

    test('from 55° north on, a short night puts Fajr and Isha a seventh of it from sunrise and sunset', () => {
      const times = prayerTimesOn(JUN21, ...EDINBURGH, SEASONAL);
      const nextSunrise = prayerTimesOn(shiftYmd(JUN21, 1), ...EDINBURGH, SEASONAL).sunrise;
      const seventh = (nextSunrise.getTime() - times.maghrib.getTime()) / 7;
      expect(Math.abs(times.sunrise.getTime() - times.fajr.getTime() - seventh)).toBeLessThan(90_000);
      expect(Math.abs(times.isha.getTime() - times.maghrib.getTime() - seventh)).toBeLessThan(90_000);
    });

    test('and a long night leaves them at the season’s minutes, nearer the sun than a seventh', () => {
      const times = prayerTimesOn(DEC21, ...EDINBURGH, SEASONAL);
      const nextSunrise = prayerTimesOn(shiftYmd(DEC21, 1), ...EDINBURGH, SEASONAL).sunrise;
      const seventh = (nextSunrise.getTime() - times.maghrib.getTime()) / 7;
      // At the winter solstice: 75 + 28.65 × 55.95 / 55 = 104 minutes before sunrise, 75 + 25.6 × 55.95 / 55 = 101 after sunset.
      expect(Math.abs((times.sunrise.getTime() - times.fajr.getTime()) / 60_000 - 104)).toBeLessThanOrEqual(1.5);
      expect(Math.abs((times.isha.getTime() - times.maghrib.getTime()) / 60_000 - 101)).toBeLessThanOrEqual(1.5);
      expect(times.sunrise.getTime() - times.fajr.getTime()).toBeLessThan(seventh);
    });

    test('at midsummer the twilight is held to the season’s minutes, the same in both hemispheres', () => {
      // At 50° the sun does not reach 18° below the horizon in midsummer: Fajr is the limit itself,
      // 75 + 48.1 × 50 / 55 = 119 minutes before sunrise.
      const north = prayerTimesOn(JUN21, 50, 0, SEASONAL);
      const south = prayerTimesOn(DEC21, -50, 0, SEASONAL);
      expect(Math.abs((north.sunrise.getTime() - north.fajr.getTime()) / 60_000 - 118.5)).toBeLessThanOrEqual(1.5);
      expect(Math.abs((south.sunrise.getTime() - south.fajr.getTime()) / 60_000 - 118.5)).toBeLessThanOrEqual(1.5);
    });

    test('the curve is continuous through the year: no jump from one day to the next', () => {
      for (const latitude of [40, -40]) {
        let previous: number | null = null;
        for (let n = 0; n < 366 + 365; n++) {
          const times = prayerTimesOn(shiftYmd({ year: 2028, month: 1, day: 1 }, n), latitude, 0, { ...SEASONAL, fajrAngle: 89 });
          // With an angle the sun never reaches, Fajr is the seasonal limit itself.
          const minutes = (times.sunrise.getTime() - times.fajr.getTime()) / 60_000;
          if (previous !== null) expect(Math.abs(minutes - previous)).toBeLessThanOrEqual(3);
          previous = minutes;
        }
      }
    });
  });

  describe('inside the polar circle', () => {
    test('polar night: no sunrise and no sunset, an Invalid Date each', () => {
      const times = prayerTimesOn(DEC21, ...TROMSO, RULES);
      expect(valid(times.sunrise)).toBe(false);
      expect(valid(times.maghrib)).toBe(false);
      expect(valid(times.dhuhr)).toBe(true);
    });

    test('with the nearest latitude, every time is the one of the first latitude where the sun rises and sets', () => {
      for (const day of [DEC21, JUN21]) {
        const near = prayerTimesOn(day, ...TROMSO, RULES, true);
        expect(Object.values(near).every(valid)).toBe(true);
        // Found here by hand: half a degree at a time towards the equator.
        let latitude = TROMSO[0];
        let found: ReturnType<typeof prayerTimesOn> | undefined;
        while (!found && latitude > 60) {
          latitude -= 0.5;
          const today = prayerTimesOn(day, latitude, TROMSO[1], RULES);
          const tomorrow = prayerTimesOn(shiftYmd(day, 1), latitude, TROMSO[1], RULES);
          if ([today.sunrise, today.maghrib, tomorrow.sunrise, tomorrow.maghrib].every(valid)) found = today;
        }
        expect(found).toBeDefined();
        expect(near).toEqual(found);
        expect(latitude).toBeGreaterThan(65);
      }
    });

    test('the same in the south, towards the equator from there', () => {
      const near = prayerTimesOn(JUN21, -77.8419, 166.6863, RULES, true);
      expect(Object.values(near).every(valid)).toBe(true);
      expect(valid(prayerTimesOn(JUN21, -77.8419, 166.6863, RULES).sunrise)).toBe(false);
    });

    test('a day with sunrise and sunset is left as it is', () => {
      expect(prayerTimesOn(DEC5, ...ALGIERS, RULES, true)).toEqual(prayerTimesOn(DEC5, ...ALGIERS, RULES));
    });

    test('no latitude to fall back on: the times stay missing, and the search ends', () => {
      // Solar noon does not depend on the latitude: Dhuhr alone is still there.
      const nowhere = prayerTimesOn(DEC21, NaN, 0, RULES, true);
      expect(
        Object.entries(nowhere)
          .filter(([, time]) => valid(time))
          .map(([key]) => key),
      ).toEqual(['dhuhr']);
      const noLongitude = prayerTimesOn(DEC21, 0, NaN, RULES, true);
      expect(Object.values(noLongitude).some(valid)).toBe(false);
    });
  });
});
