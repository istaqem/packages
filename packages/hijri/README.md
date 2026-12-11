# @istaqem/hijri

The Hijri calendar behind [Istaqem](https://istaqem.com): the Umm al-Qura calendar of Saudi Arabia, in plain
TypeScript with no dependencies.

- **Gregorian to Hijri and back**, from the published Umm al-Qura table: 1356 AH to 1500 AH (14 March 1937 to
  16 November 2077).
- **A sighting adjustment** in days, for places where the month starts a day or two away from the Saudi calendar.
- **Month lengths** and **month names** in English, Arabic, French, Spanish and Russian.
- **The dates of the Islamic year:** the new year, Ashura, Mawlid, mid-Sha'ban, the first of Ramadan, the last ten
  nights, Eid al-Fitr, the Day of Arafah and Eid al-Adha, with the next occurrence of each.

## Install

```sh
npm install @istaqem/hijri
```

## Use

```ts
import { eventOn, gregorianFor, hijriFor, hijriMonthName, monthLength, upcomingEvents } from '@istaqem/hijri';

const day = new Date(2026, 11, 8); // 8 December 2026; only the local year, month and day are read
const today = hijriFor(day); // { year: 1448, month: 6, day: 28 }
hijriMonthName(today.month, 'en'); // "Jumada al-Akhirah" ('en', 'ar', 'fr', 'es' or 'ru')

hijriFor(day, -1); // { year: 1448, month: 6, day: 27 }: where the month began a day later
hijriFor(day, 1); // { year: 1448, month: 6, day: 29 }: where it began a day earlier

gregorianFor({ year: 1448, month: 9, day: 1 }); // 1 Ramadan 1448 as a Date: 8 February 2027, at local noon
monthLength(1448, 9); // 29

eventOn({ year: 1448, month: 10, day: 1 })?.id; // "eidFitr"
eventOn({ year: 1448, month: 9, day: 27 })?.id; // "lastTenNights" (21 to 30 Ramadan)
eventOn(today); // undefined: not one of the dates of the year

upcomingEvents(day, 0, 2); // (today, sighting adjustment, how many: 6 unless given)
// [ { id: 'midShaban', month: 8, day: 15, year: 1448, date: <23 January 2027, local noon>, days: 46 },
//   { id: 'ramadan', month: 9, day: 1, year: 1448, date: <8 February 2027, local noon>, days: 62 } ]
```

Pass the same sighting adjustment to `hijriFor`, `gregorianFor` and `upcomingEvents`, so they describe one
calendar. An event that is on today has `days: 0`; so do the last ten nights while they last.

The package has no texts for the events: `id` is one of `newYear`, `ashura`, `mawlid`, `midShaban`, `ramadan`,
`lastTenNights`, `eidFitr`, `arafah` and `eidAdha` (the `EVENTS` list), for you to name in your own languages.
`HIJRI_MONTHS` holds the twelve month names of each language.

### Plain numbers

```ts
import { FIRST_HIJRI_YEAR, LAST_HIJRI_YEAR, toGregorian, toHijri } from '@istaqem/hijri';

toHijri(2026, 12, 8); // { hy: 1448, hm: 6, hd: 28 }
toGregorian(1448, 9, 1); // { gy: 2027, gm: 2, gd: 8 }
FIRST_HIJRI_YEAR; // 1356
LAST_HIJRI_YEAR; // 1500
```

### Outside the table

There is no Umm al-Qura table before 1356 AH or after 1500 AH, and the package does not guess:

| Call                     | Outside the table                     |
| ------------------------ | ------------------------------------- |
| `toHijri`, `toGregorian` | `undefined`                           |
| `hijriFor`               | `{ year: NaN, month: NaN, day: NaN }` |
| `gregorianFor`           | an Invalid Date                       |
| `monthLength`            | `NaN`                                 |
| `hijriMonthName`         | `''` for a number that is not a month |

## How exact it is

The table is the one published for the Saudi calendar, so the dates are the calendar's, not a moon sighting's:
a country that goes by its own sighting can be a day or two away, which is what the adjustment is for.

The tests compare it day by day with the Umm al-Qura calendar that ICU ships (`Intl`'s `islamic-umalqura`): the
two agree on every day from 1 Muharram 1420 (17 April 1999) to 29 Rabi' al-Awwal 1451 (10 August 2029), except
for Jumada al-Akhirah 1427 and Jumada al-Akhirah 1446, which they start a day apart. Outside that range the two
sources differ by a day in many months, so a date there may not match what a phone's own calendar shows.

Months have 29 or 30 days. The published table has one exception, kept as published: Sha'ban 1364 (July 1945)
has 28.

## Credit

The Umm al-Qura table and the day arithmetic come from
[hijri-converter](https://github.com/dalwadani/hijri-converter) by Dhaifallah Alwadani (MIT).

## Licence

MIT
