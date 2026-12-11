import type { ReactNode } from 'react';
import { Pressable, type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';

import { textStyle } from './theme';
import { useTheme } from './ThemeProvider';

/** The props of {@link SurahBadge}. */
export interface SurahBadgeProps {
  /** The number to show: a surah's, a juz's, a hizb's. */
  number: number;
  /** The badge's side, in points, before it is turned. Default: 34. */
  size?: number;
  /** The colour pair: the accent on its wash, or the gold on its wash. Default: `'accent'`. */
  tone?: 'accent' | 'gold';
  /** Writes the number, e.g. in Arabic-Indic digits. Default: Western digits. */
  formatNumber?: (n: number) => string;
  /** The turned square. */
  style?: StyleProp<ViewStyle>;
  /** The number. */
  textStyle?: StyleProp<TextStyle>;
}

/**
 * A number in a rounded square stood on its corner: the mark of a surah (or a juz) at the start of a row.
 *
 * @param props See {@link SurahBadgeProps}.
 * @returns A `View` a little larger than `size` (the turned square needs the room), hidden from screen readers:
 *   the row it is in says the number.
 * @remarks {@link SurahRow} already has one. Use it alone as the `leading` of a {@link Row} of your own, for a
 *   juz or a search result; `tone="gold"` tells two kinds of rows apart.
 * @example
 * ```tsx
 * <SurahBadge number={36} />
 * <SurahBadge number={30} tone="gold" size={28} />
 * ```
 */
export function SurahBadge({ number, size = 34, tone = 'accent', formatNumber = String, style, textStyle: numberStyle }: SurahBadgeProps) {
  const theme = useTheme();
  const { colors } = theme;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          margin: size * 0.09,
          borderRadius: size * 0.3,
          backgroundColor: tone === 'gold' ? colors.goldSoft : colors.accentSoft,
        },
        style,
      ]}
    >
      <Text
        style={[
          textStyle(theme, size > 30 ? 'subheadline' : 'caption', 'bold'),
          styles.number,
          { color: tone === 'gold' ? colors.gold : colors.accent },
          numberStyle,
        ]}
      >
        {formatNumber(number)}
      </Text>
    </View>
  );
}

/** The props of {@link SurahRow}. */
export interface SurahRowProps {
  /** The surah's number, 1 to 114. */
  number: number;
  /** The surah's name in the reader's script ("Al-Fatihah"). */
  name: string;
  /** A second, quieter line: the meaning of the name, where it was revealed, how many verses ("The Opening · Meccan · 7 verses"). */
  detail?: string;
  /** The surah's name in Arabic ("الفاتحة"), set at the end of the row in the theme's Quran font. */
  arabicName?: string;
  /** Called when the row is pressed. Given, the row is a button. */
  onPress?: () => void;
  /** The badge's colour pair. Default: `'accent'`. */
  tone?: 'accent' | 'gold';
  /** Something after the Arabic name: a play button, a download mark. */
  trailing?: ReactNode;
  /** Writes the number in the badge, e.g. in Arabic-Indic digits. Default: Western digits. */
  formatNumber?: (n: number) => string;
  /** What a screen reader says. Default: the number, the name and the detail ("1. Al-Fatihah, The Opening · Meccan · 7 verses"). */
  accessibilityLabel?: string;
  /** The layout direction. Default: the app's own. */
  direction?: 'ltr' | 'rtl';
  /** The row. */
  style?: StyleProp<ViewStyle>;
  /** The name. */
  nameStyle?: StyleProp<TextStyle>;
  /** The second line. */
  detailStyle?: StyleProp<TextStyle>;
  /** The Arabic name. */
  arabicNameStyle?: StyleProp<TextStyle>;
}

/**
 * One surah in a list: its number in a badge, its name with a quieter line under it, and its Arabic name at the
 * end, as in the Istaqem app's Quran tab.
 *
 * @param props See {@link SurahRowProps}.
 * @returns A row `View`, read by a screen reader as one phrase, and a button when `onPress` is given.
 * @remarks The row has no data of its own: the names and the second line are yours, in your user's language
 *   (the verse count and the place of revelation can come from `surahInfo` of `@istaqem/quran`). In a long list
 *   render it from a `FlatList` and keep `onPress` stable. It draws no line under itself: put a {@link Divider}
 *   between rows.
 * @example
 * ```tsx
 * <SurahRow number={1} name="Al-Fatihah" detail="The Opening · Meccan · 7 verses" arabicName="الفاتحة" onPress={() => open(1)} />
 * ```
 */
export function SurahRow({
  number,
  name,
  detail,
  arabicName,
  onPress,
  tone,
  trailing,
  formatNumber = String,
  accessibilityLabel,
  direction,
  style,
  nameStyle,
  detailStyle,
  arabicNameStyle,
}: SurahRowProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const label = accessibilityLabel ?? `${formatNumber(number)}. ${name}${detail ? `, ${detail}` : ''}`;
  const box = [styles.row, { gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, direction }, style];
  const inside = (
    <>
      <SurahBadge number={number} tone={tone} formatNumber={formatNumber} />
      <View style={styles.words}>
        <Text numberOfLines={1} style={[textStyle(theme, 'body', 'medium'), { color: colors.text }, nameStyle]}>
          {name}
        </Text>
        {detail ? (
          <Text numberOfLines={1} style={[textStyle(theme, 'footnote'), { color: colors.textSecondary }, detailStyle]}>
            {detail}
          </Text>
        ) : null}
      </View>
      {arabicName ? (
        <Text
          numberOfLines={1}
          style={[textStyle(theme, 'title', 'regular', 'quran'), styles.arabic, { color: colors.text }, arabicNameStyle]}
        >
          {arabicName}
        </Text>
      ) : null}
      {trailing}
    </>
  );
  return onPress ? (
    <Pressable role="button" accessibilityLabel={label} onPress={onPress} style={box}>
      {inside}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={label} style={box}>
      {inside}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }] },
  number: { fontVariant: ['tabular-nums'], transform: [{ rotate: '-45deg' }] },
  row: { flexDirection: 'row', alignItems: 'center' },
  words: { flex: 1, gap: 2 },
  arabic: { flexShrink: 0, writingDirection: 'rtl' },
});
