/**
 * Digits (src/digits.ts). The conversions and the number format are checked against Intl.NumberFormat, which the
 * package itself does not call.
 */
import {
  ARABIC_DIGITS,
  formatArabicNumber,
  parseArabicNumber,
  PERSIAN_DIGITS,
  toArabicDigits,
  toLatinDigits,
  toPersianDigits,
} from '../src';

/** A fixed sequence of pseudo-random numbers in [0, 1): the same on every run. */
function sequence(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe('the digit lists', () => {
  test('ten each, in order, as the engine writes them', () => {
    expect(ARABIC_DIGITS).toHaveLength(10);
    expect(PERSIAN_DIGITS).toHaveLength(10);
    const arab = new Intl.NumberFormat('en-u-nu-arab');
    const persian = new Intl.NumberFormat('en-u-nu-arabext');
    for (let d = 0; d < 10; d++) {
      expect(ARABIC_DIGITS[d]).toBe(arab.format(d));
      expect(PERSIAN_DIGITS[d]).toBe(persian.format(d));
      expect(ARABIC_DIGITS[d].charCodeAt(0)).toBe(0x0660 + d);
      expect(PERSIAN_DIGITS[d].charCodeAt(0)).toBe(0x06f0 + d);
    }
  });
});

describe('toArabicDigits / toPersianDigits', () => {
  test('every whole number from 0 to 2000 reads as Intl writes it', () => {
    const arabic = new Intl.NumberFormat('ar-EG', { useGrouping: false });
    const persian = new Intl.NumberFormat('fa-IR', { useGrouping: false });
    for (let n = 0; n <= 2000; n++) {
      expect(toArabicDigits(n)).toBe(arabic.format(n));
      expect(toPersianDigits(n)).toBe(persian.format(n));
    }
  });

  test('only the digits of a text change', () => {
    expect(toArabicDigits('12:30')).toBe('\u0661\u0662:\u0663\u0660');
    expect(toArabicDigits('Page 5 / 604')).toBe('Page \u0665 / \u0666\u0660\u0664');
    expect(toArabicDigits(-3.5)).toBe('-\u0663.\u0665');
    expect(toArabicDigits('')).toBe('');
    expect(toArabicDigits('\u0628\u0633\u0645')).toBe('\u0628\u0633\u0645');
    expect(toPersianDigits('12:30')).toBe('\u06F1\u06F2:\u06F3\u06F0');
    expect(toPersianDigits(-3.5)).toBe('-\u06F3.\u06F5');
  });

  test('digits of the other Eastern set are left as they are', () => {
    expect(toArabicDigits('\u06F1\u06F2 3')).toBe('\u06F1\u06F2 \u0663');
    expect(toPersianDigits('\u0661\u0662 3')).toBe('\u0661\u0662 \u06F3');
  });
});

describe('toLatinDigits', () => {
  test('reverses both conversions', () => {
    for (let n = 0; n <= 2000; n += 7) {
      expect(toLatinDigits(toArabicDigits(n))).toBe(String(n));
      expect(toLatinDigits(toPersianDigits(n))).toBe(String(n));
    }
    expect(toLatinDigits('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669')).toBe('0123456789');
    expect(toLatinDigits('\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9')).toBe('0123456789');
  });

  test('everything else stays, separators included', () => {
    expect(toLatinDigits('\u0662:\u0662\u0665\u0665')).toBe('2:255');
    expect(toLatinDigits('\u0661\u066C\u0662\u0663\u0664\u066B\u0665')).toBe('1\u066C234\u066B5');
    expect(toLatinDigits('abc 123 \u0628\u0633\u0645')).toBe('abc 123 \u0628\u0633\u0645');
    expect(toLatinDigits('')).toBe('');
    expect(Number(toLatinDigits('\u0664\u0662'))).toBe(42);
  });
});

describe('formatArabicNumber', () => {
  const intl = (value: number, maximumFractionDigits = 3, useGrouping = true) =>
    new Intl.NumberFormat('ar-EG', { maximumFractionDigits, useGrouping }).format(value);

  test('whole numbers from 0 to 12000, and their negatives, as Intl.NumberFormat("ar-EG") writes them', () => {
    const format = new Intl.NumberFormat('ar-EG');
    for (let n = 0; n <= 12000; n++) expect(formatArabicNumber(n)).toBe(format.format(n));
    for (let n = 1; n <= 12000; n += 37) expect(formatArabicNumber(-n)).toBe(format.format(-n));
  });

  test('the separators and the sign', () => {
    expect(formatArabicNumber(1234567.891)).toBe('\u0661\u066C\u0662\u0663\u0664\u066C\u0665\u0666\u0667\u066B\u0668\u0669\u0661');
    expect(formatArabicNumber(-12)).toBe('\u061C-\u0661\u0662');
    expect(formatArabicNumber(0)).toBe('\u0660');
    expect(formatArabicNumber(6236, { grouping: false })).toBe('\u0666\u0662\u0663\u0666');
  });

  test('3000 numbers of every size, with 0 to 6 fraction digits, with and without grouping', () => {
    const next = sequence(1447);
    for (let i = 0; i < 3000; i++) {
      const magnitude = 10 ** Math.floor(next() * 14 - 4);
      const value = (next() < 0.3 ? -1 : 1) * Number((next() * magnitude).toPrecision(1 + Math.floor(next() * 12)));
      const digits = Math.floor(next() * 7);
      const grouping = next() < 0.8;
      expect([value, digits, formatArabicNumber(value, { maximumFractionDigits: digits, grouping })]).toEqual([
        value,
        digits,
        intl(value, digits, grouping),
      ]);
    }
  });

  test.each([
    0.5,
    1.5,
    2.5,
    0.0005,
    1.0005,
    999.9995,
    9.9995,
    99.5,
    0.9999,
    84.999,
    1e21,
    1.5e22,
    1e-7,
    2.5e-7,
    123456789012345680000,
    -0,
    -0.0004,
    0.1 + 0.2,
  ])('%p rounds and reads as Intl does, at every number of fraction digits', (value) => {
    for (const digits of [0, 1, 2, 3, 6, 20]) {
      expect([digits, formatArabicNumber(value, { maximumFractionDigits: digits })]).toEqual([digits, intl(value, digits)]);
    }
  });

  test('throws a RangeError for what is not a number, and for a bad number of fraction digits', () => {
    expect(() => formatArabicNumber(NaN)).toThrow(RangeError);
    expect(() => formatArabicNumber(Infinity)).toThrow('formatArabicNumber: Infinity is not a finite number');
    expect(() => formatArabicNumber(-Infinity)).toThrow(RangeError);
    expect(() => formatArabicNumber(1, { maximumFractionDigits: -1 })).toThrow(RangeError);
    expect(() => formatArabicNumber(1, { maximumFractionDigits: 21 })).toThrow(RangeError);
    expect(() => formatArabicNumber(1, { maximumFractionDigits: 1.5 })).toThrow('whole number from 0 to 20, got 1.5');
  });
});

describe('parseArabicNumber', () => {
  test('reads back what formatArabicNumber wrote', () => {
    const next = sequence(99);
    for (let i = 0; i < 1000; i++) {
      const value = (next() < 0.3 ? -1 : 1) * Number((next() * 10 ** Math.floor(next() * 14 - 4)).toPrecision(1 + Math.floor(next() * 12)));
      expect(parseArabicNumber(formatArabicNumber(value, { maximumFractionDigits: 20 }))).toBe(value);
      expect(parseArabicNumber(formatArabicNumber(value, { maximumFractionDigits: 20, grouping: false }))).toBe(value);
    }
    expect(parseArabicNumber(formatArabicNumber(1e21))).toBe(1e21);
  });

  test('accepts the three kinds of digits, the Arabic separators, a full stop and spaces', () => {
    expect(parseArabicNumber('\u0661\u066C\u0662\u0663\u0664\u066B\u0665')).toBe(1234.5);
    expect(parseArabicNumber('\u06F1\u06F4\u06F4\u06F7')).toBe(1447);
    expect(parseArabicNumber('12.5')).toBe(12.5);
    expect(parseArabicNumber(' \u0666 \u0662\u0663\u0666 ')).toBe(6236);
    expect(parseArabicNumber('-\u0663')).toBe(-3);
    expect(parseArabicNumber('\u061C-\u0663\u066B\u0665')).toBe(-3.5);
  });

  test('NaN for anything else', () => {
    for (const text of [
      '',
      ' ',
      'abc',
      '1,234',
      '\u0661\u0662\u0631\u064A\u0627\u0644',
      '1.2.3',
      '\u066B\u0665',
      '\u0665\u066B',
      '--1',
      '+1',
    ])
      expect([text, parseArabicNumber(text)]).toEqual([text, NaN]);
  });
});
