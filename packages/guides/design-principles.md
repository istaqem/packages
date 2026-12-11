# Design principles

Every `@istaqem` package is written the same way, so what you learn in one holds in the others. The style is
**functional**: plain functions over plain data. There is no object-oriented layer to learn: no classes, no
inheritance and no instances to keep alive.

The rules below are enforced by the linter on every package (`eslint.config.js`), not left to habit.

## The rules

| Rule                                 | What it means for you                                                                                               |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Functions, not classes               | You call a function with data and get data back. Nothing to construct, nothing to extend.                           |
| Plain data in, plain data out        | Arguments and results are plain objects, arrays, strings, numbers and `Date`s, described by an `interface`.         |
| Pure by default                      | The same arguments give the same result. Nothing reads the clock, the device or the network behind your back.       |
| No singletons, no module state       | A package keeps nothing between calls. Two parts of your app can never disturb each other through it.               |
| State comes from a `create*` factory | What must remember something (`createStore`) is made by a function, and you own what it returns.                    |
| Composition over inheritance         | Big things are small things put together: you pass one package's result to another, and components take components. |
| Every package stands alone           | No package imports another. Install one, and pass values between them yourself when you use several.                |
| Named exports only                   | `import { toHijri } from '@istaqem/hijri'`. No default exports, so names are the same in every codebase.            |
| Unions of strings, not enums         | A madhab is `'shafi'` or `'hanafi'`: checked by TypeScript and readable in JSON.                                    |
| Inputs are never changed             | A function returns a new value and leaves what you passed as it was.                                                |

## Pure functions

"Now" is always an argument. Prayer times for a day are the same whenever and wherever you ask:

```ts
import { computeDayOn, defaultMethodFor } from '@istaqem/prayer';

const algiers = { latitude: 36.7538, longitude: 3.0588, country: 'DZ', timeZone: 'Africa/Algiers' };
const settings = { ...defaultMethodFor(algiers.country), highLatitude: 'auto' as const };

computeDayOn(algiers, settings, { year: 2026, month: 12, day: 5 }).times.fajr; // 06:13 in Algiers, always
```

That is what makes the packages easy to test (no clock to fake, nothing to mock) and safe on a server, where one
process answers many people at once.

The functions that do read the moment say so in their name or take the moment as a parameter:
`computeDay(place, settings, now)`, `currentAndNext(place, settings, now)`, `deviceTimeZone()`.

## State: factories, not singletons

Only `@istaqem/store` holds state, and it does so inside the value a factory returns:

```ts
import { createStore, useStore } from '@istaqem/store';

export const counter = createStore({ count: 0 }, { persistKey: 'counter' });

counter.set((state) => ({ count: state.count + 1 }));
counter.get().count; // 1
```

The package has no store of its own. If your app wants one shared store, export the one you created from a module
of yours, as above: the singleton is your decision, visible in your code. In a test, create a fresh one.

## Composition

- **Packages:** every package stands alone. None imports another `@istaqem` package, so you install only the one
  you need. They fit together through plain values: `@istaqem/ui` draws what `@istaqem/prayer`, `@istaqem/hijri`
  and `@istaqem/tajweed` compute, and you pass the result of one to the other
  (`<HijriDateText date={hijriFor(new Date())} />`). A lint rule and the docs check refuse a cross-package import.
- **Data:** settings are objects you spread and override: `{ ...defaultMethodFor('DZ'), madhab: 'hanafi' }`.
- **Components** (`@istaqem/ui`): function components and hooks. A theme reaches them through one provider, and
  every component takes `style` and per-part styles, so you change the look by passing values, never by
  subclassing.

## Names

| Shape                 | Meaning                                 | Examples                                      |
| --------------------- | --------------------------------------- | --------------------------------------------- |
| `noun()` / `nounOf()` | Works a value out                       | `qiblaBearing`, `juzOf`, `verseCount`         |
| `toX()` / `xFor()`    | Converts                                | `toHijri`, `toGregorian`, `hijriFor`          |
| `isX()` / `validX()`  | Answers yes or no, never throws         | `isSajdah`, `isValidZone`, `validCoordinates` |
| `createX()`           | Makes something you own                 | `createStore`, `createTheme`                  |
| `useX()`              | A React hook                            | `useStore`, `useTheme`                        |
| `PascalCase`          | A type, or a React component            | `HijriDate`, `PrayerTimesList`                |
| `UPPER_CASE`          | A constant: a read-only list or a limit | `PRAYERS`, `METHODS`, `SURAH_COUNT`           |

## Errors

- A value outside what a function accepts (surah 115, an unknown calculation method) throws a `RangeError` with a
  message that names the value. Check first with the matching `isValid…` function when the value comes from a user.
- "Nothing there" is not an error: it comes back as `undefined`, `null` or an empty list, as the function's
  documentation says.
- Nothing rejects in the background: the store's saving and loading never throw into your app.

## Types and dependencies

- Written in strict TypeScript; the published packages carry their type declarations. No `any`.
- The headless packages have no third-party dependencies. `@istaqem/store` and `@istaqem/ui` name React (and React
  Native) as peer dependencies, so they use your copy.
- Every exported name has a documentation comment (a check fails otherwise), and every line of every package is
  covered by its tests.
