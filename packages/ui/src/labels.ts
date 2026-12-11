import type { HijriLang, PrayerKey, TajweedRule } from './types';

/** The languages the components have their own words in. Any other language: pass your words as `labels`. */
export type LabelLang = 'en' | 'ar';

/** The names of the six times of the day, in English and in Arabic. */
export const PRAYER_NAMES: Record<LabelLang, Record<PrayerKey, string>> = {
  en: { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' },
  ar: { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' },
};

/** What each tajweed colour stands for, in English and in Arabic: the words of {@link TajweedLegend}. */
export const TAJWEED_RULE_NAMES: Record<LabelLang, Record<TajweedRule, string>> = {
  en: {
    maddLazim: 'Necessary madd · 6 counts',
    maddWajib: 'Obligatory madd · 4–5 counts',
    maddJaiz: 'Permissible madd · 2, 4 or 5 counts',
    ghunnah: 'Ghunnah · ikhfa, idgham, iqlab',
    silent: 'Not pronounced',
    tafkhim: 'Heavy raa (tafkhim)',
    qalqalah: 'Qalqalah',
  },
  ar: {
    maddLazim: 'مد لازم 6 حركات',
    maddWajib: 'مد واجب 4 أو 5 حركات',
    maddJaiz: 'مد جائز 2 أو 4 أو 5 حركات',
    ghunnah: 'غنة: إخفاء وإدغام وإقلاب',
    silent: 'ما لا يلفظ',
    tafkhim: 'تفخيم الراء',
    qalqalah: 'قلقلة',
  },
};

/** The heading of {@link NextPrayerCard} in each language. */
export const NEXT_PRAYER_TITLE: Record<LabelLang, string> = { en: 'Next prayer', ar: 'الصلاة القادمة' };

/** The twelve Hijri month names in each of the five languages, Muharram first (index 0) to Dhu al-Hijjah (index 11). */
export const HIJRI_MONTH_NAMES: Record<HijriLang, readonly string[]> = {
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

/** The right-to-left layout an Arabic component asks for; nothing for the others, which follow the app. */
export const directionOf = (lang: string, direction?: 'ltr' | 'rtl') => direction ?? (lang === 'ar' ? 'rtl' : undefined);
