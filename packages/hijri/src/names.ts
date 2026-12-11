/** The languages the month names come in: English, French, Spanish, Russian and Arabic. */
export type HijriLang = 'en' | 'fr' | 'es' | 'ru' | 'ar';

/**
 * The twelve month names in each language, Muharram first (index 0) to Dhu al-Hijjah (index 11).
 *
 * @example
 * ```ts
 * import { HIJRI_MONTHS } from '@istaqem/hijri';
 *
 * HIJRI_MONTHS.fr[8]; // → 'Ramadan'
 * HIJRI_MONTHS.en.length; // → 12
 * ```
 */
export const HIJRI_MONTHS: Record<HijriLang, readonly string[]> = {
  en: [
    'Muharram',
    'Safar',
    'Rabi’ al-Awwal',
    'Rabi’ al-Thani',
    'Jumada al-Ula',
    'Jumada al-Akhirah',
    'Rajab',
    'Sha’ban',
    'Ramadan',
    'Shawwal',
    'Dhu al-Qa’dah',
    'Dhu al-Hijjah',
  ],
  fr: [
    'Mouharram',
    'Safar',
    'Rabi al-awwal',
    'Rabi ath-thani',
    'Joumada al-oula',
    'Joumada ath-thania',
    'Rajab',
    'Chaabane',
    'Ramadan',
    'Chawwal',
    'Dhou al-qi’da',
    'Dhou al-hijja',
  ],
  es: [
    'Muharram',
    'Safar',
    'Rabi al-Awwal',
    'Rabi al-Thani',
    'Yumada al-Ula',
    'Yumada al-Ajira',
    'Rayab',
    'Shaabán',
    'Ramadán',
    'Shawwal',
    'Dhu al-Qada',
    'Dhu al-Hiyya',
  ],
  ru: [
    'Мухаррам',
    'Сафар',
    'Раби аль-авваль',
    'Раби ас-сани',
    'Джумада аль-уля',
    'Джумада ас-сани',
    'Раджаб',
    'Шаабан',
    'Рамадан',
    'Шавваль',
    'Зуль-када',
    'Зуль-хиджа',
  ],
  ar: ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'],
};

/**
 * The five languages, in the order the documentation lists them.
 *
 * @example
 * ```ts
 * import { HIJRI_LANGS, hijriMonthName } from '@istaqem/hijri';
 *
 * HIJRI_LANGS.map((lang) => hijriMonthName(9, lang)); // → ['Ramadan', 'Ramadan', 'Ramadán', 'Рамадан', 'رمضان']
 * ```
 */
export const HIJRI_LANGS: readonly HijriLang[] = ['en', 'fr', 'es', 'ru', 'ar'];

/**
 * The abbreviation written after a Hijri year in each language: "AH" in English, "H" in French and Spanish,
 * "г. х." in Russian and "هـ" in Arabic.
 *
 * @example
 * ```ts
 * import { HIJRI_ERA } from '@istaqem/hijri';
 *
 * `1448 ${HIJRI_ERA.en}`; // → '1448 AH'
 * ```
 */
export const HIJRI_ERA: Record<HijriLang, string> = { en: 'AH', fr: 'H', es: 'H', ru: 'г. х.', ar: 'هـ' };

/**
 * The seven weekday names in each language, Sunday first (index 0) to Saturday (index 6), written as the
 * language writes them inside a sentence (French, Spanish and Russian do not capitalise them).
 *
 * @example
 * ```ts
 * import { WEEKDAYS } from '@istaqem/hijri';
 *
 * WEEKDAYS.ar[5]; // → 'الجمعة'
 * ```
 */
export const WEEKDAYS: Record<HijriLang, readonly string[]> = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  ru: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
  ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
};

/**
 * The name of a Hijri month in one of the five languages.
 *
 * @param month 1 (Muharram) to 12 (Dhu al-Hijjah).
 * @param lang The language: 'en', 'fr', 'es', 'ru' or 'ar'.
 * @returns The name, or an empty string for a number that is not a month (as the NaN month of a date outside
 *   the table).
 * @remarks For a whole date ("1 Ramadan 1448 AH") use {@link formatHijri}. The month is counted from 1, not from
 *   0 as `Date.getMonth()` counts.
 * @example
 * ```ts
 * import { hijriMonthName } from '@istaqem/hijri';
 *
 * hijriMonthName(9, 'en'); // → 'Ramadan'
 * hijriMonthName(12, 'ar'); // → 'ذو الحجة'
 * hijriMonthName(13, 'en'); // → ''
 * ```
 */
export function hijriMonthName(month: number, lang: HijriLang): string {
  return HIJRI_MONTHS[lang][month - 1] ?? '';
}

/**
 * The name of a day of the week in one of the five languages.
 *
 * @param weekday 0 (Sunday) to 6 (Saturday), as `Date.getDay()` and {@link hijriWeekday} give it.
 * @param lang The language: 'en', 'fr', 'es', 'ru' or 'ar'.
 * @returns The name, or an empty string for a number that is not a weekday.
 * @remarks These are the long names. For the one-letter or short names a calendar header needs, or for another
 *   language, use `Intl.DateTimeFormat(lang, { weekday: 'narrow' })`.
 * @example
 * ```ts
 * import { hijriWeekday, weekdayName } from '@istaqem/hijri';
 *
 * weekdayName(5, 'en'); // → 'Friday'
 * weekdayName(hijriWeekday({ year: 1448, month: 9, day: 1 }), 'fr'); // → 'lundi'
 * ```
 */
export function weekdayName(weekday: number, lang: HijriLang): string {
  return WEEKDAYS[lang][weekday] ?? '';
}
