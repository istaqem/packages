// What each package in packages/ offers, read from the package itself with the TypeScript compiler: its manifest
// (name, version, description, licence, dependencies), its README, and every symbol exported from src/index.ts with
// its kind, a readable signature, its doc comment and its @param / @returns / @example tags.
//
//   node scripts/package-api.mjs               the whole description, as JSON
//   node scripts/package-api.mjs --check       lists every exported symbol without a doc comment, every function
//                                              without an @example, every package that depends on another, and every package
//                                              without a README, a description or a licence; exits 1 if there are any
//   node scripts/package-api.mjs --check --json   the same list as JSON (the exit code is the same)
//
// The documentation at https://istaqem.com/developers/ is generated from it, and `npm run docs:check` runs the
// check, so the documentation follows the code: nothing here names a package or a symbol.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** The compiler the repository already has. */
function loadTypeScript(root) {
  const from = [import.meta.url, pathToFileURL(join(root, 'package.json')).href];
  for (const base of from) {
    try {
      return createRequire(base)('typescript');
    } catch {
      // try the next place
    }
  }
  throw new Error('[package-api] the "typescript" package is not installed (npm install at the repository root)');
}

/** Kinds in the order a reference lists them. */
export const KINDS = ['function', 'class', 'const', 'interface', 'type', 'enum', 'namespace'];

/**
 * Every package of `packagesDir` (a folder with a package.json), in name order:
 *
 *   { name, dir, version, description, license, licenseFile (its name, or null), keywords, homepage, dependencies, peerDependencies,
 *     readme (the text, or null), entry ('src/index.ts', or null without one), exports: [symbol] }
 *
 * and each exported symbol:
 *
 *   { name, kind, signature (without comments), declaration (as written: the comments on members are kept), doc,
 *     documented, params: [{ name, type, optional, default, doc, fields }], returns: { type, doc } | null,
 *     examples: [text], tags: [{ name, text }], members: [{ name, type, optional, doc }],
 *     file ('src/…' inside the package), line }
 */
export function extractPackages({ root = ROOT, packagesDir = join(root, 'packages') } = {}) {
  const ts = loadTypeScript(root);
  const folders = existsSync(packagesDir)
    ? readdirSync(packagesDir, { withFileTypes: true })
        .filter((d) => d.isDirectory() && existsSync(join(packagesDir, d.name, 'package.json')))
        .map((d) => d.name)
        .sort()
    : [];
  const packages = folders.map((dir) => {
    const at = join(packagesDir, dir);
    const manifest = JSON.parse(readFileSync(join(at, 'package.json'), 'utf8'));
    const readmeFile = ['README.md', 'readme.md', 'Readme.md'].map((f) => join(at, f)).find((f) => existsSync(f));
    const readme = readmeFile ? readFileSync(readmeFile, 'utf8') : null;
    const entry = ['src/index.ts', 'src/index.tsx'].find((f) => existsSync(join(at, f))) ?? null;
    return {
      name: manifest.name ?? dir,
      dir,
      version: manifest.version ?? null,
      description: typeof manifest.description === 'string' && manifest.description.trim() ? manifest.description.trim() : null,
      license: typeof manifest.license === 'string' && manifest.license.trim() ? manifest.license.trim() : null,
      licenseFile: ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENCE', 'LICENCE.md'].find((f) => existsSync(join(at, f))) ?? null,
      keywords: Array.isArray(manifest.keywords) ? manifest.keywords : [],
      homepage: manifest.homepage ?? null,
      dependencies: manifest.dependencies ?? {},
      peerDependencies: manifest.peerDependencies ?? {},
      readme: readme && readme.trim() ? readme : null,
      entry,
      exports: [],
    };
  });

  const withEntry = packages.filter((p) => p.entry);
  if (!withEntry.length) return packages;
  const entryOf = (p) => join(packagesDir, p.dir, p.entry);
  // One program for all packages: the standard library is read once. A package that imports another one finds it
  // by name here, whether or not node_modules links it.
  const program = ts.createProgram({
    rootNames: withEntry.map(entryOf),
    options: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      jsx: ts.JsxEmit.Preserve,
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      allowImportingTsExtensions: true,
      types: [],
      paths: Object.fromEntries(withEntry.map((p) => [p.name, [entryOf(p)]])),
    },
  });
  const checker = program.getTypeChecker();
  const read = reader(ts, checker);
  for (const p of withEntry) {
    const source = program.getSourceFile(entryOf(p));
    const module = source && checker.getSymbolAtLocation(source);
    if (!module) continue;
    const at = join(packagesDir, p.dir);
    const symbols = checker.getExportsOfModule(module).flatMap((symbol) => read(symbol, at));
    // As the source reads: file by file (in the order the compiler met them), then from top to bottom.
    const files = [...new Set(symbols.map((s) => s.file))];
    p.exports = symbols.sort(
      (a, b) => files.indexOf(a.file) - files.indexOf(b.file) || a.line - b.line || KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind),
    );
  }
  return packages;
}

/** Reads one exported symbol into its entries (one per kind: a name can be a value and a type at once). */
function reader(ts, checker) {
  const text = (node) => node.getText(node.getSourceFile());
  const oneLine = (s) => s.replace(/\s+/g, ' ').trim();
  const parts = (list) => ts.displayPartsToString(list ?? []).trim();
  const typeText = (type, node, long = false) => {
    const full = checker.typeToString(type, node, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope);
    return long || full.length <= 240 ? full : checker.typeToString(type, node);
  };
  /** Text of (or inside) a declaration as written, without the indentation of the line the declaration starts on. */
  const dedent = (node, source = text(node)) => {
    const file = node.getSourceFile();
    const start = node.getStart();
    const lineStart = start - file.getLineAndCharacterOfPosition(start).character;
    const indent = file.text.slice(lineStart, start).match(/^[ \t]*/)[0].length;
    const lead = new RegExp(`^[ \\t]{0,${indent}}`);
    return source
      .split('\n')
      .map((line, i) => (i ? line.replace(lead, '') : line))
      .join('\n')
      .trim();
  };
  /** The same text without its comments (and without the lines they filled). */
  const stripComments = (source) => {
    const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, source);
    let out = '';
    for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
      if (token !== ts.SyntaxKind.SingleLineCommentTrivia && token !== ts.SyntaxKind.MultiLineCommentTrivia) out += scanner.getTokenText();
    }
    return out
      .split('\n')
      .map((line) => line.trimEnd())
      .filter((line) => line.trim())
      .join('\n');
  };
  const withoutModifiers = (node) => {
    const mods = (node.modifiers ?? []).filter((m) =>
      [ts.SyntaxKind.ExportKeyword, ts.SyntaxKind.DeclareKeyword, ts.SyntaxKind.DefaultKeyword].includes(m.kind),
    );
    const from = mods.length ? mods[mods.length - 1].getEnd() : node.getStart();
    return dedent(node, node.getSourceFile().text.slice(from, node.getEnd()).replace(/^\s+/, ''));
  };
  const isFunctionLike = (node) => node && (ts.isArrowFunction(node) || ts.isFunctionExpression(node));
  const docOf = (symbol) => parts(symbol?.getDocumentationComment(checker));
  const symbolOf = (node) => (node.name ? checker.getSymbolAtLocation(node.name) : undefined);

  /** Properties and methods of an interface, a class or an object type, with their own doc comments. */
  const membersOf = (nodes) =>
    (nodes ?? [])
      .filter(
        (m) =>
          m.name &&
          !ts.isPrivateIdentifier(m.name) &&
          !(m.modifiers ?? []).some((x) => x.kind === ts.SyntaxKind.PrivateKeyword || x.kind === ts.SyntaxKind.ProtectedKeyword),
      )
      .map((m) => {
        const symbol = symbolOf(m);
        const method = ts.isMethodSignature(m) || ts.isMethodDeclaration(m);
        let type = '';
        if (method) {
          const signature = checker.getSignatureFromDeclaration(m);
          type = `(${m.parameters.map((x) => oneLine(text(x))).join(', ')}) => ${m.type ? oneLine(text(m.type)) : signature ? typeText(checker.getReturnTypeOfSignature(signature), m) : 'void'}`;
        } else if (m.type) type = oneLine(text(m.type));
        else if (symbol) type = typeText(checker.getTypeOfSymbolAtLocation(symbol, m), m);
        return { name: oneLine(text(m.name)), type, optional: !!m.questionToken, doc: docOf(symbol) };
      });

  /** The head of a function as written (name, type parameters, parameters, return type), the return type inferred if not written. */
  const functionSignature = (name, fn) => {
    const file = fn.getSourceFile().text;
    const signature = checker.getSignatureFromDeclaration(fn);
    const returns = fn.type ? oneLine(text(fn.type)) : signature ? typeText(checker.getReturnTypeOfSignature(signature), fn) : 'void';
    const async = (fn.modifiers ?? []).some((m) => m.kind === ts.SyntaxKind.AsyncKeyword) ? 'async ' : '';
    const generics = fn.typeParameters?.length ? `<${fn.typeParameters.map((x) => oneLine(text(x))).join(', ')}>` : '';
    const open = fn.parameters.pos;
    // From the first parameter to the closing parenthesis, as written (a destructured parameter keeps its lines).
    const close = fn.parameters.length ? file.indexOf(')', fn.parameters.end) : file.indexOf(')', open);
    const inside = dedent(fn, `(${file.slice(open, close)})`);
    return { declaration: `${async}function ${name}${generics}${inside}: ${fn.type ? dedent(fn, text(fn.type)) : returns}`, returns };
  };

  const paramsOf = (fn, tags) =>
    fn.parameters.map((p, i) => {
      const named = ts.isIdentifier(p.name);
      const name = named ? p.name.text : fn.parameters.length === 1 ? 'options' : `arg${i + 1}`;
      const symbol = named ? checker.getSymbolAtLocation(p.name) : undefined;
      const tag = tags.find((t) => t.name === 'param' && (t.param === name || (!named && t.param === oneLine(text(p.name)))));
      return {
        name: `${p.dotDotDotToken ? '...' : ''}${name}`,
        type: p.type ? oneLine(text(p.type)) : typeText(checker.getTypeAtLocation(p), p),
        optional: !!p.questionToken || !!p.initializer,
        default: p.initializer ? oneLine(text(p.initializer)) : null,
        doc: tag?.text || docOf(symbol),
        // An options object typed in place: its fields, each with the comment written above it.
        fields: p.type && ts.isTypeLiteralNode(p.type) ? membersOf(p.type.members) : [],
      };
    });

  const tagsOf = (symbol) =>
    (symbol.getJsDocTags(checker) ?? []).map((tag) => {
      const param = tag.name === 'param' ? ((tag.text ?? []).find((x) => x.kind === 'parameterName')?.text ?? null) : null;
      const rest = param ? (tag.text ?? []).filter((x, i, all) => i > all.findIndex((y) => y.kind === 'parameterName')) : tag.text;
      return { name: tag.name, param, text: parts(rest).replace(/^- /, '') };
    });

  const describe = (name, kind, node, symbol, at) => {
    const tags = tagsOf(symbol);
    const doc = docOf(symbol);
    const file = node.getSourceFile();
    const entry = {
      name,
      kind,
      signature: '',
      declaration: '',
      doc,
      documented: doc.length > 0 || tags.some((t) => t.text && t.name !== 'internal'),
      params: [],
      returns: null,
      examples: tags
        .filter((t) => t.name === 'example')
        .map((t) => t.text)
        .filter(Boolean),
      tags: tags
        .filter((t) => !['param', 'returns', 'return', 'example'].includes(t.name))
        .map(({ name: tag, text: body }) => ({ name: tag, text: body })),
      members: [],
      file: relative(at, file.fileName).split('\\').join('/'),
      line: file.getLineAndCharacterOfPosition(node.getStart()).line + 1,
    };
    const returnsDoc = tags.find((t) => t.name === 'returns' || t.name === 'return')?.text ?? '';
    const asFunction = (fn, declarations = [fn]) => {
      const heads = declarations.map((d) => functionSignature(name, d));
      entry.kind = 'function';
      entry.declaration = heads.map((h) => h.declaration).join('\n');
      entry.signature = stripComments(entry.declaration);
      entry.params = paramsOf(fn, tags);
      entry.returns = { type: heads[heads.length - 1].returns, doc: returnsDoc };
    };

    if (kind === 'function') {
      // Overloads: the signatures callers see (without a body); otherwise the function itself.
      const all = symbol.declarations.filter(ts.isFunctionDeclaration);
      const overloads = all.filter((d) => !d.body);
      asFunction(overloads[0] ?? node, overloads.length ? overloads : [node]);
    } else if (kind === 'const') {
      const init = node.initializer;
      if (isFunctionLike(init)) asFunction(init);
      else {
        const keyword = ts.getCombinedNodeFlags(node) & ts.NodeFlags.Const ? 'const' : 'let';
        const declared = node.type ? `: ${dedent(node, text(node.type))}` : '';
        const value = init ? dedent(node, text(init)) : '';
        // A short value is its own best description; a long table is summed up by its type.
        if (value && value.length <= 320 && value.split('\n').length <= 12) entry.signature = `${keyword} ${name}${declared} = ${value}`;
        else
          entry.signature = `${keyword} ${name}: ${node.type ? dedent(node, text(node.type)) : typeText(checker.getTypeOfSymbolAtLocation(symbol, node), node)}`;
        entry.declaration = entry.signature;
      }
    } else if (kind === 'class') {
      const heritage = (node.heritageClauses ?? []).map((h) => oneLine(text(h))).join(' ');
      const generics = node.typeParameters?.length ? `<${node.typeParameters.map((x) => oneLine(text(x))).join(', ')}>` : '';
      const visible = node.members.filter(
        (m) =>
          !(m.name && ts.isPrivateIdentifier(m.name)) &&
          !(m.modifiers ?? []).some((x) => x.kind === ts.SyntaxKind.PrivateKeyword || x.kind === ts.SyntaxKind.ProtectedKeyword),
      );
      const lines = visible.map((m) => {
        const source = m.getSourceFile().text;
        const end = m.body ? m.body.getStart() : m.initializer ? m.initializer.getFullStart() - 1 : m.getEnd();
        return `  ${oneLine(source.slice(m.getStart(), end)).replace(/\s*[=;]$/, '')};`;
      });
      entry.signature = entry.declaration = `class ${name}${generics}${heritage ? ` ${heritage}` : ''} {\n${lines.join('\n')}\n}`;
      entry.members = membersOf(visible.filter((m) => !ts.isConstructorDeclaration(m)));
    } else {
      // Interfaces, type aliases, enums and namespaces: the declaration as written, comments on its members included.
      entry.declaration = withoutModifiers(node);
      entry.signature = stripComments(entry.declaration);
      if (ts.isInterfaceDeclaration(node)) entry.members = membersOf(node.members);
      else if (ts.isTypeAliasDeclaration(node) && ts.isTypeLiteralNode(node.type)) entry.members = membersOf(node.type.members);
      else if (ts.isEnumDeclaration(node))
        entry.members = node.members.map((m) => ({
          name: oneLine(text(m.name)),
          type: m.initializer ? oneLine(text(m.initializer)) : '',
          optional: false,
          doc: docOf(symbolOf(m)),
        }));
    }
    return entry;
  };

  const kindOf = (node) =>
    ts.isFunctionDeclaration(node)
      ? 'function'
      : ts.isClassDeclaration(node)
        ? 'class'
        : ts.isVariableDeclaration(node)
          ? 'const'
          : ts.isInterfaceDeclaration(node)
            ? 'interface'
            : ts.isTypeAliasDeclaration(node)
              ? 'type'
              : ts.isEnumDeclaration(node)
                ? 'enum'
                : ts.isModuleDeclaration(node)
                  ? 'namespace'
                  : null;

  return (exported, at) => {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const seen = new Set();
    const entries = [];
    for (const node of symbol.declarations ?? []) {
      const kind = kindOf(node);
      // One entry per kind: the overloads of a function and the parts of a merged interface are one thing.
      if (!kind || seen.has(kind)) continue;
      seen.add(kind);
      entries.push(describe(exported.name, kind, node, symbol, at));
    }
    return entries;
  };
}

/**
 * What the packages still lack before their documentation is complete:
 *   undocumented  exported symbols without a doc comment: [{ package, name, kind, file, line }]
 *   incomplete    packages without a README, a description or a licence: [{ package, missing: ['readme', …] }]
 *   unexampled    exported functions (components included) without an @example: the same shape as undocumented
 *   dependent     packages that depend on another package of this folder: [{ package, on: ['@istaqem/…'] }]
 */
export function checkPackages(packages = extractPackages()) {
  const undocumented = packages.flatMap((p) =>
    p.exports
      .filter((s) => !s.documented)
      .map((s) => ({ package: p.name, name: s.name, kind: s.kind, file: `packages/${p.dir}/${s.file}`, line: s.line })),
  );
  const incomplete = packages
    .map((p) => ({
      package: p.name,
      missing: [!p.readme && 'readme', !p.description && 'description', !p.license && 'licence'].filter(Boolean),
    }))
    .filter((p) => p.missing.length);
  const unexampled = packages.flatMap((p) =>
    p.exports
      .filter((s) => s.kind === 'function' && s.documented && !s.examples.length)
      .map((s) => ({ package: p.name, name: s.name, kind: s.kind, file: `packages/${p.dir}/${s.file}`, line: s.line })),
  );
  const names = new Set(packages.map((p) => p.name));
  const dependent = packages
    .map((p) => ({
      package: p.name,
      on: Object.keys({ ...p.dependencies, ...p.peerDependencies }).filter((d) => names.has(d)),
    }))
    .filter((p) => p.on.length);
  return {
    ok: !undocumented.length && !incomplete.length && !unexampled.length && !dependent.length,
    undocumented,
    incomplete,
    unexampled,
    dependent,
  };
}

/** The check as lines of text, one per problem (empty when there is none). */
export function checkReport({ undocumented, incomplete, unexampled = [], dependent = [] }) {
  return [
    ...incomplete.map((p) => `${p.package}: no ${p.missing.join(', no ')}`),
    ...dependent.map((p) => `${p.package}: depends on ${p.on.join(', ')} (packages are independent)`),
    ...unexampled.map((s) => `${s.package}: ${s.kind} ${s.name} has no @example (${s.file}:${s.line})`),
    ...undocumented.map((s) => `${s.package}: ${s.kind} ${s.name} has no doc comment (${s.file}:${s.line})`),
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const packages = extractPackages();
  if (args.includes('--check')) {
    const result = checkPackages(packages);
    if (args.includes('--json')) console.log(JSON.stringify(result, null, 2));
    else if (result.ok)
      console.log(
        `${packages.length} packages, ${packages.reduce((n, p) => n + p.exports.length, 0)} exported symbols: all documented, every function with an example, no package depending on another.`,
      );
    else {
      const lines = checkReport(result);
      console.error(
        `${lines.join('\n')}\n\n${result.undocumented.length} exported symbol(s) without a doc comment, ${result.unexampled.length} function(s) without an example, ${result.incomplete.length} package(s) incomplete, ${result.dependent.length} package(s) depending on another.`,
      );
    }
    process.exitCode = result.ok ? 0 : 1;
  } else console.log(JSON.stringify(packages, null, 2));
}
