/**
 * The package's own data types (src/types.ts), at the type level and at run time: the shapes the components take
 * are plain and structural, so a value with the same fields fits whoever made it, and a wrong one is refused by
 * the compiler. (`tsc` checks this file: a line under `@ts-expect-error` that stops being an error fails the build.)
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentProps } from 'react';
import {
  type HijriDate,
  HijriDateText,
  type HijriLang,
  HijriMonthGrid,
  NextPrayerCard,
  PRAYER_NAMES,
  type PrayerKey,
  PrayerProgress,
  PRAYERS,
  PrayerTimesList,
  QiblaArrow,
  TAJWEED_RULE_NAMES,
  TAJWEED_RULES,
  type TajweedRule,
  type TajweedSpan,
  TajweedText,
  lightTheme,
} from '../src';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
/** Compiles only when its argument is the type `true`. */
const assertType = <T extends true>(): T | undefined => undefined;

// What the sibling packages return, written here as the shapes they document (this package imports none of them).
// Wider on purpose (mutable arrays, extra fields): the props must take them as they come.
interface ComputedHijri {
  year: number;
  month: number;
  day: number;
}
type ComputedSpans = {
  text: string;
  rule: 'silent' | 'maddLazim' | 'maddWajib' | 'maddJaiz' | 'ghunnah' | 'qalqalah' | 'tafkhim' | null;
}[];
type ComputedKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
interface ComputedLive {
  today: { times: Record<ComputedKey, Date>; ymd: { year: number; month: number; day: number } };
  current: ComputedKey;
  currentStart: Date;
  next: { key: ComputedKey; time: Date };
}

describe('the data types, at the type level', () => {
  test('the unions have exactly the members of the packages that compute them', () => {
    assertType<Equal<PrayerKey, ComputedKey>>();
    assertType<Equal<TajweedRule, NonNullable<ComputedSpans[number]['rule']>>>();
    assertType<Equal<HijriLang, 'en' | 'fr' | 'es' | 'ru' | 'ar'>>();
    assertType<Equal<HijriDate, ComputedHijri>>();
    assertType<Equal<TajweedSpan, ComputedSpans[number]>>();
    expect(true).toBe(true);
  });

  test('each prop takes the computed value as it comes', () => {
    assertType<ComputedHijri extends ComponentProps<typeof HijriDateText>['date'] ? true : false>();
    assertType<ComputedHijri extends NonNullable<ComponentProps<typeof HijriMonthGrid>['today']> ? true : false>();
    assertType<ComputedSpans extends ComponentProps<typeof TajweedText>['spans'] ? true : false>();
    assertType<number extends ComponentProps<typeof QiblaArrow>['bearing'] ? true : false>();
    assertType<ComputedLive['today']['times'] extends ComponentProps<typeof PrayerTimesList>['times'] ? true : false>();
    assertType<ComputedLive['next']['key'] extends NonNullable<ComponentProps<typeof PrayerTimesList>['next']> ? true : false>();
    assertType<ComputedLive['next'] extends ComponentProps<typeof NextPrayerCard>['next'] ? true : false>();
    assertType<Pick<ComputedLive, 'current' | 'currentStart' | 'next'> extends ComponentProps<typeof PrayerProgress> ? true : false>();
    // A value with more fields than the type names still fits: the types are structural.
    assertType<ComputedHijri & { weekday: number } extends HijriDate ? true : false>();
    expect(true).toBe(true);
  });

  test('a wrong value is refused', () => {
    // @ts-expect-error a JavaScript Date is not a Hijri date
    const date: HijriDate = new Date(0);
    // @ts-expect-error 'jumuah' is not one of the six times
    const key: PrayerKey = 'jumuah';
    // @ts-expect-error 'idgham' has no colour of its own
    const span: TajweedSpan = { text: 'x', rule: 'idgham' };
    // @ts-expect-error a place is not a bearing
    const arrow = <QiblaArrow bearing={{ latitude: 36.7538, longitude: 3.0588 }} />;
    // @ts-expect-error the verse alone is not enough: the spans are what is drawn
    const verse = <TajweedText text="abc" />;
    expect([date, key, span, arrow, verse]).toHaveLength(5);
  });
});

describe('the constants', () => {
  test('PRAYERS: the six times in the order they happen, each with a name in both languages', () => {
    expect(PRAYERS).toEqual(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']);
    expect(Object.keys(PRAYER_NAMES.en)).toEqual([...PRAYERS]);
    expect(Object.keys(PRAYER_NAMES.ar)).toEqual([...PRAYERS]);
  });

  test('TAJWEED_RULES: the seven rules, the madds first, each with a colour and words in both languages', () => {
    expect(TAJWEED_RULES).toEqual(['maddLazim', 'maddWajib', 'maddJaiz', 'ghunnah', 'silent', 'tafkhim', 'qalqalah']);
    expect(Object.keys(lightTheme.tajweed)).toEqual([...TAJWEED_RULES]);
    expect(Object.keys(TAJWEED_RULE_NAMES.en)).toEqual([...TAJWEED_RULES]);
    expect(Object.keys(TAJWEED_RULE_NAMES.ar)).toEqual([...TAJWEED_RULES]);
  });
});

describe('the package stands alone', () => {
  const root = join(__dirname, '..');
  const files = (dir: string): string[] =>
    readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)],
    );

  test('no source file and no test imports another @istaqem package', () => {
    const imports = [...files('src'), ...files('__tests__')].flatMap((file) =>
      [...readFileSync(join(root, file), 'utf8').matchAll(/(?:from|require\()\s*['"](@istaqem\/[\w-]+)['"]/g)].map(
        (match) => `${file}: ${match[1]}`,
      ),
    );
    expect(imports).toEqual([]);
  });

  test('its only dependencies are React and React Native, as peers', () => {
    const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    expect(manifest.dependencies).toBeUndefined();
    expect(Object.keys(manifest.peerDependencies)).toEqual(['react', 'react-native']);
  });
});
