import { type CalcSettings, computeDayOn, computeDays, computeMonth, daysInMonth, sameYmd, shiftYmd } from '../src';
import { ALGERIA, ALGIERS, hm, TROMSO } from './support/places';

describe('daysInMonth', () => {
  test('the twelve months of a common year and of a leap year', () => {
    const months = (year: number) => Array.from({ length: 12 }, (_, i) => daysInMonth(year, i + 1));
    expect(months(2026)).toEqual([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
    expect(months(2028)).toEqual([31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
  });

  test('century years are leap only every 400 years', () => {
    expect([daysInMonth(1900, 2), daysInMonth(2000, 2), daysInMonth(2100, 2)]).toEqual([28, 29, 28]);
  });

  test('it agrees with the calendar JavaScript has, 1937 to 2077', () => {
    for (let year = 1937; year <= 2077; year++) {
      for (let month = 1; month <= 12; month++) expect(daysInMonth(year, month)).toBe(new Date(Date.UTC(year, month, 0)).getUTCDate());
    }
  });

  test('what is not a month throws', () => {
    expect(() => daysInMonth(2026, 0)).toThrow(new RangeError('Not a month of the Gregorian calendar: 2026-0'));
    expect(() => daysInMonth(2026, 13)).toThrow(RangeError);
    expect(() => daysInMonth(2026, 1.5)).toThrow(RangeError);
    expect(() => daysInMonth(2026.5, 1)).toThrow(RangeError);
    expect(() => daysInMonth(NaN, 1)).toThrow(RangeError);
  });
});

describe('computeDays', () => {
  test('a week across the new year', () => {
    const week = computeDays(ALGIERS, ALGERIA, { year: 2026, month: 12, day: 29 }, 7);
    expect(week).toHaveLength(7);
    expect(week[0].ymd).toEqual({ year: 2026, month: 12, day: 29 });
    expect(week[6].ymd).toEqual({ year: 2027, month: 1, day: 4 });
  });

  test('each day is what computeDayOn gives for it', () => {
    const from = { year: 2026, month: 2, day: 25 };
    const settings: CalcSettings = { method: 'UmmAlQura', madhab: 'hanafi', highLatitude: 'twilightangle', prayerOffsets: { isha: 3 } };
    const days = computeDays(ALGIERS, settings, from, 10);
    days.forEach((day, index) => expect(day).toEqual(computeDayOn(ALGIERS, settings, shiftYmd(from, index))));
  });

  test('no days, and a count that is not one', () => {
    expect(computeDays(ALGIERS, ALGERIA, { year: 2026, month: 1, day: 1 }, 0)).toEqual([]);
    expect(() => computeDays(ALGIERS, ALGERIA, { year: 2026, month: 1, day: 1 }, -1)).toThrow(new RangeError('Not a number of days: -1'));
    expect(() => computeDays(ALGIERS, ALGERIA, { year: 2026, month: 1, day: 1 }, 2.5)).toThrow(RangeError);
    expect(() => computeDays(ALGIERS, ALGERIA, { year: 2026, month: 1, day: 1 }, NaN)).toThrow(RangeError);
  });
});

describe('computeMonth', () => {
  test('December 2026 in Algiers', () => {
    const december = computeMonth(ALGIERS, ALGERIA, 2026, 12);
    expect(december).toHaveLength(31);
    expect([hm(december[0].times.fajr), hm(december[30].times.fajr)]).toEqual(['06:10', '06:27']);
    december.forEach((day, index) => expect(sameYmd(day.ymd, { year: 2026, month: 12, day: index + 1 })).toBe(true));
    expect(december[4]).toEqual(computeDayOn(ALGIERS, ALGERIA, { year: 2026, month: 12, day: 5 }));
  });

  test('February has 28 rows, 29 in a leap year', () => {
    expect(computeMonth(ALGIERS, ALGERIA, 2026, 2)).toHaveLength(28);
    expect(computeMonth(ALGIERS, ALGERIA, 2028, 2)).toHaveLength(29);
  });

  test('inside the polar circle the rows say which times are missing', () => {
    const december = computeMonth(TROMSO, { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude: 'auto' }, 2026, 12);
    expect(december).toHaveLength(31);
    expect(december[20].missing).toEqual(['sunrise', 'maghrib']);
    expect(december.every((day) => day.missing.length === 0 || day.missing.includes('maghrib'))).toBe(true);
  });

  test('a month or a method that does not exist throws', () => {
    expect(() => computeMonth(ALGIERS, ALGERIA, 2026, 0)).toThrow(RangeError);
    expect(() => computeMonth(ALGIERS, { ...ALGERIA, method: 'Tehran' as CalcSettings['method'] }, 2026, 1)).toThrow(
      'Unknown calculation method: Tehran',
    );
  });
});
