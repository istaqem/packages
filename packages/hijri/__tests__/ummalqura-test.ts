/**
 * The Umm al-Qura table and the day arithmetic (src/ummalqura.ts): the edges of the table, what happens outside
 * it, the shape of every month and year, and a day-by-day comparison with ICU's own Umm al-Qura calendar.
 */
import { FIRST_HIJRI_YEAR, LAST_HIJRI_YEAR, toGregorian, toHijri } from '../src';
import { daysInMonth } from '../src/ummalqura';
import { hasIcuUmmAlQura, icuHijri } from './support/icu';

const DAY = 86_400_000;
/** A Gregorian day as a UTC timestamp: day arithmetic without time zones. */
const utc = (gy: number, gm: number, gd: number) => Date.UTC(gy, gm - 1, gd);
const ymd = (t: number) => {
  const d = new Date(t);
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()] as const;
};

/** The table's first day (1 Muharram 1356) and its last (30 Dhu al-Hijjah 1500). */
const FIRST_DAY = utc(1937, 3, 14);
const LAST_DAY = utc(2077, 11, 16);

describe('the edges of the table', () => {
  test('it runs from 1356 AH to 1500 AH', () => {
    expect(FIRST_HIJRI_YEAR).toBe(1356);
    expect(LAST_HIJRI_YEAR).toBe(1500);
  });

  test('first day: 1 Muharram 1356 is 14 March 1937, both ways', () => {
    expect(toHijri(1937, 3, 14)).toEqual({ hy: 1356, hm: 1, hd: 1 });
    expect(toGregorian(1356, 1, 1)).toEqual({ gy: 1937, gm: 3, gd: 14 });
  });

  test('last day: 30 Dhu al-Hijjah 1500 is 16 November 2077, both ways', () => {
    expect(toHijri(2077, 11, 16)).toEqual({ hy: 1500, hm: 12, hd: 30 });
    expect(toGregorian(1500, 12, 30)).toEqual({ gy: 2077, gm: 11, gd: 16 });
  });

  test('the days just outside have no Hijri date', () => {
    expect(toHijri(1937, 3, 13)).toBeUndefined();
    expect(toHijri(2077, 11, 17)).toBeUndefined();
    expect(toHijri(1900, 1, 1)).toBeUndefined();
    expect(toHijri(2100, 1, 1)).toBeUndefined();
  });

  test('the years just outside have no Gregorian date', () => {
    expect(toGregorian(1355, 12, 29)).toBeUndefined();
    expect(toGregorian(1, 1, 1)).toBeUndefined();
    expect(toGregorian(1600, 1, 1)).toBeUndefined();
  });

  // Regression: the table ends with 1 Muharram 1501 (it closes the last month), and that entry used to be given
  // out as a date although toHijri has no date for the same day.
  test('1 Muharram 1501 is outside, although the table knows where 1500 ends', () => {
    expect(toGregorian(1501, 1, 1)).toBeUndefined();
    expect(daysInMonth(1500, 12)).toBe(30);
  });
});

describe('toGregorian with numbers that are not a date', () => {
  // Regression: month 0 and month 13 used to read the neighbouring year's months.
  test.each([0, 13, -1, 24])('month %i is undefined', (month) => {
    expect(toGregorian(1448, month, 1)).toBeUndefined();
  });

  test('a year or a month that is not a whole number is undefined', () => {
    expect(toGregorian(1448.5, 9, 1)).toBeUndefined();
    expect(toGregorian(1448, 9.5, 1)).toBeUndefined();
    expect(toGregorian(NaN, 9, 1)).toBeUndefined();
    expect(toGregorian(1448, NaN, 1)).toBeUndefined();
  });

  test('the day is counted on from the first of the month without a check', () => {
    // Ramadan 1446 has 29 days: its "30th" is 1 Shawwal, and day 0 is the last of Sha'ban.
    expect(daysInMonth(1446, 9)).toBe(29);
    expect(toGregorian(1446, 9, 30)).toEqual(toGregorian(1446, 10, 1));
    expect(toGregorian(1446, 9, 0)).toEqual(toGregorian(1446, 8, daysInMonth(1446, 8)!));
  });
});

describe('toHijri with numbers that are not a date', () => {
  // Regression: the day arithmetic rounds as it goes, and a NaN month came out as a date in March.
  test('NaN and numbers that are not whole are undefined', () => {
    expect(toHijri(NaN, 1, 1)).toBeUndefined();
    expect(toHijri(2026, NaN, 1)).toBeUndefined();
    expect(toHijri(2026, 1, NaN)).toBeUndefined();
    expect(toHijri(2026.5, 1, 1)).toBeUndefined();
    expect(toHijri(2026, 1.5, 1)).toBeUndefined();
    expect(toHijri(2026, 1, 1.5)).toBeUndefined();
  });

  test('a Gregorian day or month past the end rolls into the next', () => {
    expect(toHijri(2026, 4, 31)).toEqual(toHijri(2026, 5, 1));
    expect(toHijri(2026, 2, 29)).toEqual(toHijri(2026, 3, 1));
    expect(toHijri(2026, 13, 1)).toEqual(toHijri(2027, 1, 1));
    expect(toHijri(2026, 0, 31)).toEqual(toHijri(2025, 12, 31));
  });
});

describe('known dates of the Saudi calendar', () => {
  test.each([
    [1444, 9, 1, 2023, 3, 23], // Ramadan 1444
    [1444, 10, 1, 2023, 4, 21], // Eid al-Fitr 1444
    [1445, 9, 1, 2024, 3, 11],
    [1445, 10, 1, 2024, 4, 10],
    [1445, 12, 10, 2024, 6, 16], // Eid al-Adha 1445
    [1446, 1, 1, 2024, 7, 7],
    [1446, 9, 1, 2025, 3, 1],
    [1446, 10, 1, 2025, 3, 30],
    [1446, 12, 10, 2025, 6, 6],
    [1447, 1, 1, 2025, 6, 26],
    [1447, 9, 1, 2026, 2, 18],
    [1447, 10, 1, 2026, 3, 20],
    [1447, 12, 10, 2026, 5, 27],
    [1448, 1, 1, 2026, 6, 16],
  ])('%i-%i-%i AH is %i-%i-%i', (hy, hm, hd, gy, gm, gd) => {
    expect(toGregorian(hy, hm, hd)).toEqual({ gy, gm, gd });
    expect(toHijri(gy, gm, gd)).toEqual({ hy, hm, hd });
  });

  test('leap days and year ends of the Gregorian calendar', () => {
    // 28 Feb, 29 Feb and 1 Mar 2024 are three days in a row (18, 19 and 20 Sha'ban 1445).
    expect(toHijri(2024, 2, 28)).toEqual({ hy: 1445, hm: 8, hd: 18 });
    expect(toHijri(2024, 2, 29)).toEqual({ hy: 1445, hm: 8, hd: 19 });
    expect(toHijri(2024, 3, 1)).toEqual({ hy: 1445, hm: 8, hd: 20 });
    expect(toGregorian(1445, 8, 19)).toEqual({ gy: 2024, gm: 2, gd: 29 });
    // 31 Dec 2024 and 1 Jan 2025: 29 Jumada al-Akhirah and 1 Rajab 1446.
    expect(toHijri(2024, 12, 31)).toEqual({ hy: 1446, hm: 6, hd: 29 });
    expect(toHijri(2025, 1, 1)).toEqual({ hy: 1446, hm: 7, hd: 1 });
    // 2000 was a leap year (divisible by 400): 29 February exists, and 1 March is the day after.
    expect(toGregorian(1420, 11, 23)).toEqual({ gy: 2000, gm: 2, gd: 29 });
    expect(toGregorian(1420, 11, 24)).toEqual({ gy: 2000, gm: 3, gd: 1 });
  });
});

describe('every day of the table (14 March 1937 to 16 November 2077)', () => {
  test('there are 51,383 of them, each one day after the last, and each converts back to itself', () => {
    let days = 0;
    let prev: { hy: number; hm: number; hd: number } | undefined;
    for (let t = FIRST_DAY; t <= LAST_DAY; t += DAY) {
      const [gy, gm, gd] = ymd(t);
      const h = toHijri(gy, gm, gd);
      if (!h) throw new Error(`no Hijri date for ${gy}-${gm}-${gd}`);
      const back = toGregorian(h.hy, h.hm, h.hd);
      if (!back || back.gy !== gy || back.gm !== gm || back.gd !== gd) {
        throw new Error(`${gy}-${gm}-${gd} came back as ${JSON.stringify(back)}`);
      }
      if (prev) {
        const sameMonth = h.hy === prev.hy && h.hm === prev.hm && h.hd === prev.hd + 1;
        const nextMonth =
          h.hd === 1 &&
          prev.hd === daysInMonth(prev.hy, prev.hm) &&
          (prev.hm === 12 ? h.hy === prev.hy + 1 && h.hm === 1 : h.hy === prev.hy && h.hm === prev.hm + 1);
        if (!sameMonth && !nextMonth) throw new Error(`${JSON.stringify(prev)} is followed by ${JSON.stringify(h)}`);
      }
      prev = h;
      days++;
    }
    expect(days).toBe(51_383);
    expect(prev).toEqual({ hy: 1500, hm: 12, hd: 30 });
  });

  // The published table is not perfectly regular in its early years, and the package gives it as it is: Sha'ban
  // 1364 (11 July 1945) has 28 days, and the years 1356 and 1401 have 353. These are pinned so that a change to
  // the table shows up here.
  test('every month has 29 or 30 days and every year 354 or 355, but for three known oddities', () => {
    const oddMonths: string[] = [];
    const oddYears: string[] = [];
    for (let year = FIRST_HIJRI_YEAR; year <= LAST_HIJRI_YEAR; year++) {
      let total = 0;
      for (let month = 1; month <= 12; month++) {
        const days = daysInMonth(year, month)!;
        if (days !== 29 && days !== 30) oddMonths.push(`${year}-${month}: ${days}`);
        total += days;
      }
      if (total !== 354 && total !== 355) oddYears.push(`${year}: ${total}`);
    }
    expect(oddMonths).toEqual(['1364-8: 28']);
    expect(oddYears).toEqual(['1356: 353', '1401: 353']);
  });

  test('from 1420 AH on (the calendar’s present rules) there is no oddity', () => {
    for (let year = 1420; year <= LAST_HIJRI_YEAR; year++) {
      let total = 0;
      for (let month = 1; month <= 12; month++) {
        const days = daysInMonth(year, month)!;
        expect([29, 30]).toContain(days);
        total += days;
      }
      expect([354, 355]).toContain(total);
    }
  });

  test('a month never starts more than two and a half days away from the mean lunar month', () => {
    // The mean month is 29.530589 days: over the 1,740 months of the table the starts cannot drift from it. (The
    // largest gap, 2.2 days, is after the short Sha'ban of 1364.)
    const start = utc(1937, 3, 14);
    for (let year = FIRST_HIJRI_YEAR; year <= LAST_HIJRI_YEAR; year++) {
      for (let month = 1; month <= 12; month++) {
        const g = toGregorian(year, month, 1)!;
        const months = (year - FIRST_HIJRI_YEAR) * 12 + month - 1;
        const drift = (utc(g.gy, g.gm, g.gd) - start) / DAY - months * 29.530589;
        expect(Math.abs(drift)).toBeLessThan(2.5);
      }
    }
  });
});

/**
 * ICU's Umm al-Qura calendar (ICU 78, Node 22) and this table agree on every day from 1 Muharram 1420 (17 April
 * 1999) to 29 Rabi' al-Awwal 1451 (10 August 2029), except in two months that they start a day apart:
 *
 * - Jumada al-Akhirah 1427: 26 June 2006 here, 27 June in ICU;
 * - Jumada al-Akhirah 1446: 3 December 2024 here, 2 December in ICU.
 *
 * Before 1420 AH the Saudi calendar followed other rules, and the two sources give those years differently (a
 * day apart in many months). From Rabi' al-Thani 1451 they differ again in about half the months. So the
 * comparison stops at those two edges; inside them it is an independent check of some 11,000 days. The two
 * months apart are left out rather than pinned, so a later ICU that moves them does not fail the test.
 */
describe('against ICU’s Umm al-Qura calendar', () => {
  const FROM = utc(1999, 4, 17);
  const TO = utc(2029, 8, 10);
  /** The two months the sources start a day apart, by Gregorian day. */
  const APART: [number, number][] = [
    [utc(2006, 6, 26), utc(2006, 7, 25)],
    [utc(2024, 12, 2), utc(2024, 12, 31)],
  ];
  const whenIcu = hasIcuUmmAlQura ? test : test.skip;

  whenIcu('the range starts on 1 Muharram 1420 and ends on 29 Rabi’ al-Awwal 1451', () => {
    expect(toHijri(...ymd(FROM))).toEqual({ hy: 1420, hm: 1, hd: 1 });
    expect(toHijri(...ymd(TO))).toEqual({ hy: 1451, hm: 3, hd: 29 });
  });

  whenIcu('every day from 17 April 1999 to 10 August 2029 is the same date in both', () => {
    const mismatches: string[] = [];
    let compared = 0;
    for (let t = FROM; t <= TO; t += DAY) {
      if (APART.some(([from, to]) => t >= from && t <= to)) continue;
      const [gy, gm, gd] = ymd(t);
      const got = toHijri(gy, gm, gd);
      const want = icuHijri(gy, gm, gd);
      compared++;
      if (!got || got.hy !== want.year || got.hm !== want.month || got.hd !== want.day) {
        mismatches.push(`${gy}-${gm}-${gd}: ${JSON.stringify(got)} vs ICU ${JSON.stringify(want)}`);
      }
    }
    expect(mismatches).toEqual([]);
    expect(compared).toBe((TO - FROM) / DAY + 1 - 60);
  });
});
