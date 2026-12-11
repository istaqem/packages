/** The words the components write (src/format.ts): clock times, the countdown and the Hijri date. */
import { beadsLit, elapsedFraction, formatClock, formatCountdown, formatHijriDate, formatHijriMonth, HIJRI_MONTH_NAMES } from '../src';

describe('formatClock', () => {
  const noon = new Date('2026-12-05T12:00:00Z');
  const written = (timeZone?: string) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone }).format(noon);

  test('writes the time on the place’s clock, the way the phone’s language does', () => {
    expect(formatClock(noon, 'Asia/Riyadh')).toBe(written('Asia/Riyadh'));
    expect(formatClock(noon, 'Asia/Riyadh')).toMatch(/3:00/);
    expect(formatClock(noon, 'America/New_York')).toMatch(/7:00/);
  });

  test('uses the phone’s clock without a zone, or with one the phone does not know', () => {
    expect(formatClock(noon)).toBe(written());
    expect(formatClock(noon, 'Mars/Olympus')).toBe(written());
  });

  test('a time that does not exist is a dash', () => {
    expect(formatClock(new Date(NaN), 'Asia/Riyadh')).toBe('—');
  });
});

describe('formatCountdown', () => {
  test('hours, minutes and seconds; minutes and seconds under an hour', () => {
    expect(formatCountdown(((2 * 60 + 13) * 60 + 5) * 1000)).toBe('2:13:05');
    expect(formatCountdown((13 * 60 + 5) * 1000)).toBe('13:05');
    expect(formatCountdown(59_000)).toBe('0:59');
    expect(formatCountdown(3_600_000)).toBe('1:00:00');
  });

  test('a started second counts whole, and nothing is left at or after the time', () => {
    expect(formatCountdown(1)).toBe('0:01');
    expect(formatCountdown(0)).toBe('0:00');
    expect(formatCountdown(-5000)).toBe('0:00');
  });
});

describe('formatHijriDate', () => {
  const ramadan = { year: 1448, month: 9, day: 1 };

  test('the day, the month’s name, the year and the era, in each language', () => {
    expect(formatHijriDate(ramadan)).toBe('1 Ramadan 1448 AH');
    expect(formatHijriDate(ramadan, 'fr')).toBe('1 Ramadan 1448 H');
    expect(formatHijriDate(ramadan, 'es')).toBe('1 Ramadán 1448 H');
    expect(formatHijriDate(ramadan, 'ru')).toBe('1 Рамадан 1448 г. х.');
    expect(formatHijriDate(ramadan, 'ar')).toBe('1 رمضان 1448 هـ');
  });

  test('the numbers are written by the function it is given', () => {
    const arabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
    expect(formatHijriDate(ramadan, 'ar', arabicDigits)).toBe('١ رمضان ١٤٤٨ هـ');
  });

  test('a date outside the calendar’s table is a dash', () => {
    expect(formatHijriDate({ year: NaN, month: NaN, day: NaN })).toBe('—');
  });
});

describe('formatClock and the time zone', () => {
  const noon = new Date('2026-12-05T12:00:00Z');
  const phone = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(noon);

  test('checks the zone itself: an empty name or a name that is no zone falls back to the phone’s clock', () => {
    expect(formatClock(noon, '')).toBe(phone);
    expect(formatClock(noon, 'Not/A_Zone')).toBe(phone);
    expect(formatClock(noon, 'not a zone at all')).toBe(phone);
    expect(formatClock(noon, 'UTC')).toMatch(/12:00/);
  });
});

describe('formatHijriMonth', () => {
  test('the month’s name and the year, in the five languages', () => {
    expect(formatHijriMonth(1448, 9)).toBe('Ramadan 1448');
    expect(formatHijriMonth(1448, 12, 'fr')).toBe('Dhou al-hijja 1448');
    expect(formatHijriMonth(1448, 9, 'es')).toBe('Ramadán 1448');
    expect(formatHijriMonth(1448, 1, 'ru')).toBe('Мухаррам 1448');
    expect(formatHijriMonth(1448, 9, 'ar', (n) => `<${n}>`)).toBe('رمضان <1448>');
  });

  test('a month that is not 1 to 12, or a year that is not a number, is a dash', () => {
    expect(formatHijriMonth(1448, 0)).toBe('—');
    expect(formatHijriMonth(1448, 13)).toBe('—');
    expect(formatHijriMonth(1448, NaN)).toBe('—');
    expect(formatHijriMonth(NaN, 9)).toBe('—');
  });
});

describe('formatHijriDate, edge cases', () => {
  test('a month outside 1 to 12 leaves the name out and never throws', () => {
    expect(formatHijriDate({ year: 1448, month: 13, day: 1 })).toBe('1  1448 AH');
  });
});

describe('HIJRI_MONTH_NAMES', () => {
  test('twelve names in each of the five languages, Muharram first', () => {
    expect(Object.keys(HIJRI_MONTH_NAMES)).toEqual(['en', 'fr', 'es', 'ru', 'ar']);
    for (const names of Object.values(HIJRI_MONTH_NAMES)) expect(names).toHaveLength(12);
    expect(HIJRI_MONTH_NAMES.en[0]).toBe('Muharram');
    expect(HIJRI_MONTH_NAMES.ar[8]).toBe('رمضان');
    expect(HIJRI_MONTH_NAMES.en[11]).toBe('Dhu al-Hijjah');
  });
});

describe('beadsLit', () => {
  test('with a target: the share of it done, in beads', () => {
    expect(beadsLit(0, 33)).toBe(0);
    expect(beadsLit(11, 33)).toBe(11);
    expect(beadsLit(33, 33)).toBe(33);
    expect(beadsLit(40, 33)).toBe(33);
    expect(beadsLit(50, 100)).toBe(17);
    expect(beadsLit(99, 99)).toBe(33);
    expect(beadsLit(5, 10, 10)).toBe(5);
  });

  test('a free count: the place in the current round, and a full ring at the end of each round', () => {
    expect(beadsLit(0, 0)).toBe(0);
    expect(beadsLit(1, 0)).toBe(1);
    expect(beadsLit(33, 0)).toBe(33);
    expect(beadsLit(34, 0)).toBe(1);
    expect(beadsLit(66, 0)).toBe(33);
    expect(beadsLit(7, 0, 5)).toBe(2);
  });

  test('a count below zero is zero', () => {
    expect(beadsLit(-3, 33)).toBe(0);
    expect(beadsLit(-3, 0)).toBe(0);
  });
});

describe('elapsedFraction', () => {
  const asr = new Date('2026-12-05T14:00:00Z');
  const maghrib = new Date('2026-12-05T16:00:00Z');
  const at = (clock: string) => new Date(`2026-12-05T${clock}:00Z`);

  test('the share of the span that has passed', () => {
    expect(elapsedFraction(asr, maghrib, at('14:30'))).toBe(0.25);
    expect(elapsedFraction(asr, maghrib, at('15:00'))).toBe(0.5);
    expect(elapsedFraction(asr, maghrib, asr)).toBe(0);
    expect(elapsedFraction(asr, maghrib, maghrib)).toBe(1);
  });

  test('never under 0 or over 1', () => {
    expect(elapsedFraction(asr, maghrib, at('13:00'))).toBe(0);
    expect(elapsedFraction(asr, maghrib, at('17:00'))).toBe(1);
  });

  test('an empty or backwards span, or an invalid date, is 0', () => {
    expect(elapsedFraction(asr, asr, asr)).toBe(0);
    expect(elapsedFraction(maghrib, asr, at('15:00'))).toBe(0);
    expect(elapsedFraction(new Date(NaN), maghrib, at('15:00'))).toBe(0);
    expect(elapsedFraction(asr, new Date(NaN), at('15:00'))).toBe(0);
    expect(elapsedFraction(asr, maghrib, new Date(NaN))).toBe(0);
  });
});
