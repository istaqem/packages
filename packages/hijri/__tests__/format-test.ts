/** Writing and reading Hijri dates (src/format.ts). */
import {
  formatHijri,
  formatHijriRange,
  HIJRI_ERA,
  HIJRI_LANGS,
  hijriMonthName,
  parseHijri,
  toArabicDigits,
  toHijriString,
  toLatinDigits,
  weekdayName,
  type HijriDate,
} from '../src';

const NAN_DATE = { year: NaN, month: NaN, day: NaN };
const RAMADAN_1: HijriDate = { year: 1448, month: 9, day: 1 };

describe('digits', () => {
  test('toArabicDigits', () => {
    expect(toArabicDigits(1448)).toBe('١٤٤٨');
    expect(toArabicDigits('0123456789')).toBe('٠١٢٣٤٥٦٧٨٩');
    expect(toArabicDigits('1 Ramadan')).toBe('١ Ramadan');
  });

  test('toLatinDigits reads Arabic-Indic and Persian digits', () => {
    expect(toLatinDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789');
    expect(toLatinDigits('۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789');
    expect(toLatinDigits('١ رمضان 1448')).toBe('1 رمضان 1448');
  });

  test('there and back', () => {
    expect(toLatinDigits(toArabicDigits('1448-09-01'))).toBe('1448-09-01');
  });

  test('the digits are the ones the platform writes (Intl)', () => {
    expect(toArabicDigits(1234567890)).toBe(new Intl.NumberFormat('ar-u-nu-arab', { useGrouping: false }).format(1234567890));
  });
});

describe('formatHijri', () => {
  test('the default: day, month, year and era, in each language', () => {
    expect(formatHijri(RAMADAN_1)).toBe('1 Ramadan 1448 AH');
    expect(formatHijri(RAMADAN_1, { lang: 'fr' })).toBe('1 Ramadan 1448 H');
    expect(formatHijri(RAMADAN_1, { lang: 'es' })).toBe('1 Ramadán 1448 H');
    expect(formatHijri(RAMADAN_1, { lang: 'ru' })).toBe('1 Рамадан 1448 г. х.');
    expect(formatHijri(RAMADAN_1, { lang: 'ar' })).toBe('1 رمضان 1448 هـ');
    for (const lang of HIJRI_LANGS) {
      expect(formatHijri(RAMADAN_1, { lang })).toBe(`1 ${hijriMonthName(9, lang)} 1448 ${HIJRI_ERA[lang]}`);
    }
  });

  test('digits: Arabic-Indic, or a function of your own', () => {
    expect(formatHijri(RAMADAN_1, { lang: 'ar', digits: 'arab' })).toBe('١ رمضان ١٤٤٨ هـ');
    expect(formatHijri(RAMADAN_1, { digits: 'latn' })).toBe('1 Ramadan 1448 AH');
    expect(formatHijri(RAMADAN_1, { digits: (n) => `<${n}>` })).toBe('<1> Ramadan <1448> AH');
  });

  test('every token of the pattern', () => {
    const date = { year: 1448, month: 9, day: 5 };
    expect(formatHijri(date, { pattern: 'D' })).toBe('5');
    expect(formatHijri(date, { pattern: 'DD' })).toBe('05');
    expect(formatHijri(date, { pattern: 'M' })).toBe('9');
    expect(formatHijri(date, { pattern: 'MM' })).toBe('09');
    expect(formatHijri(date, { pattern: 'MMMM' })).toBe('Ramadan');
    expect(formatHijri(date, { pattern: 'YYYY' })).toBe('1448');
    expect(formatHijri(date, { pattern: 'E' })).toBe('AH');
    expect(formatHijri(date, { pattern: 'dddd' })).toBe('Friday');
    expect(formatHijri(date, { pattern: 'DD/MM/YYYY' })).toBe('05/09/1448');
    expect(formatHijri({ year: 1448, month: 12, day: 21 }, { pattern: 'DD.MM' })).toBe('21.12');
    expect(formatHijri(date, { pattern: 'MMMM YYYY' })).toBe('Ramadan 1448');
  });

  test('two digits in Arabic-Indic digits too', () => {
    expect(formatHijri({ year: 1448, month: 9, day: 5 }, { pattern: 'DD/MM', digits: 'arab' })).toBe('٠٥/٠٩');
  });

  test('text in brackets is copied, other characters kept', () => {
    expect(formatHijri(RAMADAN_1, { pattern: '[Day] D [of] MMMM' })).toBe('Day 1 of Ramadan');
    expect(formatHijri(RAMADAN_1, { pattern: 'D [MMMM]' })).toBe('1 MMMM');
    expect(formatHijri(RAMADAN_1, { pattern: '[]D, YYYY!' })).toBe('1, 1448!');
  });

  test('the weekday follows the sighting adjustment', () => {
    // 1 Ramadan 1448 is Monday 8 February 2027; where the month began a day later, Tuesday.
    expect(formatHijri(RAMADAN_1, { pattern: 'dddd D MMMM' })).toBe('Monday 1 Ramadan');
    expect(formatHijri(RAMADAN_1, { pattern: 'dddd', offset: -1 })).toBe('Tuesday');
    expect(formatHijri(RAMADAN_1, { pattern: 'dddd', lang: 'ar' })).toBe(weekdayName(1, 'ar'));
  });

  test('a date outside the table', () => {
    expect(formatHijri(NAN_DATE)).toBe('—');
    expect(formatHijri(NAN_DATE, { invalid: '' })).toBe('');
    expect(formatHijri({ year: 1448, month: NaN, day: 1 }, { invalid: '?' })).toBe('?');
    // A year with no table has no weekday to name.
    expect(formatHijri({ year: 1300, month: 1, day: 1 }, { pattern: 'D MMMM YYYY, dddd' })).toBe('1 Muharram 1300, ');
  });
});

describe('formatHijriRange', () => {
  test('one month', () => {
    expect(formatHijriRange({ year: 1448, month: 9, day: 1 }, { year: 1448, month: 9, day: 29 })).toBe('Ramadan 1448');
  });

  test('two months of one year', () => {
    expect(formatHijriRange({ year: 1448, month: 6, day: 21 }, { year: 1448, month: 7, day: 22 })).toBe('Jumada al-Akhirah – Rajab 1448');
  });

  test('across 1 Muharram: both years', () => {
    expect(formatHijriRange({ year: 1448, month: 12, day: 26 }, { year: 1449, month: 1, day: 25 })).toBe(
      'Dhu al-Hijjah 1448 – Muharram 1449',
    );
  });

  test('the same month a year apart is not one month', () => {
    expect(formatHijriRange({ year: 1447, month: 9, day: 1 }, { year: 1448, month: 9, day: 1 })).toBe('Ramadan 1447 – Ramadan 1448');
  });

  test('language and digits', () => {
    const first = { year: 1448, month: 6, day: 21 };
    const last = { year: 1448, month: 7, day: 22 };
    expect(formatHijriRange(first, last, { lang: 'ar', digits: 'arab' })).toBe('جمادى الآخرة – رجب ١٤٤٨');
    expect(formatHijriRange(first, last, { lang: 'fr', digits: (n) => `n${n}` })).toBe('Joumada ath-thania – Rajab n1448');
  });

  test('a date outside the table', () => {
    expect(formatHijriRange(NAN_DATE, RAMADAN_1)).toBe('—');
    expect(formatHijriRange(RAMADAN_1, NAN_DATE, { invalid: '' })).toBe('');
  });
});

describe('toHijriString / parseHijri', () => {
  test('the sortable form', () => {
    expect(toHijriString(RAMADAN_1)).toBe('1448-09-01');
    expect(toHijriString({ year: 1448, month: 12, day: 29 })).toBe('1448-12-29');
    expect(toHijriString(NAN_DATE)).toBe('');
  });

  test('texts in this form sort in date order', () => {
    const dates = [
      { year: 1448, month: 10, day: 1 },
      { year: 1448, month: 9, day: 21 },
      { year: 1447, month: 12, day: 9 },
      { year: 1448, month: 9, day: 3 },
    ];
    expect(dates.map(toHijriString).sort()).toEqual(['1447-12-09', '1448-09-03', '1448-09-21', '1448-10-01']);
  });

  test('parse reads it back', () => {
    expect(parseHijri('1447-09-01')).toEqual({ year: 1447, month: 9, day: 1 });
    expect(parseHijri(toHijriString(RAMADAN_1))).toEqual(RAMADAN_1);
  });

  test('other separators, no leading zeros, spaces around, other digits', () => {
    expect(parseHijri('1447/9/1')).toEqual({ year: 1447, month: 9, day: 1 });
    expect(parseHijri('1447.09.01')).toEqual({ year: 1447, month: 9, day: 1 });
    expect(parseHijri('  1447-09-01 ')).toEqual({ year: 1447, month: 9, day: 1 });
    expect(parseHijri('١٤٤٧-٠٩-٠١')).toEqual({ year: 1447, month: 9, day: 1 });
    expect(parseHijri('۱۴۴۷/۹/۱')).toEqual({ year: 1447, month: 9, day: 1 });
  });

  test.each([
    '',
    'Ramadan 1447',
    '1447-09',
    '1447-09-01-02',
    '01/09/1447',
    '1447-13-01',
    '1447-00-01',
    '1448-09-30',
    '1448-09-00',
    '1300-01-01',
    '1501-01-01',
    '1447-9-1x',
  ])('%p is not a date', (text) => {
    expect(parseHijri(text)).toBeUndefined();
  });
});
