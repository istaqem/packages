/** Plurals (src/plural.ts), checked against Intl.PluralRules('ar'), which the package itself does not call. */
import { ARABIC_PLURAL_CATEGORIES, type ArabicPluralForms, arabicPlural, pickArabicPlural } from '../src';

const rules = new Intl.PluralRules('ar');

describe('arabicPlural', () => {
  test('every whole number from 0 to 1000 is in the category Intl.PluralRules("ar") gives', () => {
    for (let n = 0; n <= 1000; n++) expect([n, arabicPlural(n)]).toEqual([n, rules.select(n)]);
  });

  test('larger numbers, negative numbers and fractions too', () => {
    const numbers = [1001, 1002, 1003, 1010, 1011, 1099, 1100, 2000, 10_000, 10_003, 123_456, 1_000_000, 1_000_002, 1e15 + 3, 1e21];
    const fractions = [0.5, 1.5, 2.5, 3.5, 11.5, 100.5, 0.1, 2.0, 0.001];
    for (const n of [...numbers, ...fractions]) {
      expect([n, arabicPlural(n)]).toEqual([n, rules.select(n)]);
      expect([-n, arabicPlural(-n)]).toEqual([-n, rules.select(-n)]);
    }
    expect(arabicPlural(-0)).toBe(rules.select(-0));
  });

  test('what is not a number is "other", as with Intl', () => {
    for (const n of [NaN, Infinity, -Infinity]) expect([n, arabicPlural(n)]).toEqual([n, rules.select(n)]);
  });

  test('a fraction is never rounded: Intl rounds to three digits first, and calls 0.0004 "zero"', () => {
    expect(rules.select(0.0004)).toBe('zero');
    expect(arabicPlural(0.0004)).toBe('other');
    expect(arabicPlural(1.0004)).toBe('other');
  });

  test('the six categories, by example', () => {
    expect([0, 1, 2, 3, 10, 11, 99, 100, 101, 102, 103, 111].map(arabicPlural)).toEqual([
      'zero',
      'one',
      'two',
      'few',
      'few',
      'many',
      'many',
      'other',
      'other',
      'other',
      'few',
      'many',
    ]);
  });

  test("the list of categories is the engine's, in CLDR order", () => {
    expect(ARABIC_PLURAL_CATEGORIES).toEqual(['zero', 'one', 'two', 'few', 'many', 'other']);
    expect([...ARABIC_PLURAL_CATEGORIES].sort()).toEqual([...rules.resolvedOptions().pluralCategories].sort());
  });
});

describe('pickArabicPlural', () => {
  const days: ArabicPluralForms = { zero: 'Z', one: 'O', two: 'T', few: 'F', many: 'M', other: 'X' };

  test('picks the form of the category', () => {
    expect([0, 1, 2, 5, 11, 100, 103, 1.5].map((n) => pickArabicPlural(days, n))).toEqual(['Z', 'O', 'T', 'F', 'M', 'X', 'F', 'X']);
  });

  test('a category left out uses "other"', () => {
    expect([0, 1, 2, 5, 11, 100].map((n) => pickArabicPlural({ other: 'X' }, n))).toEqual(['X', 'X', 'X', 'X', 'X', 'X']);
    expect(pickArabicPlural({ one: 'O', other: 'X' }, 1)).toBe('O');
    expect(pickArabicPlural({ one: 'O', other: 'X' }, 2)).toBe('X');
  });

  test('the forms are not changed', () => {
    const forms = Object.freeze({ few: '{n} F', other: '{n} X' });
    expect(pickArabicPlural(forms, 3)).toBe('{n} F');
  });
});
