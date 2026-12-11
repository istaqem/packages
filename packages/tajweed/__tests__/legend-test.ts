/**
 * Counting the rules of a text and listing the rows of a colour key. The counts are compared with a count made
 * here from `tajweedRules`, on every verse of the fixture.
 */
import {
  countRules,
  ruleCounts,
  rulesIn,
  rulesWithCount,
  sumRuleCounts,
  TAJWEED_LANGS,
  TAJWEED_PALETTES,
  TAJWEED_RULES,
  tajweedLabel,
  tajweedLegend,
  tajweedName,
  tajweedRules,
  type TajweedRule,
  type TajweedRuleCounts,
} from '../src';
import { args, REFS } from './support/fixture';

const ZERO: TajweedRuleCounts = { maddLazim: 0, maddWajib: 0, maddJaiz: 0, ghunnah: 0, silent: 0, tafkhim: 0, qalqalah: 0 };

describe('countRules', () => {
  test('counts each rule and skips the plain letters', () => {
    expect(countRules(['silent', 'silent', null, 'qalqalah', null])).toEqual({ ...ZERO, silent: 2, qalqalah: 1 });
    expect(countRules([])).toEqual(ZERO);
    expect(countRules([null, null])).toEqual(ZERO);
    expect(countRules([...TAJWEED_RULES, ...TAJWEED_RULES])).toEqual({
      maddLazim: 2,
      maddWajib: 2,
      maddJaiz: 2,
      ghunnah: 2,
      silent: 2,
      tafkhim: 2,
      qalqalah: 2,
    });
  });
});

describe('ruleCounts and rulesIn', () => {
  test('112:2: four letters that are not read (two per "al-") and one qalqalah', () => {
    expect(ruleCounts(...args('112:2'))).toEqual({ ...ZERO, silent: 4, qalqalah: 1 });
    expect(rulesIn(...args('112:2'))).toEqual(['silent', 'qalqalah']);
  });

  test.each(REFS)('%s: the counts are the letters of each rule, and rulesIn lists the rules that have some', (ref) => {
    const [surah, ayah, text] = args(ref);
    const { rules } = tajweedRules(surah, ayah, text);
    const counts = ruleCounts(surah, ayah, text);
    let total = 0;
    for (const rule of TAJWEED_RULES) {
      expect(counts[rule]).toBe(rules.filter((one) => one === rule).length);
      total += counts[rule];
    }
    expect(total).toBe(rules.filter((one) => one !== null).length);
    expect(Object.keys(counts).sort()).toEqual([...TAJWEED_RULES].sort());
    const present = rulesIn(surah, ayah, text);
    expect(present).toEqual(TAJWEED_RULES.filter((rule) => rules.includes(rule)));
    expect(present).toEqual(rulesWithCount(counts));
  });

  test('a verse with nothing coloured, and an empty text, count nothing', () => {
    expect(ruleCounts(...args('20:1'))).toEqual(ZERO);
    expect(rulesIn(...args('20:1'))).toEqual([]);
    expect(ruleCounts(1, 1, '')).toEqual(ZERO);
    expect(rulesIn(1, 1, '')).toEqual([]);
  });

  test('with `only`, the other rules stay at 0', () => {
    expect(ruleCounts(...args('112:2'), { only: ['qalqalah'] })).toEqual({ ...ZERO, qalqalah: 1 });
    expect(rulesIn(...args('112:2'), { only: ['qalqalah', 'ghunnah'] })).toEqual(['qalqalah']);
    expect(rulesIn(...args('112:2'), { only: [] })).toEqual([]);
  });

  test('the fixture as a whole shows all seven rules', () => {
    const all = sumRuleCounts(REFS.map((ref) => ruleCounts(...args(ref))));
    expect(rulesWithCount(all)).toEqual(TAJWEED_RULES);
  });
});

describe('sumRuleCounts and rulesWithCount', () => {
  test('adds rule by rule, and gives zeros for no counts', () => {
    const a = ruleCounts(...args('112:1'));
    const b = ruleCounts(...args('112:2'));
    const sum = sumRuleCounts([a, b]);
    for (const rule of TAJWEED_RULES) expect(sum[rule]).toBe(a[rule] + b[rule]);
    expect(sumRuleCounts([])).toEqual(ZERO);
    expect(sumRuleCounts([a])).toEqual(a);
    expect(sumRuleCounts([a])).not.toBe(a);
  });

  test('rulesWithCount keeps the order of the key', () => {
    expect(rulesWithCount({ ...ZERO, qalqalah: 3, maddWajib: 1, silent: 2 })).toEqual(['maddWajib', 'silent', 'qalqalah']);
    expect(rulesWithCount(ZERO)).toEqual([]);
  });
});

describe('tajweedLegend', () => {
  test('by default: the seven rules in the order of the key, in English, in the light colours of the mushaf', () => {
    expect(tajweedLegend()).toEqual(
      TAJWEED_RULES.map((rule) => ({
        rule,
        name: tajweedName(rule),
        label: tajweedLabel(rule),
        color: TAJWEED_PALETTES.normal.light[rule],
      })),
    );
    expect(tajweedLegend()[0]).toEqual({ rule: 'maddLazim', name: 'Necessary madd', label: 'Necessary madd · 6 counts', color: '#A0001C' });
  });

  test('every language, scheme and vision', () => {
    for (const lang of TAJWEED_LANGS) {
      const rows = tajweedLegend(TAJWEED_RULES, { lang, scheme: 'dark', vision: 'protan' });
      rows.forEach((row) => {
        expect(row.label).toBe(tajweedLabel(row.rule, lang));
        expect(row.name).toBe(tajweedName(row.rule, lang));
        expect(row.color).toBe(TAJWEED_PALETTES.protan.dark[row.rule]);
      });
    }
  });

  test('only the rules asked for, in the order given, with your colours over the palette', () => {
    const rules: TajweedRule[] = ['qalqalah', 'silent'];
    expect(tajweedLegend(rules, { lang: 'fr', scheme: 'dark' })).toEqual([
      { rule: 'qalqalah', name: 'Qalqala', label: 'Qalqala', color: '#6CCBFF' },
      { rule: 'silent', name: 'Non prononcé', label: 'Non prononcé', color: '#8E8E93' },
    ]);
    expect(tajweedLegend(rules, { colors: { silent: '#111111' } }).map((row) => row.color)).toEqual(['#2C97D3', '#111111']);
    expect(tajweedLegend([])).toEqual([]);
    expect(tajweedLegend(rulesIn(...args('112:2'))).map((row) => row.rule)).toEqual(['silent', 'qalqalah']);
  });
});
