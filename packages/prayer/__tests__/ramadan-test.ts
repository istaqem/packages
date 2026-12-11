/**
 * The package's own copy of the Umm al-Qura Ramadans (src/ramadan.ts) against the list generated from
 * @istaqem/hijri (support/ramadanDates.ts): every Ramadan the calendar's table has, to the day.
 */
import { computeDayOn, shiftYmd, type Ymd } from '../src';
import { isUmmAlQuraRamadan } from '../src/ramadan';
import { MAKKAH } from './support/places';
import { inRamadanByList, RAMADAN_DATES, ramadanOf } from './support/ramadanDates';

const ymd = (iso: string): Ymd => {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
};

describe('Ramadan on the Umm al-Qura calendar', () => {
  test('the list covers 1356 AH to 1500 AH, one Ramadan a year, 29 or 30 days each', () => {
    expect(RAMADAN_DATES).toHaveLength(145);
    expect(RAMADAN_DATES.map(([year]) => year)).toEqual(Array.from({ length: 145 }, (_, i) => 1356 + i));
    expect(RAMADAN_DATES[0]).toEqual([1356, '1937-11-05', '1937-12-03']);
    expect(RAMADAN_DATES[144]).toEqual([1500, '2077-07-21', '2077-08-18']);
    for (const [, first, last] of RAMADAN_DATES) {
      const days = (Date.parse(last) - Date.parse(first)) / 86_400_000 + 1;
      expect([29, 30]).toContain(days);
    }
  });

  test('every Ramadan starts and ends on the day the list gives', () => {
    for (const [, first, last] of RAMADAN_DATES) {
      expect([first, isUmmAlQuraRamadan(shiftYmd(ymd(first), -1)), isUmmAlQuraRamadan(ymd(first))]).toEqual([first, false, true]);
      expect([last, isUmmAlQuraRamadan(ymd(last)), isUmmAlQuraRamadan(shiftYmd(ymd(last), 1))]).toEqual([last, true, false]);
    }
  });

  test('every day from 1930 to 2085 agrees with the list', () => {
    const differences: string[] = [];
    let inRamadan = 0;
    for (let day: Ymd = { year: 1930, month: 1, day: 1 }; day.year < 2085; day = shiftYmd(day, 1)) {
      const ours = isUmmAlQuraRamadan(day);
      if (ours) inRamadan++;
      if (ours !== inRamadanByList(day)) differences.push(`${day.year}-${day.month}-${day.day}`);
    }
    expect(differences).toEqual([]);
    // The days of the 145 Ramadans, counted from the list.
    const listed = RAMADAN_DATES.reduce((sum, [, first, last]) => sum + (Date.parse(last) - Date.parse(first)) / 86_400_000 + 1, 0);
    expect(inRamadan).toBe(listed);
    expect(listed).toBe(4291);
  });

  test('outside the table, and for numbers that are not whole, the answer is no', () => {
    expect(isUmmAlQuraRamadan({ year: 1937, month: 11, day: 4 })).toBe(false);
    expect(isUmmAlQuraRamadan({ year: 1936, month: 11, day: 20 })).toBe(false);
    expect(isUmmAlQuraRamadan({ year: 2077, month: 8, day: 19 })).toBe(false);
    expect(isUmmAlQuraRamadan({ year: 2078, month: 7, day: 15 })).toBe(false);
    // The year 37 is not 1937.
    expect(isUmmAlQuraRamadan({ year: 37, month: 11, day: 10 })).toBe(false);
    expect(isUmmAlQuraRamadan({ year: 2026.5, month: 3, day: 1 })).toBe(false);
    expect(isUmmAlQuraRamadan({ year: 2026, month: 2.5, day: 20 })).toBe(false);
    expect(isUmmAlQuraRamadan({ year: 2026, month: 3, day: NaN })).toBe(false);
  });

  test('a date past the end of its month is read as the day it runs on to, as @istaqem/hijri reads it', () => {
    // 1 Ramadan 1447 is 18 February 2026: "31 February" is 3 March, in Ramadan; "0 February" is 31 January, not.
    expect(isUmmAlQuraRamadan({ year: 2026, month: 2, day: 31 })).toBe(true);
    expect(isUmmAlQuraRamadan({ year: 2026, month: 2, day: 0 })).toBe(false);
  });

  test('Umm al-Qura: Isha 120 minutes after Maghrib from the first day of Ramadan to the last, 90 around it', () => {
    const gap = (day: Ymd) => {
      const { times } = computeDayOn(MAKKAH, { method: 'UmmAlQura', madhab: 'shafi', highLatitude: 'auto' }, day);
      return (times.isha.getTime() - times.maghrib.getTime()) / 60_000;
    };
    for (const hijriYear of [1356, 1400, 1447, 1448, 1500]) {
      const { first, last } = ramadanOf(hijriYear);
      expect([hijriYear, gap(shiftYmd(first, -1)), gap(first), gap(last), gap(shiftYmd(last, 1))]).toEqual([hijriYear, 90, 120, 120, 90]);
    }
    // Other methods never take the Ramadan interval.
    const qatar = computeDayOn(MAKKAH, { method: 'Qatar', madhab: 'shafi', highLatitude: 'auto' }, ramadanOf(1447).first).times;
    expect((qatar.isha.getTime() - qatar.maghrib.getTime()) / 60_000).toBe(90);
  });

  test('the list knows nothing outside its years', () => {
    expect(() => ramadanOf(1501)).toThrow('No Umm al-Qura date for Ramadan 1501');
  });
});
