/** The languages this package has names in (methods, compass points): those of the Istaqem app. */
export type PrayerLang = 'en' | 'fr' | 'es' | 'ru' | 'ar';

/**
 * The entry of a table for a language, or the English one for a language the table does not have (and for
 * names every object carries, such as "toString").
 */
export function forLang<T>(table: Readonly<Record<PrayerLang, T>>, lang: PrayerLang): T {
  return Object.prototype.hasOwnProperty.call(table, lang) ? table[lang] : table.en;
}
