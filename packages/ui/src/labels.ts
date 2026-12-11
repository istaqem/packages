import type { PrayerKey } from '@istaqem/prayer';
import type { TajweedRule } from '@istaqem/tajweed';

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

/** The right-to-left layout an Arabic component asks for; nothing for the others, which follow the app. */
export const directionOf = (lang: string, direction?: 'ltr' | 'rtl') => direction ?? (lang === 'ar' ? 'rtl' : undefined);
