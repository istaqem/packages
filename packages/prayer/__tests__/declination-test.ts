import { magneticDeclination } from '../src';

/** A decimal year (2027.5) as a Date. */
function atYear(year: number): Date {
  const whole = Math.floor(year);
  const start = Date.UTC(whole, 0, 1);
  return new Date(start + (year - whole) * (Date.UTC(whole + 1, 0, 1) - start));
}

/**
 * The official test values of the World Magnetic Model 2025: "Test Values for WMM2025", NOAA National Centers
 * for Environmental Information, https://www.ncei.noaa.gov/sites/default/files/2025-02/WMM2025testvalues.pdf
 * (read 8 December 2026). Every row of the table: the date, the height above the WGS 84 ellipsoid in km, the
 * latitude and longitude in degrees, the north (X) and east (Y) parts of the field in nT, and the declination D
 * in degrees.
 */
const WMM2025_TEST_VALUES: [year: number, heightKm: number, latitude: number, longitude: number, x: number, y: number, d: number][] = [
  [2025.0, 0, 80, 0, 6521.6, 145.9, 1.28],
  [2025.0, 0, 0, 120, 39677.8, -109.6, -0.16],
  [2025.0, 0, -80, 240, 6117.5, 15751.9, 68.78],
  [2025.0, 100, 80, 0, 6216, 92.4, 0.85],
  [2025.0, 100, 0, 120, 37688.6, -96.2, -0.15],
  [2025.0, 100, -80, 240, 5907.6, 14780.3, 68.21],
  [2027.5, 0, 80, 0, 6500.8, 294.5, 2.59],
  [2027.5, 0, 0, 120, 39701.6, -167.4, -0.24],
  [2027.5, 0, -80, 240, 6200.7, 15730.3, 68.49],
  [2027.5, 100, 80, 0, 6196.7, 233.8, 2.16],
  [2027.5, 100, 0, 120, 37711.5, -148.7, -0.23],
  [2027.5, 100, -80, 240, 5984, 14760.1, 67.93],
];

describe('magneticDeclination against the official WMM2025 test values (NOAA / NCEI)', () => {
  test.each(WMM2025_TEST_VALUES)('%d, %d km, latitude %d, longitude %d', (year, heightKm, latitude, longitude, x, y, d) => {
    const ours = magneticDeclination(latitude, longitude, atYear(year), heightKm);
    // The table gives D to two decimals.
    expect(Math.abs(ours - d)).toBeLessThanOrEqual(0.005);
    // Tighter: the angle of the table's own X and Y. They are rounded to 0.1 nT, so each can be 0.05 nT off,
    // which moves the angle by at most 0.05 × √2 / H radians.
    const fromField = (Math.atan2(y, x) * 180) / Math.PI;
    const rounding = (((0.05 * Math.SQRT2) / Math.hypot(x, y)) * 180) / Math.PI;
    expect(rounding).toBeLessThan(0.0007);
    expect(Math.abs(ours - fromField)).toBeLessThanOrEqual(rounding);
  });

  test('a longitude counted east from 0 to 360 gives what the same place gives from −180 to 180', () => {
    expect(magneticDeclination(-80, 240, atYear(2025))).toBeCloseTo(magneticDeclination(-80, -120, atYear(2025)), 9);
  });
});

describe('magneticDeclination', () => {
  const DEC_2026 = new Date(Date.UTC(2026, 11, 8));

  test('east is positive, west negative', () => {
    // Moscow and Seattle have magnetic north well east of true north; the east of Brazil has it far to the west.
    expect(magneticDeclination(55.7558, 37.6173, DEC_2026)).toBeGreaterThan(10);
    expect(magneticDeclination(47.6062, -122.3321, DEC_2026)).toBeGreaterThan(10);
    expect(magneticDeclination(-8.05, -34.9, DEC_2026)).toBeLessThan(-15);
  });

  test('a few degrees east over North Africa and Arabia', () => {
    const algiers = magneticDeclination(36.7538, 3.0588, DEC_2026);
    const makkah = magneticDeclination(21.4225, 39.8262, DEC_2026);
    expect(algiers).toBeGreaterThan(1);
    expect(algiers).toBeLessThan(4);
    expect(makkah).toBeGreaterThan(2);
    expect(makkah).toBeLessThan(5);
  });

  test('the date defaults to now, and the height to sea level', () => {
    const now = new Date();
    expect(magneticDeclination(36.7538, 3.0588)).toBeCloseTo(magneticDeclination(36.7538, 3.0588, now, 0), 4);
  });

  test('it drifts with the years, and with the height', () => {
    const at2025 = magneticDeclination(80, 0, atYear(2025));
    // The table's own rate there: 0.52° a year.
    expect(magneticDeclination(80, 0, atYear(2026)) - at2025).toBeCloseTo(0.52, 1);
    expect(magneticDeclination(80, 0, atYear(2025), 100)).not.toBe(at2025);
  });

  test('past 2032 the field is held as it was: the model is not stretched further', () => {
    const held = magneticDeclination(36.7538, 3.0588, atYear(2032));
    expect(magneticDeclination(36.7538, 3.0588, atYear(2040))).toBe(held);
    expect(magneticDeclination(36.7538, 3.0588, atYear(2031.5))).not.toBe(held);
  });

  test('at the poles it still answers with a number between −180 and 180', () => {
    for (const latitude of [90, -90, 89.9999, -89.9999]) {
      const d = magneticDeclination(latitude, 0, DEC_2026);
      expect(Number.isFinite(d)).toBe(true);
      expect(Math.abs(d)).toBeLessThanOrEqual(180);
    }
    // The pole itself reads as the point a hair inside it.
    expect(magneticDeclination(90, 45, DEC_2026)).toBe(magneticDeclination(89.999, 45, DEC_2026));
  });

  test('it varies smoothly: neighbouring places and days read almost the same', () => {
    const here = magneticDeclination(48.8566, 2.3522, DEC_2026);
    expect(Math.abs(magneticDeclination(48.9, 2.4, DEC_2026) - here)).toBeLessThan(0.1);
    expect(Math.abs(magneticDeclination(48.8566, 2.3522, new Date(Date.UTC(2026, 11, 9))) - here)).toBeLessThan(0.01);
  });
});
