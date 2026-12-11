/**
 * The words (src/names.ts): the era, the weekday names against the platform's own (Intl), and the lists' shape.
 * The month names are checked in hijri-test.ts.
 */
import { HIJRI_ERA, HIJRI_LANGS, HIJRI_MONTHS, hijriMonthName, WEEKDAYS, weekdayName } from '../src';

describe('HIJRI_LANGS / HIJRI_ERA', () => {
  test('the five languages, each with months, weekdays and an era', () => {
    expect(HIJRI_LANGS).toEqual(['en', 'fr', 'es', 'ru', 'ar']);
    expect(Object.keys(HIJRI_MONTHS).sort()).toEqual([...HIJRI_LANGS].sort());
    expect(Object.keys(WEEKDAYS).sort()).toEqual([...HIJRI_LANGS].sort());
    expect(Object.keys(HIJRI_ERA).sort()).toEqual([...HIJRI_LANGS].sort());
    for (const lang of HIJRI_LANGS) expect(HIJRI_ERA[lang].length).toBeGreaterThan(0);
  });

  test('the era as the app writes it', () => {
    expect(HIJRI_ERA).toEqual({ en: 'AH', fr: 'H', es: 'H', ru: 'г. х.', ar: 'هـ' });
  });
});

describe('weekdayName', () => {
  test('seven names per language, Sunday first', () => {
    for (const lang of HIJRI_LANGS) {
      expect(WEEKDAYS[lang]).toHaveLength(7);
      expect(new Set(WEEKDAYS[lang]).size).toBe(7);
    }
    expect(weekdayName(0, 'en')).toBe('Sunday');
    expect(weekdayName(5, 'en')).toBe('Friday');
    expect(weekdayName(5, 'ar')).toBe('الجمعة');
    expect(weekdayName(6, 'ru')).toBe('суббота');
  });

  test('the names are the ones the platform gives (Intl), for each language', () => {
    for (const lang of HIJRI_LANGS) {
      const intl = new Intl.DateTimeFormat(lang, { weekday: 'long', timeZone: 'UTC' });
      // Without the language's data Intl answers in another language: nothing to compare with then.
      if (!intl.resolvedOptions().locale.startsWith(lang)) continue;
      // 7 January 2024 is a Sunday.
      const names = Array.from({ length: 7 }, (_, i) => intl.format(new Date(Date.UTC(2024, 0, 7 + i))));
      expect([...WEEKDAYS[lang]]).toEqual(names);
    }
  });

  test('an empty string for a number that is not a weekday', () => {
    expect(weekdayName(7, 'en')).toBe('');
    expect(weekdayName(-1, 'en')).toBe('');
    expect(weekdayName(NaN, 'ar')).toBe('');
  });
});

describe('hijriMonthName', () => {
  test('counts months from 1', () => {
    expect(hijriMonthName(1, 'en')).toBe(HIJRI_MONTHS.en[0]);
    expect(hijriMonthName(12, 'ar')).toBe(HIJRI_MONTHS.ar[11]);
    expect(hijriMonthName(0, 'en')).toBe('');
  });
});
