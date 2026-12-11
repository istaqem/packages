// Builds packages from packages/ into dist/packages/<name>, the folders that get published to npm:
//   node scripts/build-package.mjs            every package
//   node scripts/build-package.mjs prayer     one package (and the packages it uses, first)
//   npm publish dist/packages/prayer
// Inside this repo the app, the website and the extension read the TypeScript source directly (each package's
// "main" is src/index.ts). The published copy is compiled JavaScript with type declarations, so its package.json
// is written here with "main" and "types" pointing at the build.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCOPE = '@istaqem/';
const all = readdirSync(join(root, 'packages')).filter((name) => existsSync(join(root, 'packages', name, 'package.json')));
const manifestOf = (name) => JSON.parse(readFileSync(join(root, 'packages', name, 'package.json'), 'utf8'));

const wanted = process.argv.slice(2);
const unknown = wanted.filter((name) => !all.includes(name));
if (unknown.length) {
  console.error(`No such package in packages/: ${unknown.join(', ')}`);
  process.exit(1);
}

const tsc = join(root, 'node_modules', '.bin', 'tsc');
const built = new Set();

/** A package that uses another one of ours is compiled against that one's build, so it goes first. */
function build(name) {
  if (built.has(name)) return;
  built.add(name);
  const source = join(root, 'packages', name);
  const { scripts, devDependencies, ...manifest } = manifestOf(name);
  for (const dependency of Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies })) {
    if (dependency.startsWith(SCOPE) && all.includes(dependency.slice(SCOPE.length))) build(dependency.slice(SCOPE.length));
  }
  const out = join(root, 'dist', 'packages', name);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  try {
    execFileSync(tsc, ['-p', join(source, 'tsconfig.build.json'), '--outDir', out], { stdio: 'inherit' });
  } catch {
    // tsc has already printed what is wrong.
    console.error(`${manifest.name} did not build`);
    process.exit(1);
  }
  writeFileSync(join(out, 'package.json'), JSON.stringify({ ...manifest, main: 'index.js', types: 'index.d.ts' }, null, 2) + '\n');
  for (const file of ['README.md', 'LICENSE']) {
    if (existsSync(join(source, file))) cpSync(join(source, file), join(out, file));
  }
  console.log(`${manifest.name}@${manifest.version} built in dist/packages/${name}`);
}

for (const name of wanted.length ? wanted : all) build(name);
