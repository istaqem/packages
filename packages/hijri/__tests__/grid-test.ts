/**
 * The calendar grids (src/grid.ts). Anchors: Ramadan 1448 begins on Monday 8 February 2027 and has 29 days;
 * February 2027 begins on a Monday too.
 */
import {
  eventsInGrid,
  gregorianFor,
  gregorianMonthGrid,
  hijriFor,
  hijriMonthGrid,
  hijriSpanOfMonth,
  monthLength,
  weekdayOrder,
  type MonthGrid,
} from '../src';

const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];

/** What every grid must satisfy, whatever the month. */
function expectWellFormed(grid: MonthGrid) {
  expect(grid.weeks.every((week) => week.length === 7)).toBe(true);
  expect(grid.weeks.flat().filter(Boolean)).toEqual(grid.days);
  expect(grid.weeks.flat()).toHaveLength(grid.leading + grid.days.length + grid.trailing);
  expect(grid.leading).toBeLessThan(7);
  expect(grid.trailing).toBeLessThan(7);
  grid.weeks.forEach((week) => week.forEach((cell, column) => cell && expect(cell.weekday).toBe(grid.weekdays[column])));
  grid.days.forEach((day) => {
    expect(day.weekday).toBe(day.date.getDay());
    expect(day.date.getHours()).toBe(12);
  });
}

describe('weekdayOrder', () => {
  test('Sunday first unless told otherwise', () => {
    expect(weekdayOrder()).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(weekdayOrder(1)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(weekdayOrder(6)).toEqual([6, 0, 1, 2, 3, 4, 5]);
  });

  test('a start outside 0 to 6 wraps round', () => {
    expect(weekdayOrder(7)).toEqual(weekdayOrder(0));
    expect(weekdayOrder(-1)).toEqual(weekdayOrder(6));
  });
});

describe('hijriMonthGrid', () => {
  test('Ramadan 1448, weeks from Sunday', () => {
    const grid = hijriMonthGrid(1448, 9);
    expect([grid.year, grid.month]).toEqual([1448, 9]);
    expect(grid.days).toHaveLength(29);
    expect(grid.leading).toBe(1);
    expect(grid.trailing).toBe(5);
    expect(grid.weeks).toHaveLength(5);
    expect(grid.weeks[0].map((cell) => cell?.hijri.day ?? null)).toEqual([null, 1, 2, 3, 4, 5, 6]);
    expect(grid.weeks[4].map((cell) => cell?.hijri.day ?? null)).toEqual([28, 29, null, null, null, null, null]);
    expect(ymd(grid.days[0].date)).toEqual([2027, 2, 8]);
    expect(ymd(grid.days[28].date)).toEqual([2027, 3, 8]);
    expectWellFormed(grid);
  });

  test('each day has its Hijri date, its Gregorian day and its event', () => {
    const grid = hijriMonthGrid(1448, 9);
    grid.days.forEach((day, i) => {
      expect(day.hijri).toEqual({ year: 1448, month: 9, day: i + 1 });
      expect(day.date.getTime()).toBe(gregorianFor(day.hijri).getTime());
      expect(day.event?.id).toBe(i === 0 ? 'ramadan' : i >= 20 ? 'lastTenNights' : undefined);
      expect('event' in day).toBe(i === 0 || i >= 20);
    });
  });

  test('the first day of the week', () => {
    expect(hijriMonthGrid(1448, 9, { weekStart: 1 })).toMatchObject({ leading: 0, trailing: 6, weekdays: [1, 2, 3, 4, 5, 6, 0] });
    expect(hijriMonthGrid(1448, 9, { weekStart: 6 })).toMatchObject({ leading: 2, trailing: 4 });
    for (let weekStart = 0; weekStart < 7; weekStart++) expectWellFormed(hijriMonthGrid(1448, 9, { weekStart }));
  });

  test('the sighting adjustment moves the month across the weekdays', () => {
    const late = hijriMonthGrid(1448, 9, { offset: -1 });
    expect(late.leading).toBe(2);
    expect(ymd(late.days[0].date)).toEqual([2027, 2, 9]);
    expect(hijriFor(late.days[0].date, -1)).toEqual({ year: 1448, month: 9, day: 1 });
    expectWellFormed(late);
  });

  test("the same cells as the app's calendar built: blanks to the first weekday, then the days", () => {
    for (const [year, month] of [
      [1447, 9],
      [1448, 1],
      [1448, 6],
      [1448, 12],
    ]) {
      for (const offset of [-1, 0, 2]) {
        const grid = hijriMonthGrid(year, month, { offset });
        expect(grid.leading).toBe(gregorianFor({ year, month, day: 1 }, offset).getDay());
        expect(grid.days.map((d) => d.hijri.day)).toEqual(Array.from({ length: monthLength(year, month) }, (_, i) => i + 1));
      }
    }
  });

  test('every month of ten years is well formed', () => {
    for (let year = 1440; year < 1450; year++) {
      for (let month = 1; month <= 12; month++) expectWellFormed(hijriMonthGrid(year, month, { weekStart: 6 }));
    }
  });

  test('a month that fills its rows has no trailing cells', () => {
    // A month of 30 days from a Saturday, in weeks from Saturday: 30 = 4 × 7 + 2.
    const grid = hijriMonthGrid(1448, 1, { weekStart: gregorianFor({ year: 1448, month: 1, day: 1 }).getDay() });
    expect(grid.leading).toBe(0);
    expect(grid.trailing).toBe((7 - (grid.days.length % 7)) % 7);
  });

  test('outside the table: an empty grid', () => {
    for (const grid of [hijriMonthGrid(1501, 1), hijriMonthGrid(1448, 13), hijriMonthGrid(NaN, NaN)]) {
      expect(grid).toMatchObject({ days: [], weeks: [], leading: 0, trailing: 0 });
    }
  });
});

describe('gregorianMonthGrid', () => {
  test('February 2027, weeks from Sunday', () => {
    const grid = gregorianMonthGrid(2027, 2);
    expect([grid.year, grid.month]).toEqual([2027, 2]);
    expect(grid.days).toHaveLength(28);
    expect(grid.leading).toBe(1);
    expect(grid.trailing).toBe(6);
    expect(grid.weeks).toHaveLength(5);
    expect(grid.days[7].hijri).toEqual({ year: 1448, month: 9, day: 1 });
    expect(grid.days[7].event?.id).toBe('ramadan');
    expect(grid.days[6].hijri.month).toBe(8);
    expectWellFormed(grid);
  });

  test('each day is that day of the month, with the Hijri date hijriFor gives', () => {
    const grid = gregorianMonthGrid(2026, 12, { offset: -1 });
    expect(grid.days).toHaveLength(31);
    grid.days.forEach((day, i) => {
      expect(ymd(day.date)).toEqual([2026, 12, i + 1]);
      expect(day.hijri).toEqual(hijriFor(day.date, -1));
    });
  });

  test('February in a leap year', () => {
    expect(gregorianMonthGrid(2028, 2).days).toHaveLength(29);
    expect(gregorianMonthGrid(2027, 2).days).toHaveLength(28);
  });

  test('the first day of the week', () => {
    expect(gregorianMonthGrid(2027, 2, { weekStart: 1 })).toMatchObject({ leading: 0, trailing: 0 });
    expect(gregorianMonthGrid(2027, 2, { weekStart: 1 }).weeks).toHaveLength(4);
    for (let weekStart = 0; weekStart < 7; weekStart++) expectWellFormed(gregorianMonthGrid(2026, 12, { weekStart }));
  });

  test('days outside the table keep their cell, with no Hijri date', () => {
    const grid = gregorianMonthGrid(1937, 3); // the table begins on 14 March 1937
    expect(grid.days).toHaveLength(31);
    expect(grid.days[12].hijri.day).toBeNaN();
    expect(grid.days[12].event).toBeUndefined();
    expect(grid.days[13].hijri).toEqual({ year: 1356, month: 1, day: 1 });
    expect(grid.days[13].event?.id).toBe('newYear');
    expectWellFormed(grid);
  });

  test('a year that is not one: an empty grid', () => {
    expect(gregorianMonthGrid(NaN, 1)).toMatchObject({ days: [], weeks: [], leading: 0, trailing: 0 });
  });
});

describe('hijriSpanOfMonth', () => {
  test('the Hijri dates of the first and last day', () => {
    expect(hijriSpanOfMonth(2026, 12)).toEqual({ first: hijriFor(new Date(2026, 11, 1)), last: hijriFor(new Date(2026, 11, 31)) });
    expect(hijriSpanOfMonth(2026, 12).first).toEqual({ year: 1448, month: 6, day: 21 });
    expect(hijriSpanOfMonth(2027, 2).last).toEqual(hijriFor(new Date(2027, 1, 28)));
    expect(hijriSpanOfMonth(2028, 2).last).toEqual(hijriFor(new Date(2028, 1, 29)));
  });

  test('the ends of the matching grid', () => {
    const grid = gregorianMonthGrid(2027, 6, { offset: 1 });
    const span = hijriSpanOfMonth(2027, 6, 1);
    expect(span.first).toEqual(grid.days[0].hijri);
    expect(span.last).toEqual(grid.days[grid.days.length - 1].hijri);
  });

  test('outside the table', () => {
    expect(hijriSpanOfMonth(1900, 1).first.year).toBeNaN();
    expect(hijriSpanOfMonth(1900, 1).last.year).toBeNaN();
  });
});

describe('eventsInGrid', () => {
  test('a Hijri month: each event once, a span from its first to its last day', () => {
    const events = eventsInGrid(hijriMonthGrid(1448, 9));
    expect(events.map((e) => e.id)).toEqual(['ramadan', 'lastTenNights']);
    expect(events[0]).toMatchObject({ year: 1448, month: 9, day: 1, lastDay: 1 });
    expect(ymd(events[0].date)).toEqual([2027, 2, 8]);
    expect(events[0].endDate.getTime()).toBe(events[0].date.getTime());
    expect(events[1]).toMatchObject({ year: 1448, day: 21, endDay: 30, lastDay: 29 });
    expect(ymd(events[1].date)).toEqual([2027, 2, 28]);
    expect(ymd(events[1].endDate)).toEqual([2027, 3, 8]);
  });

  test('a Gregorian month: an event that began before it starts on its first day', () => {
    const events = eventsInGrid(gregorianMonthGrid(2027, 3));
    expect(events.map((e) => e.id)).toEqual(['lastTenNights', 'eidFitr']);
    expect(ymd(events[0].date)).toEqual([2027, 3, 1]);
    expect(ymd(events[0].endDate)).toEqual([2027, 3, 8]);
    expect(events[0].lastDay).toBe(29);
    expect(ymd(events[1].date)).toEqual([2027, 3, 9]);
  });

  test('two events on following days stay apart', () => {
    const events = eventsInGrid(hijriMonthGrid(1448, 12));
    expect(events.map((e) => e.id)).toEqual(['arafah', 'eidAdha']);
  });

  test('a month with none, and an empty grid', () => {
    expect(eventsInGrid(hijriMonthGrid(1448, 6))).toEqual([]);
    expect(eventsInGrid(hijriMonthGrid(1501, 1))).toEqual([]);
  });
});
