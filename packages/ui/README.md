# @istaqem/ui

The components of [Istaqem](https://istaqem.com) for React Native: prayer times, the Hijri date, tajweed-coloured
Quran text and the Qibla, drawn from the app and driven by the `@istaqem` packages. They wear a theme you can
change down to the last colour.

- **Five components:** `PrayerTimesList`, `NextPrayerCard` (with a live countdown), `HijriDateText`, `TajweedText`
  with its `TajweedLegend`, and `QiblaArrow`.
- **Themeable:** colours, tajweed colours, fonts, sizes, spacing and corners in one typed `Theme`. Light and dark
  defaults, `createTheme` for your own, `ThemeProvider` to apply it, and a style prop on every part of every
  component for one-off changes.
- **Installs anywhere:** only `View` and `Text`. No SVG, no animation library, no native code, so it also runs on
  react-native-web.
- **Right-to-left and accessible:** Arabic names are built in and lay the components out right to left; rows are
  read as phrases, the countdown is a timer, the Qibla dial is one described picture.

## Install

```sh
npm install @istaqem/ui
```

React 18 or later and React Native 0.73 or later are peer dependencies. `@istaqem/prayer`, `@istaqem/hijri` and
`@istaqem/tajweed` come with it; add the ones you call yourself (`@istaqem/prayer`, in the example below) to your
own dependencies.

## Use

```tsx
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
      <HijriDateText />
      <NextPrayerCard next={live.next} timeZone={algiers.timeZone} onElapsed={() => setLive(currentAndNext(algiers, settings))} />
      <PrayerTimesList times={live.today.times} next={live.next.key} timeZone={algiers.timeZone} />
    </View>
  );
}
```

No provider is needed: the components wear the light or the dark default theme, following the phone. The
[getting started guide](guides/getting-started.md) builds this screen step by step.

## Components

| Component         | Shows                                                        | Driven by                      |
| ----------------- | ------------------------------------------------------------ | ------------------------------ |
| `PrayerTimesList` | The day's six times in a card, the next one highlighted      | `computeDay`, `currentAndNext` |
| `NextPrayerCard`  | The next prayer, its time and a countdown, on the accent     | `currentAndNext`               |
| `HijriDateText`   | A day in the Umm al-Qura calendar, in five languages         | `hijriFor`                     |
| `TajweedText`     | A verse of the Hafs text with its letters in tajweed colours | `tajweedSpans`                 |
| `TajweedLegend`   | The key to the tajweed colours                               | `TAJWEED_RULES`                |
| `QiblaArrow`      | An arrow to the Kaaba on a dial, turning with a heading      | `qiblaBearing`                 |

```tsx
import { QiblaArrow, TajweedLegend, TajweedText } from '@istaqem/ui';
import { View } from 'react-native';

export default function More({ heading }: { heading?: number }) {
  return (
    <View style={{ gap: 24, padding: 16 }}>
      <TajweedText surah={112} ayah={2} text={'ٱللَّهُ ٱلصَّمَدُ'} />
      <TajweedLegend />
      <QiblaArrow place={{ latitude: 36.7538, longitude: 3.0588 }} heading={heading} />
    </View>
  );
}
```

- **Words.** Prayer names, the card's heading and the legend come in English and Arabic (`lang="ar"`). For any
  other language pass your own with `labels` (and `title` on the card). `HijriDateText` knows its month names in
  English, French, Spanish, Russian and Arabic.
- **Times.** They are written by `Intl` the way the phone's language does, on the clock of the `timeZone` you
  pass. `formatTime` (and `formatCountdown`, `formatNumber`, `formatBearing`) replace that: 24-hour clocks,
  Arabic-Indic digits, your own wording.
- **The countdown** reads the clock once a second and stops its timer when the card unmounts. Pass `now` to drive
  it from your own clock (no timer is started), and use `onElapsed` to move on to the following prayer.
- **The Qibla** arrow reads no sensor. Without `heading` north is at the top, as on a map; with the compass
  heading of your platform (true north: add `magneticDeclination` from `@istaqem/prayer`) the dial turns with the
  phone. The arrow changes from gold to the accent colour within 5° of the Qibla.
- **Tajweed** colours only the King Fahd Complex Uthmanic Hafs text, like `@istaqem/tajweed`. Set that font as
  `typography.fontFamily.quran`. On Android, check your font on a device: some versions of React Native break the
  joining of Arabic letters where the colour changes inside a word.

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
