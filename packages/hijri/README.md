# @istaqem/hijri

The Hijri calendar behind [Istaqem](https://istaqem.com): the Umm al-Qura calendar of Saudi Arabia, in plain
TypeScript with no dependencies.

- **Gregorian to Hijri and back**, from the published Umm al-Qura table: 1356 AH to 1500 AH (14 March 1937 to
  16 November 2077).
- **A sighting adjustment** in days, for places where the month starts a day or two away from the Saudi calendar,
  taken by every function that goes between the two calendars.
- **Arithmetic:** add days, months and years, count the days between two dates, compare and validate them, the
  length and the ends of months and years, the Gregorian days they cover, the weekday.
- **Calendar grids:** a Hijri month in weeks with the Gregorian date of each cell, or a Gregorian month with the
  Hijri date of each cell, from any first day of the week.
- **Formatting and parsing** in English, Arabic, French, Spanish and Russian, with Western or Arabic-Indic digits:
  month, weekday and era names, a small pattern language, and the sortable "1448-09-01" form.
- **The dates of the Islamic year:** the new year, Ashura, Mawlid, mid-Sha'ban, the first of Ramadan, the last ten
  nights, Eid al-Fitr, the Day of Arafah and Eid al-Adha: the next occurrence of each, the days until it, and the
  events of a Hijri year or of a Gregorian range.
- **Ramadan and the marked days:** whether it is Ramadan and which day, a countdown, the white days, the first ten
  days of Dhu al-Hijjah, the occasion to show for a day, and an estimate of the moon's phase.

## Install

```sh
npm install @istaqem/hijri
```

## Use

```ts
import { daysUntilEvent, formatHijri, gregorianFor, hijriFor, hijriMonthGrid, ramadanAt, upcomingEvents } from '@istaqem/hijri';

const day = new Date(2026, 11, 8); // 8 December 2026; only the local year, month and day are read
const today = hijriFor(day);
today; // → { year: 1448, month: 6, day: 28 }
formatHijri(today); // → '28 Jumada al-Akhirah 1448 AH'
formatHijri(today, { lang: 'ar', digits: 'arab' }); // → '٢٨ جمادى الآخرة ١٤٤٨ هـ'

hijriFor(day, -1); // → { year: 1448, month: 6, day: 27 } (where the month began a day later)
hijriFor(day, 1); // → { year: 1448, month: 6, day: 29 } (where it began a day earlier)

gregorianFor({ year: 1448, month: 9, day: 1 }).toDateString(); // → 'Mon Feb 08 2027'

daysUntilEvent('ramadan', day); // → 62
upcomingEvents(day, 0, 2).map((event) => [event.id, event.days]); // → [['midShaban', 46], ['ramadan', 62]]
ramadanAt(day).length; // → 29

const grid = hijriMonthGrid(1448, 9); // Ramadan 1448 in weeks, Sunday first
grid.weeks[0].map((cell) => cell?.hijri.day ?? null); // → [null, 1, 2, 3, 4, 5, 6]
```

Pass the same sighting adjustment to every call, so they describe one calendar. An event that is on today has
`days: 0`; so do the last ten nights while they last.

The package has no texts for the events: `id` is one of `newYear`, `ashura`, `mawlid`, `midShaban`, `ramadan`,
`lastTenNights`, `eidFitr`, `arafah` and `eidAdha` (the `EVENTS` list), for you to name in your own languages.

## What is inside

| Subject        | Functions and constants                                                                                                                                                                                                                                                                                                                |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Conversion     | `hijriFor`, `gregorianFor`, `monthLength`, `toHijri`, `toGregorian`, `FIRST_HIJRI_YEAR`, `LAST_HIJRI_YEAR`                                                                                                                                                                                                                             |
| Arithmetic     | `addHijriDays`, `addHijriMonths`, `addHijriYears`, `stepHijriMonth`, `hijriDaysBetween`, `compareHijri`, `isSameHijriDate`, `isValidHijriDate`, `isValidHijriMonth`, `yearLength`, `dayOfHijriYear`, `startOfHijriMonth`, `endOfHijriMonth`, `startOfHijriYear`, `endOfHijriYear`, `hijriMonthRange`, `hijriYearRange`, `hijriWeekday` |
| Calendar grids | `hijriMonthGrid`, `gregorianMonthGrid`, `hijriSpanOfMonth`, `eventsInGrid`, `weekdayOrder`                                                                                                                                                                                                                                             |
| Words          | `formatHijri`, `formatHijriRange`, `toHijriString`, `parseHijri`, `toArabicDigits`, `toLatinDigits`, `hijriMonthName`, `weekdayName`, `HIJRI_MONTHS`, `WEEKDAYS`, `HIJRI_ERA`, `HIJRI_LANGS`                                                                                                                                           |
| Events         | `EVENTS`, `eventOn`, `eventById`, `upcomingEvents`, `nextEvent`, `daysUntilEvent`, `eventDate`, `eventsInYear`, `eventsBetween`                                                                                                                                                                                                        |
| Ramadan        | `isRamadan`, `ramadanDay`, `isLastTenNights`, `ramadanOf`, `ramadanAt`, `RAMADAN`                                                                                                                                                                                                                                                      |
| Marked days    | `isWhiteDay`, `whiteDaysOf`, `nextWhiteDays`, `WHITE_DAYS`, `isFirstTenOfDhulHijjah`, `occasionOn`, `seasonOn`, `moonOn`                                                                                                                                                                                                               |

Guides: [Getting started](guides/getting-started.md), [Function guide](guides/choosing-a-function.md) (which
function for which job) and [In the Istaqem app](guides/in-the-app.md) (how the app uses it).

### Plain numbers

```ts
import { FIRST_HIJRI_YEAR, LAST_HIJRI_YEAR, toGregorian, toHijri } from '@istaqem/hijri';

toHijri(2026, 12, 8); // → { hy: 1448, hm: 6, hd: 28 }
toGregorian(1448, 9, 1); // → { gy: 2027, gm: 2, gd: 8 }
FIRST_HIJRI_YEAR; // → 1356
LAST_HIJRI_YEAR; // → 1500
```

### Outside the table

There is no Umm al-Qura table before 1356 AH or after 1500 AH, and the package does not guess:

| Call                                                         | Outside the table                     |
| ------------------------------------------------------------ | ------------------------------------- |
| `toHijri`, `toGregorian`, `parseHijri`                       | `undefined`                           |
| functions that return a Hijri date (`hijriFor`, `addHijri…`) | `{ year: NaN, month: NaN, day: NaN }` |
| functions that return a `Date` (`gregorianFor`, `eventDate`) | an Invalid Date                       |
| functions that return a number (`monthLength`, `yearLength`) | `NaN`                                 |
| `isValid…`, `isRamadan` and the other yes-or-no functions    | `false`                               |
| `hijriMonthGrid`, `eventsInYear`, `eventsBetween`            | an empty grid, an empty list          |
| `formatHijri`                                                | `'—'`, or the `invalid` text you give |
| `hijriMonthName`, `weekdayName`                              | `''` for a number that is not one     |

Nothing throws, except `eventById`, `nextEvent`, `daysUntilEvent` and `eventDate` for an event name that is not
one of the nine (a `RangeError`).

## How exact it is

The table is the one published for the Saudi calendar, so the dates are the calendar's, not a moon sighting's:
a country that goes by its own sighting can be a day or two away, which is what the adjustment is for.

The tests compare it day by day with the Umm al-Qura calendar that ICU ships (`Intl`'s `islamic-umalqura`): the
two agree on every day from 1 Muharram 1420 (17 April 1999) to 29 Rabi' al-Awwal 1451 (10 August 2029), except
for Jumada al-Akhirah 1427 and Jumada al-Akhirah 1446, which they start a day apart. Outside that range the two
sources differ by a day in many months, so a date there may not match what a phone's own calendar shows.

Months have 29 or 30 days, and years 354 or 355. The published table has exceptions, kept as published: Sha'ban
1364 (July 1945) has 28 days, and the years 1356 and 1401 have 353.

The moon phase of `moonOn` is an estimate from the day of the month, good for a drawing. It is not an astronomical
calculation and says nothing about whether a crescent can be seen.

## Credit

The Umm al-Qura table and the day arithmetic come from
[hijri-converter](https://github.com/dalwadani/hijri-converter) by Dhaifallah Alwadani (MIT).

## Licence

MIT
