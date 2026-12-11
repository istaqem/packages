/**
 * The calculation methods: for each authority, how deep the sun is below the horizon at Fajr and at Isha, and
 * what its own timetable adds to the astronomical times.
 */

/** The six times of a day, in the order they happen. */
export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

/** The six times in the order they happen (sunrise is shown with the prayers but is not one). */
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
