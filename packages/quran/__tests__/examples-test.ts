/**
 * The examples in the documentation are run: every `// →` comment in an `@example` block of src/ and in the
 * guides and the README must be what the code before it really gives. A line without the arrow is run as it is
 * (it sets something up for the lines after it).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import * as quran from '../src';

const root = join(__dirname, '..');
const names = Object.keys(quran);
const values = Object.values(quran);

interface Example {
  where: string;
  code: string;
}

/** The fenced ts blocks of a text, with comment stars removed when it is a source file. */
function blocks(file: string): Example[] {
  const text = readFileSync(join(root, file), 'utf8');
  const lines = text.split('\n').map((line) => (file.endsWith('.ts') ? line.replace(/^\s*\* ?/, '') : line));
  const found: Example[] = [];
  let open = -1;
  lines.forEach((line, i) => {
    if (open < 0 && /^\s*```tsx?\s*$/.test(line)) open = i;
    else if (open >= 0 && /^\s*```\s*$/.test(line)) {
      found.push({ where: `${file}:${open + 2}`, code: lines.slice(open + 1, i).join('\n') });
      open = -1;
    }
  });
  return found;
}

/** Runs a block; each `expression; // → value` line is compared, and the pairs are given back. */
function run(code: string): [unknown, unknown][] {
  const results: [unknown, unknown][] = [];
  const body = code
    .split('\n')
    .filter((line) => !/^\s*import\b/.test(line))
    .map((line) => {
      const arrow = /^(.*?);?\s*\/\/ → (.*)$/.exec(line);
      if (!arrow) return line;
      return /^throws\b/.test(arrow[2])
        ? `__throws(() => (${arrow[1]}), ${JSON.stringify(arrow[2])});`
        : `__same((${arrow[1]}), (${arrow[2]}));`;
    })
    .join('\n');
  const same = (actual: unknown, expected: unknown) => results.push([actual, expected]);
  const throws = (call: () => unknown, expected: string) => {
    const message = (() => {
      try {
        call();
        return 'did not throw';
      } catch (error) {
        return `throws ${(error as Error).name}: ${(error as Error).message}`;
      }
    })();
    results.push([message, expected]);
  };
  // The example's code, with every export of the package in scope under its own name.
  new Function(...names, '__same', '__throws', body)(...values, same, throws);
  return results;
}

const files = [
  ...readdirSync(join(root, 'src')).map((file) => `src/${file}`),
  ...readdirSync(join(root, 'guides')).map((file) => `guides/${file}`),
  'README.md',
];
const examples = files.flatMap(blocks).filter((example) => example.code.includes('// →'));

describe('documentation examples', () => {
  it('finds the examples', () => {
    expect(examples.length).toBeGreaterThan(70);
  });

  it.each(examples.map((example) => [example.where, example.code]))('%s', (_where: string, code: string) => {
    const results = run(code);
    expect(results.length).toBeGreaterThan(0);
    for (const [actual, expected] of results) expect(actual).toEqual(expected);
  });
});
