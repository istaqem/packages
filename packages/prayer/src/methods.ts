/**
 * The calculation methods: for each authority, how deep the sun is below the horizon at Fajr and at Isha, and
 * what its own timetable adds to the astronomical times.
 */

import { forLang, type PrayerLang } from './lang';
import { METHOD_BY_REGION } from './regions';

/** The six times of a day, in the order they happen. */
export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

/**
 * The six times in the order they happen (sunrise is shown with the prayers but is not one).
 *
 * @example
 * ```ts
 * import { computeDayOn, PRAYERS } from '@istaqem/prayer';
 *
 * const day = computeDayOn({ latitude: 36.7538, longitude: 3.0588 }, settings, { year: 2026, month: 12, day: 5 });
 * PRAYERS.map((key) => [key, day.times[key]]); // fajr, sunrise, dhuhr, asr, maghrib, isha, in that order
 * ```
 */
export const PRAYERS: PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

/**
 * A calculation method. Lower-case names are the regional authorities this package adds (Algeria, Morocco,
 * Tunisia, France); the others keep the names adhan-js gave them. Sunni conventions only: the Tehran
 * (Shia, Ja'fari) method is not offered.
 */
export type MethodId =
  | 'algeria'
  | 'morocco'
  | 'tunisia'
  | 'france'
  | 'MuslimWorldLeague'
  | 'UmmAlQura'
  | 'Egyptian'
  | 'Karachi'
  | 'Turkey'
  | 'Dubai'
  | 'Kuwait'
  | 'Qatar'
  | 'Singapore'
  | 'NorthAmerica'
  | 'MoonsightingCommittee';

/** Every method, in the order the settings list them: the regional authorities first. */
export const METHODS: MethodId[] = [
  'algeria',
  'morocco',
  'tunisia',
  'france',
  'MuslimWorldLeague',
  'UmmAlQura',
  'Egyptian',
  'Karachi',
  'Turkey',
  'Dubai',
  'Kuwait',
  'Qatar',
  'Singapore',
  'NorthAmerica',
  'MoonsightingCommittee',
];

/** What one calculation method fixes. */
export interface MethodRules {
  /** Degrees the sun is below the horizon when Fajr starts. */
  fajrAngle: number;
  /** Degrees the sun is below the horizon when Isha starts. Not used when the method has an `ishaInterval`. */
  ishaAngle: number;
  /** Isha this many minutes after sunset, in place of an angle (Umm al-Qura, Qatar). */
  ishaInterval?: number;
  /** Minutes the authority's own timetable adds to the astronomical time. */
  adjust?: Partial<Record<PrayerKey, number>>;
  /** Times go up to the next whole minute, in place of the nearest one (Singapore). */
  roundUp?: boolean;
  /**
   * The Moonsighting Committee's seasonal limits: Fajr and Isha are kept within a number of minutes of sunrise
   * and sunset that depends on the latitude and the time of year, and from 55° north on they stand a seventh of
   * the night from them.
   */
  seasonal?: boolean;
}

/**
 * The rules of every method.
 *
 * The four regional authorities are our own. Without the minutes an authority adds, Dhuhr is the bare zenith and
 * Maghrib the bare sunset, and the adhan comes early. Morocco's Habous ministry adds 5 minutes to both (as do
 * Aladhan, adhan_dart and ITL). Algeria's ministry adds 2 to Dhuhr and 3 to Maghrib: Djelfa's adhan on 2026-11-26
 * was 17:40 for a 17:37:06 sunset, and timetables that follow the ministry (Google, IslamicFinder) show Dhuhr
 * 2 minutes after the zenith. Aladhan's "Algeria" method leaves both out.
 *
 * The other eleven carry the angles and minutes adhan-js 4.4.6 gives them.
 */
export const METHOD_RULES: Readonly<Record<MethodId, Readonly<MethodRules>>> = {
  algeria: { fajrAngle: 18, ishaAngle: 17, adjust: { dhuhr: 2, maghrib: 3 } },
  morocco: { fajrAngle: 19, ishaAngle: 17, adjust: { dhuhr: 5, maghrib: 5 } },
  tunisia: { fajrAngle: 18, ishaAngle: 18 },
  france: { fajrAngle: 12, ishaAngle: 12 },
  MuslimWorldLeague: { fajrAngle: 18, ishaAngle: 17, adjust: { dhuhr: 1 } },
  UmmAlQura: { fajrAngle: 18.5, ishaAngle: 0, ishaInterval: 90 },
  Egyptian: { fajrAngle: 19.5, ishaAngle: 17.5, adjust: { dhuhr: 1 } },
  Karachi: { fajrAngle: 18, ishaAngle: 18, adjust: { dhuhr: 1 } },
  Turkey: { fajrAngle: 18, ishaAngle: 17, adjust: { sunrise: -7, dhuhr: 5, asr: 4, maghrib: 7 } },
  Dubai: { fajrAngle: 18.2, ishaAngle: 18.2, adjust: { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 } },
  Kuwait: { fajrAngle: 18, ishaAngle: 17.5 },
  Qatar: { fajrAngle: 18, ishaAngle: 0, ishaInterval: 90 },
  Singapore: { fajrAngle: 20, ishaAngle: 18, adjust: { dhuhr: 1 }, roundUp: true },
  NorthAmerica: { fajrAngle: 15, ishaAngle: 15, adjust: { dhuhr: 1 } },
  MoonsightingCommittee: { fajrAngle: 18, ishaAngle: 18, adjust: { dhuhr: 5, maghrib: 3 }, seasonal: true },
};

/**
 * Minutes from Maghrib to Isha on the days of Ramadan with the Umm al-Qura method (90 the rest of the year).
 * `computeDayOn` applies it by itself; it is here for a settings screen that explains the method.
 */
export const RAMADAN_ISHA_INTERVAL = 120;

/** The four regional authorities this package adds to the methods of adhan-js. */
const REGIONAL_METHODS: readonly MethodId[] = ['algeria', 'morocco', 'tunisia', 'france'];

/** The name of each method as the Istaqem app's settings show it, in each of its languages. */
const METHOD_NAMES: Readonly<Record<PrayerLang, Readonly<Record<MethodId, string>>>> = {
  en: {
    algeria: 'Algeria (Ministry of Religious Affairs)',
    morocco: 'Morocco (Ministry of Habous)',
    tunisia: 'Tunisia',
    france: 'France (UOIF, 12°)',
    MuslimWorldLeague: 'Muslim World League',
    UmmAlQura: 'Umm al-Qura, Makkah',
    Egyptian: 'Egyptian General Authority',
    Karachi: 'University of Islamic Sciences, Karachi',
    Turkey: 'Diyanet, Türkiye',
    Dubai: 'Dubai',
    Kuwait: 'Kuwait',
    Qatar: 'Qatar',
    Singapore: 'Singapore, Malaysia, Indonesia',
    NorthAmerica: 'ISNA, North America',
    MoonsightingCommittee: 'Moonsighting Committee',
  },
  fr: {
    algeria: 'Algérie (Ministère des Affaires religieuses)',
    morocco: 'Maroc (Ministère des Habous)',
    tunisia: 'Tunisie',
    france: 'France (UOIF, 12°)',
    MuslimWorldLeague: 'Ligue islamique mondiale',
    UmmAlQura: 'Umm al-Qura, La Mecque',
    Egyptian: 'Autorité générale égyptienne',
    Karachi: 'Université des sciences islamiques, Karachi',
    Turkey: 'Diyanet, Turquie',
    Dubai: 'Dubaï',
    Kuwait: 'Koweït',
    Qatar: 'Qatar',
    Singapore: 'Singapour, Malaisie, Indonésie',
    NorthAmerica: 'ISNA, Amérique du Nord',
    MoonsightingCommittee: 'Moonsighting Committee',
  },
  es: {
    algeria: 'Argelia (Ministerio de Asuntos Religiosos)',
    morocco: 'Marruecos (Ministerio de Habices)',
    tunisia: 'Túnez',
    france: 'Francia (UOIF, 12°)',
    MuslimWorldLeague: 'Liga Musulmana Mundial',
    UmmAlQura: 'Umm al-Qura, La Meca',
    Egyptian: 'Autoridad General Egipcia',
    Karachi: 'Universidad de Ciencias Islámicas, Karachi',
    Turkey: 'Diyanet, Turquía',
    Dubai: 'Dubái',
    Kuwait: 'Kuwait',
    Qatar: 'Catar',
    Singapore: 'Singapur, Malasia, Indonesia',
    NorthAmerica: 'ISNA, Norteamérica',
    MoonsightingCommittee: 'Moonsighting Committee',
  },
  ru: {
    algeria: 'Алжир (Министерство по делам религий)',
    morocco: 'Марокко (Министерство хабусов)',
    tunisia: 'Тунис',
    france: 'Франция (UOIF, 12°)',
    MuslimWorldLeague: 'Всемирная исламская лига',
    UmmAlQura: 'Умм аль-Кура, Мекка',
    Egyptian: 'Египетское управление геодезии',
    Karachi: 'Университет исламских наук, Карачи',
    Turkey: 'Диянет, Турция',
    Dubai: 'Дубай',
    Kuwait: 'Кувейт',
    Qatar: 'Катар',
    Singapore: 'Сингапур, Малайзия, Индонезия',
    NorthAmerica: 'ISNA, Северная Америка',
    MoonsightingCommittee: 'Moonsighting Committee',
  },
  ar: {
    algeria: 'الجزائر (وزارة الشؤون الدينية)',
    morocco: 'المغرب (وزارة الأوقاف)',
    tunisia: 'تونس',
    france: 'فرنسا (12°)',
    MuslimWorldLeague: 'رابطة العالم الإسلامي',
    UmmAlQura: 'أم القرى، مكة المكرمة',
    Egyptian: 'الهيئة المصرية العامة للمساحة',
    Karachi: 'جامعة العلوم الإسلامية، كراتشي',
    Turkey: 'رئاسة الشؤون الدينية، تركيا',
    Dubai: 'دبي',
    Kuwait: 'الكويت',
    Qatar: 'قطر',
    Singapore: 'سنغافورة وماليزيا وإندونيسيا',
    NorthAmerica: 'الجمعية الإسلامية لأمريكا الشمالية',
    MoonsightingCommittee: 'لجنة رؤية الهلال',
  },
};

/**
 * Whether a value is the name of a calculation method this package has.
 *
 * @param value Anything: a saved setting, a query parameter, what a form sent.
 * @returns True for one of {@link METHODS}, exactly as written there. Never throws.
 * @remarks Use it before `computeDayOn` when the method comes from outside your code: `computeDayOn` throws a
 *   `RangeError` for a method it does not know. The names are case-sensitive: `'algeria'` is a method,
 *   `'Algeria'` is not.
 * @example
 * ```ts
 * isMethodId('UmmAlQura'); // → true
 * isMethodId('ummalqura'); // → false
 * isMethodId(undefined); // → false
 * ```
 */
export function isMethodId(value: unknown): value is MethodId {
  return typeof value === 'string' && METHODS.includes(value as MethodId);
}

/**
 * The name of a calculation method, as the Istaqem app's settings show it.
 *
 * @param method The method.
 * @param lang The language: English, French, Spanish, Russian or Arabic. Default, and for any other value: English.
 * @returns The name ("Muslim World League", "رابطة العالم الإسلامي").
 * @throws RangeError for a method that does not exist.
 * @remarks For a picker, {@link listMethods} gives every method with its name and its figures in one call.
 * @example
 * ```ts
 * methodName('Turkey'); // → 'Diyanet, Türkiye'
 * methodName('morocco', 'fr'); // → 'Maroc (Ministère des Habous)'
 * methodName('UmmAlQura', 'ar'); // → 'أم القرى، مكة المكرمة'
 * ```
 */
export function methodName(method: MethodId, lang: PrayerLang = 'en'): string {
  if (!isMethodId(method)) throw new RangeError(`Unknown calculation method: ${String(method)}`);
  return forLang(METHOD_NAMES, lang)[method];
}

/** One calculation method, described for a settings screen or a page that explains the times: see {@link describeMethod}. */
export interface MethodInfo {
  /** The method's identifier, as `CalcSettings.method` takes it. */
  id: MethodId;
  /** Its name in the language asked for. */
  name: string;
  /** One of the four regional authorities this package adds (Algeria, Morocco, Tunisia, France). */
  regional: boolean;
  /** ISO 3166 codes of the countries where `defaultMethodFor` picks it. Empty for a method no country defaults to. */
  regions: string[];
  /** Degrees the sun is below the horizon when Fajr starts. */
  fajrAngle: number;
  /** Degrees the sun is below the horizon when Isha starts, or `null` when Isha is counted in minutes from Maghrib. */
  ishaAngle: number | null;
  /** Minutes from Maghrib to Isha, or `null` when Isha is set by an angle. */
  ishaInterval: number | null;
  /** Minutes from Maghrib to Isha in Ramadan when they differ (Umm al-Qura: 120), or `null`. */
  ramadanIshaInterval: number | null;
  /** Minutes the authority's own timetable adds to each time: 0 where it adds none. */
  adjust: Record<PrayerKey, number>;
  /** Times go up to the next whole minute, in place of the nearest one. */
  roundUp: boolean;
  /** The method has its own seasonal limits on Fajr and Isha and does not read the `highLatitude` setting. */
  seasonal: boolean;
}

/**
 * What one calculation method fixes, in a form ready to show: its name, its angles, the minutes it adds and the
 * countries that follow it.
 *
 * @param method The method.
 * @param lang The language of the name. Default: English.
 * @returns The description. Everything in it comes from {@link METHOD_RULES} and from the list `defaultMethodFor`
 *   reads; nothing is worked out for a place or a day.
 * @throws RangeError for a method that does not exist.
 * @remarks Use it for the line under a method picker ("Fajr 18°, Isha 17°") or a page that explains a timetable.
 *   For the calculation itself you never need it: pass the method's id in the settings. {@link METHOD_RULES} holds
 *   the same figures in the raw form the calculation reads, with fields left out when they do not apply.
 * @example
 * ```ts
 * const info = describeMethod('UmmAlQura');
 * info.name; // → 'Umm al-Qura, Makkah'
 * info.fajrAngle; // → 18.5
 * info.ishaAngle; // → null: Isha is counted from Maghrib
 * info.ishaInterval; // → 90
 * info.ramadanIshaInterval; // → 120
 * info.regions; // → ['SA']
 *
 * describeMethod('algeria').adjust; // → { fajr: 0, sunrise: 0, dhuhr: 2, asr: 0, maghrib: 3, isha: 0 }
 * ```
 */
export function describeMethod(method: MethodId, lang: PrayerLang = 'en'): MethodInfo {
  const name = methodName(method, lang);
  const rules = METHOD_RULES[method];
  const byInterval = rules.ishaInterval !== undefined;
  const minutes = (key: PrayerKey) => rules.adjust?.[key] ?? 0;
  return {
    id: method,
    name,
    regional: REGIONAL_METHODS.includes(method),
    regions: [...METHOD_BY_REGION].filter(([, id]) => id === method).map(([region]) => region),
    fajrAngle: rules.fajrAngle,
    ishaAngle: byInterval ? null : rules.ishaAngle,
    ishaInterval: rules.ishaInterval ?? null,
    ramadanIshaInterval: method === 'UmmAlQura' ? RAMADAN_ISHA_INTERVAL : null,
    adjust: {
      fajr: minutes('fajr'),
      sunrise: minutes('sunrise'),
      dhuhr: minutes('dhuhr'),
      asr: minutes('asr'),
      maghrib: minutes('maghrib'),
      isha: minutes('isha'),
    },
    roundUp: rules.roundUp ?? false,
    seasonal: rules.seasonal ?? false,
  };
}

/**
 * Every calculation method, described: the list a method picker shows.
 *
 * @param lang The language of the names. Default: English.
 * @returns One {@link MethodInfo} for each of {@link METHODS}, in the same order: the regional authorities first.
 * @remarks To put the user's own country first, take `defaultMethodFor(country).method` and move that entry up.
 * @example
 * ```ts
 * const methods = listMethods('fr');
 * methods.length; // → 15
 * methods[0].name; // → 'Algérie (Ministère des Affaires religieuses)'
 * methods.filter((method) => method.regions.includes('MY')).map((method) => method.id); // → ['Singapore']
 * ```
 */
export function listMethods(lang: PrayerLang = 'en'): MethodInfo[] {
  return METHODS.map((method) => describeMethod(method, lang));
}
