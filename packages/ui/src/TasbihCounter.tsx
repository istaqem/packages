import { Pressable, type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';

import { beadsLit } from './format';
import { textStyle } from './theme';
import { useTheme } from './ThemeProvider';

/** The props of {@link TasbihCounter}. */
export interface TasbihCounterProps {
  /** What has been counted so far. */
  count: number;
  /** The count to reach (33, 99, 100…). 0 or left out: a free count, and the ring goes round every `beads`. */
  target?: number;
  /** How many beads the ring has. Default: 33. */
  beads?: number;
  /** The ring's width and height, in points. Default: 240. */
  size?: number;
  /** The words under the count. Default: "/ 33" with a target, nothing without one. */
  caption?: string;
  /** Writes the count and the target, e.g. in Arabic-Indic digits. Default: Western digits. */
  formatNumber?: (n: number) => string;
  /** Called when the ring is pressed: add one to your count. Given, the whole ring is a button. */
  onPress?: () => void;
  /** What a screen reader calls the counter: the phrase being counted, as a rule. Default: "Tasbih". */
  accessibilityLabel?: string;
  /** The ring and what is inside it. */
  style?: StyleProp<ViewStyle>;
  /** Every bead. Give `width`, `height` and `borderRadius` together to resize it. */
  beadStyle?: StyleProp<ViewStyle>;
  /** The lit beads, over `beadStyle`. */
  litBeadStyle?: StyleProp<ViewStyle>;
  /** The count. */
  countStyle?: StyleProp<TextStyle>;
  /** The words under the count. */
  captionStyle?: StyleProp<TextStyle>;
}

/**
 * A tasbih count inside a ring of beads, like a misbaha: the beads light up in the accent colour as the count
 * goes towards its target.
 *
 * @param props See {@link TasbihCounterProps}.
 * @returns A square `View`, read by a screen reader as one element with the count as its value ("12 / 33"). A
 *   button when `onPress` is given.
 * @remarks It shows a count, it does not keep one: hold the count in your own state and add to it in `onPress`.
 *   What happens at the target (stop, start again, move to the next phrase) is your rule too. To draw the same
 *   progress another way, {@link beadsLit} gives the number of lit beads.
 * @example
 * ```tsx
 * const [count, setCount] = useState(0);
 *
 * <TasbihCounter count={count} target={33} accessibilityLabel="Subhan Allah" onPress={() => setCount((n) => (n >= 33 ? 1 : n + 1))} />
 * ```
 */
export function TasbihCounter({
  count,
  target = 0,
  beads = 33,
  size = 240,
  caption,
  formatNumber = String,
  onPress,
  accessibilityLabel = 'Tasbih',
  style,
  beadStyle,
  litBeadStyle,
  countStyle,
  captionStyle,
}: TasbihCounterProps) {
  const theme = useTheme();
  const { colors } = theme;
  const total = Math.max(1, Math.trunc(beads) || 0);
  const lit = beadsLit(count, target, total);
  const bead = size * 0.05;
  const words = caption ?? (target > 0 ? `/ ${formatNumber(target)}` : undefined);
  const big = theme.typography.fontSize.display * 1.9;
  const ring = (
    <>
      {Array.from({ length: total }, (_, index) => (
        <View key={index} style={[styles.layer, { transform: [{ rotate: `${(index / total) * 360}deg` }] }]}>
          <View
            style={[
              { width: bead, height: bead, borderRadius: bead / 2 },
              index < lit
                ? { backgroundColor: colors.accent, transform: [{ scale: 1.1 }] }
                : { backgroundColor: colors.textTertiary, opacity: 0.25, transform: [{ scale: 0.8 }] },
              beadStyle,
              index < lit && litBeadStyle,
            ]}
          />
        </View>
      ))}
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[
          textStyle(theme, 'display', 'medium'),
          styles.count,
          { fontSize: big, lineHeight: Math.ceil(big * 1.1), maxWidth: size * 0.8, color: colors.text },
          countStyle,
        ]}
      >
        {formatNumber(count)}
      </Text>
      {words ? <Text style={[textStyle(theme, 'subheadline'), { color: colors.textSecondary }, captionStyle]}>{words}</Text> : null}
    </>
  );
  const value = target > 0 ? `${formatNumber(count)} / ${formatNumber(target)}` : formatNumber(count);
  // The value in both spellings: React Native reads accessibilityValue, react-native-web the aria one.
  // Left to right whatever the app's direction: the beads light up clockwise from the top.
  const box = [styles.ring, { width: size, height: size }, style];
  return onPress ? (
    <Pressable
      role="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: value }}
      aria-valuetext={value}
      onPress={onPress}
      style={box}
    >
      {ring}
    </Pressable>
  ) : (
    <View
      accessible
      role="img"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: value }}
      aria-valuetext={value}
      style={box}
    >
      {ring}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: 'center', justifyContent: 'center', direction: 'ltr' },
  layer: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center' },
  count: { fontVariant: ['tabular-nums'], textAlign: 'center' },
});
