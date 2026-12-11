/** The words the components write (src/format.ts): clock times, the countdown and the Hijri date. */
import { formatClock, formatCountdown, formatHijriDate } from '../src';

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
