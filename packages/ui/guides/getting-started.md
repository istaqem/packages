# Getting started

This guide puts today's prayer times for one place on a screen, then adds the next-prayer card, the Hijri date
and a theme. It takes a React Native app (0.73 or later, Expo or not) or a react-native-web one.

## Install

```sh
npm install @istaqem/ui
```

That is all the package needs: React and React Native are its only peers, and there is nothing native to link and
nothing to add to your Babel or Metro configuration.

**Data in, pixels out.** The components draw the values you hand them: a table of times, a Hijri date, a bearing
in degrees. They compute nothing and import no other package, so the values can come from anywhere: your server,
another library, or the sibling `@istaqem` packages, whose results fit the props as they are. The examples below
use those:

```sh
npm install @istaqem/prayer @istaqem/hijri
```

## Today's prayer times

`PrayerTimesList` takes the day's six times, by name. Here they are written out, to show there is nothing else
to it:

```tsx
import { PrayerTimesList } from '@istaqem/ui';
import { View } from 'react-native';

// Algiers, 5 December 2026.
const times = {
  fajr: new Date('2026-12-05T05:13:00Z'),
  sunrise: new Date('2026-12-05T06:45:00Z'),
  dhuhr: new Date('2026-12-05T11:40:00Z'),
  asr: new Date('2026-12-05T14:13:00Z'),
  maghrib: new Date('2026-12-05T16:34:00Z'),
  isha: new Date('2026-12-05T17:58:00Z'),
};

export default function PrayerTimesScreen() {
  return (
    <View style={{ flex: 1, padding: 16 }}>
      <PrayerTimesList times={times} next="asr" timeZone="Africa/Algiers" />
    </View>
  );
}
```

That is the whole screen: a card with Fajr, Sunrise, Dhuhr, Asr, Maghrib and Isha and their times, light or dark
with the phone. `timeZone` makes the times read on the place's clock wherever the phone is.

In a real app the times are computed. `computeDay` of `@istaqem/prayer` returns them in the shape the list takes:

```tsx
import { computeDay, defaultMethodFor } from '@istaqem/prayer';
import { PrayerTimesList } from '@istaqem/ui';
import { View } from 'react-native';

const algiers = { latitude: 36.7538, longitude: 3.0588, country: 'DZ', timeZone: 'Africa/Algiers' };
// The method the country's authority follows (Algeria's ministry here), and the high-latitude rule.
const settings = { ...defaultMethodFor(algiers.country), highLatitude: 'auto' as const };

export default function ComputedTimesScreen() {
  const day = computeDay(algiers, settings, new Date());
  return (
    <View style={{ flex: 1, padding: 16 }}>
      <PrayerTimesList times={day.times} timeZone={algiers.timeZone} />
    </View>
  );
}
```

## The next prayer, live

`currentAndNext` gives the day's times, the prayer whose time it is, and the prayer to come. Keep it in state,
hand its parts to the components, and let the card tell you when the time has come so you can work out the
following one.

```tsx
import { hijriFor } from '@istaqem/hijri';
import { currentAndNext, defaultMethodFor } from '@istaqem/prayer';
import { HijriDateText, NextPrayerCard, PrayerProgress, PrayerTimesList, useTheme } from '@istaqem/ui';
import { useState } from 'react';
import { ScrollView } from 'react-native';

const algiers = { latitude: 36.7538, longitude: 3.0588, country: 'DZ', timeZone: 'Africa/Algiers' };
const settings = { ...defaultMethodFor(algiers.country), highLatitude: 'auto' as const };

export default function TodayScreen() {
  const { colors, spacing } = useTheme();
  const [live, setLive] = useState(() => currentAndNext(algiers, settings));
  const refresh = () => setLive(currentAndNext(algiers, settings));
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ gap: spacing.lg, padding: spacing.lg }}>
      <HijriDateText date={hijriFor(new Date())} />
      <NextPrayerCard next={live.next} timeZone={algiers.timeZone} onElapsed={refresh} />
      <PrayerProgress current={live.current} currentStart={live.currentStart} next={live.next} timeZone={algiers.timeZone} />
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
import { HijriDateText, type PrayerKey, PrayerTimesList } from '@istaqem/ui';
import { View } from 'react-native';

const turkish = { fajr: 'İmsak', sunrise: 'Güneş', dhuhr: 'Öğle', asr: 'İkindi', maghrib: 'Akşam', isha: 'Yatsı' };
const clock24 = (time: Date) => time.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });

export default function Languages({ times }: { times: Record<PrayerKey, Date> }) {
  return (
    <View style={{ gap: 16 }}>
      <HijriDateText date={{ year: 1448, month: 9, day: 1 }} lang="ar" />
      <PrayerTimesList times={times} lang="ar" />
      <PrayerTimesList times={times} labels={turkish} formatTime={clock24} />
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

## What to read next

- The [component guide](choosing-a-function.md): which component for which job, and the mistakes to avoid.
- The [theming guide](theming.md): every token, custom fonts and complete examples.
- [In the Istaqem app](in-the-app.md): how the app this package comes from uses it.
