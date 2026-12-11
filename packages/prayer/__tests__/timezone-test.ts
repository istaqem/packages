import {
  deviceTimeZone,
  differsFromDevice,
  isValidZone,
  sameYmd,
  shiftYmd,
  ymdDate,
  zoneDay,
  zoneMidnight,
  zoneOffset,
  zoneParts,
} from '../src';

// Expected values come from the zone rules themselves (Riyadh UTC+3 all year; New York EST −5 / EDT −4 with
// 2026 switches on 8 March 07:00Z and 1 November 06:00Z; Kiritimati UTC+14; Santiago and Havana start summer time
// at local midnight, so that midnight never happens). The phone (process TZ) is Africa/Algiers, UTC+1 all year.

const utc = (iso: string) => new Date(`${iso}Z`);
const iso = (d: Date) => d.toISOString().slice(0, 16);

/**
 * Stands in for every Intl formatter's `format` until the function it returns is called: `answer` gets the real
 * reading and the number of the call (1 for the first). `format` is a getter on the prototype, handing out the
 * function that formats.
 */
function replaceFormat(answer: (real: () => string, call: number) => string): () => void {
  const original = Object.getOwnPropertyDescriptor(Intl.DateTimeFormat.prototype, 'format');
  if (!original?.get) throw new Error('Intl.DateTimeFormat.prototype.format is not a getter here');
  const realFormat = original.get;
  let calls = 0;
  Object.defineProperty(Intl.DateTimeFormat.prototype, 'format', {
    configurable: true,
    get(this: Intl.DateTimeFormat) {
      const format: (date: Date) => string = realFormat.call(this);
      return (date: Date) => answer(() => format(date), ++calls);
    },
  });
  return () => Object.defineProperty(Intl.DateTimeFormat.prototype, 'format', original);
}

describe('zoneParts / zoneDay', () => {
  test('Riyadh is three hours ahead and rolls into the next day (Saturday 5 Dec 2026 → Sunday)', () => {
    expect(zoneParts(utc('2026-12-05T22:30'), 'Asia/Riyadh')).toEqual({
      year: 2026,
      month: 12,
      day: 6,
      hour: 1,
      minute: 30,
      weekday: 0,
    });
    expect(zoneDay(utc('2026-12-05T20:59'), 'Asia/Riyadh')).toEqual({ year: 2026, month: 12, day: 5 });
    expect(zoneDay(utc('2026-12-05T21:00'), 'Asia/Riyadh')).toEqual({ year: 2026, month: 12, day: 6 });
  });

  test('Kiritimati (UTC+14) is already on the next day for most of the UTC day', () => {
    expect(zoneParts(utc('2026-12-05T09:59'), 'Pacific/Kiritimati')).toMatchObject({ day: 5, hour: 23, minute: 59, weekday: 6 });
    expect(zoneParts(utc('2026-12-05T10:00'), 'Pacific/Kiritimati')).toMatchObject({ day: 6, hour: 0, minute: 0, weekday: 0 });
    expect(zoneOffset(utc('2026-12-05T10:00'), 'Pacific/Kiritimati')).toBe(14 * 60);
  });

  test('New York across the spring-forward switch (8 March 2026: 02:00 EST → 03:00 EDT)', () => {
    expect(zoneParts(utc('2026-03-08T06:59'), 'America/New_York')).toMatchObject({ day: 8, hour: 1, minute: 59 });
    expect(zoneParts(utc('2026-03-08T07:00'), 'America/New_York')).toMatchObject({ day: 8, hour: 3, minute: 0 });
    expect(zoneOffset(utc('2026-03-08T06:59'), 'America/New_York')).toBe(-300);
    expect(zoneOffset(utc('2026-03-08T07:00'), 'America/New_York')).toBe(-240);
  });

  test('New York across the fall-back switch (1 November 2026: 02:00 EDT → 01:00 EST, 01:30 happens twice)', () => {
    expect(zoneParts(utc('2026-11-01T05:30'), 'America/New_York')).toMatchObject({ day: 1, hour: 1, minute: 30 });
    expect(zoneParts(utc('2026-11-01T06:30'), 'America/New_York')).toMatchObject({ day: 1, hour: 1, minute: 30 });
    expect(zoneOffset(utc('2026-11-01T06:30'), 'America/New_York')).toBe(-300);
  });

  test('New York evening is still the previous day', () => {
    expect(zoneDay(utc('2026-12-05T03:00'), 'America/New_York')).toEqual({ year: 2026, month: 12, day: 4 });
  });

  test('no zone or an unknown zone falls back to the phone clock (Algiers, UTC+1)', () => {
    const at = utc('2026-12-05T23:30'); // 00:30 on 6 Dec in Algiers
    const phone = { year: 2026, month: 12, day: 6, hour: 0, minute: 30, weekday: 0 };
    expect(zoneParts(at)).toEqual(phone);
    expect(zoneParts(at, 'Not/AZone')).toEqual(phone);
    expect(zoneParts(at, '')).toEqual(phone);
  });

  test('seconds and milliseconds never shift the minute', () => {
    expect(zoneParts(new Date(Date.UTC(2026, 11, 5, 9, 59, 59, 999)), 'Asia/Riyadh')).toMatchObject({ hour: 12, minute: 59 });
    expect(zoneOffset(new Date(Date.UTC(2026, 11, 5, 9, 59, 59, 999)), 'Asia/Riyadh')).toBe(180);
  });
});

describe('shiftYmd', () => {
  test.each([
    [{ year: 2026, month: 1, day: 31 }, 1, { year: 2026, month: 2, day: 1 }],
    [{ year: 2026, month: 3, day: 1 }, -1, { year: 2026, month: 2, day: 28 }],
    [{ year: 2026, month: 2, day: 28 }, 1, { year: 2026, month: 3, day: 1 }],
    [{ year: 2028, month: 2, day: 28 }, 1, { year: 2028, month: 2, day: 29 }],
    [{ year: 2028, month: 3, day: 1 }, -1, { year: 2028, month: 2, day: 29 }],
    [{ year: 2100, month: 2, day: 28 }, 1, { year: 2100, month: 3, day: 1 }],
    [{ year: 2000, month: 2, day: 28 }, 1, { year: 2000, month: 2, day: 29 }],
    [{ year: 2026, month: 12, day: 31 }, 1, { year: 2027, month: 1, day: 1 }],
    [{ year: 2027, month: 1, day: 1 }, -1, { year: 2026, month: 12, day: 31 }],
    [{ year: 2028, month: 1, day: 1 }, 365, { year: 2028, month: 12, day: 31 }],
    [{ year: 2026, month: 1, day: 1 }, 365, { year: 2027, month: 1, day: 1 }],
    [{ year: 2026, month: 12, day: 5 }, 0, { year: 2026, month: 12, day: 5 }],
    [{ year: 2026, month: 12, day: 5 }, -340, { year: 2025, month: 12, day: 30 }],
  ])('%o shifted by %i → %o', (from, days, to) => {
    expect(shiftYmd(from, days)).toEqual(to);
  });

  test('does not depend on DST days in the phone zone (pure calendar arithmetic)', () => {
    expect(shiftYmd({ year: 2026, month: 3, day: 7 }, 2)).toEqual({ year: 2026, month: 3, day: 9 });
    expect(shiftYmd({ year: 2026, month: 10, day: 31 }, 2)).toEqual({ year: 2026, month: 11, day: 2 });
  });
});

describe('zoneMidnight', () => {
  test('fixed-offset zones', () => {
    expect(iso(zoneMidnight({ year: 2026, month: 12, day: 6 }, 'Asia/Riyadh'))).toBe('2026-12-05T21:00');
    expect(iso(zoneMidnight({ year: 2026, month: 12, day: 6 }, 'Pacific/Kiritimati'))).toBe('2026-12-05T10:00');
    expect(iso(zoneMidnight({ year: 2026, month: 12, day: 5 }, 'Africa/Algiers'))).toBe('2026-12-04T23:00');
  });

  test('New York days around the switches last 23 and 25 hours', () => {
    const ny = (month: number, day: number) => zoneMidnight({ year: 2026, month, day }, 'America/New_York');
    expect(iso(ny(3, 8))).toBe('2026-03-08T05:00');
    expect(iso(ny(3, 9))).toBe('2026-03-09T04:00');
    expect(ny(3, 9).getTime() - ny(3, 8).getTime()).toBe(23 * 3_600_000);
    expect(iso(ny(11, 1))).toBe('2026-11-01T04:00');
    expect(iso(ny(11, 2))).toBe('2026-11-02T05:00');
    expect(ny(11, 2).getTime() - ny(11, 1).getTime()).toBe(25 * 3_600_000);
  });

  test('the instant it returns falls on that same day in the zone, at 00:00', () => {
    for (const zone of ['Asia/Riyadh', 'America/New_York', 'Pacific/Kiritimati', 'Europe/Oslo', 'Pacific/Pago_Pago']) {
      for (const ymd of [
        { year: 2026, month: 3, day: 8 },
        { year: 2026, month: 3, day: 29 },
        { year: 2026, month: 10, day: 25 },
        { year: 2026, month: 11, day: 1 },
        { year: 2028, month: 2, day: 29 },
      ]) {
        const at = zoneMidnight(ymd, zone);
        expect({ zone, ...zoneParts(at, zone) }).toMatchObject({ zone, ...ymd, hour: 0, minute: 0 });
      }
    }
  });

  test('no zone or an unknown zone: the phone’s local midnight', () => {
    expect(iso(zoneMidnight({ year: 2026, month: 12, day: 5 }))).toBe('2026-12-04T23:00');
    expect(iso(zoneMidnight({ year: 2026, month: 12, day: 5 }, 'Bogus/Zone'))).toBe('2026-12-04T23:00');
  });

  // Regression (fixed 5 Dec 2026): where summer time starts AT midnight, 00:00 does not exist and the day
  // starts at 01:00 (Santiago 6 Sep 2026 → 04:00Z; Havana 8 Mar 2026 → 05:00Z). The two-pass offset fix lands one
  // hour early instead, on 23:00 of the PREVIOUS day, so zoneDay(zoneMidnight(d)) !== d. Callers that add hours to
  // it (hijriReminders' polar 20:00 fallback, widget day rollovers) then fire on the wrong day/hour.
  test('a midnight skipped by summer time: the day starts at 01:00, never on the day before', () => {
    const santiago = zoneMidnight({ year: 2026, month: 9, day: 6 }, 'America/Santiago');
    expect(iso(santiago)).toBe('2026-09-06T04:00');
    const havana = zoneMidnight({ year: 2026, month: 3, day: 8 }, 'America/Havana');
    expect(iso(havana)).toBe('2026-03-08T05:00');
  });

  test('a midnight skipped by summer time still falls on the requested day (weaker check)', () => {
    const at = zoneMidnight({ year: 2026, month: 9, day: 6 }, 'America/Santiago');
    expect(zoneDay(at, 'America/Santiago')).toEqual({ year: 2026, month: 9, day: 6 });
  });
});

describe('isValidZone', () => {
  test.each(['Asia/Riyadh', 'America/New_York', 'Pacific/Kiritimati', 'UTC', 'Africa/Algiers'])('%s is valid', (zone) => {
    expect(isValidZone(zone)).toBe(true);
  });

  test.each([undefined, null, '', 'Mars/Olympus_Mons', 'not a zone', '../../etc/passwd', 'Asia/', '+25:00'])('%p is rejected', (zone) => {
    expect(isValidZone(zone as string | undefined | null)).toBe(false);
  });

  test('a rejected zone stays rejected (cached) and never throws', () => {
    expect(() => isValidZone('Mars/Olympus_Mons')).not.toThrow();
    expect(isValidZone('Mars/Olympus_Mons')).toBe(false);
  });
});

describe('differsFromDevice (phone in Algiers, UTC+1 all year)', () => {
  const winter = utc('2026-12-05T12:00');
  const summer = utc('2026-07-01T12:00');

  test('same zone, or another zone on the same clock: no difference', () => {
    expect(differsFromDevice('Africa/Algiers', winter)).toBe(false);
    expect(differsFromDevice('Africa/Lagos', winter)).toBe(false);
    // Paris is UTC+1 in winter, like Algiers…
    expect(differsFromDevice('Europe/Paris', winter)).toBe(false);
  });

  test('a different clock: differs', () => {
    // …but UTC+2 in summer.
    expect(differsFromDevice('Europe/Paris', summer)).toBe(true);
    expect(differsFromDevice('Asia/Riyadh', winter)).toBe(true);
    expect(differsFromDevice('America/New_York', winter)).toBe(true);
    expect(differsFromDevice('Pacific/Kiritimati', winter)).toBe(true);
  });

  test('missing or junk zone: treated as the phone’s own', () => {
    expect(differsFromDevice(undefined, winter)).toBe(false);
    expect(differsFromDevice('', winter)).toBe(false);
    expect(differsFromDevice('Nowhere/Land', winter)).toBe(false);
  });
});

describe('zoneOffset', () => {
  test('minutes ahead of UTC, with the season', () => {
    expect(zoneOffset(utc('2026-01-15T12:00'), 'Europe/Paris')).toBe(60);
    expect(zoneOffset(utc('2026-07-15T12:00'), 'Europe/Paris')).toBe(120);
    expect(zoneOffset(utc('2026-07-15T12:00'), 'Asia/Kolkata')).toBe(330);
    expect(zoneOffset(utc('2026-07-15T12:00'), 'Asia/Kathmandu')).toBe(345);
    expect(zoneOffset(utc('2026-07-15T12:00'), 'Pacific/Pago_Pago')).toBe(-660);
    expect(zoneOffset(utc('2026-07-15T12:00'), 'UTC')).toBe(0);
  });

  test('no answer for an unknown zone or an Invalid Date', () => {
    expect(zoneOffset(utc('2026-07-15T12:00'), 'Mars/Olympus_Mons')).toBeNull();
    expect(zoneOffset(new Date(NaN), 'Europe/Paris')).toBeNull();
  });

  test('no answer when the formatter gives something that is not a date', () => {
    const texts = ['no digits here', '7/15/2026'];
    const restore = replaceFormat(() => texts.shift() ?? '');
    try {
      expect(zoneOffset(utc('2026-07-15T12:00'), 'Europe/Paris')).toBeNull();
      expect(zoneOffset(utc('2026-07-15T12:00'), 'Europe/Paris')).toBeNull();
    } finally {
      restore();
    }
    expect(zoneOffset(utc('2026-07-15T12:00'), 'Europe/Paris')).toBe(120);
  });
});

describe('when the formatter stops answering', () => {
  test('zoneParts reads the phone’s clock', () => {
    const restore = replaceFormat(() => 'no digits here');
    try {
      expect(zoneParts(utc('2026-12-05T23:30'), 'Asia/Riyadh')).toMatchObject({ day: 6, hour: 0, minute: 30 });
    } finally {
      restore();
    }
  });

  test('zoneMidnight counts the zone as UTC, and still returns an instant', () => {
    const restore = replaceFormat(() => 'no digits here');
    try {
      expect(iso(zoneMidnight({ year: 2026, month: 12, day: 6 }, 'Asia/Riyadh'))).toBe('2026-12-06T00:00');
    } finally {
      restore();
    }
    expect(iso(zoneMidnight({ year: 2026, month: 12, day: 6 }, 'Asia/Riyadh'))).toBe('2026-12-05T21:00');
  });

  test('a skipped midnight is left where the two passes put it', () => {
    // Santiago, 6 September 2026: the two passes and the day check answer, the two readings around the jump do not.
    const restore = replaceFormat((real, call) => (call > 3 ? 'no digits here' : real()));
    try {
      expect(iso(zoneMidnight({ year: 2026, month: 9, day: 6 }, 'America/Santiago'))).toBe('2026-09-06T03:00');
    } finally {
      restore();
    }
    expect(iso(zoneMidnight({ year: 2026, month: 9, day: 6 }, 'America/Santiago'))).toBe('2026-09-06T04:00');
  });
});

describe('differsFromDevice, right now', () => {
  test('the phone’s own zone never differs, and a zone on another clock all year always does', () => {
    expect(differsFromDevice('Africa/Algiers')).toBe(false);
    expect(differsFromDevice('Asia/Riyadh')).toBe(true);
  });
});

describe('deviceTimeZone', () => {
  test('the phone’s zone (Algiers in these tests)', () => {
    expect(deviceTimeZone()).toBe('Africa/Algiers');
  });

  test('undefined where Intl cannot say', () => {
    const broken = jest.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => {
      throw new RangeError('no Intl here');
    });
    try {
      expect(deviceTimeZone()).toBeUndefined();
    } finally {
      broken.mockRestore();
    }
    expect(deviceTimeZone()).toBe('Africa/Algiers');
  });
});

describe('ymdDate / sameYmd', () => {
  test('ymdDate: the phone’s local noon of that day', () => {
    const date = ymdDate({ year: 2028, month: 2, day: 29 });
    expect([date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours(), date.getMinutes()]).toEqual([2028, 2, 29, 12, 0]);
    expect(zoneDay(date)).toEqual({ year: 2028, month: 2, day: 29 });
  });

  test('sameYmd compares year, month and day', () => {
    const day = { year: 2026, month: 12, day: 5 };
    expect(sameYmd(day, { ...day })).toBe(true);
    expect(sameYmd(day, { ...day, day: 6 })).toBe(false);
    expect(sameYmd(day, { ...day, month: 11 })).toBe(false);
    expect(sameYmd(day, { ...day, year: 2025 })).toBe(false);
    expect(sameYmd(zoneDay(utc('2026-12-05T22:30'), 'Asia/Riyadh'), { year: 2026, month: 12, day: 6 })).toBe(true);
  });
});
