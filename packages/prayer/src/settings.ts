/**
 * Checking calculation settings that come from outside your code: storage written by an older version, a URL, a
 * form. The calculation throws on a method it does not know; these functions answer first, without throwing.
 */
import { isMethodId, PRAYERS } from './methods';
import type { CalcSettings, HighLatId, MadhabId } from './prayer';

/** The two schools for Asr, in the order a picker lists them. */
export const MADHABS: readonly MadhabId[] = ['shafi', 'hanafi'];

/** The four values of the high-latitude setting, 'auto' first. */
export const HIGH_LATITUDE_RULES: readonly HighLatId[] = ['auto', 'middleofthenight', 'seventhofthenight', 'twilightangle'];

/**
 * Whether a value is one of the two schools for Asr.
 *
 * @param value Anything.
 * @returns True for `'shafi'` and `'hanafi'`. Never throws.
 * @example
 * ```ts
 * isMadhabId('hanafi'); // → true
 * isMadhabId('maliki'); // → false: the Maliki Asr is the 'shafi' one
 * ```
 */
export function isMadhabId(value: unknown): value is MadhabId {
  return MADHABS.includes(value as MadhabId);
}

/**
 * Whether a value is one of the high-latitude settings.
 *
 * @param value Anything.
 * @returns True for `'auto'`, `'middleofthenight'`, `'seventhofthenight'` and `'twilightangle'`. Never throws.
 * @example
 * ```ts
 * isHighLatId('auto'); // → true
 * isHighLatId('twilightangle'); // → true
 * isHighLatId('none'); // → false
 * ```
 */
export function isHighLatId(value: unknown): value is HighLatId {
  return HIGH_LATITUDE_RULES.includes(value as HighLatId);
}

/** One thing wrong with a settings object: what {@link settingsProblems} lists. */
export interface SettingsProblem {
  /** The part at fault: `'settings'` when the value is not an object at all. */
  field: 'settings' | 'method' | 'madhab' | 'highLatitude' | 'prayerOffsets';
  /** What is wrong, in English, naming the value. For a log or a developer, not for the user. */
  message: string;
}

/**
 * Everything wrong with a value meant to be calculation settings.
 *
 * @param value Anything: parsed JSON, a saved object, what a form produced.
 * @returns The problems, in the order of the fields. An empty list means `computeDayOn` will take the value.
 * @remarks Use it where you want to say what is wrong or repair field by field (replace an unknown method with
 *   `defaultMethodFor(country).method`). For a plain yes or no, {@link isValidSettings}. An offset beyond ±30 is
 *   not a problem: the calculation brings it back to the limit (see `clampOffset`). An offset that is not a
 *   number, or one for a key that is not one of the six times, is.
 * @example
 * ```ts
 * settingsProblems({ method: 'algeria', madhab: 'shafi', highLatitude: 'auto' }); // → []
 *
 * settingsProblems({ method: 'Tehran', madhab: 'shafi', highLatitude: 'auto', prayerOffsets: { fajr: '2' } });
 * // → [
 * //   { field: 'method', message: 'Unknown calculation method: Tehran' },
 * //   { field: 'prayerOffsets', message: 'The offset for fajr is not a number: 2' },
 * // ]
 *
 * settingsProblems(null); // → [{ field: 'settings', message: 'The settings are not an object: null' }]
 * ```
 */
export function settingsProblems(value: unknown): SettingsProblem[] {
  if (typeof value !== 'object' || value === null) {
    return [{ field: 'settings', message: `The settings are not an object: ${String(value)}` }];
  }
  const { method, madhab, highLatitude, prayerOffsets } = value as Record<string, unknown>;
  const problems: SettingsProblem[] = [];
  if (!isMethodId(method)) problems.push({ field: 'method', message: `Unknown calculation method: ${String(method)}` });
  if (!isMadhabId(madhab)) problems.push({ field: 'madhab', message: `Unknown school for Asr: ${String(madhab)}` });
  if (!isHighLatId(highLatitude)) {
    problems.push({ field: 'highLatitude', message: `Unknown high-latitude rule: ${String(highLatitude)}` });
  }
  if (prayerOffsets !== undefined) {
    if (typeof prayerOffsets !== 'object' || prayerOffsets === null) {
      problems.push({ field: 'prayerOffsets', message: `The offsets are not an object: ${String(prayerOffsets)}` });
    } else {
      for (const [key, minutes] of Object.entries(prayerOffsets)) {
        if (!(PRAYERS as string[]).includes(key)) {
          problems.push({ field: 'prayerOffsets', message: `An offset is for a time that does not exist: ${key}` });
        } else if (minutes !== undefined && (typeof minutes !== 'number' || !Number.isFinite(minutes))) {
          problems.push({ field: 'prayerOffsets', message: `The offset for ${key} is not a number: ${String(minutes)}` });
        }
      }
    }
  }
  return problems;
}

/**
 * Whether a value can be given to the calculation as its settings.
 *
 * @param value Anything.
 * @returns True when {@link settingsProblems} finds nothing. Never throws.
 * @remarks Check settings read from storage or from a URL before the first calculation, and fall back to
 *   `{ ...defaultMethodFor(country), highLatitude: 'auto' }` when they fail.
 * @example
 * ```ts
 * isValidSettings({ method: 'Karachi', madhab: 'hanafi', highLatitude: 'auto', prayerOffsets: { isha: -5 } }); // → true
 * isValidSettings({ method: 'Karachi', madhab: 'hanafi' }); // → false: no high-latitude rule
 * isValidSettings('Karachi'); // → false
 * ```
 */
export function isValidSettings(value: unknown): value is CalcSettings {
  return settingsProblems(value).length === 0;
}
