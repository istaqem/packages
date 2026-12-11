# Component guide

Which component, hook or function to reach for, when not to, and the mistakes people make. One rule holds for
all of them: **data in, pixels out**. A component draws the plain values you give it and computes nothing, so
every row below also says where the value usually comes from.

## I want to…

| I want to…                                             | Use this                              | Give it                                                     |
| ------------------------------------------------------ | ------------------------------------- | ----------------------------------------------------------- |
| show the day's prayer times                            | `PrayerTimesList`                     | `times` by prayer (`computeDay(…).times`)                   |
| show the next prayer with a countdown                  | `NextPrayerCard`                      | `next` (`currentAndNext(…).next`)                           |
| show how far the current prayer's time has run         | `PrayerProgress`                      | `current`, `currentStart`, `next` (`currentAndNext(…)`)     |
| write today's Hijri date                               | `HijriDateText`                       | a Hijri date (`hijriFor(new Date())`)                       |
| write a Hijri date inside my own sentence              | `formatHijriDate`                     | the same date                                               |
| draw a month of the Hijri calendar                     | `HijriMonthGrid` + `formatHijriMonth` | the month's length and first weekday                        |
| show a verse in tajweed colours                        | `TajweedText`                         | `spans` (`tajweedSpans(surah, ayah, text)`)                 |
| explain the tajweed colours                            | `TajweedLegend`                       | nothing                                                     |
| close a verse with its number                          | `VerseMarker`                         | the verse's number                                          |
| list the surahs                                        | `SurahRow`                            | number, names and a second line                             |
| mark a row with a surah or juz number                  | `SurahBadge`                          | the number                                                  |
| count dhikr                                            | `TasbihCounter`                       | your count and target                                       |
| point to the Qibla                                     | `QiblaArrow`                          | `bearing` (`qiblaBearing(place)`) and the compass `heading` |
| show any share done (a khatma, a download)             | `ProgressBar`                         | a value from 0 to 1                                         |
| build my own card, heading or row in the same look     | `Card`, `Title`, `Row`, `Divider`     | children                                                    |
| style my own `Text` like the package's                 | `textStyle`                           | the theme, a size                                           |
| change the colours, fonts or corners                   | `ThemeProvider`, `createTheme`        | your changes                                                |
| read the theme in my own component                     | `useTheme`                            | nothing                                                     |
| write a clock time or a countdown as the components do | `formatClock`, `formatCountdown`      | a `Date`, milliseconds                                      |
| draw my own tasbih ring or prayer bar that agrees      | `beadsLit`, `elapsedFraction`         | the same numbers                                            |

## Prayer times: `PrayerTimesList`, `NextPrayerCard`, `PrayerProgress`

- **When.** The list for the whole day; the card when the one prayer to come is the point; the progress card when
  you also want to show the time of the current prayer running out. They go well together on one screen.
- **When not.** For a month of times (a timetable) build your own table with `Row` and `formatClock`: the list
  is one day.
- **Mistakes.**
  - Leaving `timeZone` out for a place that is not where the phone is. The times are then written on the phone's
    clock: right instants, wrong hours.
  - Forgetting `onElapsed`. The card and the progress card do not know which prayer follows: when the countdown
    reaches zero they call `onElapsed`, and you pass the next values. Without it the countdown stays at "0:00".
  - Passing `now` in production. `now` stops the component's own clock: it is for tests, screenshots and apps
    that already tick. Leave it out and the component counts down by itself.
  - A time the sun does not give (an Invalid Date, near the poles) reads "—". That is intended: do not replace
    it with midnight.

```tsx
import { NextPrayerCard, type PrayerKey, PrayerProgress, PrayerTimesList } from '@istaqem/ui';
import { View } from 'react-native';

interface Live {
  times: Record<PrayerKey, Date>;
  current: PrayerKey;
  currentStart: Date;
  next: { key: PrayerKey; time: Date };
}

export default function Prayers({ times, current, currentStart, next, onElapsed }: Live & { onElapsed?: () => void }) {
  return (
    <View style={{ gap: 16 }}>
      <NextPrayerCard next={next} timeZone="Africa/Algiers" onElapsed={onElapsed} />
      <PrayerProgress current={current} currentStart={currentStart} next={next} timeZone="Africa/Algiers" />
      <PrayerTimesList times={times} next={next.key} timeZone="Africa/Algiers" />
    </View>
  );
}
```

## The Hijri calendar: `HijriDateText`, `HijriMonthGrid`, `formatHijriDate`, `formatHijriMonth`

- **When.** `HijriDateText` for a line of text on the screen; `formatHijriDate` for the same words inside a
  sentence, a notification or an accessibility label; `HijriMonthGrid` for a calendar page, with
  `formatHijriMonth` as its heading.
- **When not.** None of them converts. A JavaScript `Date` is not a Hijri date: convert it first, with the
  sighting adjustment your user has chosen.
- **Mistakes.**
  - Using one sighting adjustment for the date and another (or none) for the grid's `firstWeekday`: the grid is
    then a day off.
  - Guessing `length`. Hijri months are 29 or 30 days by the calendar's table, not by turns: ask your calendar
    library.
  - A date outside the calendar's table has NaN fields and reads "—": show it, do not hide the row.
- The month names come in English, French, Spanish, Russian and Arabic (`HIJRI_MONTH_NAMES`). `formatNumber`
  writes the digits your way.

```tsx
import { gregorianFor, hijriFor, monthLength } from '@istaqem/hijri';
import { Card, formatHijriMonth, HijriDateText, HijriMonthGrid, Title } from '@istaqem/ui';
import { useState } from 'react';

export default function Calendar() {
  const today = hijriFor(new Date());
  const [chosen, setChosen] = useState(today.day);
  const { year, month } = today;
  return (
    <Card style={{ gap: 12 }}>
      <Title>{formatHijriMonth(year, month)}</Title>
      <HijriDateText date={{ year, month, day: chosen }} />
      <HijriMonthGrid
        year={year}
        month={month}
        length={monthLength(year, month)}
        firstWeekday={gregorianFor({ year, month, day: 1 }).getDay()}
        today={today}
        selected={chosen}
        onDayPress={setChosen}
        dayNote={(day) => String(gregorianFor({ year, month, day }).getDate())}
      />
    </Card>
  );
}
```

## Quran text: `TajweedText`, `TajweedLegend`, `VerseMarker`

- **When.** `TajweedText` for a verse with its colours, `TajweedLegend` beside it as the key, `VerseMarker` as
  the child of a `TajweedText` (or the last child of your own verse `Text`) for its number.
- **When not.** `TajweedText` does not find the rules: it colours the runs it is given. For plain Quran text pass
  one run with `rule: null`, or use your own `Text` in `typography.fontFamily.quran`.
- **Mistakes.**
  - Working the spans out on every render. Do it once per verse (`useMemo`, or ahead of time).
  - Showing the legend under another `ThemeProvider` than the verse: the dots are the theme's colours, so they
    must share it to match.
  - Putting `VerseMarker` beside the verse instead of inside it: it then sits on a line of its own, at another
    size.
  - Expecting the ring around the number from any font: it is the font that draws it. See the `sign` prop.

```tsx
import { TajweedLegend, type TajweedSpan, TajweedText, VerseMarker } from '@istaqem/ui';
import { View } from 'react-native';

export default function Verse({ spans }: { spans: TajweedSpan[] }) {
  return (
    <View style={{ gap: 16 }}>
      <TajweedText spans={spans}>
        <VerseMarker number={2} />
      </TajweedText>
      <TajweedLegend />
    </View>
  );
}
```

## Lists and counters: `SurahRow`, `SurahBadge`, `TasbihCounter`, `ProgressBar`

- **When.** `SurahRow` for each item of a surah list (`SurahBadge` alone for juz rows or search results);
  `TasbihCounter` for a dhikr count with a target; `ProgressBar` for any share done.
- **When not.** They hold no state and no data. The count, the names and the progress are yours.
- **Mistakes.**
  - Rendering 114 `SurahRow`s in a `ScrollView`. Use a `FlatList`.
  - Expecting `TasbihCounter` to count. `onPress` tells you about the tap; you add one and decide what happens at
    the target.
  - Giving `ProgressBar` a percentage. `value` is from 0 to 1.
  - Leaving the bar without an `accessibilityLabel`: a screen reader then announces a percentage of nothing.

```tsx
import { Card, Divider, ProgressBar, SurahRow, TasbihCounter } from '@istaqem/ui';
import { useState } from 'react';
import { View } from 'react-native';

export default function More() {
  const [count, setCount] = useState(0);
  return (
    <View style={{ gap: 16, alignItems: 'center' }}>
      <TasbihCounter count={count} target={33} accessibilityLabel="Subhan Allah" onPress={() => setCount((n) => (n >= 33 ? 1 : n + 1))} />
      <ProgressBar value={count / 33} accessibilityLabel="Subhan Allah" style={{ alignSelf: 'stretch' }} />
      <Card flush style={{ alignSelf: 'stretch' }}>
        <SurahRow number={1} name="Al-Fatihah" detail="The Opening · Meccan · 7 verses" arabicName="الفاتحة" />
        <Divider inset />
        <SurahRow number={2} name="Al-Baqarah" detail="The Cow · Medinan · 286 verses" arabicName="البقرة" />
      </Card>
    </View>
  );
}
```

## The Qibla: `QiblaArrow`

- **When.** A compass screen, or a small dial beside the prayer times.
- **When not.** It reads no sensor and does no geometry. Without a `heading` it is a map: north at the top.
- **Mistakes.**
  - Passing a magnetometer heading as it comes. `bearing` and `heading` are both from true north: add the place's
    magnetic declination to the compass reading, or the arrow is off by that much.
  - Passing the place instead of the bearing: TypeScript refuses it. Compute the bearing once per place.

```tsx
import { qiblaBearing } from '@istaqem/prayer';
import { QiblaArrow } from '@istaqem/ui';

const bearing = qiblaBearing({ latitude: 36.7538, longitude: 3.0588 });

export default function Qibla({ heading }: { heading?: number }) {
  return <QiblaArrow bearing={bearing} heading={heading} size={220} />;
}
```

## Building blocks: `Card`, `Title`, `Row`, `Divider`, `textStyle`, `useTheme`

- **When.** For everything on your screen that is not one of the components above, so that it follows the same
  theme: a settings group, a heading, an empty state.
- **When not.** `Title` is for interface words. Quran text goes in `TajweedText`.
- **Mistakes.**
  - A `Row` inside a `Card` that still has its padding: the row is then indented twice. Use `<Card flush>`.
  - Reading colours from `lightTheme` directly. Use `useTheme()`, which follows the provider and the phone.

```tsx
import { Card, Divider, Row, Title, useTheme } from '@istaqem/ui';
import { View } from 'react-native';

export default function Settings({ title }: { title: string }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <Title size="footnote" tone="secondary">
        {title}
      </Title>
      <Card flush>
        <Row
          trailing={
            <Title size="body" weight="regular" tone="secondary">
              Hafs
            </Title>
          }
        >
          <Title size="body" weight="regular">
            Reading
          </Title>
        </Row>
        <Divider inset />
        <Row>
          <Title size="body" weight="regular">
            Tajweed colours
          </Title>
        </Row>
      </Card>
    </View>
  );
}
```

## The theme: `ThemeProvider`, `createTheme`, `lightTheme`, `darkTheme`

- **When.** As soon as the defaults are not your look. A few changes go straight to `ThemeProvider`;
  `createTheme` makes a whole theme you can keep, pass around and build on.
- **When not.** For one component in one place, use its style props instead.
- **Mistakes.**
  - Writing the theme inline in a component that renders often: a new object each time makes everything under
    the provider draw again. Keep it in a constant or `useMemo`.
  - Changing `accent` alone. `accentSoft` (its wash) and `onAccent` (what is written on it) go with it; the same
    for `gold` and `goldSoft`.

The [theming guide](theming.md) has the whole story.

## Words and numbers: `formatClock`, `formatCountdown`, `formatHijriDate`, `formatHijriMonth`, `beadsLit`, `elapsedFraction`

Plain functions, the ones the components use themselves. Call them when you write the same thing in your own
text, so that it reads alike.

```ts
import { beadsLit, elapsedFraction, formatClock, formatCountdown, formatHijriDate, formatHijriMonth } from '@istaqem/ui';

const asr = new Date('2026-12-05T14:13:00Z');
const maghrib = new Date('2026-12-05T16:34:00Z');

formatClock(asr, 'Africa/Algiers'); // "3:13 PM" on a phone set to American English
formatCountdown(maghrib.getTime() - asr.getTime()); // "2:21:00"
formatHijriDate({ year: 1448, month: 6, day: 25 }); // "25 Jumada al-Akhirah 1448 AH"
formatHijriMonth(1448, 9, 'fr'); // "Ramadan 1448"
beadsLit(50, 100); // 17
elapsedFraction(asr, maghrib, new Date('2026-12-05T15:23:30Z')); // 0.5
```

- `formatClock` follows the phone's language; for a fixed format write your own function and pass it as
  `formatTime`.
- All of them answer "—" or 0 for values that do not exist, and never throw.
