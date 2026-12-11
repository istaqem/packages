/**
 * README.md and the guides (guides/*.md), held to the code: every TypeScript block compiles (strict) against the
 * package as it is, every block that exports a component renders, the token table of the theming guide lists
 * every key of the theme with the values the default themes have. Change the two together. (That the app code quoted
 * in "In the Istaqem app" is really in the app is checked where the app is: __tests__/packages-in-the-app-test.ts.)
 *
 * The examples feed the components from the sibling packages, as a developer would. This package depends on none
 * of them, in its tests either: here they are stood in for by declarations of the few functions the examples call
 * (SIBLINGS) and by stubs that return the fixtures.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentType } from 'react';
import ts from 'typescript';
import * as ui from '../src';
import { darkTheme, lightTheme } from '../src';
import { ALGIERS_BEARING, JUMADA_28, SPANS, TIMES } from './support/fixtures';
import { render } from './support/render';

const ROOT = join(__dirname, '..');
/** The app's own code, quoted: not compiled against the package. */
const IN_THE_APP = 'guides/in-the-app.md';
const DOCS = ['README.md', ...readdirSync(join(ROOT, 'guides')).map((file) => `guides/${file}`)].filter((file) => file !== IN_THE_APP);
const read = (file: string) => readFileSync(join(ROOT, file), 'utf8');

interface Block {
  /** Where it is, for messages: "guides/theming.md block 3". */
  from: string;
  lang: string;
  code: string;
}
const blocks: Block[] = DOCS.flatMap((file) =>
  [...read(file).matchAll(/^```(tsx|ts)\n([\s\S]*?)^```/gm)].map((match, index) => ({
    from: `${file} block ${index + 1}`,
    lang: match[1],
    code: match[2],
  })),
);

// What the examples lean on outside this package's own dependencies: a font loader and bundled assets.
const AMBIENT = `
declare module 'expo-font' {
  export function useFonts(fonts: Record<string, unknown>): [boolean, Error | null];
}
declare function require(asset: string): number;
`;

// The functions of the sibling packages the examples call, as those packages declare them.
const SIBLINGS = `
declare module '@istaqem/prayer' {
  export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  export interface Place { latitude: number; longitude: number; country?: string | null; timeZone?: string }
  export interface CalcSettings { method: string; madhab: 'shafi' | 'hanafi'; highLatitude: 'auto' | 'none' }
  export interface DayTimes { ymd: { year: number; month: number; day: number }; times: Record<PrayerKey, Date> }
  export function defaultMethodFor(country: string | null | undefined): { method: string; madhab: 'shafi' | 'hanafi' };
  export function computeDay(place: Place, settings: CalcSettings, now?: Date): DayTimes;
  export function currentAndNext(place: Place, settings: CalcSettings, now?: Date): { today: DayTimes; current: PrayerKey; currentStart: Date; next: { key: PrayerKey; time: Date } };
  export function qiblaBearing(place: { latitude: number; longitude: number }): number;
}
declare module '@istaqem/hijri' {
  export interface HijriDate { year: number; month: number; day: number }
  export function hijriFor(date: Date, offset?: number): HijriDate;
  export function gregorianFor(hijri: HijriDate, offset?: number): Date;
  export function monthLength(year: number, month: number): number;
}
declare module '@istaqem/tajweed' {
  export type TajweedRule = 'silent' | 'maddLazim' | 'maddWajib' | 'maddJaiz' | 'ghunnah' | 'qalqalah' | 'tafkhim';
  export interface TajweedSpan { text: string; rule: TajweedRule | null }
  export function tajweedSpans(surah: number, ayah: number, verse: string): TajweedSpan[];
}
`;

/** What those functions answer while an example renders. */
const day = { ymd: { year: 2026, month: 12, day: 5 }, times: TIMES };
const live = { today: day, current: 'dhuhr' as const, currentStart: TIMES.dhuhr, next: { key: 'asr' as const, time: TIMES.asr } };
const STUBS: Record<string, object> = {
  '@istaqem/ui': ui,
  '@istaqem/prayer': {
    defaultMethodFor: () => ({ method: 'algeria', madhab: 'shafi' }),
    computeDay: () => day,
    currentAndNext: () => live,
    qiblaBearing: () => ALGIERS_BEARING,
  },
  '@istaqem/hijri': { hijriFor: () => JUMADA_28, gregorianFor: () => new Date(2026, 10, 11, 12), monthLength: () => 29 },
  '@istaqem/tajweed': { tajweedSpans: () => SPANS },
  'expo-font': { useFonts: () => [true, null] },
};

describe('the documentation', () => {
  test('there is a README with its Install and Licence sections, and the four guides under their titles', () => {
    expect(read('README.md')).toMatch(/^# @istaqem\/ui\n/);
    expect(read('README.md')).toMatch(/^## Install\n/m);
    expect(read('README.md')).toMatch(/^## Licence\n/m);
    expect(read('guides/theming.md')).toMatch(/^# Theming\n/);
    expect(read('guides/getting-started.md')).toMatch(/^# Getting started\n/);
    expect(read('guides/choosing-a-function.md')).toMatch(/^# Component guide\n/);
    expect(read(IN_THE_APP)).toMatch(/^# In the Istaqem app\n/);
    expect(blocks.length).toBeGreaterThan(12);
  });

  test('every code block compiles, strictly, against the package', () => {
    const files = new Map(blocks.map((block, index) => [join(__dirname, `__doc_${index}.${block.lang}`), block]));
    const ambient = join(__dirname, '__doc_ambient.d.ts');
    const options: ts.CompilerOptions = {
      strict: true,
      noEmit: true,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      skipLibCheck: true,
      types: [],
    };
    const host = ts.createCompilerHost(options);
    const virtual = (name: string) => (name === ambient ? AMBIENT + SIBLINGS : files.get(name)?.code);
    const { fileExists, readFile, getSourceFile } = host;
    host.fileExists = (name) => virtual(name) !== undefined || fileExists(name);
    host.readFile = (name) => virtual(name) ?? readFile(name);
    host.getSourceFile = (name, version, ...rest) => {
      const text = virtual(name);
      return text === undefined ? getSourceFile(name, version, ...rest) : ts.createSourceFile(name, text, version, true);
    };
    // The package is this folder's source, and no sibling package is read from the disk.
    host.resolveModuleNameLiterals = (names, containing) =>
      names.map(({ text }) => {
        if (text === '@istaqem/ui') return { resolvedModule: { resolvedFileName: join(ROOT, 'src/index.ts'), extension: ts.Extension.Ts } };
        if (text.startsWith('@istaqem/')) return { resolvedModule: undefined };
        return ts.resolveModuleName(text, containing, options, host);
      });
    const program = ts.createProgram([ambient, ...files.keys()], options, host);
    const problems = ts.getPreEmitDiagnostics(program).map((diagnostic) => {
      const block = diagnostic.file && files.get(diagnostic.file.fileName);
      const line = diagnostic.file ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start ?? 0).line + 1 : 0;
      return `${block ? block.from : diagnostic.file?.fileName}, line ${line}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`;
    });
    expect(problems).toEqual([]);
  }, 120_000);

  describe('every example that exports a component renders', () => {
    // Between them, the props the examples take.
    const props = {
      day,
      times: day.times,
      ...live,
      spans: SPANS,
      heading: 30,
      dark: true,
      colourBlind: true,
      title: 'Today',
      tokens: {
        mode: 'dark' as const,
        palette: {
          page: '#000000',
          surface: '#111111',
          outline: '#222222',
          ink: '#FFFFFF',
          inkMuted: '#AAAAAA',
          inkFaint: '#666666',
          primary: '#3366FF',
          onPrimary: '#FFFFFF',
          warning: '#FFAA00',
          error: '#FF0000',
        },
        radius: { medium: 8 },
        space: (step: number) => step * 4,
        font: { body: 'A', bodyStrong: 'B', heading: 'C' },
      },
    };
    const outside = (name: string) => {
      if (name in STUBS) return STUBS[name];
      if (name.endsWith('.ttf')) return 1;
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require(name);
    };

    const components = blocks.filter((block) => /^export default function /m.test(block.code));
    test('there are such examples in each document', () => {
      expect(new Set(components.map((block) => block.from.split(' ')[0]))).toEqual(new Set(DOCS));
    });

    test.each(components.map((block) => [block.from, block] as const))('%s', (_from, block) => {
      const { outputText } = ts.transpileModule(block.code, {
        compilerOptions: {
          jsx: ts.JsxEmit.ReactJSX,
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
          esModuleInterop: true,
        },
      });
      const module = { exports: {} as { default?: ComponentType<typeof props> } };
      new Function('require', 'module', 'exports', outputText)(outside, module, module.exports);
      const Example = module.exports.default!;
      const view = render(<Example {...props} />);
      view.unmount();
    });
  });
});

describe('the token table of the theming guide', () => {
  type Leaves = Record<string, string | number>;
  const leaves = (value: object, prefix = ''): Leaves =>
    Object.entries(value).reduce<Leaves>(
      (all, [key, inner]) =>
        typeof inner === 'object' ? { ...all, ...leaves(inner, `${prefix}${key}.`) } : { ...all, [`${prefix}${key}`]: inner },
      {},
    );
  const rows = [...read('guides/theming.md').matchAll(/^\| `([\w.]+)` +\| [^|]+ \| ([^|]+) \| ([^|]+) \|$/gm)].map((row) => ({
    token: row[1],
    light: row[2].trim(),
    dark: row[3].trim(),
  }));
  /** A value as the table writes it. */
  const written = (value: string | number | undefined) =>
    value === undefined ? 'system font' : `\`${typeof value === 'string' && !/^(#|rgba|transparent)/.test(value) ? `'${value}'` : value}\``;
  const FAMILIES = ['regular', 'medium', 'bold', 'arabic', 'quran'].map((slot) => `typography.fontFamily.${slot}`);

  test('has a row for every key of the theme, in the theme’s order, and for nothing else', () => {
    const keys = Object.keys(leaves(lightTheme));
    const at = keys.indexOf('typography.fontWeight.regular');
    expect(rows.map((row) => row.token)).toEqual([...keys.slice(0, at), ...FAMILIES, ...keys.slice(at)]);
    expect(Object.keys(leaves(darkTheme))).toEqual(keys);
  });

  test('gives the values of lightTheme and darkTheme', () => {
    const [light, dark] = [leaves(lightTheme), leaves(darkTheme)];
    expect(rows.map((row) => [row.token, row.light, row.dark])).toEqual(
      rows.map((row) => [row.token, written(light[row.token]), written(dark[row.token])]),
    );
  });
});
