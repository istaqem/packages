/**
 * Magnetic declination: how far magnetic north is from true north at a place (degrees, east positive), so a
 * compass reading can be turned into a true heading: true = magnetic + declination. The Qibla's bearing is from
 * true north, and the two differ by more than 10° in Moscow or Seattle, and by over 20° in parts of Canada, South
 * Africa and New Zealand.
 *
 * Computed here, from the place the app already has, with the World Magnetic Model 2025 (NOAA / British
 * Geological Survey, public domain; valid 2025 to 2030): no location permission, no network, the same answer on
 * every phone. Before this the Android compass took the figure from the system, which only gives one while the
 * app may read the phone's own position, so a city picked by hand left the dial on magnetic north.
 */

/** Gauss coefficients at 2025.0 in nT, one row per degree n = 0 … 12, order m = 0 … n. */
// prettier-ignore
const G = [
  0,
  -29351.8, -1410.8,
  -2556.6, 2951.1, 1649.3,
  1361, -2404.1, 1243.8, 453.6,
  895, 799.5, 55.7, -281.1, 12.1,
  -233.2, 368.9, 187.2, -138.7, -142, 20.9,
  64.4, 63.8, 76.9, -115.7, -40.9, 14.9, -60.7,
  79.5, -77, -8.8, 59.3, 15.8, 2.5, -11.1, 14.2,
  23.2, 10.8, -17.5, 2, -21.7, 16.9, 15, -16.8, 0.9,
  4.6, 7.8, 3, -0.2, -2.5, -13.1, 2.4, 8.6, -8.7, -12.9,
  -1.3, -6.4, 0.2, 2, -1, -0.6, -0.9, 1.5, 0.9, -2.7, -3.9,
  2.9, -1.5, -2.5, 2.4, -0.6, -0.1, -0.6, -0.1, 1.1, -1, -0.2, 2.6,
  -2, -0.2, 0.3, 1.2, -1.3, 0.6, 0.6, 0.5, -0.1, -0.4, -0.2, -1.3, -0.7,
];
// prettier-ignore
const H = [
  0,
  0, 4545.4,
  0, -3133.6, -815.1,
  0, -56.6, 237.5, -549.5,
  0, 278.6, -133.9, 212, -375.6,
  0, 45.4, 220.2, -122.9, 43, 106.1,
  0, -18.4, 16.8, 48.8, -59.8, 10.9, 72.7,
  0, -48.9, -14.4, -1, 23.4, -7.4, -25.1, -2.3,
  0, 7.1, -12.6, 11.4, -9.7, 12.7, 0.7, -5.2, 3.9,
  0, -24.8, 12.2, 8.3, -3.3, -5.2, 7.2, -0.6, 0.8, 10,
  0, 3.3, 0, 2.4, 5.3, -9.1, 0.4, -4.2, -3.8, 0.9, -9.1,
  0, 0, 2.9, -0.6, 0.2, 0.5, -0.3, -1.2, -1.7, -2.9, -1.8, -2.3,
  0, -1.3, 0.7, 1, -1.4, 0, 0.6, -0.1, 0.8, 0.1, -1, 0.1, 0.2,
];
/** Their yearly change, nT a year. */
// prettier-ignore
const G_RATE = [
  0,
  12, 9.7,
  -11.6, -5.2, -8,
  -1.3, -4.2, 0.4, -15.6,
  -1.6, -2.4, -6, 5.6, -7,
  0.6, 1.4, 0, 0.6, 2.2, 0.9,
  -0.2, -0.4, 0.9, 1.2, -0.9, 0.3, 0.9,
  0, -0.1, -0.1, 0.5, -0.1, -0.8, -0.8, 0.8,
  -0.1, 0.2, 0, 0.5, -0.1, 0.3, 0.2, 0, 0.2,
  0, -0.1, 0.1, 0.3, -0.3, 0, 0.3, -0.1, 0.1, -0.1,
  0.1, 0, 0.1, 0.1, 0, -0.3, 0, -0.1, -0.1, 0, 0,
  0, 0, 0, 0, 0, -0.1, 0, 0, -0.1, -0.1, -0.1, -0.1,
  0, 0, 0, 0, 0, 0, 0.1, 0, 0, 0, -0.1, 0, -0.1,
];
// prettier-ignore
const H_RATE = [
  0,
  0, -21.5,
  0, -27.7, -12.1,
  0, 4, -0.3, -4.1,
  0, -1.1, 4.1, 1.6, -4.4,
  0, -0.5, 2.2, 0.4, 1.7, 1.9,
  0, 0.3, -1.6, -0.4, 0.9, 0.7, 0.9,
  0, 0.6, 0.5, -0.8, 0, -1, 0.6, -0.2,
  0, -0.2, 0.5, -0.4, 0.4, -0.5, -0.6, 0.3, 0.2,
  0, -0.3, 0.3, -0.3, 0.3, 0.2, -0.1, -0.2, 0.4, 0.1,
  0, 0, 0, -0.2, 0.1, -0.1, 0.1, 0, -0.1, 0.2, 0,
  0, 0, 0.1, 0, 0.1, 0, 0, 0.1, 0, 0, 0, 0,
  0, 0, 0, -0.1, 0.1, 0, 0, 0, 0, 0, 0, 0, -0.1,
];

const EPOCH = 2025;
/** The model is fitted for 2025 to 2030. A little past that it still beats no correction; further out it is held. */
const LAST_YEAR = 2032;
const DEGREE = 12;
/** WGS 84 ellipsoid (km) and the model's reference sphere. */
const A = 6378.137;
const E2 = 0.00669437999014;
const SPHERE = 6371.2;

const at = (n: number, m: number) => (n * (n + 1)) / 2 + m;

/**
 * The magnetic declination at a place, from the World Magnetic Model 2025. Within about half a degree of the real
 * field away from the magnetic poles, where no compass is of use anyway.
 *
 * @param latitude Degrees north of the equator (south negative), on the WGS 84 ellipsoid.
 * @param longitude Degrees east of Greenwich (west negative; 240 and −120 are the same place).
 * @param date When. Default: now. The model is fitted for 2025 to 2030; from 2032 on the field is held as it was.
 * @param altitudeKm Height above the ellipsoid in km. Default: sea level.
 * @returns Degrees, east of true north positive: true heading = magnetic heading + declination.
 * @remarks Call it once for the user's place and reuse the figure: it changes by a fraction of a degree a year.
 *   Pass the result to `trueHeading` with each compass reading. It needs the place the app already has, no
 *   location permission and no network, so it works for a city picked by hand, where the system's own
 *   declination (which follows the phone's position) does not apply. Mind the order: latitude first.
 * @example
 * ```ts
 * const date = new Date('2026-12-05T12:00:00Z');
 * magneticDeclination(36.7538, 3.0588, date); // → 2.16… (Algiers: compasses point 2° east of true north)
 * magneticDeclination(55.7558, 37.6173, date); // → 12.15… (Moscow)
 * magneticDeclination(47.6062, -122.3321, date); // → 14.85… (Seattle)
 * ```
 */
export function magneticDeclination(latitude: number, longitude: number, date: Date = new Date(), altitudeKm = 0): number {
  const year = date.getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  const years = Math.min(LAST_YEAR, year + (date.getTime() - start) / (Date.UTC(year + 1, 0, 1) - start)) - EPOCH;

  // The poles themselves have no east: stay a hair inside them.
  const lat = (Math.max(-89.999, Math.min(89.999, latitude)) * Math.PI) / 180;
  const lon = (longitude * Math.PI) / 180;
  // From the ellipsoid (where latitude is measured) to the sphere the model is written on.
  const sinLat = Math.sin(lat);
  const cosLat = Math.cos(lat);
  const curve = A / Math.sqrt(1 - E2 * sinLat * sinLat);
  const p = (curve + altitudeKm) * cosLat;
  const z = (curve * (1 - E2) + altitudeKm) * sinLat;
  const r = Math.hypot(p, z);
  const s = z / r;
  const c = p / r;

  // Schmidt semi-normalised Legendre functions of sin(latitude on the sphere), and their slope with latitude.
  const P = new Float64Array(at(DEGREE, DEGREE) + 1);
  const dP = new Float64Array(P.length);
  P[0] = 1;
  for (let n = 1; n <= DEGREE; n++) {
    for (let m = 0; m <= n; m++) {
      const i = at(n, m);
      if (n === m) {
        const k = n === 1 ? 1 : Math.sqrt(1 - 1 / (2 * n));
        const prev = at(n - 1, n - 1);
        P[i] = k * c * P[prev];
        dP[i] = k * (c * dP[prev] - s * P[prev]);
      } else {
        const one = at(n - 1, m);
        // The term two degrees down only exists from m ≤ n − 2.
        const two = m <= n - 2 ? at(n - 2, m) : -1;
        const k = Math.sqrt((n - 1) * (n - 1) - m * m);
        const scale = Math.sqrt(n * n - m * m);
        P[i] = ((2 * n - 1) * s * P[one] - (two < 0 ? 0 : k * P[two])) / scale;
        dP[i] = ((2 * n - 1) * (s * dP[one] + c * P[one]) - (two < 0 ? 0 : k * dP[two])) / scale;
      }
    }
  }

  // The field on the sphere: north and east (down is only needed to turn north back onto the ellipsoid).
  let north = 0;
  let east = 0;
  let down = 0;
  const ratio = SPHERE / r;
  let power = ratio * ratio;
  for (let n = 1; n <= DEGREE; n++) {
    power *= ratio;
    for (let m = 0; m <= n; m++) {
      const i = at(n, m);
      const g = G[i] + years * G_RATE[i];
      const h = H[i] + years * H_RATE[i];
      const cos = Math.cos(m * lon);
      const sin = Math.sin(m * lon);
      north -= power * (g * cos + h * sin) * dP[i];
      east += (power * m * (g * sin - h * cos) * P[i]) / c;
      down -= power * (n + 1) * (g * cos + h * sin) * P[i];
    }
  }
  // Back to the ellipsoid's north: the two latitudes differ by up to a fifth of a degree.
  const turn = Math.asin(s) - lat;
  const x = north * Math.cos(turn) - down * Math.sin(turn);
  return (Math.atan2(east, x) * 180) / Math.PI;
}
