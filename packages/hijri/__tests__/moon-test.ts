/** The moon by the Hijri day (src/moon.ts). */
import { moonOn, type MoonPhase } from '../src';

describe('moonOn', () => {
  test('the phase of each day of the month', () => {
    const phases: Record<number, MoonPhase> = {
      1: 'waxingCrescent',
      6: 'waxingCrescent',
      7: 'firstQuarter',
      8: 'firstQuarter',
      9: 'waxingGibbous',
      13: 'waxingGibbous',
      14: 'full',
      16: 'full',
      17: 'waningGibbous',
      21: 'waningGibbous',
      22: 'lastQuarter',
      23: 'lastQuarter',
      24: 'waningCrescent',
      28: 'waningCrescent',
      29: 'new',
      30: 'new',
    };
    for (const [day, phase] of Object.entries(phases)) expect(moonOn(Number(day)).phase).toBe(phase);
  });

  test('the lit part grows to the middle of the month, then shrinks', () => {
    for (let day = 2; day <= 15; day++) expect(moonOn(day).lit).toBeGreaterThan(moonOn(day - 1).lit);
    for (let day = 17; day <= 30; day++) expect(moonOn(day).lit).toBeLessThan(moonOn(day - 1).lit);
    expect(moonOn(15).lit).toBeGreaterThan(0.99);
    expect(moonOn(1).lit).toBeLessThan(0.01);
    expect(moonOn(30).lit).toBeLessThan(0.01);
  });

  test('half lit at the quarters, to within a day', () => {
    expect(moonOn(8).lit).toBeCloseTo(0.5, 0);
    expect(moonOn(22.5).lit).toBeCloseTo(0.5, 0);
  });

  test('waxing in the first half only', () => {
    expect(moonOn(1).waxing).toBe(true);
    expect(moonOn(15).waxing).toBe(true);
    expect(moonOn(16).waxing).toBe(false);
    expect(moonOn(29).waxing).toBe(false);
  });

  test('a day that is not one: a dark new moon', () => {
    expect(moonOn(0)).toEqual({ lit: 0, waxing: true, phase: 'new' });
    expect(moonOn(-3).phase).toBe('new');
  });
});
