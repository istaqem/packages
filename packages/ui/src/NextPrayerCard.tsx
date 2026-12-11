import { useEffect } from 'react';
import { type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';

import { useClock } from './clock';
import { formatClock, formatCountdown as defaultCountdown } from './format';
import { directionOf, type LabelLang, NEXT_PRAYER_TITLE, PRAYER_NAMES } from './labels';
import { textStyle } from './theme';
import { useTheme } from './ThemeProvider';
import type { PrayerKey } from './types';

/** The props of {@link NextPrayerCard}. */
export interface NextPrayerCardProps {
  /** The prayer to come and its instant: `{ key, time }`, as `currentAndNext(…).next` of `@istaqem/prayer` returns it. */
  next: { key: PrayerKey; time: Date };
  /**
   * The instant to count down from. Left out, the card reads the clock and counts down by itself, second by
   * second. Given, it shows the time left from that instant and starts no timer: for tests, screenshots, or an
   * app that already has a clock of its own.
   */
  now?: Date;
  /** Called once the time has come, so you can work out the following prayer and pass it as `next`. */
  onElapsed?: () => void;
  /** The IANA time zone of the place ("Africa/Algiers"), so the time reads on its clock. Default: the phone's. */
  timeZone?: string;
  /** The language of the built-in words. Arabic also lays the card out right to left. Default: `'en'`. */
  lang?: LabelLang;
  /** Your own prayer names. The ones you leave out keep the built-in name. */
  labels?: Partial<Record<PrayerKey, string>>;
  /** The small heading. Default: "Next prayer" in the card's language. */
  title?: string;
  /** Writes the prayer's time. Default: {@link formatClock} with `timeZone`. */
  formatTime?: (time: Date) => string;
  /** Writes the time left, from milliseconds. Default: {@link formatCountdown}. */
  formatCountdown?: (ms: number) => string;
  /** The layout direction. Default: right to left in Arabic, the app's own direction otherwise. */
  direction?: 'ltr' | 'rtl';
  /** The card. */
  style?: StyleProp<ViewStyle>;
  /** The small heading. */
  titleStyle?: StyleProp<TextStyle>;
  /** The prayer's name. */
  nameStyle?: StyleProp<TextStyle>;
  /** The prayer's time. */
  timeStyle?: StyleProp<TextStyle>;
  /** The countdown. */
  countdownStyle?: StyleProp<TextStyle>;
}

/**
 * The next prayer on a card in the accent colour: its name, its time and a live countdown.
 *
 * @param props See {@link NextPrayerCardProps}.
 * @returns A card `View`. A screen reader gets the name and the time as one phrase, and the countdown as a
 *   timer. The timer stops when the card leaves the screen.
 * @remarks The card does not know which prayer follows: when the time has come it calls `onElapsed`, and you
 *   pass the following prayer as `next`. Without that the countdown stays at "0:00". Pass `timeZone` for a
 *   place that is not where the phone is. To show how far the current prayer's time has run as well, use
 *   {@link PrayerProgress}.
 * @example
 * ```tsx
 * const [live, setLive] = useState(() => currentAndNext(place, settings));
 *
 * <NextPrayerCard next={live.next} timeZone={place.timeZone} onElapsed={() => setLive(currentAndNext(place, settings))} />
 * ```
 */
export function NextPrayerCard({
  next,
  now,
  onElapsed,
  timeZone,
  lang = 'en',
  labels,
  title = NEXT_PRAYER_TITLE[lang],
  formatTime = (time) => formatClock(time, timeZone),
  formatCountdown = defaultCountdown,
  direction,
  style,
  titleStyle,
  nameStyle,
  timeStyle,
  countdownStyle,
}: NextPrayerCardProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const left = next.time.getTime() - useClock(now);
  const elapsed = left <= 0;
  useEffect(() => {
    if (elapsed) onElapsed?.();
  }, [elapsed, onElapsed]);

  const script = lang === 'ar' ? 'arabic' : 'text';
  const name = labels?.[next.key] ?? PRAYER_NAMES[lang][next.key];
  const time = formatTime(next.time);
  const ink = { color: colors.onAccent };
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.accent,
          borderRadius: theme.radii.card,
          padding: spacing.xl,
          gap: spacing.xs,
          direction: directionOf(lang, direction),
        },
        style,
      ]}
    >
      <Text style={[textStyle(theme, 'caption', 'medium', script), styles.title, ink, titleStyle]}>{title}</Text>
      <View accessible accessibilityLabel={`${title}: ${name}, ${time}`} style={[styles.line, { gap: spacing.md }]}>
        <Text numberOfLines={1} style={[textStyle(theme, 'title', 'medium', script), styles.name, ink, nameStyle]}>
          {name}
        </Text>
        <Text numberOfLines={1} style={[textStyle(theme, 'body'), styles.numbers, ink, timeStyle]}>
          {time}
        </Text>
      </View>
      <Text
        role="timer"
        numberOfLines={1}
        style={[textStyle(theme, 'display', 'bold'), styles.numbers, styles.countdown, ink, countdownStyle]}
      >
        {formatCountdown(left)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  // Texts hug their words and the card places them at its start side: right in Arabic, on every platform.
  title: { textTransform: 'uppercase', opacity: 0.75, alignSelf: 'flex-start' },
  line: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  name: { flexShrink: 1 },
  numbers: { fontVariant: ['tabular-nums'] },
  countdown: { alignSelf: 'flex-start' },
});
