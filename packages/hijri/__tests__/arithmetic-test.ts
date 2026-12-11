/**
 * Arithmetic on Hijri dates (src/arithmetic.ts). Wherever it can be, a result is checked against the table
 * itself by another route (counting day by day), not against a number typed here.
 */
import {
  addHijriDays,
  addHijriMonths,
  addHijriYears,
  compareHijri,
  dayOfHijriYear,
  endOfHijriMonth,
  endOfHijriYear,
  FIRST_HIJRI_YEAR,
  gregorianFor,
  hijriDaysBetween,
  hijriFor,
  hijriMonthRange,
  hijriWeekday,
  hijriYearRange,
  isSameHijriDate,
  isValidHijriDate,
  isValidHijriMonth,
  LAST_HIJRI_YEAR,
  monthLength,
  startOfHijriMonth,
  startOfHijriYear,
  stepHijriMonth,
  yearLength,
  type HijriDate,
} from '../src';

const NAN_DATE = { year: NaN, month: NaN, day: NaN };
const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];
const h = (year: number, month: number, day: number): HijriDate => ({ year, month, day });

describe('isValidHijriMonth / isValidHijriDate', () => {
  test('a month of the table', () => {
    expect(isValidHijriMonth(1448, 9)).toBe(true);
    expect(isValidHijriMonth(FIRST_HIJRI_YEAR, 1)).toBe(true);
    expect(isValidHijriMonth(LAST_HIJRI_YEAR, 12)).toBe(true);
  });

  test.each([
    [1448, 0],
    [1448, 13],
    [FIRST_HIJRI_YEAR - 1, 12],
    [LAST_HIJRI_YEAR + 1, 1],
    [1448.5, 9],
    [1448, 9.5],
    [NaN, 9],
    [1448, NaN],
  ])('%p/%p is not a month', (year, month) => {
    expect(isValidHijriMonth(year, month)).toBe(false);
  });

  test('a day must exist in its month', () => {
    expect(isValidHijriDate(h(1447, 9, 30))).toBe(true);
    expect(isValidHijriDate(h(1448, 9, 29))).toBe(true);
    expect(isValidHijriDate(h(1448, 9, 30))).toBe(false);
    expect(isValidHijriDate(h(1448, 9, 0))).toBe(false);
    expect(isValidHijriDate(h(1448, 9, 1.5))).toBe(false);
    expect(isValidHijriDate(h(1448, 13, 1))).toBe(false);
    expect(isValidHijriDate(h(1501, 1, 1))).toBe(false);
    expect(isValidHijriDate(NAN_DATE)).toBe(false);
  });

  test('every date hijriFor gives inside the table is valid', () => {
    for (let d = new Date(2024, 0, 1, 12); d.getFullYear() < 2029; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12)) {
      if (!isValidHijriDate(hijriFor(d))) throw new Error(d.toDateString());
    }
  });
});

describe('compareHijri / isSameHijriDate', () => {
  test('by year, then month, then day', () => {
    expect(compareHijri(h(1448, 9, 1), h(1449, 1, 1))).toBe(-1);
    expect(compareHijri(h(1449, 1, 1), h(1448, 12, 30))).toBe(1);
    expect(compareHijri(h(1448, 9, 1), h(1448, 10, 1))).toBe(-1);
    expect(compareHijri(h(1448, 10, 1), h(1448, 9, 29))).toBe(1);
    expect(compareHijri(h(1448, 9, 1), h(1448, 9, 2))).toBe(-1);
    expect(compareHijri(h(1448, 9, 2), h(1448, 9, 1))).toBe(1);
    expect(compareHijri(h(1448, 9, 1), h(1448, 9, 1))).toBe(0);
    expect(compareHijri(NAN_DATE, h(1448, 9, 1))).toBeNaN();
  });

  test('it sorts a list, earliest first', () => {
    const dates = [h(1448, 10, 1), h(1447, 12, 9), h(1448, 9, 21), h(1448, 9, 1)];
    expect([...dates].sort(compareHijri)).toEqual([h(1447, 12, 9), h(1448, 9, 1), h(1448, 9, 21), h(1448, 10, 1)]);
  });

  test('the order agrees with the Gregorian days', () => {
    const a = h(1447, 12, 29);
    const b = h(1448, 1, 1);
    expect(compareHijri(a, b)).toBe(Math.sign(gregorianFor(a).getTime() - gregorianFor(b).getTime()));
  });

  test('the same day', () => {
    expect(isSameHijriDate(h(1448, 9, 1), h(1448, 9, 1))).toBe(true);
    expect(isSameHijriDate(h(1448, 9, 1), h(1448, 9, 2))).toBe(false);
    expect(isSameHijriDate(h(1448, 9, 1), h(1448, 8, 1))).toBe(false);
    expect(isSameHijriDate(h(1448, 9, 1), h(1447, 9, 1))).toBe(false);
    expect(isSameHijriDate(NAN_DATE, NAN_DATE)).toBe(false);
  });
});

describe('yearLength', () => {
  test('is the days from one 1 Muharram to the next', () => {
    for (let year = FIRST_HIJRI_YEAR; year < LAST_HIJRI_YEAR; year++) {
      const days = Math.round((gregorianFor(h(year + 1, 1, 1)).getTime() - gregorianFor(h(year, 1, 1)).getTime()) / 86_400_000);
      expect(yearLength(year)).toBe(days);
    }
  });

  test('354 or 355 days, except the two years of 353 the table has', () => {
    const odd: number[] = [];
    for (let year = FIRST_HIJRI_YEAR; year <= LAST_HIJRI_YEAR; year++) {
      if (yearLength(year) !== 354 && yearLength(year) !== 355) odd.push(year);
    }
    expect(odd).toEqual([1356, 1401]);
    expect(yearLength(1356)).toBe(353);
    expect(yearLength(1401)).toBe(353);
  });

  test('NaN outside the table', () => {
    expect(yearLength(1355)).toBeNaN();
    expect(yearLength(1501)).toBeNaN();
  });
});

describe('stepHijriMonth', () => {
  test('forwards and backwards across years', () => {
    expect(stepHijriMonth(1448, 6, 1)).toEqual({ year: 1448, month: 7 });
    expect(stepHijriMonth(1448, 12, 1)).toEqual({ year: 1449, month: 1 });
    expect(stepHijriMonth(1448, 1, -1)).toEqual({ year: 1447, month: 12 });
    expect(stepHijriMonth(1448, 6, 0)).toEqual({ year: 1448, month: 6 });
    expect(stepHijriMonth(1448, 6, 12)).toEqual({ year: 1449, month: 6 });
    expect(stepHijriMonth(1448, 6, -30)).toEqual({ year: 1445, month: 12 });
  });

  test('it does not stop at the table', () => {
    expect(stepHijriMonth(1500, 12, 1)).toEqual({ year: 1501, month: 1 });
  });
});

describe('addHijriDays', () => {
  test('crosses months and years by the table', () => {
    expect(addHijriDays(h(1448, 9, 29), 1)).toEqual(h(1448, 10, 1));
    expect(addHijriDays(h(1447, 9, 29), 1)).toEqual(h(1447, 9, 30));
    expect(addHijriDays(h(1448, 1, 1), -1)).toEqual(endOfHijriYear(1447));
    expect(addHijriDays(h(1448, 9, 1), 0)).toEqual(h(1448, 9, 1));
  });

  test('walking a year day by day visits every day once', () => {
    let day = startOfHijriYear(1448);
    for (let i = 1; i < yearLength(1448); i++) day = addHijriDays(day, 1);
    expect(day).toEqual(endOfHijriYear(1448));
    expect(addHijriDays(day, 1)).toEqual(h(1449, 1, 1));
  });

  test('NaN fields outside the table', () => {
    expect(addHijriDays(h(1500, 12, 30), 1)).toEqual(NAN_DATE);
    expect(addHijriDays(h(1356, 1, 1), -1)).toEqual(NAN_DATE);
    expect(addHijriDays(NAN_DATE, 1)).toEqual(NAN_DATE);
  });

  test('the date given is not changed', () => {
    const date = h(1448, 9, 1);
    addHijriDays(date, 40);
    addHijriMonths(date, 3);
    expect(date).toEqual(h(1448, 9, 1));
  });
});

describe('addHijriMonths / addHijriYears', () => {
  test('keeps the day of the month', () => {
    expect(addHijriMonths(h(1448, 6, 13), 1)).toEqual(h(1448, 7, 13));
    expect(addHijriMonths(h(1448, 12, 9), 1)).toEqual(h(1449, 1, 9));
    expect(addHijriMonths(h(1448, 1, 10), -1)).toEqual(h(1447, 12, 10));
    expect(addHijriMonths(h(1448, 6, 13), 0)).toEqual(h(1448, 6, 13));
  });

  test('a day past the end of the month reached becomes its last day', () => {
    expect(monthLength(1448, 8)).toBe(30);
    expect(monthLength(1448, 9)).toBe(29);
    expect(addHijriMonths(h(1448, 8, 30), 1)).toEqual(h(1448, 9, 29));
    expect(addHijriYears(h(1447, 9, 30), 1)).toEqual(h(1448, 9, 29));
  });

  test('years are twelve months', () => {
    expect(addHijriYears(h(1447, 9, 1), 1)).toEqual(h(1448, 9, 1));
    expect(addHijriYears(h(1448, 9, 1), -2)).toEqual(h(1446, 9, 1));
  });

  test('NaN fields outside the table or for a date that is not one', () => {
    expect(addHijriMonths(h(1500, 12, 1), 1)).toEqual(NAN_DATE);
    expect(addHijriYears(h(1356, 1, 1), -1)).toEqual(NAN_DATE);
    expect(addHijriMonths(NAN_DATE, 1)).toEqual(NAN_DATE);
    expect(addHijriMonths(h(1448, 9, NaN), 1)).toEqual(NAN_DATE);
  });
});

describe('hijriDaysBetween / dayOfHijriYear', () => {
  test('counts on the table', () => {
    expect(hijriDaysBetween(h(1448, 9, 1), h(1448, 10, 1))).toBe(monthLength(1448, 9));
    expect(hijriDaysBetween(h(1448, 1, 1), h(1449, 1, 1))).toBe(yearLength(1448));
    expect(hijriDaysBetween(h(1448, 9, 10), h(1448, 9, 1))).toBe(-9);
    expect(hijriDaysBetween(h(1448, 9, 1), h(1448, 9, 1))).toBe(0);
  });

  test('it undoes addHijriDays', () => {
    for (const days of [-400, -1, 0, 1, 29, 30, 355, 1000]) {
      expect(hijriDaysBetween(h(1448, 6, 28), addHijriDays(h(1448, 6, 28), days))).toBe(days);
    }
  });

  test('NaN outside the table', () => {
    expect(hijriDaysBetween(h(1300, 1, 1), h(1448, 1, 1))).toBeNaN();
    expect(hijriDaysBetween(h(1448, 1, 1), NAN_DATE)).toBeNaN();
  });

  test('the day of the year', () => {
    expect(dayOfHijriYear(h(1448, 1, 1))).toBe(1);
    expect(dayOfHijriYear(h(1448, 2, 1))).toBe(monthLength(1448, 1) + 1);
    expect(dayOfHijriYear(endOfHijriYear(1448))).toBe(yearLength(1448));
    expect(dayOfHijriYear(NAN_DATE)).toBeNaN();
  });
});

describe('the ends of months and years', () => {
  test('first and last day of a month', () => {
    expect(startOfHijriMonth(1448, 9)).toEqual(h(1448, 9, 1));
    expect(endOfHijriMonth(1448, 9)).toEqual(h(1448, 9, 29));
    expect(endOfHijriMonth(1447, 9)).toEqual(h(1447, 9, 30));
  });

  test('first and last day of a year', () => {
    expect(startOfHijriYear(1448)).toEqual(h(1448, 1, 1));
    expect(endOfHijriYear(1448)).toEqual(h(1448, 12, monthLength(1448, 12)));
    expect(addHijriDays(endOfHijriYear(1448), 1)).toEqual(startOfHijriYear(1449));
  });

  test('NaN fields outside the table', () => {
    expect(startOfHijriMonth(1448, 13)).toEqual(NAN_DATE);
    expect(endOfHijriMonth(1501, 1)).toEqual(NAN_DATE);
    expect(startOfHijriYear(1355)).toEqual(NAN_DATE);
    expect(endOfHijriYear(1501)).toEqual(NAN_DATE);
  });
});

describe('hijriMonthRange / hijriYearRange', () => {
  test('Ramadan 1447: 18 February to 19 March 2026', () => {
    const range = hijriMonthRange(1447, 9);
    expect(ymd(range.start)).toEqual([2026, 2, 18]);
    expect(ymd(range.end)).toEqual([2026, 3, 19]);
    expect(range.days).toBe(30);
    expect(range.start.getHours()).toBe(12);
    expect(range.end.getHours()).toBe(12);
  });

  test('the next month starts the day after the range ends', () => {
    const range = hijriMonthRange(1447, 9);
    expect(hijriFor(new Date(range.end.getFullYear(), range.end.getMonth(), range.end.getDate() + 1))).toEqual(h(1447, 10, 1));
  });

  test('the year 1448: from 16 June 2026, for its length', () => {
    const range = hijriYearRange(1448);
    expect(ymd(range.start)).toEqual([2026, 6, 16]);
    expect(range.days).toBe(yearLength(1448));
    expect(Math.round((range.end.getTime() - range.start.getTime()) / 86_400_000)).toBe(range.days - 1);
    expect(hijriFor(range.end)).toEqual(endOfHijriYear(1448));
  });

  test('the sighting adjustment moves both ends', () => {
    expect(ymd(hijriMonthRange(1447, 9, 1).start)).toEqual([2026, 2, 17]);
    expect(ymd(hijriMonthRange(1447, 9, -1).end)).toEqual([2026, 3, 20]);
    expect(ymd(hijriYearRange(1448, -1).start)).toEqual([2026, 6, 17]);
    expect(hijriFor(hijriYearRange(1448, 2).end, 2)).toEqual(endOfHijriYear(1448));
  });

  test('outside the table: Invalid Dates and NaN', () => {
    const month = hijriMonthRange(1501, 1);
    expect(month.start.getTime()).toBeNaN();
    expect(month.end.getTime()).toBeNaN();
    expect(month.days).toBeNaN();
    const year = hijriYearRange(1355);
    expect(year.start.getTime()).toBeNaN();
    expect(year.end.getTime()).toBeNaN();
    expect(year.days).toBeNaN();
  });
});

describe('hijriWeekday', () => {
  test('1 Ramadan 1447 is Wednesday 18 February 2026', () => {
    expect(hijriWeekday(h(1447, 9, 1))).toBe(3);
    expect(hijriWeekday(h(1447, 9, 1))).toBe(new Date(2026, 1, 18).getDay());
  });

  test('the sighting adjustment moves the weekday', () => {
    expect(hijriWeekday(h(1447, 9, 1), 1)).toBe(2);
    expect(hijriWeekday(h(1447, 9, 1), -1)).toBe(4);
  });

  test('NaN outside the table', () => {
    expect(hijriWeekday(h(1300, 1, 1))).toBeNaN();
  });
});
