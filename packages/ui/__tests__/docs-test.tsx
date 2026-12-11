/**
 * README.md and the guides (guides/*.md), held to the code: every TypeScript block compiles (strict) against the
 * package as it is, every block that exports a component renders, and the token table of the theming guide lists
 * every key of the theme with the values the default themes have. Change the two together.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { computeDayOn } from '@istaqem/prayer';
import type { ComponentType } from 'react';
import ts from 'typescript';
import { darkTheme, lightTheme } from '../src';
import { render } from './support/render';

const ROOT = join(__dirname, '..');
const DOCS = ['README.md', ...readdirSync(join(ROOT, 'guides')).map((file) => `guides/${file}`)];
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

describe('the documentation', () => {
  test('there is a README with its Install and Licence sections, and the two guides under their titles', () => {
    expect(read('README.md')).toMatch(/^# @istaqem\/ui\n/);
    expect(read('README.md')).toMatch(/^## Install\n/m);
    expect(read('README.md')).toMatch(/^## Licence\n/m);
    expect(read('guides/theming.md')).toMatch(/^# Theming\n/);
    expect(read('guides/getting-started.md')).toMatch(/^# Getting started\n/);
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
    const virtual = (name: string) => (name === ambient ? AMBIENT : files.get(name)?.code);
    const { fileExists, readFile, getSourceFile } = host;
    host.fileExists = (name) => virtual(name) !== undefined || fileExists(name);
    host.readFile = (name) => virtual(name) ?? readFile(name);
    host.getSourceFile = (name, version, ...rest) => {
      const text = virtual(name);
      return text === undefined ? getSourceFile(name, version, ...rest) : ts.createSourceFile(name, text, version, true);
    };
    const program = ts.createProgram([ambient, ...files.keys()], options, host);
    const problems = ts.getPreEmitDiagnostics(program).map((diagnostic) => {
      const block = diagnostic.file && files.get(diagnostic.file.fileName);
      const line = diagnostic.file ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start ?? 0).line + 1 : 0;
      return `${block ? block.from : diagnostic.file?.fileName}, line ${line}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`;
    });
    expect(problems).toEqual([]);
  }, 120_000);

  describe('every example that exports a component renders', () => {
    const algiers = { latitude: 36.7538, longitude: 3.0588, timeZone: 'Africa/Algiers' };
    const day = computeDayOn(algiers, { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' }, { year: 2026, month: 12, day: 5 });
    // Between them, the props the examples take.
    const props = {
      day,
      times: day.times,
      next: { key: 'asr' as const, time: day.times.asr },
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
      if (name === 'expo-font') return { useFonts: () => [true, null] };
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
