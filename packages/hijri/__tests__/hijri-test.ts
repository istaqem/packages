/**
 * The Date-based calendar (src/hijri.ts): Hijri dates of Gregorian days and back, the sighting adjustment, month
 * lengths, month names and the dates of the Islamic year.
 *
 * Days are given as local Dates, the way an app passes them. Anchors used throughout: 1 Ramadan 1447 is
 * 18 February 2026, 1 Shawwal 1447 is 20 March 2026, 1 Muharram 1448 is 16 June 2026, and 5 December 2026 is
 * 25 Jumada al-Akhirah 1448.
 */
import {
  eventOn,
  EVENTS,
  gregorianFor,
  HIJRI_MONTHS,
  hijriFor,
  hijriMonthName,
  monthLength,
  upcomingEvents,
  type HijriLang,
  type IslamicEventId,
} from '../src';
import { hasIcuUmmAlQura, icuHijri } from './support/icu';

/** Local noon of a Gregorian day. */
const noon = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);
const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];
const nextDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12);
const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86_400_000);
const NAN_DATE = { year: NaN, month: NaN, day: NaN };

describe('hijriFor / gregorianFor', () => {
  test('known anchors', () => {
    expect(hijriFor(noon(2026, 2, 18))).toEqual({ year: 1447, month: 9, day: 1 });
    expect(hijriFor(noon(2026, 2, 17)).month).toBe(8);
    expect(hijriFor(noon(2026, 3, 20))).toEqual({ year: 1447, month: 10, day: 1 });
    expect(hijriFor(noon(2026, 6, 16))).toEqual({ year: 1448, month: 1, day: 1 });
    expect(hijriFor(noon(2026, 12, 5))).toEqual({ year: 1448, month: 6, day: 25 });
    expect(ymd(gregorianFor({ year: 1447, month: 9, day: 1 }))).toEqual([2026, 2, 18]);
    expect(ymd(gregorianFor({ year: 1448, month: 1, day: 1 }))).toEqual([2026, 6, 16]);
  });

  test('only the day counts, not the time of day', () => {
    const want = { year: 1448, month: 6, day: 25 };
    expect(hijriFor(new Date(2026, 11, 5, 0, 0, 0))).toEqual(want);
    expect(hijriFor(new Date(2026, 11, 5, 23, 59, 59))).toEqual(want);
    expect(hijriFor(new Date(2026, 11, 6, 0, 0, 0))).toEqual({ year: 1448, month: 6, day: 26 });
  });

  test('the Date given is not changed', () => {
    const date = noon(2026, 12, 5);
    hijriFor(date, 2);
    expect(date.getTime()).toBe(noon(2026, 12, 5).getTime());
  });

  test.each([-2, -1, 0, 1, 2])('round trip over ten years with offset %i', (offset) => {
    for (let d = noon(2020, 1, 1); d.getFullYear() < 2030; d = nextDay(d)) {
      const back = gregorianFor(hijriFor(d, offset), offset);
      if (back.getTime() !== d.getTime()) throw new Error(`${d.toDateString()} came back as ${back.toDateString()}`);
    }
  });

  test('the offset moves the Hijri date by whole days (sighting adjustment)', () => {
    // 17 Feb 2026 is the last day of Sha'ban; with +1 (the month began a day earlier here) it already reads
    // 1 Ramadan.
    expect(hijriFor(noon(2026, 2, 17), 1)).toEqual({ year: 1447, month: 9, day: 1 });
    expect(hijriFor(noon(2026, 2, 16), 2)).toEqual({ year: 1447, month: 9, day: 1 });
    // −1: 1 Ramadan is a day later on the Gregorian calendar.
    expect(hijriFor(noon(2026, 2, 19), -1)).toEqual({ year: 1447, month: 9, day: 1 });
    expect(hijriFor(noon(2026, 2, 20), -2)).toEqual({ year: 1447, month: 9, day: 1 });
    expect(hijriFor(noon(2026, 2, 18), -1)).toEqual({ year: 1447, month: 8, day: 29 });
    expect(ymd(gregorianFor({ year: 1447, month: 9, day: 1 }, 1))).toEqual([2026, 2, 17]);
    expect(ymd(gregorianFor({ year: 1447, month: 9, day: 1 }, -2))).toEqual([2026, 2, 20]);
  });

  test('the offset crosses Gregorian month and year ends', () => {
    expect(hijriFor(noon(2024, 12, 31), 1)).toEqual(hijriFor(noon(2025, 1, 1)));
    expect(hijriFor(noon(2024, 3, 1), -1)).toEqual(hijriFor(noon(2024, 2, 29)));
  });

  test('gregorianFor gives local noon (safe from DST and day-boundary slips)', () => {
    for (const offset of [-1, 0, 1]) {
      const d = gregorianFor({ year: 1448, month: 6, day: 25 }, offset);
      expect([d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()]).toEqual([12, 0, 0, 0]);
    }
  });

  test('consecutive days advance one Hijri day, starting a new month only after day 29 or 30', () => {
    let prev = hijriFor(noon(2026, 1, 1));
    for (let i = 1; i < 366; i++) {
      const cur = hijriFor(noon(2026, 1, 1 + i));
      if (cur.month === prev.month) {
        expect(cur.day).toBe(prev.day + 1);
      } else {
        expect(cur.day).toBe(1);
        expect([29, 30]).toContain(prev.day);
        expect(prev.day).toBe(monthLength(prev.year, prev.month));
        expect(cur.month).toBe(prev.month === 12 ? 1 : prev.month + 1);
        expect(cur.year).toBe(prev.month === 12 ? prev.year + 1 : prev.year);
      }
      prev = cur;
    }
  });

  (hasIcuUmmAlQura ? test : test.skip)('every day of 2026 and 2027 matches ICU’s Umm al-Qura calendar', () => {
    // The wider comparison (1999 to 2029) is in ummalqura-test.ts; this one goes through local Dates.
    const mismatches: string[] = [];
    for (let d = noon(2026, 1, 1); d.getFullYear() < 2028; d = nextDay(d)) {
      const [y, m, day] = ymd(d);
      const got = hijriFor(d);
      const want = icuHijri(y, m, day);
      if (got.year !== want.year || got.month !== want.month || got.day !== want.day) {
        mismatches.push(`${y}-${m}-${day}: ${JSON.stringify(got)} vs ${JSON.stringify(want)}`);
      }
    }
    expect(mismatches).toEqual([]);
  });
});

describe('the edges of the table (1 Muharram 1356 = 14 March 1937, 30 Dhu al-Hijjah 1500 = 16 November 2077)', () => {
  test('the first and the last day convert both ways', () => {
    expect(hijriFor(noon(1937, 3, 14))).toEqual({ year: 1356, month: 1, day: 1 });
    expect(hijriFor(noon(2077, 11, 16))).toEqual({ year: 1500, month: 12, day: 30 });
    expect(ymd(gregorianFor({ year: 1356, month: 1, day: 1 }))).toEqual([1937, 3, 14]);
    expect(ymd(gregorianFor({ year: 1500, month: 12, day: 30 }))).toEqual([2077, 11, 16]);
  });

  test('a day outside the table has NaN fields', () => {
    expect(hijriFor(noon(1937, 3, 13))).toEqual(NAN_DATE);
    expect(hijriFor(noon(2077, 11, 17))).toEqual(NAN_DATE);
    expect(hijriFor(noon(1900, 1, 1))).toEqual(NAN_DATE);
    expect(hijriFor(new Date(NaN))).toEqual(NAN_DATE);
  });

  test('the offset can push a day over the edge, or bring one back inside', () => {
    expect(hijriFor(noon(2077, 11, 16), 1)).toEqual(NAN_DATE);
    expect(hijriFor(noon(2077, 11, 17), -1)).toEqual({ year: 1500, month: 12, day: 30 });
    expect(hijriFor(noon(1937, 3, 14), -1)).toEqual(NAN_DATE);
    expect(hijriFor(noon(1937, 3, 13), 1)).toEqual({ year: 1356, month: 1, day: 1 });
  });

  test('a Hijri date outside the table is an Invalid Date', () => {
    expect(gregorianFor({ year: 1355, month: 12, day: 29 }).getTime()).toBeNaN();
    expect(gregorianFor({ year: 1501, month: 1, day: 1 }).getTime()).toBeNaN();
    expect(gregorianFor({ year: 1448, month: 13, day: 1 }).getTime()).toBeNaN();
    expect(gregorianFor({ year: 1448, month: 0, day: 1 }).getTime()).toBeNaN();
    expect(gregorianFor(NAN_DATE).getTime()).toBeNaN();
    expect(gregorianFor(NAN_DATE, 1).getTime()).toBeNaN();
  });

  test('day 30 of a month of 29 days is the first of the next month', () => {
    expect(monthLength(1446, 9)).toBe(29);
    expect(gregorianFor({ year: 1446, month: 9, day: 30 }).getTime()).toBe(gregorianFor({ year: 1446, month: 10, day: 1 }).getTime());
  });
});

describe('monthLength', () => {
  test('Ramadan 1447 has 30 days (18 Feb → 20 Mar 2026), Ramadan 1446 had 29 (1 Mar → 30 Mar 2025)', () => {
    expect(monthLength(1447, 9)).toBe(30);
    expect(monthLength(1446, 9)).toBe(29);
  });

  test('it is the number of days from the first of the month to the first of the next, for every month', () => {
    for (let year = 1356; year <= 1500; year++) {
      for (let month = 1; month <= 12; month++) {
        const n = monthLength(year, month);
        // 28 once: Sha'ban 1364, an oddity of the published table (see ummalqura-test.ts).
        expect(year === 1364 && month === 8 ? [28] : [29, 30]).toContain(n);
        // The next month, except after the table's last one.
        if (year === 1500 && month === 12) continue;
        const next = month === 12 ? { year: year + 1, month: 1, day: 1 } : { year, month: month + 1, day: 1 };
        expect(daysBetween(gregorianFor({ year, month, day: 1 }), gregorianFor(next))).toBe(n);
      }
    }
  });

  test('Dhu al-Hijjah reaches into the next year’s Muharram', () => {
    // 1 Dhu al-Hijjah 1447 → 1 Muharram 1448 (16 Jun 2026)
    const start = gregorianFor({ year: 1447, month: 12, day: 1 });
    const end = gregorianFor({ year: 1448, month: 1, day: 1 });
    expect(daysBetween(start, end)).toBe(monthLength(1447, 12));
  });

  test('the first and the last month of the table', () => {
    expect(monthLength(1356, 1)).toBe(29);
    expect(monthLength(1500, 12)).toBe(30);
  });

  test('NaN outside the table and for a month that is not 1 to 12', () => {
    expect(monthLength(1355, 12)).toBeNaN();
    expect(monthLength(1501, 1)).toBeNaN();
    expect(monthLength(1448, 0)).toBeNaN();
    expect(monthLength(1448, 13)).toBeNaN();
    expect(monthLength(1448, 1.5)).toBeNaN();
    expect(monthLength(NaN, NaN)).toBeNaN();
  });
});

describe('month names', () => {
  const LANGS: HijriLang[] = ['en', 'fr', 'es', 'ru', 'ar'];

  test('five languages', () => {
    expect(Object.keys(HIJRI_MONTHS).sort()).toEqual([...LANGS].sort());
  });

  test.each(LANGS)('%s has twelve names, all different and none empty', (lang) => {
    const names = HIJRI_MONTHS[lang];
    expect(names).toHaveLength(12);
    expect(new Set(names).size).toBe(12);
    for (const name of names) expect(name.trim()).toBe(name);
    for (const name of names) expect(name.length).toBeGreaterThan(2);
  });

  test.each(LANGS)('hijriMonthName(%s) reads month 1 to 12 from the list', (lang) => {
    for (let month = 1; month <= 12; month++) expect(hijriMonthName(month, lang)).toBe(HIJRI_MONTHS[lang][month - 1]);
  });

  test('the first, the ninth and the last month in each language', () => {
    expect([1, 9, 12].map((m) => hijriMonthName(m, 'en'))).toEqual(['Muharram', 'Ramadan', 'Dhu al-Hijjah']);
    expect([1, 9, 12].map((m) => hijriMonthName(m, 'fr'))).toEqual(['Mouharram', 'Ramadan', 'Dhou al-hijja']);
    expect([1, 9, 12].map((m) => hijriMonthName(m, 'es'))).toEqual(['Muharram', 'Ramadán', 'Dhu al-Hiyya']);
    expect([1, 9, 12].map((m) => hijriMonthName(m, 'ru'))).toEqual(['Мухаррам', 'Рамадан', 'Зуль-хиджа']);
    expect([1, 9, 12].map((m) => hijriMonthName(m, 'ar'))).toEqual(['محرم', 'رمضان', 'ذو الحجة']);
  });

  test('Arabic names are Arabic letters and spaces only, Russian ones Cyrillic', () => {
    for (const name of HIJRI_MONTHS.ar) expect(name).toMatch(/^[\u0621-\u064A ]+$/);
    for (const name of HIJRI_MONTHS.ru) expect(name).toMatch(/^[\u0400-\u04FF -]+$/);
  });

  // Regression: a number that is not a month gave undefined, from a function typed as returning a string.
  test('a number that is not a month gives an empty string', () => {
    expect(hijriMonthName(0, 'en')).toBe('');
    expect(hijriMonthName(13, 'ar')).toBe('');
    expect(hijriMonthName(NaN, 'fr')).toBe('');
    expect(hijriMonthName(hijriFor(noon(1900, 1, 1)).month, 'en')).toBe('');
  });
});

/** Every event with its Hijri month and day: the list is the specification. */
const EXPECTED_EVENTS: [IslamicEventId, number, number, number?][] = [
  ['newYear', 1, 1],
  ['ashura', 1, 10],
  ['mawlid', 3, 12],
  ['midShaban', 8, 15],
  ['ramadan', 9, 1],
  ['lastTenNights', 9, 21, 30],
  ['eidFitr', 10, 1],
  ['arafah', 12, 9],
  ['eidAdha', 12, 10],
];

describe('EVENTS / eventOn', () => {
  test('the nine dates of the year, in calendar order', () => {
    expect(EVENTS.map((e) => [e.id, e.month, e.day, ...(e.endDay ? [e.endDay] : [])])).toEqual(EXPECTED_EVENTS);
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
  });

  // One row per test: the row is read from the list, because Jest takes a fourth parameter for a callback.
  const EVENT_IDS = EXPECTED_EVENTS.map(([id]) => id);
  test.each(EVENT_IDS)('%s: on its day, in its month only, and not the days around it', (id) => {
    const [, month, day, endDay] = EXPECTED_EVENTS.find((row) => row[0] === id)!;
    expect(eventOn({ year: 1448, month, day })?.id).toBe(id);
    // The same day in another month is not the event, and the year does not matter.
    expect(eventOn({ year: 1448, month: month === 12 ? 11 : month + 1, day })?.id).not.toBe(id);
    expect(eventOn({ year: 1400, month, day })?.id).toBe(id);
    // The day before and the day after the event (after its last day when it has several) are not it.
    expect(eventOn({ year: 1448, month, day: day - 1 })?.id).not.toBe(id);
    expect(eventOn({ year: 1448, month, day: (endDay ?? day) + 1 })?.id).not.toBe(id);
  });

  test('a day that is no event', () => {
    expect(eventOn({ year: 1448, month: 1, day: 2 })).toBeUndefined();
    expect(eventOn({ year: 1448, month: 6, day: 25 })).toBeUndefined();
    expect(eventOn({ year: NaN, month: NaN, day: NaN })).toBeUndefined();
  });

  test('the last ten nights cover 21–30 Ramadan, nothing before', () => {
    expect(eventOn({ year: 1448, month: 9, day: 2 })).toBeUndefined();
    expect(eventOn({ year: 1448, month: 9, day: 20 })).toBeUndefined();
    for (let day = 21; day <= 30; day++) expect(eventOn({ year: 1448, month: 9, day })?.id).toBe('lastTenNights');
  });

  test('every day of 1448 that is an event is one of the nine, 18 days in all', () => {
    const found: string[] = [];
    for (let month = 1; month <= 12; month++) {
      for (let day = 1; day <= monthLength(1448, month); day++) {
        const event = eventOn({ year: 1448, month, day });
        if (event) found.push(event.id);
      }
    }
    // Eight single days, and the last ten nights (nine of them when Ramadan has 29 days).
    expect(found).toHaveLength(8 + (monthLength(1448, 9) - 20));
    expect([...new Set(found)]).toEqual(EXPECTED_EVENTS.map(([id]) => id));
  });

  test('Arafah is the day before Eid al-Adha, and both come as their own events', () => {
    expect(eventOn(hijriFor(noon(2026, 5, 26)))?.id).toBe('arafah');
    expect(eventOn(hijriFor(noon(2026, 5, 27)))?.id).toBe('eidAdha');
  });
});

describe('upcomingEvents', () => {
  test('from 5 Dec 2026 (25 Jumada II 1448): this year’s remaining events, soonest first', () => {
    const from = noon(2026, 12, 5);
    const list = upcomingEvents(from, 0);
    expect(list).toHaveLength(6);
    expect(list.map((e) => e.id)).toEqual(['midShaban', 'ramadan', 'lastTenNights', 'eidFitr', 'arafah', 'eidAdha']);
    expect(list.every((e) => e.year === 1448)).toBe(true);
    for (const e of list) {
      // The date is the event's first day, and days counts from today.
      expect(hijriFor(e.date)).toEqual({ year: 1448, month: e.month, day: e.day });
      expect(e.date.getHours()).toBe(12);
      expect(e.days).toBe(daysBetween(from, e.date));
    }
    for (let i = 1; i < list.length; i++) expect(list[i].days).toBeGreaterThanOrEqual(list[i - 1].days);
    // Arafah is the day before Eid al-Adha.
    expect(list[5].days - list[4].days).toBe(1);
  });

  test('the Gregorian dates of the 1448 events', () => {
    const list = upcomingEvents(noon(2026, 12, 5), 0, 99);
    expect(list.map((e) => [e.id, e.year, ...ymd(e.date), e.days])).toEqual([
      ['midShaban', 1448, 2027, 1, 23, 49],
      ['ramadan', 1448, 2027, 2, 8, 65],
      ['lastTenNights', 1448, 2027, 2, 28, 85],
      ['eidFitr', 1448, 2027, 3, 9, 94],
      ['arafah', 1448, 2027, 5, 15, 161],
      ['eidAdha', 1448, 2027, 5, 16, 162],
      ['newYear', 1449, 2027, 6, 6, 183],
      ['ashura', 1449, 2027, 6, 15, 192],
      ['mawlid', 1449, 2027, 8, 14, 252],
    ]);
  });

  (hasIcuUmmAlQura ? test : test.skip)('the dates agree with ICU’s Umm al-Qura calendar', () => {
    for (const e of upcomingEvents(noon(2026, 12, 5), 0, 99)) {
      const [y, m, d] = ymd(e.date);
      expect(icuHijri(y, m, d)).toEqual({ year: e.year, month: e.month, day: e.day });
    }
  });

  test('each occurrence keeps the event’s own fields', () => {
    const list = upcomingEvents(noon(2026, 12, 5), 0, 99);
    for (const e of list) {
      const event = EVENTS.find((x) => x.id === e.id)!;
      expect(e).toMatchObject(event);
    }
    expect(list.find((e) => e.id === 'lastTenNights')?.endDay).toBe(30);
    // The shared list itself is not changed.
    expect(EVENTS.every((e) => !('year' in e) && !('date' in e))).toBe(true);
  });

  test('all events when count allows; the passed ones move to next year', () => {
    const list = upcomingEvents(noon(2026, 12, 5), 0, 99);
    expect(list).toHaveLength(EVENTS.length);
    const byId = Object.fromEntries(list.map((e) => [e.id, e]));
    expect(byId['newYear'].year).toBe(1449);
    expect(byId['ashura'].year).toBe(1449);
    expect(byId['mawlid'].year).toBe(1449);
    expect(list.slice(-3).map((e) => e.id)).toEqual(['newYear', 'ashura', 'mawlid']);
  });

  test('count limits the list; six by default', () => {
    expect(upcomingEvents(noon(2026, 12, 5))).toHaveLength(6);
    expect(upcomingEvents(noon(2026, 12, 5), 0, 2).map((e) => e.id)).toEqual(['midShaban', 'ramadan']);
    expect(upcomingEvents(noon(2026, 12, 5), 0, 0)).toHaveLength(0);
  });

  test('an event today is 0 days away and stays this year', () => {
    const list = upcomingEvents(noon(2026, 2, 18), 0, 99); // 1 Ramadan 1447
    expect(list[0].id).toBe('ramadan');
    expect(list[0].days).toBe(0);
    expect(list[0].year).toBe(1447);
    expect(list[1].id).toBe('lastTenNights');
    expect(list[1].days).toBe(20);
  });

  test('the day after an event it has moved to next year, a Hijri year away', () => {
    const list = upcomingEvents(noon(2026, 2, 19), 0, 99); // 2 Ramadan 1447
    const ramadan = list.find((e) => e.id === 'ramadan')!;
    expect(ramadan.year).toBe(1448);
    expect(ramadan.days).toBe(354);
    expect(list[list.length - 1].id).toBe('ramadan');
  });

  test('on the first day of the year, the new year is today and every event is this year’s', () => {
    const list = upcomingEvents(noon(2026, 6, 16), 0, 99); // 1 Muharram 1448
    expect(list.map((e) => e.id)).toEqual(EVENTS.map((e) => e.id));
    expect(list.every((e) => e.year === 1448)).toBe(true);
    expect(list[0].days).toBe(0);
    expect(list[1].days).toBe(9);
  });

  test('after Eid al-Adha every event is next year’s, in calendar order', () => {
    const list = upcomingEvents(noon(2026, 5, 28), 0, 99); // 11 Dhu al-Hijjah 1447
    expect(list.map((e) => e.id)).toEqual(EVENTS.map((e) => e.id));
    expect(list.every((e) => e.year === 1448)).toBe(true);
    expect(ymd(list[0].date)).toEqual([2026, 6, 16]);
    expect(list.every((e) => e.days > 0)).toBe(true);
  });

  test('the time of day does not change the count (late evening and early morning)', () => {
    const morning = upcomingEvents(new Date(2026, 11, 5, 0, 1), 0, 99);
    const evening = upcomingEvents(new Date(2026, 11, 5, 23, 59), 0, 99);
    expect(morning.map((e) => e.days)).toEqual(evening.map((e) => e.days));
    expect(morning.map((e) => e.date.getTime())).toEqual(evening.map((e) => e.date.getTime()));
  });

  describe('the last ten nights (a multi-day event)', () => {
    const tenNights = (from: Date) => upcomingEvents(from, 0, 99).find((e) => e.id === 'lastTenNights')!;

    test('the day before they begin: one day away', () => {
      expect(tenNights(noon(2026, 3, 9))).toMatchObject({ year: 1447, days: 1 }); // 20 Ramadan 1447
    });

    test('inside them: shown as running (0 days) and first in the list, not as next year', () => {
      // 25 Ramadan 1447 = 14 Mar 2026 (1 Ramadan = 18 Feb).
      const list = upcomingEvents(noon(2026, 3, 14), 0, 99);
      expect(list[0]).toMatchObject({ id: 'lastTenNights', year: 1447, days: 0 });
      // The date stays their first night, 21 Ramadan, although that is in the past.
      expect(ymd(list[0].date)).toEqual([2026, 3, 10]);
      expect(list[1]).toMatchObject({ id: 'eidFitr', days: 6 });
    });

    test('on their first and their last day they are running', () => {
      expect(tenNights(noon(2026, 3, 10))).toMatchObject({ year: 1447, days: 0 }); // 21 Ramadan 1447
      expect(tenNights(noon(2026, 3, 19))).toMatchObject({ year: 1447, days: 0 }); // 30 Ramadan 1447
    });

    test('a Ramadan of 29 days: running on the 29th, next year’s on Eid', () => {
      expect(tenNights(noon(2025, 3, 29))).toMatchObject({ year: 1446, days: 0 }); // 29 Ramadan 1446
      const onEid = upcomingEvents(noon(2025, 3, 30), 0, 99); // 1 Shawwal 1446
      expect(onEid[0]).toMatchObject({ id: 'eidFitr', year: 1446, days: 0 });
      expect(onEid.find((e) => e.id === 'lastTenNights')).toMatchObject({ year: 1447 });
    });
  });

  test('with a sighting offset the dates follow the shifted calendar', () => {
    const plain = upcomingEvents(noon(2026, 12, 5), 0, 99);
    for (const offset of [-2, -1, 1, 2]) {
      const shifted = upcomingEvents(noon(2026, 12, 5), offset, 99);
      expect(shifted.map((e) => e.id)).toEqual(plain.map((e) => e.id));
      for (const e of shifted) {
        const base = plain.find((p) => p.id === e.id)!;
        expect(daysBetween(e.date, base.date)).toBe(offset);
        expect(e.days).toBe(base.days - offset);
        expect(hijriFor(e.date, offset)).toEqual({ year: e.year, month: e.month, day: e.day });
      }
    }
  });

  test('the offset decides whether today is the event', () => {
    // 17 Feb 2026: the day before 1 Ramadan in the Saudi calendar, 1 Ramadan where the month began a day earlier.
    expect(upcomingEvents(noon(2026, 2, 17), 0, 1)[0]).toMatchObject({ id: 'ramadan', days: 1 });
    expect(upcomingEvents(noon(2026, 2, 17), 1, 1)[0]).toMatchObject({ id: 'ramadan', days: 0 });
    expect(upcomingEvents(noon(2026, 2, 18), -1, 1)[0]).toMatchObject({ id: 'ramadan', days: 1 });
  });

  test('past the end of the table there are no dates to give: Invalid Dates, without throwing', () => {
    // 10 Nov 2077 is 24 Dhu al-Hijjah 1500: every next occurrence is in 1501, outside the table.
    const list = upcomingEvents(noon(2077, 11, 10), 0, 99);
    expect(list).toHaveLength(EVENTS.length);
    expect(list.every((e) => e.year === 1501 && Number.isNaN(e.date.getTime()))).toBe(true);
    expect(upcomingEvents(noon(2100, 1, 1), 0, 99).every((e) => Number.isNaN(e.date.getTime()))).toBe(true);
  });
});
