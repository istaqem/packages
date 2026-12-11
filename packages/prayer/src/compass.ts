/**
 * The arithmetic of a Qibla compass, free of any sensor library: angles that wrap at 360°, magnetic and true
 * north, how far to turn, a steady needle, and a heading from a phone's raw sensors. Reading the sensors is your
 * app's job (expo-sensors, Core Location, the browser's DeviceOrientationEvent); what to do with the numbers is
 * here.
 */
import { forLang, type PrayerLang } from './lang';

/**
 * An angle brought back between 0 (included) and 360.
 *
 * @param degrees Any angle, in degrees.
 * @returns The same direction from 0 to 360. NaN for NaN.
 * @example
 * ```ts
 * normalizeDegrees(370); // → 10
 * normalizeDegrees(-90); // → 270
 * normalizeDegrees(360); // → 0
 * ```
 */
export function normalizeDegrees(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

/**
 * The shortest way round from one direction to another: `a − b`, wrapped.
 *
 * @param a The direction to reach, in degrees.
 * @param b The direction to start from, in degrees.
 * @returns Degrees from −180 (included) to 180: positive when `a` is clockwise of `b`.
 * @remarks Never subtract two headings directly: 2° − 358° is −356, when the two are 4° apart. Use this for
 *   every comparison of directions, and for adding a small change to a running angle so that an animation takes
 *   the short way round.
 * @example
 * ```ts
 * angleDiff(2, 358); // → 4
 * angleDiff(358, 2); // → -4
 * angleDiff(105, 90); // → 15
 * angleDiff(270, 90); // → -180
 * ```
 */
export function angleDiff(a: number, b: number): number {
  return ((((a - b) % 360) + 540) % 360) - 180;
}

/**
 * A compass reading turned to true north.
 *
 * @param magnetic The heading from magnetic north, 0 to 360: what a magnetometer gives.
 * @param declination How far magnetic north is east of true north at the place, in degrees (west negative): from
 *   `magneticDeclination`.
 * @returns The heading from true north, 0 (included) to 360.
 * @remarks The Qibla's bearing is from true north, so compare it with this, not with the raw reading. On iOS,
 *   Core Location already gives a true heading when it knows the phone's position (`trueHeading` of 0 or more):
 *   use that one as it is, and this only for its `magHeading`. Adding the declination twice is the usual mistake.
 * @example
 * ```ts
 * trueHeading(100, 2.5); // → 102.5
 * trueHeading(359, 2.5); // → 1.5
 * trueHeading(5, -12); // → 353
 * ```
 */
export function trueHeading(magnetic: number, declination: number): number {
  return (magnetic + declination + 360) % 360;
}

/**
 * A true bearing as it reads on a plain magnetic compass: the other way round from {@link trueHeading}.
 *
 * @param bearing The bearing from true north, 0 to 360 (`qiblaBearing(place)`).
 * @param declination The magnetic declination at the place, in degrees, east positive.
 * @returns The bearing from magnetic north, 0 (included) to 360.
 * @remarks For a line of text such as "103° on a compass", for someone holding a real compass. In an app that
 *   reads the phone's sensors, correct the heading with {@link trueHeading} instead and keep the bearing true.
 * @example
 * ```ts
 * magneticBearing(105.5, 2.5); // → 103
 * magneticBearing(1, 3); // → 358
 * ```
 */
export function magneticBearing(bearing: number, declination: number): number {
  return (bearing - declination + 360) % 360;
}

/** How close to the Qibla, in degrees either way, counts as facing it: the Istaqem app's figure. */
export const FACING_TOLERANCE = 4;

/**
 * How far to turn to face a bearing, and which way.
 *
 * @param bearing The direction to face, from true north (`qiblaBearing(place)`).
 * @param heading Where the phone points, from true north.
 * @returns Degrees from −180 to 180: positive to turn right (clockwise), negative to turn left.
 * @remarks Round the absolute value for the hint ("Turn right 15°") and use the sign for the word. Both angles
 *   must be from the same north: see {@link trueHeading}.
 * @example
 * ```ts
 * turnTo(105, 90); // → 15: turn right
 * turnTo(105, 120); // → -15: turn left
 * turnTo(10, 350); // → 20: right, across north
 * ```
 */
export function turnTo(bearing: number, heading: number): number {
  return angleDiff(bearing, heading);
}

/**
 * Whether the phone points at a bearing, within a tolerance.
 *
 * @param bearing The direction to face, from true north (`qiblaBearing(place)`).
 * @param heading Where the phone points, from true north.
 * @param tolerance Degrees either way that still count. Default: {@link FACING_TOLERANCE} (4).
 * @returns True when the two are no more than `tolerance` apart. False when either is NaN.
 * @remarks A phone's compass is rarely better than a few degrees, so a tolerance under 3 makes the "facing"
 *   state flicker. Say "facing the Qibla" only when the compass is also trustworthy: not tilted (see
 *   {@link isTilted}), not next to a magnet ({@link isFieldDisturbed}) and calibrated.
 * @example
 * ```ts
 * isFacing(105, 102); // → true
 * isFacing(105, 110); // → false
 * isFacing(1, 358); // → true: 3° apart across north
 * isFacing(105, 110, 10); // → true
 * ```
 */
export function isFacing(bearing: number, heading: number, tolerance = FACING_TOLERANCE): boolean {
  return Math.abs(angleDiff(bearing, heading)) <= tolerance;
}

/** The eight points of the compass, clockwise from north. */
export const CARDINAL_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

/** One of the eight points of the compass. */
export type CardinalPoint = (typeof CARDINAL_POINTS)[number];

/** The eight points as each language abbreviates them, in the order of {@link CARDINAL_POINTS}. */
const CARDINAL_LABELS: Readonly<Record<PrayerLang, readonly string[]>> = {
  en: CARDINAL_POINTS,
  fr: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
  es: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
  ru: ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'],
  ar: ['ش', 'شق', 'ق', 'جق', 'ج', 'جغ', 'غ', 'شغ'],
};

/** Which of the eight points a bearing is nearest to: 0 for north, clockwise to 7 for north-west. */
function cardinalIndex(bearing: number): number {
  if (!Number.isFinite(bearing)) throw new RangeError(`Not a bearing: ${String(bearing)}`);
  return Math.round(normalizeDegrees(bearing) / 45) % 8;
}

/**
 * The point of the compass nearest to a bearing.
 *
 * @param bearing Degrees clockwise from north. Any finite number: it is wrapped to 0–360.
 * @returns One of the eight {@link CARDINAL_POINTS}.
 * @throws RangeError when the bearing is not a finite number.
 * @remarks A stable key for your own translations or icons. For a label ready to show, {@link cardinalLabel}.
 * @example
 * ```ts
 * cardinalPoint(105.4); // → 'E'
 * cardinalPoint(58.5); // → 'NE'
 * cardinalPoint(350); // → 'N'
 * ```
 */
export function cardinalPoint(bearing: number): CardinalPoint {
  return CARDINAL_POINTS[cardinalIndex(bearing)];
}

/**
 * The point of the compass nearest to a bearing, abbreviated in a language: "SE", "SO", "ЮВ", "جق".
 *
 * @param bearing Degrees clockwise from north. Any finite number: it is wrapped to 0–360.
 * @param lang English, French, Spanish, Russian or Arabic. Default, and for any other value: English.
 * @returns The abbreviation, as the Istaqem app shows it beside a bearing.
 * @throws RangeError when the bearing is not a finite number.
 * @example
 * ```ts
 * cardinalLabel(135); // → 'SE'
 * cardinalLabel(225, 'fr'); // → 'SO'
 * cardinalLabel(105.4, 'ar'); // → 'ق'
 * ```
 */
export function cardinalLabel(bearing: number, lang: PrayerLang = 'en'): string {
  return forLang(CARDINAL_LABELS, lang)[cardinalIndex(bearing)];
}

/** How much of each new reading {@link smoothHeading} takes in by default: the Istaqem app's figure for a fused sensor. */
export const HEADING_SMOOTHING = 0.35;

/** A heading kept steady across readings: what {@link smoothHeading} returns and takes back. */
export interface SmoothedHeading {
  /** The steady heading, in degrees from 0 (included) to 360. */
  heading: number;
  /** The east part of the running direction (the sine of the heading, smoothed). */
  x: number;
  /** The north part of the running direction (the cosine of the heading, smoothed). */
  y: number;
}

/**
 * A steadier heading from a stream of jittery ones: a low-pass filter that knows 359° and 1° are neighbours.
 *
 * @param previous What the last call returned, or `null` for the first reading.
 * @param heading The new reading, in degrees.
 * @param weight How much of the new reading to take in, from 0 (ignore it) to 1 (no smoothing). Default:
 *   {@link HEADING_SMOOTHING} (0.35).
 * @returns The new state. Keep it and pass it back with the next reading; show its `heading`.
 * @remarks Averaging the numbers themselves is the classic mistake: the mean of 359 and 1 is 180, the opposite
 *   direction. This averages the direction as a vector, so it passes through north. It keeps no state of its own:
 *   hold the returned value in a ref or a variable. A lower weight is smoother and slower; a sensor that is
 *   already fused (Android's rotation vector, Core Location) needs little smoothing.
 * @example
 * ```ts
 * const first = smoothHeading(null, 358);
 * first.heading; // → 358
 * const second = smoothHeading(first, 4);
 * second.heading; // → 0.09…: about a third of the way from 358 to 4, through north
 * smoothHeading(first, 4, 1).heading; // → 4 (no smoothing)
 * ```
 */
export function smoothHeading(previous: SmoothedHeading | null, heading: number, weight = HEADING_SMOOTHING): SmoothedHeading {
  const radians = (heading * Math.PI) / 180;
  const x = previous ? previous.x + weight * (Math.sin(radians) - previous.x) : Math.sin(radians);
  const y = previous ? previous.y + weight * (Math.cos(radians) - previous.y) : Math.cos(radians);
  return { heading: ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360, x, y };
}

/** A vector in the phone's own axes: x to the right of the screen, y to its top, z out of it. */
export type Vector3 = readonly [x: number, y: number, z: number];

/** Where the top edge of a phone points, and how flat the phone is held. */
export interface CompassReading {
  /** Degrees clockwise from magnetic north, 0 (included) to 360. Not meaningful while the phone is tilted. */
  heading: number;
  /** How level the top edge is: 1 held flat, 0 pointing straight up or down. See {@link isTilted}. */
  level: number;
}

/** A reading from the east and north parts of the direction the top edge points in. */
function reading(eastward: number, northward: number): CompassReading | null {
  const level = Math.hypot(eastward, northward);
  // Not a number counts as no reading: a rotation sensor that has not produced its first sample (or has none
  // behind it, as on some emulators) reports NaN, which would otherwise pass every comparison below and reach
  // the screen as "Turn left NaN°".
  if (Number.isNaN(level)) return null;
  // The top edge points straight up or down: no direction to read, and that is a tilt (level 0), not a missing
  // compass. The heading is not used while tilted.
  if (level < 1e-3) return { heading: 0, level: 0 };
  return { heading: ((Math.atan2(eastward, northward) * 180) / Math.PI + 360) % 360, level };
}

const cross = (a: Vector3, b: Vector3): Vector3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: Vector3) => Math.hypot(a[0], a[1], a[2]);

/**
 * A tilt-compensated magnetic heading from an accelerometer and a magnetometer: where the phone's top edge
 * points, as on a compass held in the hand.
 *
 * @param gravity The accelerometer's reading with the phone at rest, in the phone's axes, as expo-sensors gives it
 *   on Android. Any unit: only its direction is used.
 * @param field The magnetometer's reading in the same axes. Any unit.
 * @returns The heading from magnetic north and how level the phone is, or `null` when there is no direction to
 *   read: in free fall, or right next to a magnet (the two vectors are then parallel or one is near zero).
 * @remarks The standard rotation: east is `field × gravity`, north is `gravity × east`. Low-pass both vectors
 *   before calling it (raw sensors are noisy), add the declination with {@link trueHeading}, and ignore the
 *   heading while {@link isTilted} says the phone is tipped up. Where the platform has a fused sensor, prefer it:
 *   {@link headingFromRotation} on Android, Core Location's heading on iOS. The axis conventions here are
 *   Android's; iOS reports the accelerometer with the opposite sign.
 * @example
 * ```ts
 * // Held flat, top edge to magnetic north: gravity along z, the field pointing north and down into the ground.
 * headingFromSensors([0, 0, 9.81], [0, 22, -40]); // → { heading: 0, level: 1 }
 * // Turned a quarter turn to the right: the field now comes from the phone's left.
 * headingFromSensors([0, 0, 9.81], [-22, 0, -40]); // → { heading: 90, level: 1 }
 * headingFromSensors([0, 0, 0], [0, 22, -40]); // → null (free fall)
 * ```
 */
export function headingFromSensors(gravity: Vector3, field: Vector3): CompassReading | null {
  const east = cross(field, gravity);
  const e = norm(east);
  const g = norm(gravity);
  // Free fall or right next to a magnet: no meaningful direction.
  if (e < 0.1 || g < 0.1) return null;
  const H: Vector3 = [east[0] / e, east[1] / e, east[2] / e];
  const A: Vector3 = [gravity[0] / g, gravity[1] / g, gravity[2] / g];
  const M = cross(A, H);
  // Pointing direction: the top edge (0, 1, 0), as on a compass held flat.
  return reading(H[1], M[1]);
}

/**
 * A magnetic heading from a fused rotation sensor: where the phone's top edge points, from the orientation
 * angles Android's rotation vector gives through expo-sensors' DeviceMotion.
 *
 * @param alpha The rotation about the vertical axis, in radians (`rotation.alpha`).
 * @param beta The rotation about the phone's x axis, its pitch, in radians (`rotation.beta`).
 * @returns The heading from magnetic north and how level the phone is, or `null` when an angle is NaN (the
 *   sensor has not produced a sample yet).
 * @remarks Expo gives the Android orientation as alpha, beta, gamma with the device-to-world (east, north, up)
 *   rotation R = Rz(α)·Rx(β)·Ry(γ); the direction read is R·(0, 1, 0), the top edge, as in
 *   {@link headingFromSensors}. The roll (gamma) does not move the top edge, so it is not needed. The fused sensor
 *   follows turns with the gyroscope and is far steadier than the raw pair: use it first, and fall back to
 *   {@link headingFromSensors} on phones without a gyroscope. This is written for Android's angles; do not feed it
 *   a browser's `DeviceOrientationEvent` (degrees, another convention).
 * @example
 * ```ts
 * headingFromRotation(0, 0); // → { heading: 0, level: 1 }: flat, pointing north
 * headingFromRotation(-Math.PI / 2, 0); // → { heading: 90, level: 1 }: flat, pointing east
 * headingFromRotation(0, Math.PI / 2); // → { heading: 0, level: 0 }: held upright, no direction to read
 * ```
 */
export function headingFromRotation(alpha: number, beta: number): CompassReading | null {
  const sa = Math.sin(alpha);
  const ca = Math.cos(alpha);
  const cb = Math.cos(beta);
  // Column 2 of R (the top edge), rows East and North.
  return reading(-sa * cb, ca * cb);
}

/**
 * The phone is used like a compass: held flat (screen up) and turned left or right, the top edge points the way.
 * `level` is the cosine of the top edge's tilt (1 = flat). Tilted more than ~70° from flat, the top edge points
 * mostly at the sky or the ground and its direction is unreliable. It counts as level again a little lower
 * (~65°), so the hint does not flicker.
 */
const MIN_LEVEL = 0.34;
const LEVEL_AGAIN = 0.42;

/**
 * Whether a phone is tipped too far from flat for its heading to be read.
 *
 * @param level The `level` of a {@link CompassReading}: 1 held flat, 0 with the top edge straight up or down.
 * @param wasTilted What this function said for the reading before. Default: false.
 * @returns True below 0.34 (more than about 70° from flat). Once tilted, it stays true until the level is back
 *   above 0.42 (about 65°), so that the answer does not flicker at the limit.
 * @remarks While it is true, hold the last heading still and ask for the phone to be laid flat: that is a
 *   different message from "this phone has no compass". Pass the previous answer back in, or the hysteresis is
 *   lost.
 * @example
 * ```ts
 * isTilted(1); // → false: flat
 * isTilted(0.3); // → true
 * isTilted(0.4, true); // → true: not level enough again yet
 * isTilted(0.4, false); // → false
 * isTilted(0.5, true); // → false
 * ```
 */
export function isTilted(level: number, wasTilted = false): boolean {
  return level < MIN_LEVEL || (wasTilted && level < LEVEL_AGAIN);
}

/**
 * The Earth's field is 25 to 65 µT everywhere on its surface. A reading well outside that is not the Earth:
 * a magnet, a speaker, a metal desk or a magnetic case is next to the phone, and the heading cannot be trusted
 * whatever the sensor says about itself.
 */
const FIELD_MIN = 18;
const FIELD_MAX = 80;
/** Back inside this narrower band before the field counts as normal again, so the warning does not flicker. */
const FIELD_OK_MIN = 22;
const FIELD_OK_MAX = 72;

/**
 * Whether the magnetic field a phone measures is too weak or too strong to be the Earth's: something magnetic is
 * next to it.
 *
 * @param strength The length of the magnetometer's vector, in microtesla (`Math.hypot(x, y, z)`).
 * @param wasDisturbed What this function said for the reading before. Default: false.
 * @returns True below 18 µT or above 80 µT. Once disturbed, it stays true until the strength is back between 22
 *   and 72 µT.
 * @remarks The Earth's field is 25 to 65 µT everywhere on its surface. A magnet, a speaker or a magnetic case
 *   bends the heading while the sensor still rates itself accurate: this catches that. One odd sample means
 *   little, so require the answer to hold for a moment (the Istaqem app waits 0.9 s) before you warn, and before
 *   you take the warning away.
 * @example
 * ```ts
 * isFieldDisturbed(45); // → false: an ordinary reading
 * isFieldDisturbed(140); // → true: a magnet nearby
 * isFieldDisturbed(75, true); // → true: not back to normal yet
 * isFieldDisturbed(75, false); // → false
 * isFieldDisturbed(50, true); // → false
 * ```
 */
export function isFieldDisturbed(strength: number, wasDisturbed = false): boolean {
  if (wasDisturbed) return !(strength > FIELD_OK_MIN && strength < FIELD_OK_MAX);
  return strength < FIELD_MIN || strength > FIELD_MAX;
}
