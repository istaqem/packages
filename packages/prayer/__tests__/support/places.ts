import type { CalcSettings, Place } from '../../src';

export const ALGIERS: Place = { latitude: 36.7538, longitude: 3.0588, country: 'DZ', timeZone: 'Africa/Algiers', name: 'Algiers' };
export const MAKKAH: Place = { latitude: 21.4225, longitude: 39.8262, country: 'SA', timeZone: 'Asia/Riyadh', name: 'Makkah' };
export const PARIS: Place = { latitude: 48.8566, longitude: 2.3522, country: 'FR', timeZone: 'Europe/Paris', name: 'Paris' };
export const LONDON: Place = { latitude: 51.5074, longitude: -0.1278, country: 'GB', timeZone: 'Europe/London', name: 'London' };
export const OSLO: Place = { latitude: 59.9139, longitude: 10.7522, country: 'NO', timeZone: 'Europe/Oslo', name: 'Oslo' };
export const TROMSO: Place = { latitude: 69.6492, longitude: 18.9553, country: 'NO', timeZone: 'Europe/Oslo', name: 'Tromsø' };

export const ALGERIA: CalcSettings = { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' };

/** "HH:MM" of an instant on a zone's clock; "NaN" for an Invalid Date. */
export function hm(date: Date, timeZone = 'Africa/Algiers'): string {
  if (isNaN(date.getTime())) return 'NaN';
  return date.toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
}

/** An instant given as Algiers wall-clock time (UTC+1 all year). */
export function algiers(iso: string): Date {
  return new Date(`${iso}+01:00`);
}

const at = (name: string, latitude: number, longitude: number): Place => ({ name, latitude, longitude });

/**
 * The places of the parity test: every kind of sky the calculation meets. Both hemispheres, the equator, the
 * latitudes where a rule switches (48° for "auto", 55° for the Moonsighting Committee, 65° for the polar
 * fallback), inside both polar circles, and both sides of the date line, where solar noon can fall on the UTC
 * day before or after.
 */
export const GRID_PLACES: Place[] = [
  // The equator and the tropics.
  at('Gulf of Guinea (0, 0)', 0, 0),
  at('Quito', -0.1807, -78.4678),
  at('Nairobi', -1.2921, 36.8219),
  at('Singapore', 1.3521, 103.8198),
  at('Jakarta', -6.2088, 106.8456),
  at('Makkah', 21.4225, 39.8262),
  at('Madinah', 24.4672, 39.6111),
  at('Dubai', 25.2048, 55.2708),
  at('Karachi', 24.8607, 67.0011),
  at('Doha', 25.2854, 51.531),
  at('Kuwait City', 29.3759, 47.9774),
  at('Cairo', 30.0444, 31.2357),
  // North Africa, Europe and North America.
  at('Algiers', 36.7538, 3.0588),
  at('Djelfa', 34.6704, 3.263),
  at('Casablanca', 33.5731, -7.5898),
  at('Tunis', 36.8065, 10.1815),
  at('Istanbul', 41.0082, 28.9784),
  at('New York', 40.7128, -74.006),
  at('Los Angeles', 34.0522, -118.2437),
  at('On the 48th parallel', 48, 11.5),
  at('Paris', 48.8566, 2.3522),
  at('London', 51.5074, -0.1278),
  at('On the 55th parallel', 55, -1.6),
  at('Edinburgh', 55.9533, -3.1883),
  at('Oslo', 59.9139, 10.7522),
  at('Anchorage', 61.2181, -149.9003),
  // Around and inside the Arctic circle.
  at('Reykjavik', 64.1466, -21.9426),
  at('Just above 65°', 65.3, 25.5),
  at('Murmansk', 68.9585, 33.0827),
  at('Tromsø', 69.6492, 18.9553),
  at('Utqiagvik', 71.2906, -156.7886),
  at('Longyearbyen', 78.2232, 15.6267),
  // The southern hemisphere, down to Antarctica.
  at('Cape Town', -33.9249, 18.4241),
  at('Sydney', -33.8688, 151.2093),
  at('South of the 48th parallel', -48.5, -72),
  at('Ushuaia', -54.8019, -68.303),
  at('Rothera', -67.5678, -68.1267),
  at('McMurdo', -77.8419, 166.6863),
  // Both sides of the date line.
  at('Honolulu', 21.3069, -157.8583),
  at('Kiritimati', 1.8721, -157.4278),
  at('Apia', -13.8333, -171.7667),
  at('Suva', -18.1248, 178.4501),
  at('Taveuni, 179.99° east', -16.8, 179.99),
  at('Taveuni, 179.99° west', -16.8, -179.99),
  at('Auckland', -36.8509, 174.7645),
  at('Anadyr', 64.7337, 177.5089),
];
