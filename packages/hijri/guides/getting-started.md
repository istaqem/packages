# Getting started

This guide shows today's Hijri date, lets the user adjust it to the local sighting, counts the days to Ramadan and
draws a month. It needs nothing but the package: no dependencies, no setup, any JavaScript runtime.

## Install

```sh
npm install @istaqem/hijri
```

## Today's Hijri date

`hijriFor` reads the local day of a `Date` and gives the Umm al-Qura date; `formatHijri` writes it.

```ts
import { formatHijri, hijriFor } from '@istaqem/hijri';

const today = hijriFor(new Date(2026, 11, 8)); // in your app: new Date()
today; // → { year: 1448, month: 6, day: 28 }

formatHijri(today); // → '28 Jumada al-Akhirah 1448 AH'
formatHijri(today, { lang: 'ar', digits: 'arab' }); // → '٢٨ جمادى الآخرة ١٤٤٨ هـ'
formatHijri(today, { lang: 'fr', pattern: 'dddd D MMMM' }); // → 'mardi 28 Joumada ath-thania'
```

Months are counted from 1 (Muharram) to 12 (Dhu al-Hijjah), not from 0 as `Date.getMonth()` counts.

## The sighting adjustment

The table is Saudi Arabia's calendar. A country that begins its months by its own sighting can be a day or two
away, so give the user a setting from -2 to +2 and pass it everywhere as `offset`:

```ts
import { gregorianFor, hijriFor } from '@istaqem/hijri';

const day = new Date(2026, 11, 8);
hijriFor(day, -1); // → { year: 1448, month: 6, day: 27 } (the month began a day later here)
hijriFor(day, 1); // → { year: 1448, month: 6, day: 29 } (a day earlier)

// The same offset brings the date back to the same day.
gregorianFor(hijriFor(day, -1), -1).toDateString(); // → 'Tue Dec 08 2026'
```

Every function that goes between the two calendars takes the offset: as its last argument, or as `offset` in its
options. Functions that stay on the Hijri calendar (`addHijriDays`, `monthLength`, `isRamadan`) do not need it.

## Counting to an event

```ts
import { daysUntilEvent, nextEvent, ramadanAt, upcomingEvents } from '@istaqem/hijri';

const today = new Date(2026, 11, 8);

daysUntilEvent('ramadan', today); // → 62
nextEvent('eidFitr', today).date.toDateString(); // → 'Tue Mar 09 2027'

upcomingEvents(today, 0, 3).map((event) => [event.id, event.days]);
// → [['midShaban', 46], ['ramadan', 62], ['lastTenNights', 82]]

const ramadan = ramadanAt(today);
[ramadan.year, ramadan.length, ramadan.daysUntil]; // → [1448, 29, 62]
```

The package has no texts for the events: `id` is a name (`'ramadan'`, `'eidFitr'`…) for you to translate.

## A month to draw

`hijriMonthGrid` lays a Hijri month out in weeks. Each cell has the Hijri day, the Gregorian date and the event,
and an empty cell is `null`:

```ts
import { hijriMonthGrid, weekdayName } from '@istaqem/hijri';

const grid = hijriMonthGrid(1448, 9, { weekStart: 6 }); // Ramadan 1448, weeks from Saturday
grid.weekdays.map((weekday) => weekdayName(weekday, 'en').slice(0, 3));
// → ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']

grid.weeks.map((week) => week.map((cell) => (cell ? cell.hijri.day : 0)));
// → [[0, 0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11, 12], [13, 14, 15, 16, 17, 18, 19], [20, 21, 22, 23, 24, 25, 26], [27, 28, 29, 0, 0, 0, 0]]

grid.weeks[0][2]?.date.toDateString(); // → 'Mon Feb 08 2027'
grid.weeks[0][2]?.event?.id; // → 'ramadan'
```

In React Native that is one row per week:

```tsx
import { hijriFor, hijriMonthGrid, isSameHijriDate } from '@istaqem/hijri';
import { Text, View } from 'react-native';

export function HijriMonth({ year, month, offset }: { year: number; month: number; offset: number }) {
  const today = hijriFor(new Date(), offset);
  const grid = hijriMonthGrid(year, month, { offset });
  return (
    <View>
      {grid.weeks.map((week, row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {week.map((cell, column) => (
            <View key={column} style={{ flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' }}>
              {cell ? (
                <Text style={{ fontWeight: isSameHijriDate(cell.hijri, today) || cell.event ? '700' : '400' }}>{cell.hijri.day}</Text>
              ) : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
```

## The limits of the table

The Umm al-Qura table runs from 1356 AH to 1500 AH (14 March 1937 to 16 November 2077). Outside it the package
does not guess, and nothing throws:

```ts
import { formatHijri, gregorianFor, hijriFor, isValidHijriDate, monthLength } from '@istaqem/hijri';

hijriFor(new Date(1900, 0, 1)); // → { year: NaN, month: NaN, day: NaN }
formatHijri(hijriFor(new Date(1900, 0, 1))); // → '—'
gregorianFor({ year: 1501, month: 1, day: 1 }).getTime(); // → NaN (an Invalid Date)
monthLength(1501, 1); // → NaN
isValidHijriDate({ year: 1501, month: 1, day: 1 }); // → false
```

## What to read next

- [Function guide](choosing-a-function.md): which function for which job, and the mistakes to avoid.
- [In the Istaqem app](in-the-app.md): how the app that this package comes from uses it.
- The reference lists every function with its parameters and examples.
