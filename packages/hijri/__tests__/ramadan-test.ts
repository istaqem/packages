/**
 * Ramadan (src/ramadan.ts). Anchors: Ramadan 1447 is 18 February to 19 March 2026 (30 days); Ramadan 1448 is
 * 8 February to 8 March 2027 (29 days).
 */
import { hijriFor, isLastTenNights, isRamadan, monthLength, RAMADAN, ramadanAt, ramadanDay, ramadanOf } from '../src';
import { hasIcuUmmAlQura, icuHijri } from './support/icu';

const noon = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);
const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];

describe('isRamadan / ramadanDay / isLastTenNights', () => {
  test('Ramadan is the ninth month', () => {
    expect(RAMADAN).toBe(9);
    expect(isRamadan({ year: 1448, month: 9, day: 1 })).toBe(true);
    expect(isRamadan({ year: 1448, month: 8, day: 30 })).toBe(false);
    expect(isRamadan({ year: 1448, month: 10, day: 1 })).toBe(false);
    expect(isRamadan({ year: NaN, month: NaN, day: NaN })).toBe(false);
  });

  test('the day of Ramadan, or null', () => {
    expect(ramadanDay({ year: 1448, month: 9, day: 12 })).toBe(12);
    expect(ramadanDay({ year: 1448, month: 10, day: 12 })).toBeNull();
  });

  test('the last ten nights: from the 21st to the end of Ramadan', () => {
    expect(isLastTenNights({ year: 1448, month: 9, day: 20 })).toBe(false);
    expect(isLastTenNights({ year: 1448, month: 9, day: 21 })).toBe(true);
    expect(isLastTenNights({ year: 1447, month: 9, day: 30 })).toBe(true);
    expect(isLastTenNights({ year: 1448, month: 8, day: 25 })).toBe(false);
  });

  test('the sighting adjustment decides the edges of the month', () => {
    expect(isRamadan(hijriFor(noon(2026, 2, 18)))).toBe(true);
    expect(isRamadan(hijriFor(noon(2026, 2, 18), -1))).toBe(false);
    expect(isRamadan(hijriFor(noon(2026, 2, 17), 1))).toBe(true);
  });
});

describe('ramadanOf', () => {
  test('the dates of Ramadan 1447 and 1448', () => {
    const a = ramadanOf(1447);
    expect([a.year, ymd(a.start), ymd(a.end), a.length]).toEqual([1447, [2026, 2, 18], [2026, 3, 19], 30]);
    const b = ramadanOf(1448);
    expect([b.year, ymd(b.start), ymd(b.end), b.length]).toEqual([1448, [2027, 2, 8], [2027, 3, 8], 29]);
    expect(a.start.getHours()).toBe(12);
  });

  test('every day from start to end is in Ramadan, and the days around it are not', () => {
    const { start, end, length } = ramadanOf(1448);
    expect(length).toBe(monthLength(1448, 9));
    for (let i = 0; i < length; i++) {
      expect(hijriFor(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))).toEqual({ year: 1448, month: 9, day: i + 1 });
    }
    expect(hijriFor(new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1)).month).toBe(8);
    expect(hijriFor(new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1)).month).toBe(10);
  });

  test('the sighting adjustment moves both ends', () => {
    expect(ymd(ramadanOf(1447, -1).start)).toEqual([2026, 2, 19]);
    expect(ymd(ramadanOf(1447, 1).end)).toEqual([2026, 3, 18]);
  });

  test('outside the table', () => {
    const none = ramadanOf(1501);
    expect(none.start.getTime()).toBeNaN();
    expect(none.end.getTime()).toBeNaN();
    expect(none.length).toBeNaN();
  });

  (hasIcuUmmAlQura ? test : test.skip)('ICU agrees on the first day, 1440 to 1450', () => {
    for (let year = 1440; year <= 1450; year++) {
      const { start } = ramadanOf(year);
      expect(icuHijri(start.getFullYear(), start.getMonth() + 1, start.getDate())).toEqual({ year, month: 9, day: 1 });
    }
  });
});

describe('ramadanAt', () => {
  test("before Ramadan: this year's, with a countdown", () => {
    const status = ramadanAt(noon(2026, 12, 8));
    expect(status).toMatchObject({ year: 1448, length: 29, day: null, daysUntil: 62, daysLeft: null });
    expect(ymd(status.start)).toEqual([2027, 2, 8]);
    expect(ramadanAt(noon(2027, 2, 7))).toMatchObject({ day: null, daysUntil: 1 });
  });

  test('during Ramadan: the day and the days left', () => {
    expect(ramadanAt(noon(2027, 2, 8))).toMatchObject({ year: 1448, day: 1, daysUntil: 0, daysLeft: 28 });
    expect(ramadanAt(noon(2027, 2, 19))).toMatchObject({ day: 12, daysUntil: 0, daysLeft: 17 });
    expect(ramadanAt(noon(2027, 3, 8))).toMatchObject({ day: 29, daysUntil: 0, daysLeft: 0 });
  });

  test("from 1 Shawwal: next year's", () => {
    const status = ramadanAt(noon(2027, 3, 9));
    expect(status).toMatchObject({ year: 1449, day: null, daysLeft: null });
    expect(status.daysUntil).toBe(Math.round((ramadanOf(1449).start.getTime() - noon(2027, 3, 9).getTime()) / 86_400_000));
  });

  test('the time of day does not matter', () => {
    expect(ramadanAt(new Date(2026, 11, 8, 0, 1)).daysUntil).toBe(62);
    expect(ramadanAt(new Date(2026, 11, 8, 23, 59)).daysUntil).toBe(62);
  });

  test('the sighting adjustment', () => {
    expect(ramadanAt(noon(2027, 2, 7), 1)).toMatchObject({ day: 1, daysUntil: 0 });
    expect(ramadanAt(noon(2027, 2, 7), -1)).toMatchObject({ day: null, daysUntil: 2 });
    expect(ymd(ramadanAt(noon(2026, 12, 8), -1).start)).toEqual([2027, 2, 9]);
  });

  test('outside the table: nothing to count', () => {
    const status = ramadanAt(noon(1900, 1, 1));
    expect(status.day).toBeNull();
    expect(status.daysUntil).toBeNaN();
    expect(status.start.getTime()).toBeNaN();
  });
});
