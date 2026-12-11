import {
  defaultMethodFor,
  describeMethod,
  isMethodId,
  listMethods,
  METHOD_RULES,
  methodName,
  type MethodId,
  METHODS,
  type PrayerLang,
  PRAYERS,
  RAMADAN_ISHA_INTERVAL,
} from '../src';

const LANGS: PrayerLang[] = ['en', 'fr', 'es', 'ru', 'ar'];

describe('isMethodId', () => {
  test('the fifteen methods, exactly as written', () => {
    expect(METHODS.every(isMethodId)).toBe(true);
    expect(isMethodId('UmmAlQura')).toBe(true);
    expect(isMethodId('ummalqura')).toBe(false);
    expect(isMethodId('Algeria')).toBe(false);
    expect(isMethodId('Tehran')).toBe(false);
  });

  test('anything else is not one', () => {
    for (const value of [undefined, null, 3, {}, ['algeria'], '', 'constructor', 'toString']) expect(isMethodId(value)).toBe(false);
  });
});

describe('methodName', () => {
  test('every method has a name in every language', () => {
    for (const lang of LANGS) {
      const names = METHODS.map((method) => methodName(method, lang));
      expect(names.every((name) => name.trim().length > 0)).toBe(true);
      expect(new Set(names).size).toBe(METHODS.length);
    }
  });

  test('the examples', () => {
    expect(methodName('Turkey')).toBe('Diyanet, Türkiye');
    expect(methodName('morocco', 'fr')).toBe('Maroc (Ministère des Habous)');
    expect(methodName('UmmAlQura', 'ar')).toBe('أم القرى، مكة المكرمة');
  });

  test('a language it does not have reads in English', () => {
    expect(methodName('Kuwait', 'de' as PrayerLang)).toBe('Kuwait');
    expect(methodName('MuslimWorldLeague', 'toString' as PrayerLang)).toBe('Muslim World League');
  });

  test('a method that does not exist throws', () => {
    expect(() => methodName('Tehran' as MethodId)).toThrow(new RangeError('Unknown calculation method: Tehran'));
    expect(() => describeMethod(undefined as unknown as MethodId)).toThrow(RangeError);
  });
});

describe('describeMethod', () => {
  test('the examples', () => {
    expect(describeMethod('UmmAlQura')).toEqual({
      id: 'UmmAlQura',
      name: 'Umm al-Qura, Makkah',
      regional: false,
      regions: ['SA'],
      fajrAngle: 18.5,
      ishaAngle: null,
      ishaInterval: 90,
      ramadanIshaInterval: 120,
      adjust: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      roundUp: false,
      seasonal: false,
    });
    expect(describeMethod('algeria').adjust).toEqual({ fajr: 0, sunrise: 0, dhuhr: 2, asr: 0, maghrib: 3, isha: 0 });
    expect(RAMADAN_ISHA_INTERVAL).toBe(120);
  });

  test('every description says what METHOD_RULES holds', () => {
    for (const method of METHODS) {
      const rules = METHOD_RULES[method];
      const info = describeMethod(method);
      expect(info.id).toBe(method);
      expect(info.fajrAngle).toBe(rules.fajrAngle);
      expect(info.ishaInterval).toBe(rules.ishaInterval ?? null);
      expect(info.ishaAngle).toBe(rules.ishaInterval ? null : rules.ishaAngle);
      for (const key of PRAYERS) expect(info.adjust[key]).toBe(rules.adjust?.[key] ?? 0);
      expect(info.roundUp).toBe(rules.roundUp === true);
      expect(info.seasonal).toBe(rules.seasonal === true);
      expect(info.ramadanIshaInterval).toBe(method === 'UmmAlQura' ? 120 : null);
      // The countries are those defaultMethodFor sends to this method.
      for (const region of info.regions) expect(defaultMethodFor(region).method).toBe(method);
    }
  });

  test('the regional authorities, the special cases and the countries', () => {
    expect(METHODS.filter((method) => describeMethod(method).regional)).toEqual(['algeria', 'morocco', 'tunisia', 'france']);
    expect(METHODS.filter((method) => describeMethod(method).roundUp)).toEqual(['Singapore']);
    expect(METHODS.filter((method) => describeMethod(method).seasonal)).toEqual(['MoonsightingCommittee']);
    expect(describeMethod('france').regions).toEqual(['FR', 'BE']);
    expect(describeMethod('Karachi').regions).toEqual(['PK', 'IN', 'BD', 'AF']);
    expect(describeMethod('MuslimWorldLeague').regions).toEqual([]);
    expect(describeMethod('Qatar')).toMatchObject({ ishaAngle: null, ishaInterval: 90, ramadanIshaInterval: null });
    expect(describeMethod('Turkey', 'ru').name).toBe('Диянет, Турция');
  });
});

describe('listMethods', () => {
  test('every method, in the order of METHODS', () => {
    expect(listMethods().map((method) => method.id)).toEqual(METHODS);
    const french = listMethods('fr');
    expect(french).toHaveLength(15);
    expect(french[0].name).toBe('Algérie (Ministère des Affaires religieuses)');
    expect(
      listMethods()
        .filter((method) => method.regions.includes('MY'))
        .map((method) => method.id),
    ).toEqual(['Singapore']);
  });
});
