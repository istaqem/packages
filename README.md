# Istaqem packages

The TypeScript packages behind the [Istaqem](https://istaqem.com) app, open for anyone to use: prayer times, the
Hijri calendar, the structure of the Quran, tajweed colouring, Arabic text helpers, a small state store and
themable React Native components. They run in a React Native app, a website, a browser extension or on a server.

Documentation, with a reference for every export and a playground: **<https://istaqem.com/developers/>**

## The packages

| Package                                | What it does                                                                                                 | Documentation                                      |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| [`@istaqem/prayer`](packages/prayer)   | Prayer times from its own solar calculation: 15 methods, high-latitude rules, time zones, Qibla, declination | [prayer](https://istaqem.com/developers/prayer/)   |
| [`@istaqem/hijri`](packages/hijri)     | The Umm al-Qura Hijri calendar: conversion both ways, month names, the dates of the Islamic year             | [hijri](https://istaqem.com/developers/hijri/)     |
| [`@istaqem/quran`](packages/quran)     | The structure of the Madani mushaf (Hafs): surahs, verse counts, juz, hizb, quarters, prostration verses     | [quran](https://istaqem.com/developers/quran/)     |
| [`@istaqem/tajweed`](packages/tajweed) | Tajweed colouring of the King Fahd Complex Hafs text, read from the marks the text already carries           | [tajweed](https://istaqem.com/developers/tajweed/) |
| [`@istaqem/arabic`](packages/arabic)   | Arabic text helpers: strip diacritics, fold text for search, tell Uthmanic script from ordinary Arabic       | [arabic](https://istaqem.com/developers/arabic/)   |
| [`@istaqem/store`](packages/store)     | A tiny external store for React and React Native, with optional saving to AsyncStorage                       | [store](https://istaqem.com/developers/store/)     |
| [`@istaqem/ui`](packages/ui)           | React Native components for prayer times, the Hijri date, tajweed text and the Qibla, with a theme           | [ui](https://istaqem.com/developers/ui/)           |

Every package stands alone: none depends on another, so you install only the one you need and pass values between
them yourself when you use several. The first five are plain TypeScript with no third-party dependencies. `@istaqem/store` and `@istaqem/ui` name
React (and React Native) as peer dependencies. Each package has its own README and licence file; start with the
[getting started guide](packages/guides/getting-started.md).

## Design principles

All seven are written one way ([design principles](packages/guides/design-principles.md)), and the linter holds them to it:

- Plain functions over plain data: no classes, no `this`, no inheritance.
- Pure by default: "now" is an argument, and nothing reads the clock, the device or the network behind your back.
- No state in a module: what must remember something comes from a `create*` factory, and you own what it returns.
- Named exports only, and unions of string literals instead of enums.
- Strict TypeScript without `any`, a doc comment on every export, and every line covered by a test.

## Develop

Node 22 or later.

```sh
git clone https://github.com/istaqem/packages.git
cd packages
npm install
```

| Command              | What it checks or does                                                                                               |
| -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`  | Strict TypeScript over every package and its tests                                                                   |
| `npm run lint`       | ESLint, with the design rules above                                                                                  |
| `npm run format`     | Formats with Prettier (`npm run format:check` only checks)                                                           |
| `npm test`           | Every package's tests with Jest; fails under 100% of statements, branches, functions and lines                       |
| `npm run docs:check` | Every export has a doc comment; every package has a README, a description and a licence                              |
| `npm run build`      | Compiles every package into `dist/packages/<name>` (JavaScript and type declarations), as npm gets it                |
| `npm run e2e`        | Packs each build, installs it into an empty project and uses it from there (CommonJS, ES modules, strict TypeScript) |

`npm test -- packages/hijri` runs one package's tests (the coverage floor then fails, since the others were not
run: add `--coverage=false`). `npm run build prayer` builds one package.

The same checks run on every push and pull request ([`.github/workflows/checks.yml`](.github/workflows/checks.yml)).

## Where the code is written

The packages are developed inside the Istaqem app's own repository, where the app uses them every day, and
mirrored here: each commit named "Sync from the Istaqem app" copies `packages/` and `scripts/build-package.mjs`
from there. The rest of this repository (this README, the root configuration, the other scripts, the workflow)
lives here.

Issues and pull requests are welcome. A pull request that touches `packages/` is reviewed here and then carried
over by hand to the app's repository; it reaches this one with the next sync, with credit to its author. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## Releases

The packages are not on npm yet. When they are:

- Each package has its own version in its `package.json` and follows semantic versioning; all are at `0.1.0`.
- A release is made from a commit of this repository that passes every check: `npm run build`, then the folder
  `dist/packages/<name>` is what is published as `@istaqem/<name>`.
- What changed is written in the GitHub release for the tag `<name>@<version>`.

## Licence

[MIT](LICENSE). Some packages carry further copyright notices for the work they are derived from (adhan-js,
hijri-converter, quran-meta): see the `LICENSE` file in each package's folder.
