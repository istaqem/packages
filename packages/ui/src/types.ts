/**
 * The plain values the components are given. They are described here, structurally, so that this package needs no
 * other: what `@istaqem/prayer`, `@istaqem/hijri` and `@istaqem/tajweed` return fits them as it is, and so does
 * the same data from any other library or from your own server.
 */

/** One of the six times of the day, sunrise included: the same names as `PrayerKey` of `@istaqem/prayer`. */
export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

/** The six times of the day in the order they happen: the rows of {@link PrayerTimesList}, top to bottom. */
export const PRAYERS: readonly PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** A day of the Hijri calendar: what `hijriFor` of `@istaqem/hijri` returns. */
export interface HijriDate {
  /** Hijri year (AH). */
  year: number;
  /** 1 (Muharram) to 12 (Dhu al-Hijjah). */
  month: number;
  /** Day of the month, 1 to 29 or 30. */
  day: number;
}

/** The languages the Hijri month names come in: English, French, Spanish, Russian and Arabic. */
export type HijriLang = 'en' | 'fr' | 'es' | 'ru' | 'ar';

/** A tajweed rule that has a colour of its own: the same names as `TajweedRule` of `@istaqem/tajweed`. */
export type TajweedRule =
  /** Madd lazim, 6 counts (dark red). */
  | 'maddLazim'
  /** Madd wajib muttasil, 4 or 5 counts (red). */
  | 'maddWajib'
  /** Madd jaiz munfasil, 2, 4 or 5 counts (orange). */
  | 'maddJaiz'
  /** Ghunnah: ikhfa, iqlab, idgham with ghunnah (green). */
  | 'ghunnah'
  /** Not pronounced (grey). */
  | 'silent'
  /** Heavy raa (dark blue). */
  | 'tafkhim'
  /** Qalqalah (light blue). */
  | 'qalqalah';

/** Every rule, in the order of a colour key: the three madds from longest to shortest, then the rest. The rows of {@link TajweedLegend}. */
export const TAJWEED_RULES: readonly TajweedRule[] = ['maddLazim', 'maddWajib', 'maddJaiz', 'ghunnah', 'silent', 'tafkhim', 'qalqalah'];

/** A run of a verse drawn in one colour: an item of what `tajweedSpans` of `@istaqem/tajweed` returns. */
export interface TajweedSpan {
  /** The piece of the verse. The spans of a verse, joined, are the verse. */
  text: string;
  /** The rule of every letter in the run, or null for plain text (which includes the spaces). */
  rule: TajweedRule | null;
}
