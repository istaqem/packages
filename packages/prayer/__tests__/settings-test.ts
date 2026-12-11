import {
  type CalcSettings,
  clampOffset,
  computeDayOn,
  HIGH_LATITUDE_RULES,
  isHighLatId,
  isMadhabId,
  isValidSettings,
  MADHABS,
  METHODS,
  nightRuleFor,
  OFFSET_LIMIT,
  settingsProblems,
} from '../src';
import { ALGIERS } from './support/places';

describe('isMadhabId and isHighLatId', () => {
  test('the two schools', () => {
    expect(MADHABS).toEqual(['shafi', 'hanafi']);
    expect(MADHABS.every(isMadhabId)).toBe(true);
    for (const value of ['maliki', 'Shafi', '', undefined, null, 1]) expect(isMadhabId(value)).toBe(false);
  });

  test('the four high-latitude settings', () => {
    expect(HIGH_LATITUDE_RULES).toEqual(['auto', 'middleofthenight', 'seventhofthenight', 'twilightangle']);
    expect(HIGH_LATITUDE_RULES.every(isHighLatId)).toBe(true);
    for (const value of ['none', 'Auto', '', undefined, null, 7]) expect(isHighLatId(value)).toBe(false);
  });
});

describe('settingsProblems', () => {
  const good: CalcSettings = { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' };

  test('settings the calculation takes have none', () => {
    expect(settingsProblems(good)).toEqual([]);
    expect(settingsProblems({ ...good, prayerOffsets: {} })).toEqual([]);
    expect(settingsProblems({ ...good, prayerOffsets: { fajr: 2, isha: -5, asr: undefined } })).toEqual([]);
    // Beyond the limit is brought back by the calculation, not refused.
    expect(settingsProblems({ ...good, prayerOffsets: { maghrib: 45 } })).toEqual([]);
    // Fields the calculation does not read are no one's business.
    expect(settingsProblems({ ...good, theme: 'dark' })).toEqual([]);
  });

  test('every method with every school and rule is valid, and the calculation agrees', () => {
    for (const method of METHODS) {
      for (const madhab of MADHABS) {
        for (const highLatitude of HIGH_LATITUDE_RULES) {
          const settings = { method, madhab, highLatitude };
          expect(isValidSettings(settings)).toBe(true);
          expect(() => computeDayOn(ALGIERS, settings, { year: 2026, month: 6, day: 21 })).not.toThrow();
        }
      }
    }
  });

  test('what is not an object', () => {
    expect(settingsProblems(null)).toEqual([{ field: 'settings', message: 'The settings are not an object: null' }]);
    expect(settingsProblems(undefined)).toEqual([{ field: 'settings', message: 'The settings are not an object: undefined' }]);
    expect(settingsProblems('Karachi')).toEqual([{ field: 'settings', message: 'The settings are not an object: Karachi' }]);
  });

  test('each field at fault is named, in order', () => {
    expect(settingsProblems({})).toEqual([
      { field: 'method', message: 'Unknown calculation method: undefined' },
      { field: 'madhab', message: 'Unknown school for Asr: undefined' },
      { field: 'highLatitude', message: 'Unknown high-latitude rule: undefined' },
    ]);
    expect(settingsProblems({ method: 'Tehran', madhab: 'shafi', highLatitude: 'auto', prayerOffsets: { fajr: '2' } })).toEqual([
      { field: 'method', message: 'Unknown calculation method: Tehran' },
      { field: 'prayerOffsets', message: 'The offset for fajr is not a number: 2' },
    ]);
  });

  test('offsets: not an object, a time that does not exist, a value that is not a number', () => {
    expect(settingsProblems({ ...good, prayerOffsets: null })).toEqual([
      { field: 'prayerOffsets', message: 'The offsets are not an object: null' },
    ]);
    expect(settingsProblems({ ...good, prayerOffsets: 5 })).toEqual([
      { field: 'prayerOffsets', message: 'The offsets are not an object: 5' },
    ]);
    expect(settingsProblems({ ...good, prayerOffsets: { witr: 5, dhuhr: NaN, asr: Infinity, isha: 3 } })).toEqual([
      { field: 'prayerOffsets', message: 'An offset is for a time that does not exist: witr' },
      { field: 'prayerOffsets', message: 'The offset for dhuhr is not a number: NaN' },
      { field: 'prayerOffsets', message: 'The offset for asr is not a number: Infinity' },
    ]);
  });
});

describe('isValidSettings', () => {
  test('the examples', () => {
    expect(isValidSettings({ method: 'Karachi', madhab: 'hanafi', highLatitude: 'auto', prayerOffsets: { isha: -5 } })).toBe(true);
    expect(isValidSettings({ method: 'Karachi', madhab: 'hanafi' })).toBe(false);
    expect(isValidSettings('Karachi')).toBe(false);
  });
});

describe('clampOffset', () => {
  test('whole minutes within the limit', () => {
    expect([clampOffset(2), clampOffset(12.6), clampOffset(45), clampOffset(-90), clampOffset(-0.4)]).toEqual([2, 13, 30, -30, -0]);
    expect(clampOffset(OFFSET_LIMIT + 1)).toBe(OFFSET_LIMIT);
  });

  test('nothing, zero and what is not a number change nothing', () => {
    expect([clampOffset(undefined), clampOffset(null), clampOffset(0), clampOffset(NaN)]).toEqual([0, 0, 0, 0]);
  });

  test('it is what the calculation does to the user’s minutes', () => {
    const day = { year: 2026, month: 12, day: 5 };
    const base = computeDayOn(ALGIERS, { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' }, day).times;
    for (const minutes of [2, 12.6, 45, -90, -0.4]) {
      const moved = computeDayOn(
        ALGIERS,
        { method: 'algeria', madhab: 'shafi', highLatitude: 'auto', prayerOffsets: { asr: minutes } },
        day,
      ).times;
      expect((moved.asr.getTime() - base.asr.getTime()) / 60_000).toBe(clampOffset(minutes) + 0);
    }
  });
});

describe('nightRuleFor', () => {
  test('auto picks by latitude, north and south', () => {
    expect(nightRuleFor('auto', 36.75)).toBe('middleofthenight');
    expect(nightRuleFor('auto', 48)).toBe('middleofthenight');
    expect(nightRuleFor('auto', 48.01)).toBe('twilightangle');
    expect(nightRuleFor('auto', 51.5)).toBe('twilightangle');
    expect(nightRuleFor('auto', -53.2)).toBe('twilightangle');
    expect(nightRuleFor('auto', -30)).toBe('middleofthenight');
  });

  test('a rule chosen by hand stays', () => {
    expect(nightRuleFor('seventhofthenight', 51.5)).toBe('seventhofthenight');
    expect(nightRuleFor('middleofthenight', 60)).toBe('middleofthenight');
    expect(nightRuleFor('twilightangle', 10)).toBe('twilightangle');
  });
});
