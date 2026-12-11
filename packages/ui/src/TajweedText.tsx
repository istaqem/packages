import { TAJWEED_RULES, type TajweedRule, tajweedSpans } from '@istaqem/tajweed';
import { useMemo } from 'react';
import { type StyleProp, StyleSheet, Text, type TextProps, type TextStyle, View, type ViewStyle } from 'react-native';

import { directionOf, type LabelLang, TAJWEED_RULE_NAMES } from './labels';
import { textStyle } from './theme';
import { useTheme } from './ThemeProvider';

/** The props of {@link TajweedText}: these, and every prop of React Native's `Text` (`style`, `selectable`, …). */
export interface TajweedTextProps extends Omit<TextProps, 'children'> {
  /** The surah's number, 1 to 114. */
  surah: number;
  /** The verse's number in the surah. */
  ayah: number;
  /** The verse in the King Fahd Complex Uthmanic Hafs text: the only text `@istaqem/tajweed` can colour. */
  text: string;
  /** A style for the letters of one rule, over its theme colour: `{ silent: { opacity: 0.5 } }`. */
  ruleStyles?: Partial<Record<TajweedRule, StyleProp<TextStyle>>>;
}

/**
 * A verse with its letters in the tajweed colours of the theme, as one `Text` with a nested `Text` per coloured
 * run: it wraps, selects and is read aloud as one verse. Set in the theme's Quran font (`typography.fontFamily.quran`).
 *
 * @example
 * <TajweedText surah={112} ayah={2} text={'ٱللَّهُ ٱلصَّمَدُ'} />
 */
export function TajweedText({ surah, ayah, text, ruleStyles, style, ...rest }: TajweedTextProps) {
  const theme = useTheme();
  const spans = useMemo(() => tajweedSpans(surah, ayah, text), [surah, ayah, text]);
  return (
    <Text
      accessibilityLanguage="ar"
      {...rest}
      style={[textStyle(theme, 'quran', 'regular', 'quran'), styles.verse, { color: theme.colors.text }, style]}
    >
      {spans.map((span, index) =>
        span.rule ? (
          <Text key={index} style={[{ color: theme.tajweed[span.rule] }, ruleStyles?.[span.rule]]}>
            {span.text}
          </Text>
        ) : (
          span.text
        ),
      )}
    </Text>
  );
}

/** The props of {@link TajweedLegend}. */
export interface TajweedLegendProps {
  /** The language of the built-in words. Arabic also lays the legend out right to left. Default: `'en'`. */
  lang?: LabelLang;
  /** Your own words for the rules. The ones you leave out keep the built-in words. */
  labels?: Partial<Record<TajweedRule, string>>;
  /** The layout direction. Default: right to left in Arabic, the app's own direction otherwise. */
  direction?: 'ltr' | 'rtl';
  /** The whole legend. */
  style?: StyleProp<ViewStyle>;
  /** Every row: a dot and its words. */
  rowStyle?: StyleProp<ViewStyle>;
  /** Every colour dot. Give `width`, `height` and `borderRadius` together to resize it. */
  swatchStyle?: StyleProp<ViewStyle>;
  /** The words. */
  labelStyle?: StyleProp<TextStyle>;
}

/**
 * The key to the tajweed colours: one row per rule, a dot in the rule's theme colour and what it stands for, the
 * three madds first.
 *
 * @example
 * <TajweedLegend />
 * <TajweedLegend lang="ar" labels={{ qalqalah: 'قلقلة (ق ط ب ج د)' }} />
 */
export function TajweedLegend({ lang = 'en', labels, direction, style, rowStyle, swatchStyle, labelStyle }: TajweedLegendProps) {
  const theme = useTheme();
  const { spacing } = theme;
  return (
    <View role="list" style={[{ gap: spacing.xs, direction: directionOf(lang, direction) }, style]}>
      {TAJWEED_RULES.map((rule) => (
        <View key={rule} role="listitem" style={[styles.row, { gap: spacing.sm }, rowStyle]}>
          <View style={[styles.swatch, { backgroundColor: theme.tajweed[rule] }, swatchStyle]} />
          <Text
            style={[
              textStyle(theme, 'footnote', 'regular', lang === 'ar' ? 'arabic' : 'text'),
              styles.label,
              { color: theme.colors.text },
              labelStyle,
            ]}
          >
            {labels?.[rule] ?? TAJWEED_RULE_NAMES[lang][rule]}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  verse: { writingDirection: 'rtl' },
  row: { flexDirection: 'row', alignItems: 'center' },
  swatch: { width: 14, height: 14, borderRadius: 7 },
  // Hugs its words and lets the row place it: the start side is then right in every direction, on every platform.
  label: { flexShrink: 1 },
});
