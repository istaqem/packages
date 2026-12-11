/**
 * The words, counts and colours of the rules. The words are the Istaqem app's colour key (its tests compare them
 * with the app's own strings); here they are checked for shape: every rule in every language, the name opening the
 * label, the counts agreeing with the digits the labels show.
 */
import {
  isTajweedRule,
  TAJWEED_COUNTS,
  TAJWEED_DESCRIPTIONS,
  TAJWEED_LABELS,
  TAJWEED_LANGS,
  TAJWEED_NAMES,
  TAJWEED_PALETTES,
  TAJWEED_RULES,
  tajweedColor,
  tajweedLabel,
  tajweedName,
  tajweedPalette,
  tajweedRuleInfo,
  type TajweedRule,
  type TajweedScheme,
  type TajweedVision,
} from '../src';

const VISIONS: TajweedVision[] = ['normal', 'deutan', 'protan', 'tritan'];
const SCHEMES: TajweedScheme[] = ['light', 'dark'];
const sorted = (rules: readonly string[]) => [...rules].sort();

describe('the words', () => {
  test('five languages, and every rule has a label and a name in each', () => {
    expect(TAJWEED_LANGS).toEqual(['en', 'fr', 'ar', 'es', 'ru']);
    expect(sorted(Object.keys(TAJWEED_LABELS))).toEqual(sorted(TAJWEED_LANGS));
    expect(sorted(Object.keys(TAJWEED_NAMES))).toEqual(sorted(TAJWEED_LANGS));
    for (const lang of TAJWEED_LANGS) {
      expect(sorted(Object.keys(TAJWEED_LABELS[lang]))).toEqual(sorted(TAJWEED_RULES));
      expect(sorted(Object.keys(TAJWEED_NAMES[lang]))).toEqual(sorted(TAJWEED_RULES));
      for (const rule of TAJWEED_RULES) {
        expect(tajweedLabel(rule, lang)).toBe(TAJWEED_LABELS[lang][rule]);
        expect(tajweedName(rule, lang)).toBe(TAJWEED_NAMES[lang][rule]);
        expect(tajweedName(rule, lang).trim()).not.toBe('');
      }
    }
  });

  test('the name opens the label, and the label adds something only for the madds and the ghunnah', () => {
    for (const lang of TAJWEED_LANGS) {
      for (const rule of TAJWEED_RULES) {
        const { name, label, detail } = tajweedRuleInfo(rule, lang);
        expect(label.startsWith(name)).toBe(true);
        expect(label.endsWith(detail)).toBe(true);
        expect(detail).not.toMatch(/^[\s·:]/);
        expect(detail === '').toBe(['silent', 'tafkhim', 'qalqalah'].includes(rule));
        expect(detail === '').toBe(name === label);
      }
    }
  });

  test('labels and names are all different within a language', () => {
    for (const lang of TAJWEED_LANGS) {
      expect(new Set(Object.values(TAJWEED_LABELS[lang])).size).toBe(7);
      expect(new Set(Object.values(TAJWEED_NAMES[lang])).size).toBe(7);
    }
  });

  test('English is the default language', () => {
    expect(tajweedLabel('maddLazim')).toBe('Necessary madd · 6 counts');
    expect(tajweedName('maddLazim')).toBe('Necessary madd');
    expect(tajweedRuleInfo('maddLazim').label).toBe('Necessary madd · 6 counts');
  });

  test('the Arabic words are Arabic and the Russian ones Cyrillic', () => {
    for (const rule of TAJWEED_RULES) {
      expect(tajweedName(rule, 'ar')).toMatch(/^[\u0621-\u064a ]+$/);
      expect(tajweedName(rule, 'ru')).toMatch(/[\u0400-\u04ff]/);
    }
  });
});

describe('the counts', () => {
  test('six for the necessary madd, four or five for the obligatory, two, four or five for the permissible, two for the ghunnah', () => {
    expect(TAJWEED_COUNTS).toEqual({
      maddLazim: [6],
      maddWajib: [4, 5],
      maddJaiz: [2, 4, 5],
      ghunnah: [2],
      silent: [],
      tafkhim: [],
      qalqalah: [],
    });
  });

  test('the labels of the madds show the same numbers, in every language', () => {
    const madds: TajweedRule[] = ['maddLazim', 'maddWajib', 'maddJaiz'];
    for (const lang of TAJWEED_LANGS) {
      for (const rule of madds) expect((tajweedLabel(rule, lang).match(/\d/g) ?? []).map(Number)).toEqual(TAJWEED_COUNTS[rule]);
    }
  });

  test('the descriptions are in English, one per rule, and tell the same counts', () => {
    expect(sorted(Object.keys(TAJWEED_DESCRIPTIONS))).toEqual(sorted(TAJWEED_RULES));
    for (const rule of TAJWEED_RULES) {
      expect(TAJWEED_DESCRIPTIONS[rule]).toMatch(/^[A-Z][ -~]+$/);
      expect((TAJWEED_DESCRIPTIONS[rule].match(/\d/g) ?? []).map(Number)).toEqual(TAJWEED_COUNTS[rule]);
    }
  });
});

describe('tajweedRuleInfo', () => {
  test('puts everything about a rule in one object', () => {
    expect(tajweedRuleInfo('maddJaiz')).toEqual({
      rule: 'maddJaiz',
      name: 'Permissible madd',
      label: 'Permissible madd · 2, 4 or 5 counts',
      detail: '2, 4 or 5 counts',
      description: 'Madd jaiz munfasil and silah kubra, 2, 4 or 5 counts',
      counts: [2, 4, 5],
    });
  });

  test('the detail drops the separator of each language, and the description stays in English', () => {
    expect(tajweedRuleInfo('ghunnah', 'fr').detail).toBe('ikhfa, idgham, iqlab');
    const arabic = tajweedRuleInfo('ghunnah', 'ar');
    expect(arabic.label).toBe(`${arabic.name}: ${arabic.detail}`);
    const lazim = tajweedRuleInfo('maddLazim', 'ar');
    expect(lazim.label).toBe(`${lazim.name} ${lazim.detail}`);
    expect(lazim.detail.startsWith('6')).toBe(true);
    expect(lazim.description).toBe(TAJWEED_DESCRIPTIONS.maddLazim);
    expect(tajweedRuleInfo('qalqalah', 'ru')).toMatchObject({ detail: '', counts: [] });
  });
});

describe('isTajweedRule', () => {
  test('the seven names, and nothing else', () => {
    for (const rule of TAJWEED_RULES) expect(isTajweedRule(rule)).toBe(true);
    for (const other of ['ikhfa', 'Qalqalah', '', ' qalqalah', null, undefined, 3, ['qalqalah'], {}])
      expect(isTajweedRule(other)).toBe(false);
  });
});

describe('the colours', () => {
  test('four visions, light and dark, a six-digit colour for every rule', () => {
    expect(sorted(Object.keys(TAJWEED_PALETTES))).toEqual(sorted(VISIONS));
    for (const vision of VISIONS) {
      expect(sorted(Object.keys(TAJWEED_PALETTES[vision]))).toEqual(sorted(SCHEMES));
      for (const scheme of SCHEMES) {
        const palette = TAJWEED_PALETTES[vision][scheme];
        expect(sorted(Object.keys(palette))).toEqual(sorted(TAJWEED_RULES));
        for (const rule of TAJWEED_RULES) expect(palette[rule]).toMatch(/^#[0-9A-F]{6}$/);
        expect(new Set(Object.values(palette)).size).toBe(7);
      }
    }
  });

  test('the key of the printed mushafs: reds and orange for the madds, green, grey, two blues', () => {
    expect(TAJWEED_PALETTES.normal.light).toEqual({
      maddLazim: '#A0001C',
      maddWajib: '#E2262F',
      maddJaiz: '#EA7A0C',
      ghunnah: '#17913A',
      silent: '#9C9A94',
      tafkhim: '#1C3D9E',
      qalqalah: '#2C97D3',
    });
    expect(TAJWEED_PALETTES.normal.dark).toEqual({
      maddLazim: '#FF5C70',
      maddWajib: '#FF8A7A',
      maddJaiz: '#FFB45E',
      ghunnah: '#5FD47E',
      silent: '#8E8E93',
      tafkhim: '#86A8FF',
      qalqalah: '#6CCBFF',
    });
  });

  test('what is not read keeps the same grey for every vision', () => {
    for (const vision of VISIONS) {
      expect(TAJWEED_PALETTES[vision].light.silent).toBe('#9C9A94');
      expect(TAJWEED_PALETTES[vision].dark.silent).toBe('#8E8E93');
    }
  });

  test('tajweedPalette gives a copy: light and normal vision unless asked', () => {
    expect(tajweedPalette()).toEqual(TAJWEED_PALETTES.normal.light);
    expect(tajweedPalette('dark')).toEqual(TAJWEED_PALETTES.normal.dark);
    expect(tajweedPalette('light', 'deutan')).toEqual(TAJWEED_PALETTES.deutan.light);
    expect(tajweedPalette('dark', 'tritan')).toEqual(TAJWEED_PALETTES.tritan.dark);
    const mine = tajweedPalette();
    mine.silent = '#000000';
    expect(TAJWEED_PALETTES.normal.light.silent).toBe('#9C9A94');
    expect(tajweedPalette()).not.toBe(TAJWEED_PALETTES.normal.light);
  });

  test('tajweedColor reads one colour, and gives null for plain text', () => {
    expect(tajweedColor('ghunnah')).toBe('#17913A');
    expect(tajweedColor('ghunnah', 'dark')).toBe('#5FD47E');
    expect(tajweedColor('ghunnah', 'dark', 'protan')).toBe('#84FF8E');
    expect(tajweedColor(null)).toBeNull();
    expect(tajweedColor(null, 'dark', 'tritan')).toBeNull();
  });
});
