/**
 * The events beyond the list (src/events.ts): one event by name, its next occurrence, the days until it, the
 * events of a Hijri year and of a Gregorian range. eventOn and upcomingEvents are tested in hijri-test.ts.
 */
import {
  daysUntilEvent,
  eventById,
  eventDate,
  EVENTS,
  eventsBetween,
  eventsInYear,
  gregorianFor,
  hijriFor,
  monthLength,
  nextEvent,
  upcomingEvents,
  type IslamicEventId,
} from '../src';

const noon = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);
const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];

describe('eventById', () => {
  test('each entry of the list', () => {
    for (const event of EVENTS) expect(eventById(event.id)).toBe(event);
  });

  test('an unknown name throws a RangeError that names it', () => {
    expect(() => eventById('hajj' as IslamicEventId)).toThrow(RangeError);
    expect(() => eventById('hajj' as IslamicEventId)).toThrow(/"hajj".*newYear/);
  });
});

describe('nextEvent / daysUntilEvent', () => {
  test('the same occurrence as upcomingEvents, for every event and adjustment', () => {
    for (const offset of [-2, 0, 1]) {
      for (const from of [noon(2026, 12, 8), noon(2027, 2, 8), noon(2027, 3, 1), noon(2027, 6, 5)]) {
        const all = upcomingEvents(from, offset, EVENTS.length);
        for (const event of EVENTS) {
          expect(nextEvent(event.id, from, offset)).toEqual(all.find((e) => e.id === event.id));
          expect(daysUntilEvent(event.id, from, offset)).toBe(all.find((e) => e.id === event.id)?.days);
        }
      }
    }
  });

  test('Ramadan from 8 December 2026: 8 February 2027, in 62 days', () => {
    const next = nextEvent('ramadan', noon(2026, 12, 8));
    expect(next).toMatchObject({ id: 'ramadan', year: 1448, month: 9, day: 1, days: 62 });
    expect(ymd(next.date)).toEqual([2027, 2, 8]);
    expect(daysUntilEvent('ramadan', noon(2026, 12, 8))).toBe(62);
  });

  test("0 on the day, then next year's", () => {
    expect(daysUntilEvent('ramadan', noon(2027, 2, 8))).toBe(0);
    const after = nextEvent('ramadan', noon(2027, 2, 9));
    expect(after.year).toBe(1449);
    expect(after.days).toBe(
      Math.round((gregorianFor({ year: 1449, month: 9, day: 1 }).getTime() - noon(2027, 2, 9).getTime()) / 86_400_000),
    );
  });

  test('0 all through the last ten nights', () => {
    expect(daysUntilEvent('lastTenNights', noon(2027, 2, 27))).toBe(1);
    expect(daysUntilEvent('lastTenNights', noon(2027, 2, 28))).toBe(0);
    expect(daysUntilEvent('lastTenNights', noon(2027, 3, 8))).toBe(0);
    expect(nextEvent('lastTenNights', noon(2027, 3, 9)).year).toBe(1449);
  });

  test('the sighting adjustment moves the count', () => {
    expect(daysUntilEvent('ramadan', noon(2026, 12, 8), -1)).toBe(63);
    expect(daysUntilEvent('ramadan', noon(2026, 12, 8), 1)).toBe(61);
  });

  test('an unknown name throws', () => {
    expect(() => nextEvent('hajj' as IslamicEventId, noon(2026, 12, 8))).toThrow(RangeError);
    expect(() => daysUntilEvent('hajj' as IslamicEventId, noon(2026, 12, 8))).toThrow(RangeError);
  });

  test('outside the table there is nothing to count', () => {
    expect(daysUntilEvent('ramadan', noon(1900, 1, 1))).toBeNaN();
  });
});

describe('eventDate', () => {
  test('the first day of the event in that year', () => {
    expect(ymd(eventDate('ramadan', 1447))).toEqual([2026, 2, 18]);
    expect(ymd(eventDate('eidFitr', 1447))).toEqual([2026, 3, 20]);
    expect(ymd(eventDate('newYear', 1448))).toEqual([2026, 6, 16]);
    for (const event of EVENTS) expect(hijriFor(eventDate(event.id, 1448))).toEqual({ year: 1448, month: event.month, day: event.day });
  });

  test('with the sighting adjustment, and outside the table', () => {
    expect(ymd(eventDate('ramadan', 1447, -1))).toEqual([2026, 2, 19]);
    expect(eventDate('ramadan', 1501).getTime()).toBeNaN();
    expect(() => eventDate('hajj' as IslamicEventId, 1448)).toThrow(RangeError);
  });
});

describe('eventsInYear', () => {
  test('the nine events in calendar order, with their Gregorian days', () => {
    const year = eventsInYear(1448);
    expect(year.map((e) => e.id)).toEqual(EVENTS.map((e) => e.id));
    for (const event of year) {
      expect(event.year).toBe(1448);
      expect(hijriFor(event.date)).toEqual({ year: 1448, month: event.month, day: event.day });
      expect(hijriFor(event.endDate)).toEqual({ year: 1448, month: event.month, day: event.lastDay });
      expect(event.date.getHours()).toBe(12);
    }
    for (let i = 1; i < year.length; i++) expect(year[i].date.getTime()).toBeGreaterThan(year[i - 1].date.getTime());
  });

  test('an event of one day ends the day it begins', () => {
    const eid = eventsInYear(1448).find((e) => e.id === 'eidFitr');
    expect(eid?.endDate.getTime()).toBe(eid?.date.getTime());
    expect(eid?.lastDay).toBe(1);
  });

  test('the last ten nights end with the month: the 29th or the 30th', () => {
    expect(monthLength(1448, 9)).toBe(29);
    expect(eventsInYear(1448).find((e) => e.id === 'lastTenNights')).toMatchObject({ day: 21, endDay: 30, lastDay: 29 });
    expect(monthLength(1447, 9)).toBe(30);
    expect(eventsInYear(1447).find((e) => e.id === 'lastTenNights')).toMatchObject({ lastDay: 30 });
  });

  test('the sighting adjustment moves every date', () => {
    const plain = eventsInYear(1448);
    const late = eventsInYear(1448, -1);
    late.forEach((event, i) => {
      expect(event.date.getTime() - plain[i].date.getTime()).toBe(86_400_000);
      expect(event.endDate.getTime() - plain[i].endDate.getTime()).toBe(86_400_000);
    });
  });

  test('an empty list outside the table', () => {
    expect(eventsInYear(1355)).toEqual([]);
    expect(eventsInYear(1501)).toEqual([]);
    expect(eventsInYear(NaN)).toEqual([]);
  });
});

describe('eventsBetween', () => {
  test('the Gregorian year 2027 holds each of the nine once', () => {
    const list = eventsBetween(noon(2027, 1, 1), noon(2027, 12, 31));
    expect(list.map((e) => `${e.id} ${e.year}`)).toEqual([
      'midShaban 1448',
      'ramadan 1448',
      'lastTenNights 1448',
      'eidFitr 1448',
      'arafah 1448',
      'eidAdha 1448',
      'newYear 1449',
      'ashura 1449',
      'mawlid 1449',
    ]);
    for (let i = 1; i < list.length; i++) expect(list[i].date.getTime()).toBeGreaterThan(list[i - 1].date.getTime());
  });

  test('the ends of the range are inclusive', () => {
    const eid = eventDate('eidFitr', 1448);
    expect(eventsBetween(eid, eid).map((e) => e.id)).toEqual(['eidFitr']);
    const dayBefore = new Date(eid.getFullYear(), eid.getMonth(), eid.getDate() - 1, 12);
    expect(eventsBetween(dayBefore, dayBefore).map((e) => e.id)).toEqual(['lastTenNights']);
    const dayAfter = new Date(eid.getFullYear(), eid.getMonth(), eid.getDate() + 1);
    expect(eventsBetween(dayAfter, dayAfter)).toEqual([]);
  });

  test('a multi-day event counts when any of its days is inside', () => {
    expect(eventsBetween(noon(2027, 3, 5), noon(2027, 3, 6)).map((e) => e.id)).toEqual(['lastTenNights']);
  });

  test('a Gregorian year can hold the same event twice', () => {
    // 1 Muharram 1429 is 10 January 2008 and 1 Muharram 1430 is 29 December 2008.
    const years = eventsBetween(noon(2008, 1, 1), noon(2008, 12, 31))
      .filter((e) => e.id === 'newYear')
      .map((e) => e.year);
    expect(years).toEqual([1429, 1430]);
  });

  test('with the sighting adjustment', () => {
    const eid = eventDate('eidFitr', 1448, -1);
    expect(eventsBetween(eid, eid, -1).map((e) => e.id)).toEqual(['eidFitr']);
    expect(eventsBetween(eid, eid).map((e) => e.id)).toEqual([]);
  });

  test('nothing when the range is backwards, invalid or outside the table', () => {
    expect(eventsBetween(noon(2027, 12, 31), noon(2027, 1, 1))).toEqual([]);
    expect(eventsBetween(new Date(NaN), noon(2027, 1, 1))).toEqual([]);
    expect(eventsBetween(noon(1900, 1, 1), noon(1900, 12, 31))).toEqual([]);
    expect(eventsBetween(noon(2090, 1, 1), noon(2090, 12, 31))).toEqual([]);
  });

  test('a range that starts before the table or ends after it keeps what is inside', () => {
    expect(eventsBetween(noon(1930, 1, 1), noon(1937, 3, 14)).map((e) => `${e.id} ${e.year}`)).toEqual(['newYear 1356']);
    expect(eventsBetween(noon(2077, 10, 1), noon(2100, 1, 1)).map((e) => `${e.id} ${e.year}`)).toEqual(['arafah 1500', 'eidAdha 1500']);
  });
});
