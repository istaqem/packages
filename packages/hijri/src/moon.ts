/**
 * The moon by the Hijri day: an estimate of its phase and of how much of it is lit, for drawing it.
 */

/** Days in a synodic month (new moon to new moon). */
const LUNATION = 29.53;

/** The eight phases of the moon, new moon first. */
export type MoonPhase =
  'new' | 'waxingCrescent' | 'firstQuarter' | 'waxingGibbous' | 'full' | 'waningGibbous' | 'lastQuarter' | 'waningCrescent';

/** The moon on a Hijri day, as {@link moonOn} estimates it. */
export interface HijriMoon {
  /** The lit fraction of the disc, 0 (dark) to 1 (full). */
  lit: number;
  /** `true` while the lit part is growing (the first half of the month). */
  waxing: boolean;
  /** The phase by name. */
  phase: MoonPhase;
}

/**
 * The moon's phase on a day of a Hijri month, estimated from the day number alone.
 *
 * @param day Day of the Hijri month, 1 to 30.
 * @returns The lit fraction, whether the moon is waxing, and the phase: new on days 29 and 30, a waxing crescent
 *   to day 6, first quarter on 7 and 8, waxing gibbous to 13, full from 14 to 16, waning gibbous to 21, last
 *   quarter on 22 and 23, then a waning crescent.
 * @remarks The Hijri month begins with the first visible crescent, so the day number is close to the moon's age.
 *   This is good enough to draw a moon on a card. It is not an astronomical calculation: it does not know the
 *   place, the hour or the real instant of the new moon, so do not use it to say whether the crescent can be
 *   seen.
 * @example
 * ```ts
 * import { hijriFor, moonOn } from '@istaqem/hijri';
 *
 * moonOn(14).phase; // → 'full'
 * moonOn(3).waxing; // → true
 * Math.round(moonOn(3).lit * 100); // → 7 (per cent of the disc)
 * moonOn(hijriFor(new Date(2026, 11, 8)).day).phase; // → 'waningCrescent' (the 28th)
 * ```
 */
export function moonOn(day: number): HijriMoon {
  const age = Math.max(0, day - 0.5);
  const lit = (1 - Math.cos((2 * Math.PI * age) / LUNATION)) / 2;
  const waxing = age < LUNATION / 2;
  const phase: MoonPhase =
    day >= 29 || day < 1
      ? 'new'
      : day <= 6
        ? 'waxingCrescent'
        : day <= 8
          ? 'firstQuarter'
          : day <= 13
            ? 'waxingGibbous'
            : day <= 16
              ? 'full'
              : day <= 21
                ? 'waningGibbous'
                : day <= 23
                  ? 'lastQuarter'
                  : 'waningCrescent';
  return { lit, waxing, phase };
}
