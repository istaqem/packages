# Function guide

Which function to use for what, group by group, with the cases where another one fits better and the mistakes
people make.

## I want to…

| I want to…                                             | Use                                                     |
| ------------------------------------------------------ | ------------------------------------------------------- |
| get today's Hijri date                                 | `hijriFor(new Date(), offset)`                          |
| get the Gregorian day of a Hijri date                  | `gregorianFor(hijri, offset)`                           |
| convert plain numbers, without a `Date`                | `toHijri(gy, gm, gd)`, `toGregorian(hy, hm, hd)`        |
| write a date in words                                  | `formatHijri(hijri, { lang, digits, pattern })`         |
| write the Hijri months a Gregorian month covers        | `hijriSpanOfMonth` then `formatHijriRange`              |
| store a date, or use it as a key                       | `toHijriString(hijri)`, read back with `parseHijri`     |
| read a date a user typed                               | `parseHijri(text)`                                      |
| check a date exists                                    | `isValidHijriDate(hijri)`, `isValidHijriMonth(y, m)`    |
| know how long a month or a year is                     | `monthLength(year, month)`, `yearLength(year)`          |
| move by days, months or years                          | `addHijriDays`, `addHijriMonths`, `addHijriYears`       |
| go to the next or previous month of a calendar         | `stepHijriMonth(year, month, 1)`                        |
| count the days between two Hijri dates                 | `hijriDaysBetween(from, to)`                            |
| sort dates, or tell whether two are the same day       | `compareHijri(a, b)`, `isSameHijriDate(a, b)`           |
| get the first or last day of a month or a year         | `startOfHijriMonth`, `endOfHijriMonth`, `…HijriYear`    |
| get the Gregorian days a Hijri month or year covers    | `hijriMonthRange`, `hijriYearRange`                     |
| know the weekday of a Hijri date                       | `hijriWeekday(hijri, offset)`, then `weekdayName`       |
| draw a Hijri month                                     | `hijriMonthGrid(year, month, { offset, weekStart })`    |
| draw a Gregorian month with Hijri days                 | `gregorianMonthGrid(year, month, { offset })`           |
| list the events shown in a grid                        | `eventsInGrid(grid)`                                    |
| know whether a day is one of the dates of the year     | `eventOn(hijri)`                                        |
| list what is coming up                                 | `upcomingEvents(today, offset, count)`                  |
| count down to one event                                | `daysUntilEvent(id, today, offset)`, `nextEvent`        |
| get an event's date in a given year                    | `eventDate(id, year, offset)`                           |
| list the events of a Hijri year, or between two days   | `eventsInYear(year, offset)`, `eventsBetween(from, to)` |
| know whether it is Ramadan, and which day              | `isRamadan(hijri)`, `ramadanDay(hijri)`                 |
| build a Ramadan screen (countdown, day, days left)     | `ramadanAt(today, offset)`                              |
| get the dates of Ramadan in a year                     | `ramadanOf(year, offset)`                               |
| know whether it is one of the last ten nights          | `isLastTenNights(hijri)`                                |
| find the white days                                    | `isWhiteDay`, `whiteDaysOf`, `nextWhiteDays`            |
| know whether it is the first ten days of Dhu al-Hijjah | `isFirstTenOfDhulHijjah(hijri)`                         |
| pick a banner or a greeting for today                  | `occasionOn(hijri, weekday)`                            |
| switch a theme for Ramadan or Eid al-Adha              | `seasonOn(hijri)`                                       |
| draw the moon for a Hijri day                          | `moonOn(day)`                                           |

## Converting

`hijriFor` and `gregorianFor` are the pair an app uses: they take and give `Date`s and know the sighting
adjustment. `toHijri` and `toGregorian` are the same table with plain numbers and no adjustment, for a server or
a form with three number fields.

- **Only the local day of the `Date` counts.** The time of day is ignored. `gregorianFor` answers at local noon,
  so that a time-zone or daylight-saving shift never moves it to the next day. Do not compare it with a `Date` at
  midnight; compare year, month and day, or the Hijri dates with `isSameHijriDate`.
- **The Hijri day begins at sunset.** These functions go by the civil day. If your screen should show the new
  date after Maghrib, add a day yourself after the Maghrib of your place (`hijriFor(tomorrow, offset)`).
- **One offset everywhere.** A date made with `hijriFor(date, -1)` must go back with `gregorianFor(hijri, -1)`.
  Mixing offsets gives days that are one off.
- **"Today" at another place.** `hijriFor(new Date())` is the phone's day. For a saved city in another time zone,
  build a `Date` from that place's calendar day first.
- **Outside the table** (before 1356 AH, after 1500 AH) the results are NaN fields, an Invalid Date or
  `undefined`, as each function documents. Test with `isValidHijriDate` or `isNaN(hijri.day)`.

## Arithmetic

Use these instead of adding to `day` or `month` by hand: months have 29 or 30 days by the table, with no rule you
can compute.

- `addHijriDays` counts real days, across months and years.
- `addHijriMonths` and `addHijriYears` keep the day of the month, and bring it back to the month's last day when
  the month reached is shorter. So adding a month and taking it away again is not always where you began.
- `stepHijriMonth(year, month, delta)` moves a year-and-month pair, which is what a calendar screen keeps. It does
  not look at the table: grey out the arrows with `isValidHijriMonth`.
- `compareHijri` fits `Array.prototype.sort`. `isSameHijriDate` is the equality test; `a === b` compares objects.
- `hijriDaysBetween` needs no offset: both dates are on the same calendar.
- `yearLength` is 354 or 355. Never assume a month has 30 days or a year 354: ask.
- `hijriWeekday` does need the offset: an adjusted calendar puts the same Hijri date on another weekday.

## Formatting and parsing

- `formatHijri(hijri)` gives "1 Ramadan 1448 AH". Options: `lang` (`'en'`, `'fr'`, `'es'`, `'ru'`, `'ar'`),
  `digits` (`'latn'`, `'arab'` or your own function), `pattern`, `offset` (for the weekday) and `invalid`.
- Pattern tokens: `D`, `DD`, `M`, `MM`, `MMMM` (month name), `YYYY`, `E` (era), `dddd` (weekday name). Put literal
  words in square brackets: `'[le] D MMMM'`. A bare word would have its `D`, `M` or `E` read as tokens.
- Arabic text does not imply Arabic-Indic digits: the Maghreb writes Arabic with Western digits. Make `digits` a
  setting of its own.
- `toHijriString` gives "1448-09-01", which sorts as text and is safe as a key. It is a Hijri date: never give it
  to `new Date()`.
- `parseHijri` reads year, month, day in that order, with `-`, `/` or `.` between them, in Western, Arabic-Indic
  or Persian digits. It returns `undefined` for anything else, and for a day that does not exist (30 Ramadan in a
  Ramadan of 29 days), so it is the check for typed input.
- For another language, take the numbers and write the text yourself: `HIJRI_MONTHS` and `WEEKDAYS` only hold the
  five languages. `Intl.DateTimeFormat` gives weekday names (and their short forms) in any language.

## Calendar grids

- `hijriMonthGrid` for a Hijri month with small Gregorian numbers; `gregorianMonthGrid` for the opposite. Both
  return the same shape: `days` (flat), `weeks` (rows of seven with `null` gaps), `leading`, `trailing` and
  `weekdays` (the weekday of each column).
- `weekStart` is 0 (Sunday) to 6 (Saturday). The grid does not guess it from the language: pass the user's or
  the country's.
- `gregorianMonthGrid(year, month)` counts the month from 1, unlike `new Date(year, month)`.
- The sighting adjustment changes a Hijri grid (the month slides across the weekdays) and the Hijri numbers of a
  Gregorian grid. Build the grid again when the setting changes.
- `eventsInGrid(grid)` gives each event once for the list under the grid, with the last ten nights as one span.

## Events

`EVENTS` is the list: nine dates of the year, each with a name (`id`), a month and a day. The last ten nights
have an `endDay` too.

- `eventOn(hijri)` answers for one day (every day from 21 Ramadan gives `lastTenNights`).
- `upcomingEvents(today, offset, count)` is the "coming up" list. It returns six unless you ask for more.
- `nextEvent` and `daysUntilEvent` are the same for one event. An event that is on today has 0 days.
- `eventDate(id, year)` and `eventsInYear(year)` are for a chosen year, past or future. `eventsBetween` is for a
  Gregorian range: a Gregorian year holds parts of two Hijri years and can hold the same event twice.
- The dates are the calendar's. Where a month is begun by sighting, the day is confirmed the evening before:
  show such dates as expected, and let the user set the adjustment.

## Ramadan and the marked days

- `isRamadan`, `ramadanDay` and `isLastTenNights` answer for a Hijri date you already have.
- `ramadanAt(today, offset)` is the one call for a Ramadan screen: the Ramadan in progress or the next one, the
  day it is, the days until it and the days left. From 1 Shawwal it describes next year's.
- `isWhiteDay` is the 13th, 14th and 15th of any month; `nextWhiteDays` finds the next ones from today.
- `occasionOn` and `eventOn` differ. `eventOn` is exact (the nine dates) and suits a calendar grid. `occasionOn`
  marks spans (all of Ramadan, three days of Eid al-Fitr, 1 to 13 Dhu al-Hijjah, 9 and 10 Muharram, the white
  days, Friday) and gives one answer per day, which suits a banner.
- `seasonOn` is coarser still: `'ramadan'`, `'adha'` (9 to 13 Dhu al-Hijjah) or `null`.
- `moonOn(day)` is a drawing aid: the phase estimated from the day of the Hijri month. It cannot tell whether a
  crescent is visible.

These functions say which day is which. They state no ruling about what to do on a day.
