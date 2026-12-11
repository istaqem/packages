# @istaqem/ui

Themed React Native components for an Islamic app, drawn from [Istaqem](https://istaqem.com): prayer times, the
Hijri date and calendar, tajweed-coloured Quran text, surah rows, a tasbih counter and the Qibla. They wear a
theme you can change down to the last colour.

- **Data in, pixels out.** A component draws the plain values you give it (a table of times, a Hijri date, a
  bearing) and computes nothing. The package imports no other: its only peers are React and React Native. What
  `@istaqem/prayer`, `@istaqem/hijri` and `@istaqem/tajweed` return fits the props as it is, and so does the same
  data from your server or another library.
- **Themeable:** colours, tajweed colours, fonts, sizes, spacing and corners in one typed `Theme`. Light and dark
  defaults, `createTheme` for your own, `ThemeProvider` to apply it, and a style prop on every part of every
  component for one-off changes.
- **Installs anywhere:** only `View`, `Text` and `Pressable`. No SVG, no animation library, no native code, so it
  also runs on react-native-web.
- **Right-to-left and accessible:** Arabic words are built in and lay the components out right to left; rows are
  read as phrases, countdowns are timers, bars are progress bars, the dials are described pictures.

## Install

```sh
npm install @istaqem/ui
```

React 18 or later and React Native 0.73 or later are peer dependencies. Nothing else comes with it. The examples
below take their data from `@istaqem/prayer` and `@istaqem/hijri`: install those too if you want them to compute
for you.

## Use

```tsx
import { hijriFor } from '@istaqem/hijri';
import { currentAndNext, defaultMethodFor } from '@istaqem/prayer';
import { HijriDateText, NextPrayerCard, PrayerTimesList } from '@istaqem/ui';
import { useState } from 'react';
import { View } from 'react-native';

const algiers = { latitude: 36.7538, longitude: 3.0588, country: 'DZ', timeZone: 'Africa/Algiers' };
const settings = { ...defaultMethodFor(algiers.country), highLatitude: 'auto' as const };

export default function Today() {
  const [live, setLive] = useState(() => currentAndNext(algiers, settings));
  return (
    <View style={{ gap: 16, padding: 16 }}>
      <HijriDateText date={hijriFor(new Date())} />
      <NextPrayerCard next={live.next} timeZone={algiers.timeZone} onElapsed={() => setLive(currentAndNext(algiers, settings))} />
      <PrayerTimesList times={live.today.times} next={live.next.key} timeZone={algiers.timeZone} />
    </View>
  );
}
```

No provider is needed: the components wear the light or the dark default theme, following the phone. The
[getting started guide](guides/getting-started.md) builds this screen step by step.

## What is inside

| Component                         | Shows                                                               | Give it (and where it can come from)                     |
| --------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------- |
| `PrayerTimesList`                 | The day's six times in a card, the next one highlighted             | `times` by prayer (`computeDay(…).times`)                |
| `NextPrayerCard`                  | The next prayer, its time and a countdown, on the accent            | `next` (`currentAndNext(…).next`)                        |
| `PrayerProgress`                  | The current prayer, the time left and a bar filling to the next one | `current`, `currentStart`, `next` (`currentAndNext(…)`)  |
| `HijriDateText`                   | A Hijri date in words, in five languages                            | a Hijri date (`hijriFor(date)`)                          |
| `HijriMonthGrid`                  | A month of the Hijri calendar: today, marked days, pressable days   | length and first weekday (`monthLength`, `gregorianFor`) |
| `TajweedText`                     | A verse with its letters in tajweed colours                         | `spans` (`tajweedSpans(surah, ayah, text)`)              |
| `TajweedLegend`                   | The key to the tajweed colours                                      | nothing                                                  |
| `VerseMarker`                     | The number that closes a verse, inline                              | the verse's number                                       |
| `SurahRow`                        | A surah in a list: number badge, names, a second line               | your names and numbers                                   |
| `SurahBadge`                      | A number in a rounded square stood on its corner                    | the number                                               |
| `TasbihCounter`                   | A count inside a ring of beads that light up                        | your count and target                                    |
| `QiblaArrow`                      | An arrow to the Kaaba on a dial, turning with a heading             | `bearing` (`qiblaBearing(place)`), `heading`             |
| `ProgressBar`                     | A thin bar with the part done filled in                             | a value from 0 to 1                                      |
| `Card`, `Title`, `Row`, `Divider` | The themed pieces the others are made of, for your own screens      | children                                                 |

And beside the components:

- **The theme:** `ThemeProvider`, `useTheme`, `createTheme`, `lightTheme`, `darkTheme`, `textStyle`.
- **Words and numbers:** `formatClock`, `formatCountdown`, `formatHijriDate`, `formatHijriMonth`, `beadsLit`,
  `elapsedFraction`.
- **Labels:** `PRAYER_NAMES`, `NEXT_PRAYER_TITLE`, `TAJWEED_RULE_NAMES` (English and Arabic), `HIJRI_MONTH_NAMES`
  (English, French, Spanish, Russian and Arabic).
- **The data types:** `PrayerKey` and `PRAYERS`, `HijriDate`, `HijriLang`, `TajweedRule` and `TAJWEED_RULES`,
  `TajweedSpan`. They are structural: a value with the same fields fits, whoever made it.

```tsx
import { QiblaArrow, SurahRow, TajweedLegend, TajweedText, TasbihCounter, VerseMarker } from '@istaqem/ui';
import { useState } from 'react';
import { View } from 'react-native';

// Surah al-Ikhlas, verse 2, cut into its coloured runs: what tajweedSpans(112, 2, text) of @istaqem/tajweed returns.
const spans = [
  { text: 'ٱل', rule: 'silent' as const },
  { text: 'لَّهُ ', rule: null },
  { text: 'ٱل', rule: 'silent' as const },
  { text: 'صَّمَ', rule: null },
  { text: 'دُ', rule: 'qalqalah' as const },
];

export default function More({ heading }: { heading?: number }) {
  const [count, setCount] = useState(0);
  return (
    <View style={{ gap: 24, padding: 16 }}>
      <SurahRow number={112} name="Al-Ikhlas" detail="Sincerity · Meccan · 4 verses" arabicName="الإخلاص" />
      <TajweedText spans={spans}>
        <VerseMarker number={2} />
      </TajweedText>
      <TajweedLegend />
      <TasbihCounter count={count} target={33} onPress={() => setCount((n) => n + 1)} />
      {/* 105.4° is the Qibla from Algiers: qiblaBearing(place) of @istaqem/prayer. */}
      <QiblaArrow bearing={105.4} heading={heading} />
    </View>
  );
}
```

- **Words.** Prayer names, the card's heading and the legend come in English and Arabic (`lang="ar"`). For any
  other language pass your own with `labels` (and `title` on the card). The Hijri month names come in English,
  French, Spanish, Russian and Arabic.
- **Times.** They are written by `Intl` the way the phone's language does, on the clock of the `timeZone` you
  pass. `formatTime` (and `formatCountdown`, `formatNumber`, `formatBearing`) replace that: 24-hour clocks,
  Arabic-Indic digits, your own wording.
- **Countdowns** read the clock once a second and stop their timer when the component unmounts. Pass `now` to
  drive them from your own clock (no timer is started), and use `onElapsed` to move on to the following prayer.
- **The Qibla** arrow reads no sensor and does no geometry. Without `heading` north is at the top, as on a map;
  with the compass heading of your platform (from true north: add the place's magnetic declination) the dial
  turns with the phone. The arrow changes from gold to the accent colour within 5° of the Qibla.
- **Tajweed.** `TajweedText` colours the runs it is given. `tajweedSpans` of `@istaqem/tajweed` finds them for the
  King Fahd Complex Uthmanic Hafs text; set that font as `typography.fontFamily.quran`. On Android, check your
  font on a device: some versions of React Native break the joining of Arabic letters where the colour changes
  inside a word.

The [component guide](guides/choosing-a-function.md) says which one to use when, and
[In the Istaqem app](guides/in-the-app.md) shows how the app itself uses the package.

## Theming

Wrap any part of your app in a `ThemeProvider`. Give it a few changes, a whole theme, or one for light and one
for dark:

```tsx
import { createTheme, darkTheme, PrayerTimesList, type PrayerTimesListProps, ThemeProvider } from '@istaqem/ui';

// A few changes, over the default for the phone's colour scheme.
const violet = { colors: { accent: '#7C3AED', accentSoft: 'rgba(124,58,237,0.12)' } };

// One theme for light and one for dark: the phone picks.
const brand = {
  light: createTheme({ colors: { accent: '#047857', accentSoft: 'rgba(4,120,87,0.12)', gold: '#B45309' } }),
  dark: createTheme({ colors: { accent: '#34D399', accentSoft: 'rgba(52,211,153,0.16)', gold: '#FBBF24' } }, darkTheme),
};

export default function Themed(props: PrayerTimesListProps) {
  return (
    <ThemeProvider theme={brand}>
      <PrayerTimesList {...props} />
      <ThemeProvider theme={violet}>
        <PrayerTimesList {...props} rowStyle={{ paddingVertical: 8 }} nextTextStyle={{ fontStyle: 'italic' }} />
      </ThemeProvider>
    </ThemeProvider>
  );
}
```

Every part of every component also takes a style of its own (`rowStyle`, `countdownStyle`, `swatchStyle`, …),
which goes over the theme, and `useTheme()` gives your own components the same theme. The
[theming guide](guides/theming.md) lists every token with its default values and shows custom fonts, right-to-left
layouts and two worked examples.

## Licence

MIT
