# Getting started

This guide puts today's prayer times for one place on a screen, then adds the next-prayer card, the Hijri date
and a theme. It takes a React Native app (0.73 or later, Expo or not) or a react-native-web one.

## Install

```sh
npm install @istaqem/ui @istaqem/prayer
```

`@istaqem/ui` draws; `@istaqem/prayer` works the times out. There is nothing native to link and nothing to add to
your Babel or Metro configuration.

## Today's prayer times

A place is its coordinates and, so that the times read on its own clock wherever the phone is, its time zone.
`computeDay` gives the six times of the day an instant falls on; `PrayerTimesList` shows them.

```tsx
import { computeDay, defaultMethodFor } from '@istaqem/prayer';
import { PrayerTimesList } from '@istaqem/ui';
import { View } from 'react-native';

const algiers = { latitude: 36.7538, longitude: 3.0588, country: 'DZ', timeZone: 'Africa/Algiers' };
// The method the country's authority follows (Algeria's ministry here), and the high-latitude rule.
const settings = { ...defaultMethodFor(algiers.country), highLatitude: 'auto' as const };

export default function PrayerTimesScreen() {
  const day = computeDay(algiers, settings, new Date());
  return (
    <View style={{ flex: 1, padding: 16 }}>
      <PrayerTimesList times={day.times} timeZone={algiers.timeZone} />
    </View>
  );
}
```

That is the whole screen: a card with Fajr, Sunrise, Dhuhr, Asr, Maghrib and Isha and their times, light or dark
with the phone.

## The next prayer, live

`currentAndNext` gives the day's times and the prayer to come. Keep it in state, give `next` to both components,
and let the card tell you when the time has come so you can work out the following one.

```tsx
import { currentAndNext, defaultMethodFor } from '@istaqem/prayer';
import { HijriDateText, NextPrayerCard, PrayerTimesList, useTheme } from '@istaqem/ui';
import { useState } from 'react';
import { ScrollView } from 'react-native';

const algiers = { latitude: 36.7538, longitude: 3.0588, country: 'DZ', timeZone: 'Africa/Algiers' };
const settings = { ...defaultMethodFor(algiers.country), highLatitude: 'auto' as const };

export default function TodayScreen() {
  const { colors, spacing } = useTheme();
  const [live, setLive] = useState(() => currentAndNext(algiers, settings));
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ gap: spacing.lg, padding: spacing.lg }}>
      <HijriDateText />
      <NextPrayerCard next={live.next} timeZone={algiers.timeZone} onElapsed={() => setLive(currentAndNext(algiers, settings))} />
      <PrayerTimesList times={live.today.times} next={live.next.key} timeZone={algiers.timeZone} />
    </ScrollView>
  );
}
```

`useTheme()` is the theme the components wear: here it paints the screen behind them and spaces them out, so the
screen changes with the theme too.

## In Arabic, or in your language

`lang="ar"` switches the built-in words to Arabic and lays the component out right to left. For another language,
pass your own words:

```tsx
import type { DayTimes } from '@istaqem/prayer';
import { HijriDateText, PrayerTimesList } from '@istaqem/ui';
import { View } from 'react-native';

const turkish = { fajr: 'İmsak', sunrise: 'Güneş', dhuhr: 'Öğle', asr: 'İkindi', maghrib: 'Akşam', isha: 'Yatsı' };
const clock24 = (time: Date) => time.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });

export default function Languages({ day }: { day: DayTimes }) {
  return (
    <View style={{ gap: 16 }}>
      <HijriDateText lang="ar" />
      <PrayerTimesList times={day.times} lang="ar" />
      <PrayerTimesList times={day.times} labels={turkish} formatTime={clock24} />
    </View>
  );
}
```

## Make it yours

Wrap the screen (or the whole app) in a `ThemeProvider` and change what you like:

```tsx
import { ThemeProvider } from '@istaqem/ui';
import type { ReactNode } from 'react';

const theme = {
  light: { colors: { accent: '#1D4ED8', accentSoft: 'rgba(29,78,216,0.10)' }, radii: { card: 12 } },
  dark: { colors: { accent: '#93C5FD', accentSoft: 'rgba(147,197,253,0.16)', onAccent: '#0B1B3F' }, radii: { card: 12 } },
};

export default function App({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}
```

The [theming guide](theming.md) has every token, custom fonts and complete examples.
