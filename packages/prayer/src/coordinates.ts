/**
 * A coordinate typed by hand. An Arabic keyboard gives ٣٦٫٧٥ (Persian ۳۶٫۷۵), some keyboards a decimal comma
 * or a typographic minus: all read as 36.75 / -36.75.
 *
 * @param text What was typed, in decimal degrees.
 * @returns The number, or NaN for an empty text or anything that is not one number.
 * @remarks Use it in place of `Number()` or `parseFloat()` on a coordinate field. It reads decimal degrees only,
 *   not degrees, minutes and seconds ("36°45′N"). It does not check the range: follow it with
 *   {@link validCoordinates}.
 * @example
 * ```ts
 * parseCoordinate('36.75'); // → 36.75
 * parseCoordinate('٣٦٫٧٥'); // → 36.75 (Arabic digits and decimal separator)
 * parseCoordinate('36,75'); // → 36.75 (decimal comma)
 * parseCoordinate('−3.05'); // → -3.05 (typographic minus)
 * parseCoordinate(''); // → NaN
 * parseCoordinate('36 45'); // → NaN
 * ```
 */
export function parseCoordinate(text: string): number {
  const latin = text
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[,٫،]/, '.')
    .replace(/^[−–]/, '-');
  return latin === '' ? NaN : Number(latin);
}

/**
 * Whether the two numbers are a place on Earth: a latitude from −90 to 90 and a longitude from −180 to 180.
 *
 * @param latitude Degrees north of the equator.
 * @param longitude Degrees east of Greenwich.
 * @returns True when both are finite and in range. Never throws.
 * @remarks Check what a user typed or a URL carried before making a `Place` of it: the calculation does not
 *   reject a latitude of 200, it gives times that mean nothing. The usual slip is the two numbers swapped, which
 *   this catches only when the longitude is beyond ±90.
 * @example
 * ```ts
 * validCoordinates(36.75, 3.05); // → true
 * validCoordinates(91, 0); // → false
 * validCoordinates(36.75, NaN); // → false
 * ```
 */
export function validCoordinates(latitude: number, longitude: number): boolean {
  return Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}
