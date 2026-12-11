/** The six plural categories of Arabic, as the Unicode CLDR names them. */
export type ArabicPluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

/** The six categories in the order CLDR lists them. */
export const ARABIC_PLURAL_CATEGORIES: readonly ArabicPluralCategory[] = ['zero', 'one', 'two', 'few', 'many', 'other'];

/**
 * A counted phrase in each form Arabic needs. Only `other` is required; a category left out falls back to it.
 */
export interface ArabicPluralForms {
  /** For 0. Often the same phrase as `other`. */
  zero?: string;
  /** For 1: "يوم واحد". */
  one?: string;
  /** For 2, the dual: "يومان". */
  two?: string;
  /** For 3 to 10, and every number ending in 03 to 10: "٣ أيام". */
  few?: string;
  /** For 11 to 99, and every number ending in 11 to 99: "١١ يومًا". */
  many?: string;
  /** For 100, 101, 102, every number ending in 00 to 02, and fractions: "١٠٠ يوم". */
  other: string;
}

/**
 * The plural category of a count in Arabic: `'zero'`, `'one'`, `'two'`, `'few'`, `'many'` or `'other'`. The same
 * answer as `Intl.PluralRules('ar')` for every whole number, written out so that it works on engines without it.
 *
 * @param count The number of things. The sign is ignored.
 * @returns `'zero'` for 0, `'one'` for 1, `'two'` for 2, `'few'` when the last two digits are 03 to 10, `'many'`
 *   when they are 11 to 99, `'other'` when they are 00 to 02 (100, 101, 1002) and for any number that is not
 *   whole.
 * @remarks Arabic changes the counted noun with the number: يوم واحد (1), يومان (2), ٣ أيام (3 to 10),
 *   ١١ يومًا (11 to 99), ١٠٠ يوم (100). Keep one phrase per category and pick with {@link pickArabicPlural}.
 *   The common mistake is to treat Arabic like English with two forms: 103 takes the `few` form again, 111 the
 *   `many` form.
 *   One difference from `Intl.PluralRules`: it rounds a fraction to three digits before choosing (0.0004 is
 *   `'zero'` there); this function never rounds, so every fraction is `'other'`.
 * @example
 * ```ts
 * arabicPlural(0); // → 'zero'
 * arabicPlural(2); // → 'two'
 * arabicPlural(7); // → 'few'
 * arabicPlural(11); // → 'many'
 * arabicPlural(100); // → 'other'
 * arabicPlural(103); // → 'few'
 * arabicPlural(1.5); // → 'other'
 * ```
 */
export function arabicPlural(count: number): ArabicPluralCategory {
  const whole = Math.abs(count);
  if (!Number.isInteger(whole)) return 'other';
  if (whole <= 2) return ARABIC_PLURAL_CATEGORIES[whole];
  const tail = whole % 100;
  if (tail >= 3 && tail <= 10) return 'few';
  return tail >= 11 ? 'many' : 'other';
}

/**
 * The phrase for a count, picked from the forms you wrote for each Arabic plural category.
 *
 * @param forms One phrase per category. A category you left out uses `other`.
 * @param count The number of things.
 * @returns The phrase as written: the count is not put into it. Replace your own placeholder afterwards.
 * @remarks Write the number into the phrase yourself, with {@link toArabicDigits} or
 *   {@link formatArabicNumber} if your readers use Arabic-Indic digits. The `one` and `two` forms usually have
 *   no number in them at all (يوم واحد, يومان).
 * @example
 * ```ts
 * const days = { one: 'يوم واحد', two: 'يومان', few: '{n} أيام', many: '{n} يومًا', other: '{n} يوم' };
 *
 * pickArabicPlural(days, 2); // → 'يومان'
 * pickArabicPlural(days, 5).replace('{n}', toArabicDigits(5)); // → '٥ أيام'
 * pickArabicPlural(days, 0); // → '{n} يوم'
 * ```
 */
export function pickArabicPlural(forms: ArabicPluralForms, count: number): string {
  return forms[arabicPlural(count)] ?? forms.other;
}
