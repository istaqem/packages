# Contributing

Thank you for helping. Bug reports, questions and pull requests are all welcome:
[open an issue](https://github.com/istaqem/packages/issues) first for anything larger than a fix, so we can agree
on the shape before you write it.

## How a change gets in

The packages are written in the Istaqem app's repository and mirrored here (see the [README](README.md#where-the-code-is-written)).
A pull request against `packages/` is reviewed here, then carried over by hand to the app's repository and comes
back with the next sync, with credit to you. Changes to the files at the root of this repository are merged here
directly.

## The quality bar

Every check below runs on each pull request, and all of them must pass.

- **Strict TypeScript.** No `any`, no `@ts-ignore`.
- **The design rules**, enforced by the linter ([design principles](packages/guides/design-principles.md)): plain
  functions and plain data, no classes or `this`, named exports only, no state in a module (use a `create*`
  factory), unions of string literals instead of enums, arguments are never changed.
- **100% coverage.** Every statement, branch, function and line of every package is covered by its tests, in
  `packages/<name>/__tests__/`. A bug fix comes with the test that would have caught it.
- **A doc comment on every export**, in plain words, with `@param`, `@returns` and an `@example` where they help:
  the reference at <https://istaqem.com/developers/> is generated from them.
- **Prettier** formatting (`.prettierrc.json`).
- **No new dependencies** in the headless packages (`prayer`, `hijri`, `quran`, `tajweed`, `arabic`).
- **No package imports another `@istaqem` package**, in its source or its tests (the linter refuses it).
- **Every exported function has an `@example`** whose result comments are real output (`npm run docs:check`).

## Running the checks

```sh
npm install
npm run typecheck
npm run lint
npm run format:check   # npm run format fixes it
npm test               # Jest, with the 100% coverage floor
npm run docs:check
npm run build
npm run e2e
```

The tests run with the time zone set to Africa/Algiers (`jest/global-setup.js`), so they give the same results on
every machine.
