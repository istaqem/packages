import { useEffect } from 'react';
import { type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';

import { useClock } from './clock';
import { elapsedFraction, formatClock, formatCountdown as defaultCountdown } from './format';
import { directionOf, type LabelLang, PRAYER_NAMES } from './labels';
import { ProgressBar } from './primitives';
import { textStyle } from './theme';
import { useTheme } from './ThemeProvider';
import type { PrayerKey } from './types';

/** The props of {@link PrayerProgress}. */
export interface PrayerProgressProps {
  /** The prayer whose time it is now: `currentAndNext(…).current` of `@istaqem/prayer`. */
  current: PrayerKey;
  /** The instant that time began: `currentAndNext(…).currentStart`. */
  currentStart: Date;
  /** The prayer to come and its instant: `currentAndNext(…).next`. */
  next: { key: PrayerKey; time: Date };
  /**
   * The instant to measure from. Left out, the component reads the clock every second. Given, it shows that
   * instant and starts no timer: for tests, screenshots, or an app with a clock of its own.
   */
  now?: Date;
  /** Called once the next prayer's time has come, so you can pass the following stretch. */
  onElapsed?: () => void;
  /** The IANA time zone of the place ("Africa/Algiers"), so the times read on its clock. Default: the phone's. */
  timeZone?: string;
  /** The language of the built-in prayer names. Arabic also lays the card out right to left. Default: `'en'`. */
  lang?: LabelLang;
  /** Your own prayer names. The ones you leave out keep the built-in name. */
  labels?: Partial<Record<PrayerKey, string>>;
  /** Writes the two times. Default: {@link formatClock} with `timeZone`. */
  formatTime?: (time: Date) => string;
  /** Writes the time left, from milliseconds. Default: {@link formatCountdown}. */
  formatCountdown?: (ms: number) => string;
  /** The layout direction. Default: right to left in Arabic, the app's own direction otherwise. */
  direction?: 'ltr' | 'rtl';
  /** The bar's thickness, in points. Default: 6. */
  barHeight?: number;
  /** The card. */
  style?: StyleProp<ViewStyle>;
  /** The current prayer's name. */
  nameStyle?: StyleProp<TextStyle>;
  /** The countdown. */
  countdownStyle?: StyleProp<TextStyle>;
  /** The bar's track. */
  barStyle?: StyleProp<ViewStyle>;
  /** The two small lines under the bar: when the current time began, and the next prayer with its time. */
  detailStyle?: StyleProp<TextStyle>;
}

/**
 * How far the current prayer's time has run: its name, the time left until the next prayer, a bar that fills
 * from one to the other, and the two times under it.
 *
 * @param props See {@link PrayerProgressProps}.
 * @returns A card `View`. The bar is read by a screen reader as a progress bar named after the current prayer,
 *   and the countdown as a timer.
 * @remarks The three values are exactly what `currentAndNext` of `@istaqem/prayer` returns, so
 *   `<PrayerProgress {...currentAndNext(place, settings)} />` works. The bar shows time passing between two
 *   instants and nothing more: after sunrise it runs towards Dhuhr, though the time of Fajr has ended. Use
 *   {@link NextPrayerCard} when the countdown alone is the point.
 * @example
 * ```tsx
 * const [live, setLive] = useState(() => currentAndNext(place, settings));
 *
 * <PrayerProgress
 *   current={live.current}
 *   currentStart={live.currentStart}
 *   next={live.next}
 *   timeZone={place.timeZone}
 *   onElapsed={() => setLive(currentAndNext(place, settings))}
 * />
 * ```
 */
export function PrayerProgress({
  current,
  currentStart,
  next,
  now,
  onElapsed,
  timeZone,
  lang = 'en',
  labels,
  formatTime = (time) => formatClock(time, timeZone),
  formatCountdown = defaultCountdown,
  direction,
  barHeight = 6,
  style,
  nameStyle,
  countdownStyle,
  barStyle,
  detailStyle,
}: PrayerProgressProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const clock = useClock(now);
  const left = next.time.getTime() - clock;
  const elapsed = left <= 0;
  useEffect(() => {
    if (elapsed) onElapsed?.();
  }, [elapsed, onElapsed]);

  const script = lang === 'ar' ? 'arabic' : 'text';
  const name = (key: PrayerKey) => labels?.[key] ?? PRAYER_NAMES[lang][key];
  const detail = [textStyle(theme, 'footnote'), styles.numbers, { color: colors.textSecondary }, detailStyle];
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.cardBorder,
          borderRadius: theme.radii.card,
          padding: spacing.lg,
          gap: spacing.sm,
          direction: directionOf(lang, direction),
        },
        style,
      ]}
    >
      <View style={[styles.line, { gap: spacing.md }]}>
        <Text numberOfLines={1} style={[textStyle(theme, 'body', 'medium', script), styles.name, { color: colors.text }, nameStyle]}>
          {name(current)}
        </Text>
        <Text
          role="timer"
          numberOfLines={1}
          style={[textStyle(theme, 'body', 'medium'), styles.numbers, { color: colors.accent }, countdownStyle]}
        >
          {formatCountdown(left)}
        </Text>
      </View>
      <ProgressBar
        value={elapsedFraction(currentStart, next.time, new Date(clock))}
        height={barHeight}
        accessibilityLabel={name(current)}
        style={barStyle}
      />
      <View accessible accessibilityLabel={`${name(next.key)} ${formatTime(next.time)}`} style={[styles.line, { gap: spacing.md }]}>
        <Text numberOfLines={1} style={detail}>
          {formatTime(currentStart)}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            textStyle(theme, 'footnote', 'regular', script),
            styles.name,
            styles.numbers,
            { color: colors.textSecondary },
            detailStyle,
          ]}
        >
          {`${name(next.key)} ${formatTime(next.time)}`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  line: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  name: { flexShrink: 1 },
  numbers: { fontVariant: ['tabular-nums'] },
});
