import { type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';

import { textStyle } from './theme';
import { useTheme } from './ThemeProvider';

/** How close to the Qibla, in degrees either way, counts as facing it. */
const FACING = 5;
const QUARTERS = [0, 90, 180, 270];
/** A layer the size of the dial, its contents centred at the top. */
const FILL: ViewStyle = { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center' };

/** The props of {@link QiblaArrow}. */
export interface QiblaArrowProps {
  /**
   * The direction of the Kaaba from where the user is, in degrees clockwise from true north: what
   * `qiblaBearing(place)` of `@istaqem/prayer` returns (105.4 in Algiers).
   */
  bearing: number;
  /**
   * Where the top of the phone points, in degrees clockwise from true north (a compass reading plus the magnetic
   * declination of the place). Given, the dial turns with the phone and the arrow points at the Kaaba in the
   * room. Left out, north is at the top, as on a map.
   */
  heading?: number | null;
  /** The dial's width and height, in points. Default: 160. */
  size?: number;
  /** Writes the bearing under the dial. Default: whole degrees ("105°"). */
  formatBearing?: (degrees: number) => string;
  /** What a screen reader says. Default: "Qibla 105°", or "Facing the Qibla" once the phone points at it. */
  accessibilityLabel?: string;
  /** The dial and the bearing together. */
  style?: StyleProp<ViewStyle>;
  /** The round dial. */
  dialStyle?: StyleProp<ViewStyle>;
  /** The arrow's shaft. Its `backgroundColor` also colours the arrow's head and the hub. */
  needleStyle?: StyleProp<ViewStyle>;
  /** The bearing under the dial. */
  labelStyle?: StyleProp<TextStyle>;
}

/**
 * An arrow to the Kaaba on a round dial with a red north mark, and the bearing written under it.
 *
 * @param props See {@link QiblaArrowProps}.
 * @returns A `View` drawn with plain views, read by a screen reader as one picture ("Qibla 105°"). The arrow is
 *   in the theme's gold, and turns to the accent colour within 5° of the Qibla.
 * @remarks The component reads no sensor and does no geometry: pass the bearing of the Qibla for the user's
 *   place, and the compass heading you get from your platform. Both are from true north: a raw magnetometer
 *   heading is from magnetic north, and without the place's declination the arrow is off by that much (several
 *   degrees in many countries).
 * @example
 * ```tsx
 * <QiblaArrow bearing={105.4} />
 * <QiblaArrow bearing={qiblaBearing(place)} heading={trueHeading} size={220} />
 * ```
 */
export function QiblaArrow({
  bearing,
  heading,
  size = 160,
  formatBearing = (degrees) => `${Math.round(degrees)}°`,
  accessibilityLabel,
  style,
  dialStyle,
  needleStyle,
  labelStyle,
}: QiblaArrowProps) {
  const theme = useTheme();
  const { colors } = theme;
  const turned = heading ?? 0;
  // The short way round: 359° and 1° are 2° apart.
  const facing = heading != null && Math.abs(((bearing - heading + 540) % 360) - 180) < FACING;
  const flat = StyleSheet.flatten(needleStyle);
  const color = flat?.backgroundColor ?? (facing ? colors.accent : colors.gold);
  const label = formatBearing(bearing);
  const head = size * 0.09;
  const layer = (degrees: number): ViewStyle => ({ ...FILL, transform: [{ rotate: `${degrees}deg` }] });
  return (
    <View
      accessible
      role="img"
      accessibilityLabel={accessibilityLabel ?? (facing ? 'Facing the Qibla' : `Qibla ${label}`)}
      style={[styles.root, { gap: theme.spacing.sm }, style]}
    >
      <View
        style={[
          styles.dial,
          // Left to right whatever the app's direction: a compass does not mirror.
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.card,
            borderColor: colors.separator,
            direction: 'ltr',
          },
          dialStyle,
        ]}
      >
        {QUARTERS.map((quarter) => (
          <View key={quarter} style={layer(quarter - turned)}>
            <View
              style={{
                marginTop: size * 0.04,
                width: quarter ? 2 : 3,
                height: size * (quarter ? 0.05 : 0.08),
                borderRadius: 2,
                backgroundColor: quarter ? colors.textTertiary : colors.danger,
              }}
            />
          </View>
        ))}
        <View style={layer(bearing - turned)}>
          <View
            style={{
              marginTop: size * 0.15,
              borderLeftWidth: head,
              borderRightWidth: head,
              borderBottomWidth: head * 1.6,
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderBottomColor: color,
            }}
          />
          <View style={[{ width: size * 0.03, height: size * 0.35 - head * 1.6, backgroundColor: color }, needleStyle]} />
        </View>
        <View style={[styles.hub, { width: head, height: head, borderRadius: head / 2, backgroundColor: color }]} />
      </View>
      <Text style={[textStyle(theme, 'footnote'), styles.label, { color: facing ? colors.accent : colors.textSecondary }, labelStyle]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center' },
  dial: { borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  hub: { position: 'absolute' },
  label: { fontVariant: ['tabular-nums'] },
});
