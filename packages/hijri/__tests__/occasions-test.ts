/**
 * The marked days (src/occasions.ts): the white days, the first ten days of Dhu al-Hijjah, the occasion of a day
 * and the seasons.
 */
import {
  hijriFor,
  isFirstTenOfDhulHijjah,
  isWhiteDay,
  nextWhiteDays,
  occasionOn,
  seasonOn,
  WHITE_DAYS,
  whiteDaysOf,
  type HijriDate,
} from '../src';

const noon = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);
const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];
const h = (month: number, day: number): HijriDate => ({ year: 1448, month, day });

describe('the white days', () => {
  test('the 13th, 14th and 15th', () => {
    expect(WHITE_DAYS).toEqual([13, 14, 15]);
    for (let day = 1; day <= 30; day++) expect(isWhiteDay(h(7, day))).toBe(WHITE_DAYS.includes(day));
    expect(isWhiteDay({ year: NaN, month: NaN, day: NaN })).toBe(false);
  });

  test('whiteDaysOf: the Gregorian days of the 13th and the 15th', () => {
    const days = whiteDaysOf(1448, 7);
    expect(hijriFor(days.start)).toEqual(h(7, 13));
    expect(hijriFor(days.end)).toEqual(h(7, 15));
    expect(days.days).toBe(3);
    expect(Math.round((days.end.getTime() - days.start.getTime()) / 86_400_000)).toBe(2);
    expect(hijriFor(whiteDaysOf(1448, 7, -1).start, -1)).toEqual(h(7, 13));
    expect(whiteDaysOf(1501, 1).start.getTime()).toBeNaN();
  });

  test("nextWhiteDays: this month's until the 15th has passed", () => {
    // 8 December 2026 is 28 Jumada al-Akhirah 1448: next are Rajab's.
    const next = nextWhiteDays(noon(2026, 12, 8));
    expect(next).toMatchObject({ year: 1448, month: 7, days: 3 });
    expect(hijriFor(next.start)).toEqual(h(7, 13));
    expect(next.daysUntil).toBe(Math.round((next.start.getTime() - noon(2026, 12, 8).getTime()) / 86_400_000));
    // On the 12th: tomorrow.
    const eve = new Date(next.start.getFullYear(), next.start.getMonth(), next.start.getDate() - 1, 12);
    expect(nextWhiteDays(eve)).toMatchObject({ month: 7, daysUntil: 1 });
    // On the 13th, 14th and 15th: now.
    for (let i = 0; i < 3; i++) {
      const day = new Date(next.start.getFullYear(), next.start.getMonth(), next.start.getDate() + i, 12);
      expect(nextWhiteDays(day)).toMatchObject({ month: 7, daysUntil: 0 });
    }
    // On the 16th: next month's.
    const after = new Date(next.end.getFullYear(), next.end.getMonth(), next.end.getDate() + 1, 12);
    expect(nextWhiteDays(after)).toMatchObject({ year: 1448, month: 8 });
  });

  test('nextWhiteDays: after 15 Dhu al-Hijjah it is Muharram of the next year', () => {
    const lateInYear = new Date(2027, 4, 25, 12);
    expect(hijriFor(lateInYear)).toMatchObject({ year: 1448, month: 12 });
    expect(nextWhiteDays(lateInYear)).toMatchObject({ year: 1449, month: 1 });
  });

  test('nextWhiteDays: with the sighting adjustment', () => {
    const next = nextWhiteDays(noon(2026, 12, 8), -1);
    expect(hijriFor(next.start, -1)).toEqual(h(7, 13));
    expect(ymd(next.start)).toEqual(ymd(new Date(whiteDaysOf(1448, 7).start.getTime() + 86_400_000)));
  });
});

describe('isFirstTenOfDhulHijjah', () => {
  test('1 to 10 Dhu al-Hijjah', () => {
    for (let day = 1; day <= 30; day++) expect(isFirstTenOfDhulHijjah(h(12, day))).toBe(day <= 10);
    expect(isFirstTenOfDhulHijjah(h(11, 5))).toBe(false);
    expect(isFirstTenOfDhulHijjah(h(12, 0))).toBe(false);
  });
});

describe('occasionOn', () => {
  test.each([
    [9, 1, 'ramadan'],
    [9, 14, 'ramadan'],
    [9, 20, 'ramadan'],
    [9, 21, 'lastTen'],
    [9, 30, 'lastTen'],
    [10, 1, 'eidFitr'],
    [10, 3, 'eidFitr'],
    [10, 4, null],
    [12, 1, 'dhulHijjah'],
    [12, 8, 'dhulHijjah'],
    [12, 9, 'arafah'],
    [12, 10, 'eidAdha'],
    [12, 13, 'eidAdha'],
    [12, 14, 'whiteDays'],
    [12, 16, null],
    [1, 1, 'newYear'],
    [1, 2, null],
    [1, 9, 'ashura'],
    [1, 10, 'ashura'],
    [1, 11, null],
    [1, 13, 'whiteDays'],
    [7, 15, 'whiteDays'],
    [7, 16, null],
  ] as const)('%i/%i → %s', (month, day, occasion) => {
    expect(occasionOn(h(month, day))).toBe(occasion);
  });

  test("a Friday with nothing else is Jumu'ah, when the weekday is given", () => {
    expect(occasionOn(h(7, 20), 5)).toBe('jumuah');
    expect(occasionOn(h(7, 20), 4)).toBeNull();
    expect(occasionOn(h(7, 20))).toBeNull();
    // An occasion of the calendar comes first.
    expect(occasionOn(h(9, 5), 5)).toBe('ramadan');
    expect(occasionOn(h(7, 14), 5)).toBe('whiteDays');
  });
});

describe('seasonOn', () => {
  test('Ramadan, and Arafah to 13 Dhu al-Hijjah', () => {
    expect(seasonOn(h(9, 1))).toBe('ramadan');
    expect(seasonOn(h(9, 30))).toBe('ramadan');
    expect(seasonOn(h(8, 30))).toBeNull();
    expect(seasonOn(h(10, 1))).toBeNull();
    expect(seasonOn(h(12, 8))).toBeNull();
    expect(seasonOn(h(12, 9))).toBe('adha');
    expect(seasonOn(h(12, 13))).toBe('adha');
    expect(seasonOn(h(12, 14))).toBeNull();
    expect(seasonOn({ year: NaN, month: NaN, day: NaN })).toBeNull();
  });
});
