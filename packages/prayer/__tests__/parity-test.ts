/**
 * The package's own astronomy against adhan-js 4.4.6, the library it was built on before: the same instants to
 * the millisecond, the same missing times. This file sweeps the settings; parity-days-test.ts sweeps the calendar.
 */
import { METHOD_RULES, METHODS, type Place, qiblaBearing } from '../src';
import { referenceMethod, referenceQibla } from './support/adhanReference';
import { ALL_SETTINGS, compareDay, KEY_DAYS, newTally, seeded } from './support/parity';
import { GRID_PLACES } from './support/places';

/** Days drawn from KEY_DAYS for each place and each of the 240 settings. */
const DAYS_EACH = 8;

describe('the same times as adhan-js: every setting', () => {
  test(`${ALL_SETTINGS.length} settings × ${GRID_PLACES.length} places × ${DAYS_EACH} of the ${KEY_DAYS.length} key days`, () => {
    expect(ALL_SETTINGS).toHaveLength(15 * 2 * 4 * 2);
    const random = seeded(20261208);
    const tally = newTally();
    const daysSeen = new Set<number>();
    for (const place of GRID_PLACES) {
      for (const settings of ALL_SETTINGS) {
        for (let n = 0; n < DAYS_EACH; n++) {
          const index = Math.floor(random() * KEY_DAYS.length);
          daysSeen.add(index);
          compareDay(tally, place, settings, KEY_DAYS[index]);
        }
      }
    }
    expect(tally.differences).toEqual([]);
    expect(tally.days).toBe(ALL_SETTINGS.length * GRID_PLACES.length * DAYS_EACH);
    // The sweep reaches what it is there for: every key day, polar days and nights, and Ramadan's longer Isha.
    expect(daysSeen.size).toBe(KEY_DAYS.length);
    expect(tally.withMissing).toBeGreaterThan(1000);
    expect(tally.rescued).toBeGreaterThan(1000);
    expect(tally.withoutMidnight).toBeGreaterThan(1000);
    expect(tally.ramadanIsha).toBeGreaterThan(100);
  }, 600_000);
});

describe('the same methods as adhan-js', () => {
  const OURS = ['algeria', 'morocco', 'tunisia', 'france'];

  test.each(METHODS.filter((method) => !OURS.includes(method)))('%s carries the angles and minutes adhan-js gives it', (method) => {
    const { ishaInterval = 0, adjust = {}, roundUp = false, seasonal = false, ...angles } = METHOD_RULES[method];
    expect({ ...angles, ishaInterval, adjust, roundUp, seasonal }).toEqual(
      referenceMethod(method as Parameters<typeof referenceMethod>[0]),
    );
  });

  test('the table covers the listed methods, and nothing else', () => {
    expect(Object.keys(METHOD_RULES).sort()).toEqual([...METHODS].sort());
    expect(METHODS).toHaveLength(15);
  });
});

describe('the same Qibla as adhan-js', () => {
  test('to 1e-9 of a degree, over the globe and at the grid places', () => {
    const places: Place[] = [...GRID_PLACES];
    for (let latitude = -89; latitude <= 89; latitude += 3.7) {
      for (let longitude = -180; longitude <= 180; longitude += 4.9) places.push({ latitude, longitude });
    }
    expect(places.length).toBeGreaterThan(3000);
    for (const place of places) {
      const bearing = qiblaBearing(place);
      expect(bearing).toBeGreaterThanOrEqual(0);
      expect(bearing).toBeLessThan(360);
      expect(Math.abs(bearing - referenceQibla(place))).toBeLessThanOrEqual(1e-9);
    }
  });
});
