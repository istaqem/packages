import { type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';

import { formatClock } from './format';
import { directionOf, type LabelLang, PRAYER_NAMES } from './labels';
import { textStyle } from './theme';
import { useTheme } from './ThemeProvider';
import { type PrayerKey, PRAYERS } from './types';

/** The props of {@link PrayerTimesList}. */
export interface PrayerTimesListProps {
  /** The day's six times, by prayer: as `computeDay(…).times` of `@istaqem/prayer` returns them. An Invalid Date reads "—". */
  times: Record<PrayerKey, Date>;
  /** The prayer to highlight: `currentAndNext(…).next.key`. Left out: no row stands out. */
  next?: PrayerKey | null;
  /** The IANA time zone of the place ("Africa/Algiers"), so the times read on its clock. Default: the phone's. */
  timeZone?: string;
  /** The language of the built-in names. Arabic also lays the list out right to left. Default: `'en'`. */
  lang?: LabelLang;
  /** Your own names, for another language or another spelling. The ones you leave out keep the built-in name. */
  labels?: Partial<Record<PrayerKey, string>>;
  /** Writes a time. Default: {@link formatClock} with `timeZone`. */
  formatTime?: (time: Date) => string;
  /** The layout direction. Default: right to left in Arabic, the app's own direction otherwise. */
  direction?: 'ltr' | 'rtl';
  /** The card around the rows. */
  style?: StyleProp<ViewStyle>;
  /** Every row. */
  rowStyle?: StyleProp<ViewStyle>;
  /** The highlighted row, over `rowStyle`. */
  nextRowStyle?: StyleProp<ViewStyle>;
  /** Every name. */
  labelStyle?: StyleProp<TextStyle>;
  /** Every time. */
  timeStyle?: StyleProp<TextStyle>;
  /** The name and the time of the highlighted row, over `labelStyle` and `timeStyle`. */
  nextTextStyle?: StyleProp<TextStyle>;
}

/**
 * A day's prayer times as a card of six rows, Fajr to Isha, with the next one highlighted.
 *
 * @param props See {@link PrayerTimesListProps}.
 * @returns A card `View` with one row per time. Each row is read as one phrase by a screen reader
 *   ("Asr 3:13 PM"), and the highlighted one is marked as selected.
 * @remarks The list draws the times it is given: work them out with your prayer-times library. Pass the
 *   place's `timeZone`, or the times are written on the phone's clock, which is wrong for a place elsewhere.
 *   For the one prayer to come with a countdown, use {@link NextPrayerCard}.
 * @example
 * ```tsx
 * const algiers = { latitude: 36.7538, longitude: 3.0588, timeZone: 'Africa/Algiers' };
 * const { today, next } = currentAndNext(algiers, { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' });
 *
 * <PrayerTimesList times={today.times} next={next.key} timeZone={algiers.timeZone} />
 * ```
 */
export function PrayerTimesList({
  times,
  next,
  timeZone,
  lang = 'en',
  labels,
  formatTime = (time) => formatClock(time, timeZone),
  direction,
  style,
  rowStyle,
  nextRowStyle,
  labelStyle,
  timeStyle,
  nextTextStyle,
}: PrayerTimesListProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const script = lang === 'ar' ? 'arabic' : 'text';
  return (
    <View
      role="list"
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.cardBorder,
          borderRadius: theme.radii.card,
          direction: directionOf(lang, direction),
        },
        style,
      ]}
    >
      {PRAYERS.map((key, index) => {
        const isNext = key === next;
        const name = labels?.[key] ?? PRAYER_NAMES[lang][key];
        const time = formatTime(times[key]);
        const color = isNext ? colors.accent : key === 'sunrise' ? colors.textSecondary : colors.text;
        const weight = isNext ? 'medium' : 'regular';
        return (
          <View
            key={key}
            role="listitem"
            accessible
            accessibilityLabel={`${name} ${time}`}
            accessibilityState={{ selected: isNext }}
            style={[
              styles.row,
              { gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, borderTopColor: colors.separator },
              index > 0 && styles.divided,
              rowStyle,
              isNext && { backgroundColor: colors.accentSoft },
              isNext && nextRowStyle,
            ]}
          >
            <Text
              numberOfLines={1}
              style={[textStyle(theme, 'body', weight, script), styles.label, { color }, labelStyle, isNext && nextTextStyle]}
            >
              {name}
            </Text>
            <Text numberOfLines={1} style={[textStyle(theme, 'body', weight), styles.time, { color }, timeStyle, isNext && nextTextStyle]}>
              {time}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  divided: { borderTopWidth: StyleSheet.hairlineWidth },
  label: { flexShrink: 1 },
  time: { fontVariant: ['tabular-nums'] },
});
