/**
 * A coordinate typed by hand. An Arabic keyboard gives ٣٦٫٧٥ (Persian ۳۶٫۷۵), some keyboards a decimal comma
 * or a typographic minus: all read as 36.75 / -36.75.
 *
 * @param text What was typed, in decimal degrees.
 * @returns The number, or NaN for an empty text or anything that is not one number.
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

/** Whether the two numbers are a place on Earth: a latitude from −90 to 90 and a longitude from −180 to 180. */
export function validCoordinates(latitude: number, longitude: number): boolean {
  return Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}
