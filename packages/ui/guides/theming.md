# Theming

Every component of `@istaqem/ui` draws itself from a theme: one typed object with the colours, the tajweed
colours, the corners, the spacing and the type. This guide shows how to change it, from one colour to a whole
design system.

A component looks for its look in three places, nearest first:

1. the style you give one of its parts (`rowStyle`, `countdownStyle`, …);
2. the theme of the nearest `ThemeProvider` above it;
3. the default theme: `lightTheme` or `darkTheme`, following the phone's colour scheme.

So nothing has to be set up. You add a provider when you want your own look, and a style when one component in
one place should differ.

## Change a few things

Give `ThemeProvider` only what you want to change. The rest comes from the default for the phone's colour scheme,
so the screen still follows light and dark.

```tsx
import { ThemeProvider } from '@istaqem/ui';
import type { ReactNode } from 'react';

const theme = {
  colors: { accent: '#7C3AED', accentSoft: 'rgba(124,58,237,0.12)' },
  radii: { card: 12 },
};

export default function App({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}
```

Define the object outside the component (or with `useMemo`): the provider makes a new theme only when it is given
a new object, and every component under it draws again when it does.

## Token reference

The keys of a `Theme`, what each one draws, and the values of `lightTheme` and `darkTheme`. Colours are any colour
string React Native accepts; sizes are points.

| Token                             | What it draws                                                                                        | Light                    | Dark                     |
| --------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------ |
| `scheme`                          | Which default `createTheme` starts from; for your own code to read                                   | `'light'`                | `'dark'`                 |
| `colors.background`               | Your screen behind the components (they never paint it)                                              | `#F6F8F6`                | `#000000`                |
| `colors.card`                     | The prayer list's card, the Qibla dial, `Card`, the prayer progress card                             | `#FFFFFF`                | `#1C1C1E`                |
| `colors.cardBorder`               | The line around a card                                                                               | `transparent`            | `transparent`            |
| `colors.text`                     | Prayer names and times, the verse, the legend's words, days, the tasbih count, surah names           | `#000000`                | `#FFFFFF`                |
| `colors.textSecondary`            | The Hijri date, Sunrise in the list, the Qibla bearing, the second line of a surah row               | `rgba(60,60,67,0.6)`     | `rgba(235,235,245,0.6)`  |
| `colors.textTertiary`             | The east, south and west marks of the Qibla dial, weekday headings, unlit tasbih beads               | `rgba(60,60,67,0.3)`     | `rgba(235,235,245,0.3)`  |
| `colors.separator`                | The hairlines between rows, the rim of the Qibla dial, `Divider`                                     | `rgba(60,60,67,0.18)`    | `rgba(84,84,88,0.6)`     |
| `colors.fill`                     | The track of a progress bar                                                                          | `rgba(120,120,128,0.12)` | `rgba(120,120,128,0.24)` |
| `colors.accent`                   | The next-prayer card, the next prayer in the list, today in the month grid, lit beads, progress      | `#0B7A5E`                | `#34C79A`                |
| `colors.accentSoft`               | The row behind the next prayer, the chosen day, a surah badge                                        | `rgba(11,122,94,0.12)`   | `rgba(52,199,154,0.16)`  |
| `colors.onAccent`                 | Everything written on the next-prayer card, today's number in the month grid                         | `#FFFFFF`                | `#00261B`                |
| `colors.gold`                     | The Qibla arrow while you are turned away, the verse marker, marked days                             | `#B8860B`                | `#E3B341`                |
| `colors.goldSoft`                 | The wash behind a marked day of the month grid and a gold surah badge                                | `rgba(184,134,11,0.14)`  | `rgba(227,179,65,0.16)`  |
| `colors.danger`                   | The north mark of the Qibla dial                                                                     | `#FF3B30`                | `#FF453A`                |
| `tajweed.maddLazim`               | Necessary madd, 6 counts                                                                             | `#A0001C`                | `#FF5C70`                |
| `tajweed.maddWajib`               | Obligatory madd, 4 to 5 counts                                                                       | `#E2262F`                | `#FF8A7A`                |
| `tajweed.maddJaiz`                | Permissible madd, 2, 4 or 5 counts                                                                   | `#EA7A0C`                | `#FFB45E`                |
| `tajweed.ghunnah`                 | Ghunnah: ikhfa, idgham, iqlab                                                                        | `#17913A`                | `#5FD47E`                |
| `tajweed.silent`                  | Letters that are not pronounced                                                                      | `#9C9A94`                | `#8E8E93`                |
| `tajweed.tafkhim`                 | Heavy raa                                                                                            | `#1C3D9E`                | `#86A8FF`                |
| `tajweed.qalqalah`                | Qalqalah                                                                                             | `#2C97D3`                | `#6CCBFF`                |
| `radii.card`                      | Corners of the cards                                                                                 | `20`                     | `20`                     |
| `radii.cell`                      | Corners of a day of the month grid                                                                   | `10`                     | `10`                     |
| `spacing.xs`                      | Between the lines of the next-prayer card; between the legend's rows                                 | `4`                      | `4`                      |
| `spacing.sm`                      | Between a legend dot and its words; between the Qibla dial and its bearing; inside the progress card | `8`                      | `8`                      |
| `spacing.md`                      | Above and below a row; between the parts of a row                                                    | `12`                     | `12`                     |
| `spacing.lg`                      | At the sides of a row; inside `Card`                                                                 | `16`                     | `16`                     |
| `spacing.xl`                      | Inside the next-prayer card                                                                          | `20`                     | `20`                     |
| `typography.fontFamily.regular`   | Ordinary text                                                                                        | system font              | system font              |
| `typography.fontFamily.medium`    | The next prayer in the list, the heading and the name on the card (falls back to `regular`)          | system font              | system font              |
| `typography.fontFamily.bold`      | The countdown (falls back to `regular`)                                                              | system font              | system font              |
| `typography.fontFamily.arabic`    | Arabic names, the Hijri date and the legend in Arabic (falls back to the three above)                | system font              | system font              |
| `typography.fontFamily.quran`     | The verse of `TajweedText`, the verse marker, a surah's Arabic name (falls back to `arabic`)         | system font              | system font              |
| `typography.fontWeight.regular`   | The weight asked of the font for ordinary text                                                       | `'400'`                  | `'400'`                  |
| `typography.fontWeight.medium`    | … for emphasised text                                                                                | `'600'`                  | `'600'`                  |
| `typography.fontWeight.bold`      | … for the countdown                                                                                  | `'700'`                  | `'700'`                  |
| `typography.fontSize.caption`     | The heading of the next-prayer card, weekday headings                                                | `12`                     | `12`                     |
| `typography.fontSize.footnote`    | The Hijri date, the legend, the Qibla bearing                                                        | `13`                     | `13`                     |
| `typography.fontSize.subheadline` | The words under the tasbih count, the number in a surah badge                                        | `15`                     | `15`                     |
| `typography.fontSize.callout`     | The days of the month grid                                                                           | `16`                     | `16`                     |
| `typography.fontSize.body`        | Rows of the prayer list, the time on the card, a surah's name                                        | `17`                     | `17`                     |
| `typography.fontSize.title`       | The prayer's name on the card, `Title`, a surah's Arabic name                                        | `22`                     | `22`                     |
| `typography.fontSize.display`     | The countdown; the tasbih count is 1.9 times this                                                    | `40`                     | `40`                     |
| `typography.fontSize.quran`       | The verse                                                                                            | `26`                     | `26`                     |
| `typography.lineHeight.text`      | Line height of interface text, as a multiple of its size                                             | `1.35`                   | `1.35`                   |
| `typography.lineHeight.quran`     | Line height of the verse, as a multiple of its size                                                  | `1.9`                    | `1.9`                    |

Corners, spacing and type are the same in both defaults; only colours differ. A font family left unset is the
system font.

## createTheme

`createTheme(overrides, base?)` returns a complete `Theme`: `base` with your changes laid over it at any depth.
Without a base it starts from `lightTheme`, or from `darkTheme` when the changes say `scheme: 'dark'`. Nothing is
modified, so themes can be built on one another.

```ts
import { createTheme, darkTheme } from '@istaqem/ui';

const brand = createTheme({ colors: { accent: '#0F766E', accentSoft: 'rgba(15,118,110,0.12)' } });
const brandNight = createTheme({ colors: { accent: '#5EEAD4', accentSoft: 'rgba(94,234,212,0.16)', onAccent: '#042F2E' } }, darkTheme);
const brandCompact = createTheme({ spacing: { md: 8, lg: 12 }, typography: { fontSize: { body: 15 } } }, brand);

brand.colors.text; // '#000000': kept from lightTheme
brandNight.colors.text; // '#FFFFFF': kept from darkTheme
brandCompact.colors.accent; // '#0F766E': kept from brand
```

A whole theme given to `ThemeProvider` is used as it is, whatever the phone's colour scheme. Use it when your app
has one look, or decides between light and dark by itself.

## Light and dark

Give the provider `{ light, dark }` and it shows the one that matches the phone, changing when the phone does.
Each side is a whole theme or just changes: changes on the `light` side go over `lightTheme`, on the `dark` side
over `darkTheme`. A side you leave out is the default theme.

```tsx
import { createTheme, darkTheme, ThemeProvider } from '@istaqem/ui';
import type { ReactNode } from 'react';

const themes = {
  light: { colors: { accent: '#B91C1C', accentSoft: 'rgba(185,28,28,0.10)' } },
  dark: createTheme({ colors: { accent: '#FCA5A5', accentSoft: 'rgba(252,165,165,0.16)', onAccent: '#450A0A' } }, darkTheme),
};

export default function App({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={themes}>{children}</ThemeProvider>;
}
```

If your app has its own light and dark switch, do not use the pair: pick the theme yourself and pass it whole.

```tsx
import { createTheme, darkTheme, lightTheme, ThemeProvider } from '@istaqem/ui';
import type { ReactNode } from 'react';

const day = createTheme({ colors: { accent: '#B91C1C' } }, lightTheme);
const night = createTheme({ colors: { accent: '#FCA5A5', onAccent: '#450A0A' } }, darkTheme);

export default function App({ dark, children }: { dark: boolean; children: ReactNode }) {
  return <ThemeProvider theme={dark ? night : day}>{children}</ThemeProvider>;
}
```

## One part of the screen

Providers nest. An inner provider given a few changes lays them over the theme of the provider above it, for its
own part of the screen only.

```tsx
import { tajweedSpans } from '@istaqem/tajweed';
import { TajweedLegend, TajweedText, ThemeProvider } from '@istaqem/ui';
import { View } from 'react-native';

// Surah al-Ikhlas, verse 2, cut into its coloured runs once.
const spans = tajweedSpans(112, 2, 'ٱللَّهُ ٱلصَّمَدُ');

// A key re-tuned for red-green colour blindness, for the reader only.
const deutan = { tajweed: { maddLazim: '#7B0F55', maddWajib: '#B70A10', maddJaiz: '#DA7000', ghunnah: '#1C7C5B' } };
const unchanged = {};

export default function Reader({ colourBlind }: { colourBlind: boolean }) {
  return (
    <ThemeProvider theme={colourBlind ? deutan : unchanged}>
      <View style={{ gap: 16 }}>
        <TajweedText spans={spans} />
        <TajweedLegend />
      </View>
    </ThemeProvider>
  );
}
```

## One component, one place

Every part of every component takes a style, which goes over the theme. Use it for a one-off; reach for the theme
when the change should hold everywhere.

| Component                               | Its parts                                                                                  |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| `PrayerTimesList`                       | `style` (the card), `rowStyle`, `nextRowStyle`, `labelStyle`, `timeStyle`, `nextTextStyle` |
| `NextPrayerCard`                        | `style` (the card), `titleStyle`, `nameStyle`, `timeStyle`, `countdownStyle`               |
| `HijriDateText`                         | `style`, and every other prop of `Text`                                                    |
| `TajweedText`                           | `style`, `ruleStyles` (a style per tajweed rule), and every other prop of `Text`           |
| `TajweedLegend`                         | `style`, `rowStyle`, `swatchStyle`, `labelStyle`                                           |
| `QiblaArrow`                            | `style`, `dialStyle`, `needleStyle`, `labelStyle`                                          |
| `PrayerProgress`                        | `style` (the card), `nameStyle`, `countdownStyle`, `barStyle`, `detailStyle`               |
| `HijriMonthGrid`                        | `style`, `weekdayStyle`, `dayStyle`, `dayTextStyle`, `dayNoteStyle`                        |
| `TasbihCounter`                         | `style`, `beadStyle`, `litBeadStyle`, `countStyle`, `captionStyle`                         |
| `SurahRow`                              | `style`, `nameStyle`, `detailStyle`, `arabicNameStyle`                                     |
| `SurahBadge`                            | `style`, `textStyle`                                                                       |
| `VerseMarker`                           | `style`, and every other prop of `Text`                                                    |
| `Card`, `Row`, `Divider`, `ProgressBar` | `style`, and every other prop of `View` (`Row` also has `contentStyle`)                    |
| `Title`                                 | `style`, and every other prop of `Text`                                                    |

```tsx
import { NextPrayerCard, type PrayerKey, PrayerTimesList, type TajweedSpan, TajweedText } from '@istaqem/ui';
import { View } from 'react-native';

interface Props {
  times: Record<PrayerKey, Date>;
  next: { key: PrayerKey; time: Date };
  spans: TajweedSpan[];
}

export default function OneOffs({ times, next, spans }: Props) {
  return (
    <View style={{ gap: 16 }}>
      {/* A flat list with no card around it, and a bold next prayer. */}
      <PrayerTimesList
        times={times}
        next={next.key}
        style={{ backgroundColor: 'transparent', borderRadius: 0 }}
        rowStyle={{ paddingHorizontal: 0 }}
        nextRowStyle={{ backgroundColor: 'transparent' }}
        nextTextStyle={{ fontWeight: '800' }}
      />
      {/* A dark card with an amber countdown. */}
      <NextPrayerCard next={next} style={{ backgroundColor: '#0F172A' }} countdownStyle={{ color: '#FBBF24' }} />
      {/* Silent letters faded instead of grey; the verse centred. */}
      <TajweedText spans={spans} style={{ textAlign: 'center' }} ruleStyles={{ silent: { opacity: 0.45 } }} />
    </View>
  );
}
```

## Fonts

The defaults use the system font. `typography.fontFamily` has five slots: `regular`, `medium` and `bold` for
interface text, `arabic` for Arabic interface text, and `quran` for the verse.

Load the font files the way your app already does (`expo-font`, or assets linked into the native projects), then
name the families in the theme. Most custom fonts in React Native are one file per weight, each with its own
family name: give each emphasis its family, and set the three weights to `'normal'` so the system does not embolden
a file that is already bold.

```tsx
import { ThemeProvider } from '@istaqem/ui';
import { useFonts } from 'expo-font';
import type { ReactNode } from 'react';

const theme = {
  typography: {
    fontFamily: {
      regular: 'Inter_400Regular',
      medium: 'Inter_600SemiBold',
      bold: 'Inter_700Bold',
      arabic: 'ReadexPro_400Regular',
      quran: 'UthmanicHafs',
    },
    fontWeight: { regular: 'normal', medium: 'normal', bold: 'normal' } as const,
    // Arabic interface fonts with deep tails (ح ع ي) need taller lines than Latin ones.
    lineHeight: { text: 1.5, quran: 2 },
  },
};

export default function App({ children }: { children: ReactNode }) {
  const [loaded] = useFonts({
    Inter_400Regular: require('./assets/fonts/Inter_400Regular.ttf'),
    Inter_600SemiBold: require('./assets/fonts/Inter_600SemiBold.ttf'),
    Inter_700Bold: require('./assets/fonts/Inter_700Bold.ttf'),
    ReadexPro_400Regular: require('./assets/fonts/ReadexPro_400Regular.ttf'),
    // The King Fahd Complex's Hafs font (UthmanicHafs_v18.ttf), from fonts.qurancomplex.gov.sa.
    UthmanicHafs: require('./assets/fonts/UthmanicHafs_v18.ttf'),
  });
  if (!loaded) return null;
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}
```

A font family that carries all its weights in one name (a variable font, or a system family such as `'Georgia'`)
only needs `regular`, with the weights left as they are (`'400'`, `'600'`, `'700'`).

**The Quran font matters.** `TajweedText` colours the King Fahd Complex Uthmanic Hafs text, whose marks (the
small high letters, the open tanween) are drawn properly only by the Complex's own font or one made for that text.
The system's Arabic font shows boxes or misplaced marks for some of them. Set `typography.fontFamily.quran`, give
`lineHeight.quran` room (1.9 to 2.2), and check Android on a device: some versions of React Native break the
joining of letters where the colour changes inside a word.

## Right to left

- `lang="ar"` on `PrayerTimesList`, `NextPrayerCard`, `PrayerProgress`, `HijriMonthGrid` and `TajweedLegend` lays
  that component out right to left
  and uses the `arabic` font, whatever the app's direction: an Arabic card inside an English app reads correctly.
- In any other language the components follow the app. In an app laid out right to left (`I18nManager.isRTL`, or
  `dir="rtl"` on the web) they mirror by themselves: their styles only use start and end, never left and right.
- `direction="rtl"` or `direction="ltr"` forces one, e.g. for Persian or Urdu words passed through `labels`.
- `TajweedText` is always written right to left, and so is `HijriDateText` in Arabic.
- `ProgressBar` fills from the start side, and `Row` puts `leading` at the start side: both mirror.
- `QiblaArrow` and `TasbihCounter` never mirror: east stays on the right of a compass, and the beads light up
  clockwise.

```tsx
import { type PrayerKey, PrayerTimesList } from '@istaqem/ui';

const urdu = { fajr: 'فجر', sunrise: 'طلوع آفتاب', dhuhr: 'ظہر', asr: 'عصر', maghrib: 'مغرب', isha: 'عشاء' };

export default function UrduTimes({ times }: { times: Record<PrayerKey, Date> }) {
  return <PrayerTimesList times={times} labels={urdu} direction="rtl" labelStyle={{ fontFamily: 'NotoNastaliqUrdu' }} />;
}
```

## Your own components in the same theme

`useTheme()` returns the theme in force where it is called, so the rest of your screen can match. `Card`,
`Title`, `Row` and `Divider` are the pieces the package's own components are made of, and `textStyle` gives any
`Text` of yours the theme's font, size and line.

```tsx
import { Card, Divider, Row, textStyle, Title, useTheme } from '@istaqem/ui';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

export default function Section({ title, children }: { title: string; children?: ReactNode }) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  return (
    <View style={{ gap: spacing.sm, padding: spacing.lg, backgroundColor: colors.background }}>
      <Title size="footnote" tone="secondary">
        {title}
      </Title>
      <Card flush>
        <Row trailing={<Text style={[textStyle(theme, 'body'), { color: colors.textSecondary }]}>Hafs</Text>}>
          <Title size="body" weight="regular">
            Reading
          </Title>
        </Row>
        <Divider inset />
        {children}
      </Card>
    </View>
  );
}
```

## Worked example: emerald and gold

A brand with a deep emerald, a gold second colour, square-ish cards and a serif face, in light and dark.

```tsx
import { hijriFor } from '@istaqem/hijri';
import { currentAndNext, defaultMethodFor, qiblaBearing } from '@istaqem/prayer';
import {
  createTheme,
  darkTheme,
  HijriDateText,
  lightTheme,
  NextPrayerCard,
  PrayerTimesList,
  QiblaArrow,
  ThemeProvider,
  useTheme,
} from '@istaqem/ui';
import { useState } from 'react';
import { ScrollView } from 'react-native';

const shape = {
  radii: { card: 10 },
  typography: { fontFamily: { regular: 'Georgia' }, fontSize: { display: 44 } },
};

const emerald = createTheme(
  {
    ...shape,
    colors: {
      background: '#F3F7F4',
      accent: '#065F46',
      accentSoft: 'rgba(6,95,70,0.10)',
      onAccent: '#FDF6E3',
      gold: '#B7791F',
      cardBorder: 'rgba(6,95,70,0.14)',
    },
  },
  lightTheme,
);

const emeraldNight = createTheme(
  {
    ...shape,
    colors: {
      background: '#04130E',
      card: '#0B2018',
      accent: '#34D399',
      accentSoft: 'rgba(52,211,153,0.14)',
      onAccent: '#022C22',
      gold: '#F6C453',
      cardBorder: 'rgba(52,211,153,0.16)',
    },
  },
  darkTheme,
);

const makkah = { latitude: 21.4225, longitude: 39.8262, country: 'SA', timeZone: 'Asia/Riyadh' };
const algiers = { latitude: 36.7538, longitude: 3.0588 };
const settings = { ...defaultMethodFor(makkah.country), highLatitude: 'auto' as const };
const qibla = qiblaBearing(algiers);

function Screen() {
  const { colors, spacing } = useTheme();
  const [live, setLive] = useState(() => currentAndNext(makkah, settings));
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ gap: spacing.lg, padding: spacing.lg }}>
      <HijriDateText date={hijriFor(new Date())} style={{ color: colors.gold }} />
      <NextPrayerCard next={live.next} timeZone={makkah.timeZone} onElapsed={() => setLive(currentAndNext(makkah, settings))} />
      <PrayerTimesList times={live.today.times} next={live.next.key} timeZone={makkah.timeZone} />
      <QiblaArrow bearing={qibla} />
    </ScrollView>
  );
}

const themes = { light: emerald, dark: emeraldNight };

export default function EmeraldApp() {
  return (
    <ThemeProvider theme={themes}>
      <Screen />
    </ThemeProvider>
  );
}
```

What changed, and why:

- `accent` and `onAccent` go together: the next-prayer card is `accent` with `onAccent` written on it. A dark
  accent wants a light `onAccent`, and the pale accent of the dark theme a dark one.
- `accentSoft` is the accent at 10 to 16% opacity: the row behind the next prayer.
- `gold` is the Qibla arrow until you face the Kaaba; `useTheme()` also lends it to the Hijri date here. When you
  change it, change `goldSoft` (the wash behind a marked day of `HijriMonthGrid`) with it.
- `cardBorder` gives the list a hairline the defaults do not have.
- The shape (corners and type) is shared by both themes, so it is written once and spread into each.

## Worked example: match your design system

Your app already has tokens. Map them to a `Theme` once, in one function, and give the result to the provider:
the components then follow your tokens, your dark mode and your fonts without another line.

```tsx
import { createTheme, darkTheme, lightTheme, type Theme, ThemeProvider } from '@istaqem/ui';
import { type ReactNode, useMemo } from 'react';

/** Your design system, as your app has it. */
export interface Tokens {
  mode: 'light' | 'dark';
  palette: {
    page: string;
    surface: string;
    outline: string;
    ink: string;
    inkMuted: string;
    inkFaint: string;
    primary: string;
    onPrimary: string;
    warning: string;
    error: string;
  };
  radius: { medium: number };
  space: (step: number) => number;
  font: { body: string; bodyStrong: string; heading: string };
}

/** A six-digit hex colour with an opacity, for the washes: behind the next prayer, behind a marked day. */
const alpha = (hex: string, opacity: number) =>
  hex +
  Math.round(opacity * 255)
    .toString(16)
    .padStart(2, '0');

export function toUiTheme(tokens: Tokens): Theme {
  const { palette } = tokens;
  return createTheme(
    {
      colors: {
        background: palette.page,
        card: palette.surface,
        cardBorder: palette.outline,
        separator: palette.outline,
        fill: alpha(palette.inkMuted, 0.12),
        text: palette.ink,
        textSecondary: palette.inkMuted,
        textTertiary: palette.inkFaint,
        accent: palette.primary,
        accentSoft: alpha(palette.primary, 0.12),
        onAccent: palette.onPrimary,
        gold: palette.warning,
        goldSoft: alpha(palette.warning, 0.14),
        danger: palette.error,
      },
      radii: { card: tokens.radius.medium, cell: tokens.radius.medium / 2 },
      spacing: { xs: tokens.space(1), sm: tokens.space(2), md: tokens.space(3), lg: tokens.space(4), xl: tokens.space(5) },
      typography: {
        fontFamily: { regular: tokens.font.body, medium: tokens.font.bodyStrong, bold: tokens.font.heading },
        fontWeight: { regular: 'normal', medium: 'normal', bold: 'normal' },
      },
      // The tajweed colours are left alone: they are the key of the printed mushafs, tuned for each scheme.
    },
    tokens.mode === 'dark' ? darkTheme : lightTheme,
  );
}

export default function UiTheme({ tokens, children }: { tokens: Tokens; children?: ReactNode }) {
  const theme = useMemo(() => toUiTheme(tokens), [tokens]);
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}
```

This is how the Istaqem app itself wears the package: its thirteen themes, each light and dark, pass through one
such function, and every `@istaqem/ui` component in the app follows the theme the user picked.

## Checklist

- `onAccent` on `accent`, and `text` on `card`, should reach a contrast of 4.5 to 1.
- `accent` on `accentSoft` over `card` is the next prayer's row: check it in both schemes.
- Each tajweed colour has to be told from `text` and from its neighbours on your `card` or page colour. If you
  change the page under a verse, check the key again.
- Try the longest words you will show (a translated prayer name, "Jumada al-Akhirah") at your font and size:
  names stay on one line and are cut with an ellipsis rather than wrapped.
- Turn the phone to dark mode, and your app to Arabic, before you ship.
