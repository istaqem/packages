#!/usr/bin/env node
/**
 * End-to-end test of the packages as npm will ship them: builds dist/packages (scripts/build-package.mjs), packs
 * each one with `npm pack`, installs the tarballs into an empty project outside the repo, and uses them from there
 * as a stranger's code would:
 *
 *   - CommonJS (require) and ES modules (import) both get every export;
 *   - TypeScript, strict, compiles against the shipped .d.ts files alone (no source in the tarball);
 *   - the results are right: prayer times against the adhan library they were modelled on, known Hijri dates,
 *     Quran positions, a tajweed example, Arabic folding, the store saving through AsyncStorage, and the
 *     components of @istaqem/ui rendered to HTML in a theme;
 *   - each tarball holds only what it should (no tests, no TypeScript source, a LICENSE and a README).
 *
 * Offline: the peer dependencies are stand-ins written into the project. AsyncStorage is a few lines; React is
 * this repository's own copy, and React Native is its react-native-web, as on a website.
 *
 *   node scripts/e2e-packages.mjs          (npm run e2e:packages)
 *   KEEP=1 node scripts/e2e-packages.mjs   keeps the project folder and prints where it is
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { extractPackages } from './package-api.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NAMES = ['arabic', 'hijri', 'prayer', 'quran', 'store', 'tajweed', 'ui'];
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const run = (cmd, args, cwd, quiet = true) => execFileSync(cmd, args, { cwd, stdio: quiet ? 'pipe' : 'inherit', encoding: 'utf8' });

let failures = 0;
const step = (name, fn) => {
  try {
    fn();
    console.log(`  ✓ ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`  ✗ ${name}\n${String(error.stack || error).replace(/^/gm, '      ')}`);
  }
};

const work = mkdtempSync(join(tmpdir(), 'istaqem-e2e-'));
const tarballs = join(work, 'tarballs');
const app = join(work, 'app');
mkdirSync(tarballs);
mkdirSync(app);

try {
  console.log('Building the packages…');
  run(process.execPath, [join(ROOT, 'scripts/build-package.mjs')], ROOT, false);

  console.log('Packing…');
  const packed = {};
  for (const name of NAMES) {
    const [info] = JSON.parse(run(npm, ['pack', '--json', '--pack-destination', tarballs], join(ROOT, 'dist/packages', name)));
    packed[name] = info;
  }

  console.log('\nWhat each tarball holds');
  for (const name of NAMES) {
    step(`@istaqem/${name}: README, LICENSE, package.json, .js and .d.ts only`, () => {
      const files = packed[name].files.map((f) => f.path);
      assert.ok(files.includes('README.md') && files.includes('LICENSE') && files.includes('package.json'), files.join(', '));
      assert.ok(files.includes('index.js') && files.includes('index.d.ts'), files.join(', '));
      const stray = files.filter((f) => !/^(README\.md|LICENSE|package\.json|[\w-]+\.(js|d\.ts))$/.test(f));
      assert.deepEqual(stray, []);
    });
  }

  console.log('\nInstalling into an empty project…');
  writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'consumer', private: true, version: '1.0.0' }, null, 2));
  run(
    npm,
    [
      'install',
      '--no-audit',
      '--no-fund',
      '--offline',
      '--no-save',
      '--legacy-peer-deps',
      ...NAMES.map((n) => join(tarballs, packed[n].filename)),
    ],
    app,
  );
  // Stand-ins for the peer dependencies, so the install needs no network (written after it: npm removes what it did not install).
  const stub = (name, files) => {
    const dir = join(app, 'node_modules', name);
    mkdirSync(dir, { recursive: true });
    for (const [file, text] of Object.entries(files)) writeFileSync(join(dir, file), text);
  };
  const ours = (module) => `module.exports = require(${JSON.stringify(join(ROOT, 'node_modules', module))});\n`;
  stub('react', {
    'package.json': JSON.stringify({ name: 'react', version: '19.0.0', main: 'index.js' }),
    'index.js': ours('react'),
    'jsx-runtime.js': ours('react/jsx-runtime'),
  });
  stub('react-native', {
    'package.json': JSON.stringify({ name: 'react-native', version: '0.80.0', main: 'index.js' }),
    'index.js': ours('react-native-web'),
  });
  stub('@react-native-async-storage/async-storage', {
    'package.json': JSON.stringify({ name: '@react-native-async-storage/async-storage', version: '2.0.0', main: 'index.js' }),
    'index.js':
      'const data = new Map();\nconst AsyncStorage = { getItem: async (k) => (data.has(k) ? data.get(k) : null), setItem: async (k, v) => { data.set(k, String(v)); } };\nmodule.exports = AsyncStorage;\nmodule.exports.default = AsyncStorage;\nmodule.exports.__data = data;\n',
  });

  console.log('\nUsing them');
  const req = createRequire(join(app, 'consumer.js'));

  step('CommonJS: require() gives every documented export', () => {
    for (const p of extractPackages({ root: ROOT })) {
      const mod = req(p.name);
      const values = p.exports.filter((s) => ['function', 'const', 'class'].includes(s.kind)).map((s) => s.name);
      const missing = values.filter((n) => !(n in mod));
      assert.deepEqual(missing, [], p.name);
    }
  });

  step('ES modules: named imports work from an .mjs file', () => {
    writeFileSync(
      join(app, 'esm.mjs'),
      `import { computeDayOn } from '@istaqem/prayer';
import { hijriFor } from '@istaqem/hijri';
import { verseIndex } from '@istaqem/quran';
import { stripTashkeel } from '@istaqem/arabic';
import { tajweedSpans } from '@istaqem/tajweed';
import { createStore } from '@istaqem/store';
import { createTheme, PrayerTimesList } from '@istaqem/ui';
const day = computeDayOn({ latitude: 21.4225, longitude: 39.8262, timeZone: 'Asia/Riyadh' }, { method: 'UmmAlQura', madhab: 'shafi', highLatitude: 'auto' }, { year: 2026, month: 12, day: 9 });
console.log(JSON.stringify([day.times.fajr.toISOString(), hijriFor(new Date(2027, 1, 8, 12)), verseIndex(2, 255), stripTashkeel('بِسْمِ'), tajweedSpans(112, 2, 'ٱللَّهُ ٱلصَّمَدُ').length, typeof createStore, createTheme({ radii: { card: 8 } }).radii.card, typeof PrayerTimesList]));
`,
    );
    const out = JSON.parse(run(process.execPath, ['esm.mjs'], app));
    assert.deepEqual(out, ['2026-12-09T02:26:00.000Z', { year: 1448, month: 9, day: 1 }, 262, 'بسم', 5, 'function', 8, 'function']);
  });

  step('TypeScript (strict) compiles against the shipped types, and a wrong call is refused', () => {
    writeFileSync(
      join(app, 'consumer.ts'),
      `import { computeDayOn, type CalcSettings, type DayTimes, type PrayerKey } from '@istaqem/prayer';
import { hijriFor, hijriMonthName, type HijriDate } from '@istaqem/hijri';
import { versePosition, type VersePosition } from '@istaqem/quran';
import { uthmaniRuns, type UthmaniRun } from '@istaqem/arabic';
import { tajweedSpans, type TajweedRule } from '@istaqem/tajweed';
import { createStore, type Store } from '@istaqem/store';

const settings: CalcSettings = { method: 'MuslimWorldLeague', madhab: 'hanafi', highLatitude: 'auto' };
const day: DayTimes = computeDayOn({ latitude: 51.5, longitude: -0.12 }, settings, { year: 2026, month: 6, day: 21 });
const key: PrayerKey = 'isha';
const at: Date = day.times[key];
const h: HijriDate = hijriFor(at);
const month: string = hijriMonthName(h.month, 'ar');
const p: VersePosition = versePosition(2, 255);
const runs: UthmaniRun[] = uthmaniRuns('سبحان الله');
const rules: (TajweedRule | null)[] = tajweedSpans(1, 1, 'بِسۡمِ ٱللَّهِ').map((s) => s.rule);
const store: Store<{ n: number }> = createStore({ n: 0 });
store.set((s) => ({ n: s.n + 1 }));
export { month, p, runs, rules };
`,
    );
    writeFileSync(
      join(app, 'bad.ts'),
      `import { computeDayOn } from '@istaqem/prayer';\ncomputeDayOn({ latitude: 1, longitude: 2 }, { method: 'Tehran', madhab: 'shafi', highLatitude: 'auto' }, { year: 2026, month: 1, day: 1 });\n`,
    );
    const tsc = join(ROOT, 'node_modules/typescript/bin/tsc');
    const flags = [
      '--strict',
      '--noEmit',
      '--module',
      'nodenext',
      '--moduleResolution',
      'nodenext',
      '--target',
      'es2022',
      '--types',
      'node',
      '--typeRoots',
      join(ROOT, 'node_modules/@types'),
    ];
    run(process.execPath, [tsc, ...flags, 'consumer.ts'], app);
    let refused = false;
    try {
      run(process.execPath, [tsc, ...flags, 'bad.ts'], app);
    } catch (error) {
      refused = /Tehran/.test(String(error.stdout));
    }
    assert.ok(refused, 'a method that is not offered must not type-check');
  });

  step('TypeScript (strict): a screen of @istaqem/ui compiles against the shipped types, and a wrong theme is refused', () => {
    writeFileSync(
      join(app, 'screen.tsx'),
      `import { hijriFor } from '@istaqem/hijri';
import { computeDayOn, qiblaBearing, type DayTimes } from '@istaqem/prayer';
import { tajweedSpans } from '@istaqem/tajweed';
import {
  createTheme, darkTheme, HijriDateText, NextPrayerCard, PrayerTimesList, QiblaArrow, TajweedLegend, TajweedText, ThemeProvider, useTheme,
  type PrayerTimesListProps, type Theme, type ThemeOverride,
} from '@istaqem/ui';
import { View } from 'react-native';

const changes: ThemeOverride = { colors: { accent: '#7C3AED' }, typography: { fontFamily: { quran: 'Hafs' } } };
const night: Theme = createTheme(changes, darkTheme);
const place = { latitude: 36.7538, longitude: 3.0588, timeZone: 'Africa/Algiers' };
const day: DayTimes = computeDayOn(place, { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' }, { year: 2026, month: 12, day: 5 });
const list: PrayerTimesListProps = { times: day.times, next: 'asr', timeZone: place.timeZone, rowStyle: { paddingVertical: 8 } };

export function Screen() {
  const { colors } = useTheme();
  return (
    <ThemeProvider theme={{ light: changes, dark: night }}>
      <View style={{ backgroundColor: colors.background }}>
        <HijriDateText date={hijriFor(new Date())} lang="ar" numberOfLines={1} />
        <NextPrayerCard next={{ key: 'asr', time: day.times.asr }} countdownStyle={{ fontSize: 44 }} />
        <PrayerTimesList {...list} />
        <TajweedText spans={tajweedSpans(112, 2, 'ٱللَّهُ ٱلصَّمَدُ')} ruleStyles={{ silent: { opacity: 0.5 } }} />
        <TajweedLegend lang="ar" />
        <QiblaArrow bearing={qiblaBearing(place)} heading={90} />
      </View>
    </ThemeProvider>
  );
}
`,
    );
    writeFileSync(
      join(app, 'bad-theme.tsx'),
      `import { createTheme } from '@istaqem/ui';\nexport const theme = createTheme({ colors: { acent: '#7C3AED' } });\n`,
    );
    // The types of the peer dependencies are this repository's (the stand-ins above have none). React Native names
    // its declarations in its "exports".
    const types = (path) => [join(ROOT, 'node_modules', path)];
    const reactNative = JSON.parse(readFileSync(join(ROOT, 'node_modules/react-native/package.json'), 'utf8'));
    const config = (file) => ({
      compilerOptions: {
        strict: true,
        noEmit: true,
        jsx: 'react-jsx',
        module: 'esnext',
        moduleResolution: 'bundler',
        target: 'es2022',
        skipLibCheck: true,
        types: [],
        paths: {
          react: types('@types/react'),
          'react/jsx-runtime': types('@types/react/jsx-runtime'),
          'react-native': types(join('react-native', reactNative.exports['.'].types)),
        },
      },
      files: [file],
    });
    const tsc = join(ROOT, 'node_modules/typescript/bin/tsc');
    writeFileSync(join(app, 'tsconfig.screen.json'), JSON.stringify(config('screen.tsx')));
    writeFileSync(join(app, 'tsconfig.bad-theme.json'), JSON.stringify(config('bad-theme.tsx')));
    run(process.execPath, [tsc, '-p', 'tsconfig.screen.json'], app);
    let refused = false;
    try {
      run(process.execPath, [tsc, '-p', 'tsconfig.bad-theme.json'], app);
    } catch (error) {
      refused = /acent/.test(String(error.stdout));
    }
    assert.ok(refused, 'a colour role that does not exist must not type-check');
  });

  step('prayer: the same times as the adhan library for Makkah (Umm al-Qura) and Cairo (Egyptian)', () => {
    const adhan = createRequire(join(ROOT, 'package.json'))('adhan');
    const { computeDayOn, PRAYERS } = req('@istaqem/prayer');
    for (const [lat, lon, zone, method, params] of [
      [21.4225, 39.8262, 'Asia/Riyadh', 'UmmAlQura', adhan.CalculationMethod.UmmAlQura()],
      [30.0444, 31.2357, 'Africa/Cairo', 'Egyptian', adhan.CalculationMethod.Egyptian()],
    ]) {
      for (const [y, m, d] of [
        [2026, 12, 9],
        [2027, 3, 20],
        [2027, 6, 21],
      ]) {
        const ours = computeDayOn(
          { latitude: lat, longitude: lon, timeZone: zone },
          { method, madhab: 'shafi', highLatitude: 'auto' },
          { year: y, month: m, day: d },
        );
        // adhan reads the day's year, month and day from a Date in the process's zone: noon UTC is the same day.
        const theirs = new adhan.PrayerTimes(new adhan.Coordinates(lat, lon), new Date(Date.UTC(y, m - 1, d, 12)), params);
        for (const k of PRAYERS) {
          // Umm al-Qura adds 30 minutes to Isha in Ramadan (Ramadan 1448 is Feb–Mar 2027, not these days).
          assert.equal(ours.times[k].toISOString(), theirs[k].toISOString(), `${method} ${y}-${m}-${d} ${k}`);
        }
      }
    }
  });

  step('hijri: known Umm al-Qura dates both ways, and the table limits', () => {
    const { hijriFor, gregorianFor, toHijri, toGregorian } = req('@istaqem/hijri');
    // 1 Muharram 1448 = 16 June 2026; 1 Ramadan 1447 = 18 February 2026 (Umm al-Qura calendar).
    assert.deepEqual(toHijri(2026, 6, 16), { hy: 1448, hm: 1, hd: 1 });
    assert.deepEqual(toHijri(2026, 2, 18), { hy: 1447, hm: 9, hd: 1 });
    assert.deepEqual(toGregorian(1447, 9, 1), { gy: 2026, gm: 2, gd: 18 });
    const g = gregorianFor({ year: 1448, month: 1, day: 1 });
    assert.deepEqual([g.getFullYear(), g.getMonth() + 1, g.getDate()], [2026, 6, 16]);
    assert.ok(Number.isNaN(hijriFor(new Date(2090, 0, 1)).year));
    assert.equal(toHijri(1900, 1, 1), undefined);
  });

  step('quran: Ayat al-Kursi, the last verse, the prostrations', () => {
    const q = req('@istaqem/quran');
    assert.deepEqual(
      { ...q.versePosition(2, 255) },
      {
        surah: 2,
        ayah: 255,
        index: 262,
        juz: 3,
        hizb: 5,
        quarter: 17,
        quarterInHizb: 1,
        page: 42,
        manzil: 1,
        ruku: 35,
        startsPage: false,
        startsJuz: false,
        startsHizb: false,
        startsQuarter: false,
        sajdah: false,
      },
    );
    assert.deepEqual(q.verseAt(6236), { surah: 114, ayah: 6 });
    assert.equal(q.sajdahVerses().length, 15);
    assert.deepEqual(q.juzStart(30), { surah: 78, ayah: 1 });
  });

  step('tajweed: the README example', () => {
    const { tajweedSpans } = req('@istaqem/tajweed');
    assert.deepEqual(tajweedSpans(112, 2, 'ٱللَّهُ ٱلصَّمَدُ'), [
      { text: 'ٱل', rule: 'silent' },
      { text: 'لَّهُ ', rule: null },
      { text: 'ٱل', rule: 'silent' },
      { text: 'صَّمَ', rule: null },
      { text: 'دُ', rule: 'qalqalah' },
    ]);
  });

  step('arabic: diacritics, folding with alef wasla, runs', () => {
    const a = req('@istaqem/arabic');
    assert.equal(a.stripTashkeel('بِسْمِ اللَّهِ'), 'بسم الله');
    assert.ok(a.foldForSearch('وَلَذِكۡرُ ٱللَّهِ أَكۡبَرُۗ').includes(a.foldForSearch('الله اكبر')));
    assert.deepEqual(
      a.uthmaniRuns('قال: ﴿وَلَذِكۡرُ ٱللَّهِ أَكۡبَرُۗ﴾').map((r) => r.mushaf),
      [false, true, false],
    );
  });

  step('store: listeners, saving through AsyncStorage, and loading it back', () => {
    const script = `
const { createStore } = require('@istaqem/store');
const storage = require('@react-native-async-storage/async-storage');
(async () => {
  const seen = [];
  const a = createStore({ count: 0 }, { persistKey: 'k' });
  a.subscribe(() => seen.push(a.get().count));
  await a.hydrated();
  a.set((s) => ({ count: s.count + 1 }));
  a.set((s) => ({ count: s.count + 1 }));
  await a.flush();
  const b = createStore({ count: 0 }, { persistKey: 'k' });
  await b.hydrated();
  console.log(JSON.stringify({ seen, saved: storage.__data.get('k'), loaded: b.get() }));
})();
`;
    writeFileSync(join(app, 'store.cjs'), script);
    const out = JSON.parse(run(process.execPath, ['store.cjs'], app));
    assert.deepEqual(out, { seen: [1, 2], saved: '{"count":2}', loaded: { count: 2 } });
  });

  step('ui: the components render to HTML (react-native-web), in the default theme and in one of ours', () => {
    const script = `
const { createElement: h } = require('react');
const { renderToStaticMarkup } = require(${JSON.stringify(join(ROOT, 'node_modules/react-dom/server'))});
const { Text } = require('react-native');
const { computeDayOn, qiblaBearing } = require('@istaqem/prayer');
const { hijriFor } = require('@istaqem/hijri');
const { tajweedSpans } = require('@istaqem/tajweed');
const ui = require('@istaqem/ui');
const place = { latitude: 36.7538, longitude: 3.0588, timeZone: 'Africa/Algiers' };
const day = computeDayOn(place, { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' }, { year: 2026, month: 12, day: 5 });
const clock = (time) => time.toLocaleTimeString('en-GB', { timeZone: place.timeZone, hour: '2-digit', minute: '2-digit' });
const text = (element) => renderToStaticMarkup(element).replace(/<[^>]+>/g, '|').replace(/\\|+/g, '|');
const Accent = () => h(Text, null, ui.useTheme().colors.accent + ' ' + ui.useTheme().colors.card);
console.log(JSON.stringify({
  list: text(h(ui.PrayerTimesList, { times: day.times, next: 'asr', formatTime: clock })),
  card: text(h(ui.NextPrayerCard, { next: { key: 'asr', time: day.times.asr }, now: new Date('2026-12-05T13:00:00+01:00'), formatTime: clock, lang: 'ar' })),
  hijri: text(h(ui.HijriDateText, { date: hijriFor(new Date(2026, 11, 8)) })),
  verse: text(h(ui.TajweedText, { spans: tajweedSpans(112, 2, 'ٱللَّهُ ٱلصَّمَدُ') })),
  legend: text(h(ui.TajweedLegend, null)).split('|').filter(Boolean).length,
  qibla: text(h(ui.QiblaArrow, { bearing: qiblaBearing(place) })),
  defaults: text(h(Accent)),
  themed: text(h(ui.ThemeProvider, { theme: { scheme: 'dark', colors: { accent: '#7C3AED' } } }, h(Accent))),
}));
`;
    writeFileSync(join(app, 'ui.cjs'), script);
    const out = JSON.parse(run(process.execPath, ['ui.cjs'], app));
    assert.deepEqual(out, {
      list: '|Fajr|06:13|Sunrise|07:45|Dhuhr|12:40|Asr|15:13|Maghrib|17:34|Isha|18:58|',
      card: '|الصلاة القادمة|العصر|15:13|2:13:00|',
      hijri: '|28 Jumada al-Akhirah 1448 AH|',
      verse: '|ٱل|لَّهُ |ٱل|صَّمَ|دُ|',
      legend: 7,
      qibla: '|105°|',
      defaults: '|#0B7A5E #FFFFFF|',
      themed: '|#7C3AED #1C1C1E|',
    });
  });
} finally {
  if (process.env.KEEP) console.log(`\nProject kept in ${work}`);
  else rmSync(work, { recursive: true, force: true });
}

console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
