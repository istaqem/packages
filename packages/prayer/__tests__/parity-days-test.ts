/**
 * The package's own astronomy against adhan-js 4.4.6, over the calendar: every day of three years at every grid
 * place, then days, places and settings drawn at random over the whole range of the Hijri table.
 * parity-test.ts sweeps the settings.
 */
import { toHijri } from '@istaqem/hijri';

import { type CalcSettings, METHOD_RULES, METHODS, PRAYERS, shiftYmd, type Ymd } from '../src';
import { type DayRules, prayerTimesOn } from '../src/times';
import { referenceNearestLatitude } from './support/adhanReference';
import { ALL_SETTINGS, compareDay, HIGH_LATITUDES, MADHABS, newTally, seeded } from './support/parity';
import { GRID_PLACES } from './support/places';

describe('the same times as adhan-js: every day', () => {
  test(`2026, 2027 and 2028 (a leap year) day by day at ${GRID_PLACES.length} places, the settings in turn`, () => {
    const random = seeded(1448);
    const tally = newTally();
    const first: Ymd = { year: 2026, month: 1, day: 1 };
    const days = 365 + 365 + 366;
    for (const place of GRID_PLACES) {
      for (let n = 0; n < days; n++) {
        compareDay(tally, place, ALL_SETTINGS[Math.floor(random() * ALL_SETTINGS.length)], shiftYmd(first, n));
      }
    }
    expect(tally.differences).toEqual([]);
    expect(tally.days).toBe(GRID_PLACES.length * days);
    expect(tally.withMissing).toBeGreaterThan(1000);
    expect(tally.rescued).toBeGreaterThan(1000);
    expect(tally.ramadanIsha).toBeGreaterThan(50);
  }, 600_000);

  test('15,000 days, places and settings drawn at random (1938 to 2076, pole to pole)', () => {
    const random = seeded(75);
    const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
    const tally = newTally();
    const first: Ymd = { year: 1938, month: 1, day: 1 };
    const span = 139 * 365;
    for (let n = 0; n < 15_000; n++) {
      // Half the draws fall between 45° and 89.9°, north or south, where the rules have the most to do.
      const far = random() < 0.5;
      const latitude = (far ? 45 + random() * 44.9 : random() * 45) * (random() < 0.5 ? -1 : 1);
      const longitude = random() * 360 - 180;
      const offsets =
        random() < 0.5 ? undefined : Object.fromEntries(PRAYERS.map((key) => [key, Math.round((random() * 80 - 40) * 10) / 10]));
      const settings: CalcSettings = {
        method: pick(METHODS),
        madhab: pick(MADHABS),
        highLatitude: pick(HIGH_LATITUDES),
        prayerOffsets: offsets,
      };
      compareDay(tally, { latitude, longitude }, settings, shiftYmd(first, Math.floor(random() * span)));
    }
    expect(tally.differences).toEqual([]);
    expect(tally.days).toBe(15_000);
    expect(tally.withMissing).toBeGreaterThan(500);
  }, 600_000);
});

describe('the same times as adhan-js at the nearest latitude', () => {
  // computeDayOn only takes Fajr and Isha from the nearest latitude; here all six times are compared.
  test('all six times inside the polar circles, every fifth day of 2026', () => {
    const differences: string[] = [];
    let moved = 0;
    const polar = GRID_PLACES.filter((place) => Math.abs(place.latitude) > 64);
    expect(polar.length).toBeGreaterThanOrEqual(7);
    for (const place of polar) {
      for (const method of ['MuslimWorldLeague', 'MoonsightingCommittee', 'UmmAlQura', 'Singapore'] as const) {
        const { fajrAngle, ishaAngle, ishaInterval = 0, adjust, roundUp = false, seasonal = false } = METHOD_RULES[method];
        const settings: CalcSettings = { method, madhab: 'hanafi', highLatitude: 'seventhofthenight' };
        for (let n = 0; n < 365; n += 5) {
          const day = shiftYmd({ year: 2026, month: 1, day: 1 }, n);
          const ramadan = toHijri(day.year, day.month, day.day)?.hm === 9;
          const rules: DayRules = {
            fajrAngle,
            ishaAngle,
            ishaInterval: method === 'UmmAlQura' && ramadan ? 120 : ishaInterval,
            asrShadow: 2,
            nightRule: 'seventhofthenight',
            seasonal,
            roundUp,
            minutes: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, ...adjust },
          };
          const ours = prayerTimesOn(day, place.latitude, place.longitude, rules, true);
          const theirs = referenceNearestLatitude(place, settings, day);
          if (!PRAYERS.every((key) => Object.is(ours[key].getTime(), theirs[key].getTime())) && differences.length < 10) {
            differences.push(`${place.name} on ${day.year}-${day.month}-${day.day} with ${method}`);
          }
          // Days on which the nearest latitude gave a sunrise the place itself does not have.
          const own = prayerTimesOn(day, place.latitude, place.longitude, rules);
          if (isNaN(own.sunrise.getTime()) && !isNaN(ours.sunrise.getTime())) moved++;
        }
      }
    }
    expect(differences).toEqual([]);
    expect(moved).toBeGreaterThan(200);
  }, 600_000);
});
