# Getting started

The `@istaqem` packages are the code behind the [Istaqem](https://istaqem.com) app, split into small pieces you
can use on their own: in a React Native app, a website, a browser extension or on a server.

## Pick what you need

| You want                                         | Install            |
| ------------------------------------------------ | ------------------ |
| Prayer times, Qibla, time zones of places        | `@istaqem/prayer`  |
| Hijri dates and the dates of the Islamic year    | `@istaqem/hijri`   |
| Surahs, juz, hizb, quarters, prostration verses  | `@istaqem/quran`   |
| Tajweed colouring of the Hafs text               | `@istaqem/tajweed` |
| Arabic search and diacritics                     | `@istaqem/arabic`  |
| A small state store for React and React Native   | `@istaqem/store`   |
| Ready-made React Native components you can theme | `@istaqem/ui`      |

Each one installs alone. The first five are plain TypeScript with no third-party dependencies.

```sh
npm install @istaqem/prayer @istaqem/hijri
```

## Prayer times for a place

A place is its coordinates and its IANA time zone. The country picks the calculation method people there expect.

```ts
import { computeDayOn, defaultMethodFor, PRAYERS } from '@istaqem/prayer';

const algiers = { latitude: 36.7538, longitude: 3.0588, country: 'DZ', timeZone: 'Africa/Algiers' };
const settings = { ...defaultMethodFor(algiers.country), highLatitude: 'auto' as const };

const day = computeDayOn(algiers, settings, { year: 2026, month: 12, day: 5 });

const clock = (time: Date) => time.toLocaleTimeString('en-GB', { timeZone: algiers.timeZone, hour: '2-digit', minute: '2-digit' });
PRAYERS.map((key) => `${key} ${clock(day.times[key])}`);
// ['fajr 06:13', 'sunrise 07:45', 'dhuhr 12:40', 'asr 15:13', 'maghrib 17:34', 'isha 18:58']
```

Times are `Date`s, so you format them yourself, on the place's clock.

## Today's Hijri date

```ts
import { hijriFor, hijriMonthName } from '@istaqem/hijri';

const today = hijriFor(new Date(2026, 11, 8)); // { year: 1448, month: 6, day: 28 }
hijriMonthName(today.month, 'en'); // "Jumada al-Akhirah"
```

## With React Native

`@istaqem/ui` draws the same results as components, in a theme you can change. See its
[Getting started](/developers/ui/guides/getting-started/) and [Theming](/developers/ui/guides/theming/) guides.

## Where next

- [Design principles](/developers/guides/design-principles/): how every package is written, and what you can rely on.
- The [playground](/developers/playground/): every package running live in your browser.
- Each package's page has its full reference: every function, constant and type, with examples.
