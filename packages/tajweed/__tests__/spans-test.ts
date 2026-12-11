/**
 * The shapes built on the spans: offsets, ranges, the rule under a position, words, and joiners. Each is checked
 * on every verse of the fixture against what `tajweedRules` says letter by letter; the word cutting and the
 * joiners are also compared with the code the Istaqem reader had before it took them from this package.
 */
import {
  segmentsOf,
  spansByWord,
  TAJWEED_RULES,
  tajweedRanges,
  tajweedRuleAt,
  tajweedRules,
  tajweedSegments,
  tajweedSpans,
  tajweedWords,
  withJoiners,
  type TajweedSpan,
} from '../src';
import { args, REFS, u, verse } from './support/fixture';

const BA = 0x628;
const DAL = 0x62f;
const SIN = 0x633;
const LAM = 0x644;
const MIM = 0x645;
const FATHA = 0x64e;
const SHADDA = 0x651;
const WASL = 0x671;
const ZWJ = u(0x200d);
const NBSP = u(0xa0);

const plain = (text: string): TajweedSpan => ({ text, rule: null });

describe('segmentsOf and tajweedSegments', () => {
  test('112:2: five segments, each starting where the one before ends', () => {
    const text = verse('112:2');
    expect(tajweedSegments(112, 2, text).map(({ rule, start, end }) => [rule, start, end])).toEqual([
      ['silent', 0, 2],
      [null, 2, 8],
      ['silent', 8, 10],
      [null, 10, 15],
      ['qalqalah', 15, 17],
    ]);
  });

  test.each(REFS)('%s: the segments are the spans with their place in the verse, and cover it', (ref) => {
    const [surah, ayah, text] = args(ref);
    const spans = tajweedSpans(surah, ayah, text);
    const segments = tajweedSegments(surah, ayah, text);
    expect(segments.map(({ text: piece, rule }) => ({ text: piece, rule }))).toEqual(spans);
    expect(segments[0].start).toBe(0);
    expect(segments[segments.length - 1].end).toBe(text.length);
    segments.forEach((segment, i) => {
      if (i > 0) expect(segment.start).toBe(segments[i - 1].end);
      expect(text.slice(segment.start, segment.end)).toBe(segment.text);
    });
  });

  test('segmentsOf leaves the spans as they were and gives none for none', () => {
    const spans: TajweedSpan[] = [plain('ab'), { text: 'c', rule: 'qalqalah' }];
    const copy = JSON.parse(JSON.stringify(spans));
    expect(segmentsOf(spans)).toEqual([
      { text: 'ab', rule: null, start: 0, end: 2 },
      { text: 'c', rule: 'qalqalah', start: 2, end: 3 },
    ]);
    expect(spans).toEqual(copy);
    expect(segmentsOf([])).toEqual([]);
    expect(tajweedSegments(1, 1, '')).toEqual([]);
  });

  test('the options reach the detector: one rule only, or a segment per coloured letter', () => {
    const [surah, ayah, text] = args('112:2');
    expect(tajweedSegments(surah, ayah, text, { only: ['qalqalah'] })).toEqual([
      { text: text.slice(0, 15), rule: null, start: 0, end: 15 },
      { text: text.slice(15), rule: 'qalqalah', start: 15, end: 17 },
    ]);
    expect(tajweedSegments(surah, ayah, text, { merge: false }).map(({ start, end }) => [start, end])).toEqual([
      [0, 1],
      [1, 2],
      [2, 8],
      [8, 9],
      [9, 10],
      [10, 15],
      [15, 17],
    ]);
  });
});

describe('tajweedRanges', () => {
  test('112:2: the coloured stretches alone', () => {
    expect(tajweedRanges(...args('112:2'))).toEqual([
      { start: 0, end: 2, rule: 'silent' },
      { start: 8, end: 10, rule: 'silent' },
      { start: 15, end: 17, rule: 'qalqalah' },
    ]);
  });

  test.each(REFS)('%s: the ranges are the coloured segments, in order and apart', (ref) => {
    const [surah, ayah, text] = args(ref);
    const ranges = tajweedRanges(surah, ayah, text);
    const coloured = tajweedSegments(surah, ayah, text).filter((segment) => segment.rule !== null);
    expect(ranges).toEqual(coloured.map(({ start, end, rule }) => ({ start, end, rule })));
    ranges.forEach((range, i) => {
      expect(TAJWEED_RULES).toContain(range.rule);
      expect(range.end).toBeGreaterThan(range.start);
      if (i > 0) expect(range.start).toBeGreaterThanOrEqual(ranges[i - 1].end);
    });
  });

  test('a verse with nothing coloured has no range, and the options apply', () => {
    expect(tajweedRanges(...args('20:1'))).toEqual([]);
    expect(tajweedRanges(...args('112:2'), { only: ['qalqalah'] })).toEqual([{ start: 15, end: 17, rule: 'qalqalah' }]);
    expect(tajweedRanges(...args('112:2'), { only: [] })).toEqual([]);
    expect(tajweedRanges(...args('112:2'), { merge: false })).toHaveLength(5);
  });
});

describe('tajweedRuleAt', () => {
  test.each(REFS)('%s: every position of a letter or of its marks gives the rule of that letter', (ref) => {
    const [surah, ayah, text] = args(ref);
    const { clusters, rules } = tajweedRules(surah, ayah, text);
    clusters.forEach((cluster, i) => {
      for (let index = cluster.start; index < cluster.end; index++) expect(tajweedRuleAt(surah, ayah, text, index)).toBe(rules[i]);
    });
  });

  test('a space, and a position outside the verse, have no rule', () => {
    const [surah, ayah, text] = args('112:2');
    expect(text[7]).toBe(' ');
    expect(tajweedRuleAt(surah, ayah, text, 7)).toBeNull();
    expect(tajweedRuleAt(surah, ayah, text, 16)).toBe('qalqalah');
    expect(tajweedRuleAt(surah, ayah, text, text.length)).toBeNull();
    expect(tajweedRuleAt(surah, ayah, text, -1)).toBeNull();
    expect(tajweedRuleAt(surah, ayah, text, NaN)).toBeNull();
    expect(tajweedRuleAt(1, 1, '', 0)).toBeNull();
  });
});

describe('spansByWord and tajweedWords', () => {
  /** The reader's own function, as it was in the Istaqem app before it moved here. */
  function wordSpansOfTheApp(spans: TajweedSpan[]): TajweedSpan[][] {
    const words: TajweedSpan[][] = [[]];
    for (const span of spans)
      span.text.split(' ').forEach((part, i) => {
        if (i > 0) words.push([]);
        if (part) words[words.length - 1].push({ ...span, text: part });
      });
    return words;
  }

  test('112:2: two words; the plain span that held the space is cut there', () => {
    const text = verse('112:2');
    expect(tajweedWords(112, 2, text)).toEqual([
      [
        { text: u(WASL, LAM), rule: 'silent' },
        { text: text.slice(2, 7), rule: null },
      ],
      [
        { text: u(WASL, LAM), rule: 'silent' },
        { text: text.slice(10, 15), rule: null },
        { text: text.slice(15), rule: 'qalqalah' },
      ],
    ]);
  });

  test.each(REFS)('%s: the same words as the app cut, and they join back to the verse', (ref) => {
    const [surah, ayah, text] = args(ref);
    const spans = tajweedSpans(surah, ayah, text);
    const words = spansByWord(spans);
    expect(words).toEqual(wordSpansOfTheApp(spans));
    expect(tajweedWords(surah, ayah, text)).toEqual(words);
    expect(words).toHaveLength(text.split(' ').length);
    expect(words.map((word) => word.map((span) => span.text).join('')).join(' ')).toBe(text);
  });

  test('a span over three words is cut in three; the spans passed are not changed', () => {
    const spans: TajweedSpan[] = [plain('ab cd '), { text: 'e', rule: 'ghunnah' }, plain('f g')];
    const copy = JSON.parse(JSON.stringify(spans));
    expect(spansByWord(spans)).toEqual([[plain('ab')], [plain('cd')], [{ text: 'e', rule: 'ghunnah' }, plain('f')], [plain('g')]]);
    expect(spans).toEqual(copy);
  });

  test('no span gives one empty word, two spaces an empty word between, and a no-break space stays in its word', () => {
    expect(spansByWord([])).toEqual([[]]);
    expect(tajweedWords(1, 1, '')).toEqual([[]]);
    expect(spansByWord([plain('a  b')])).toEqual([[plain('a')], [], [plain('b')]]);
    expect(spansByWord([plain(`a${NBSP}b c`)])).toEqual([[plain(`a${NBSP}b`)], [plain('c')]]);
    // 70:19 opens with the rub' al-hizb sign and a no-break space: the sign stays with the first word.
    expect(tajweedWords(...args('70:19'))[0][0].text.startsWith(u(0x6de) + NBSP)).toBe(true);
  });

  test('the options reach the detector', () => {
    const words = tajweedWords(...args('112:2'), { only: ['qalqalah'] });
    expect(words[0]).toEqual([plain(verse('112:2').slice(0, 7))]);
    expect(words[1][1]).toEqual({ text: verse('112:2').slice(15), rule: 'qalqalah' });
    expect(tajweedWords(...args('112:2'), { merge: false })[0]).toHaveLength(3);
  });
});

describe('withJoiners', () => {
  const range = (pairs: [number, number][]) => new RegExp(`[${pairs.map(([from, to]) => `${u(from)}-${u(to)}`).join('')}]`);
  // The tables of the Istaqem reader, as they were before the function moved here.
  const DUAL_JOINING = range([
    [0x626, 0x626],
    [0x628, 0x628],
    [0x62a, 0x62e],
    [0x633, 0x63a],
    [0x640, 0x647],
    [0x649, 0x64a],
    [0x66e, 0x66f],
    [0x6a1, 0x6a1],
    [0x6cc, 0x6cc],
  ]);
  const JOINS_BACK = range([
    [0x622, 0x625],
    [0x627, 0x627],
    [0x629, 0x629],
    [0x62f, 0x632],
    [0x648, 0x648],
    [0x671, 0x671],
  ]);
  const MARK = range([
    [0x610, 0x61a],
    [0x64b, 0x65f],
    [0x670, 0x670],
    [0x6d6, 0x6ed],
  ]);
  const lastLetter = (t: string) => [...t].reverse().find((c) => !MARK.test(c)) ?? '';
  const firstLetter = (t: string) => [...t].find((c) => !MARK.test(c)) ?? '';
  /** The reader's own function, as it was in the Istaqem app (without its check of the platform). */
  function joinRunsOfTheApp(spans: TajweedSpan[]): TajweedSpan[] {
    return spans.map((span, i) => {
      let text = span.text;
      const prev = spans[i - 1]?.text;
      const next = spans[i + 1]?.text;
      if (prev && DUAL_JOINING.test(lastLetter(prev)) && (DUAL_JOINING.test(firstLetter(text)) || JOINS_BACK.test(firstLetter(text))))
        text = ZWJ + text;
      if (next && DUAL_JOINING.test(lastLetter(text)) && (DUAL_JOINING.test(firstLetter(next)) || JOINS_BACK.test(firstLetter(next))))
        text = text + ZWJ;
      return text === span.text ? span : { ...span, text };
    });
  }

  test.each(REFS)('%s: word by word and on the whole verse, the same runs as the app made', (ref) => {
    const [surah, ayah, text] = args(ref);
    const spans = tajweedSpans(surah, ayah, text);
    expect(withJoiners(spans)).toEqual(joinRunsOfTheApp(spans));
    for (const word of spansByWord(spans)) {
      const joined = withJoiners(word);
      expect(joined).toEqual(joinRunsOfTheApp(word));
      // Only joiners are added: without them the word is as it was.
      expect(joined.map((span) => span.text.split(ZWJ).join(''))).toEqual(word.map((span) => span.text));
      expect(joined.map((span) => span.rule)).toEqual(word.map((span) => span.rule));
    }
  });

  test('a joiner goes on both sides of a boundary between two letters that connect, marks or not', () => {
    // sin | mim: both join. The marks on the sin do not stand in the way.
    const spans: TajweedSpan[] = [
      { text: u(SIN, FATHA), rule: 'ghunnah' },
      { text: u(MIM, FATHA), rule: null },
    ];
    expect(withJoiners(spans)).toEqual([
      { text: u(SIN, FATHA) + ZWJ, rule: 'ghunnah' },
      { text: ZWJ + u(MIM, FATHA), rule: null },
    ]);
    // mim | dal: the dal joins to the letter before it.
    expect(withJoiners([plain(u(MIM)), plain(u(DAL))]).map((span) => span.text)).toEqual([u(MIM) + ZWJ, ZWJ + u(DAL)]);
  });

  test('no joiner after a letter that does not join forward, across a space, or next to another script', () => {
    // dal | ba: the dal never joins the letter after it.
    const apart: TajweedSpan[] = [plain(u(DAL)), plain(u(BA))];
    expect(withJoiners(apart)).toEqual(apart);
    expect(withJoiners([plain(u(BA) + ' '), plain(u(BA))]).map((span) => span.text)).toEqual([u(BA) + ' ', u(BA)]);
    expect(withJoiners([plain(u(BA)), plain(' ' + u(BA))]).map((span) => span.text)).toEqual([u(BA), ' ' + u(BA)]);
    expect(withJoiners([plain(u(BA)), plain('a')]).map((span) => span.text)).toEqual([u(BA), 'a']);
    expect(withJoiners([plain('a'), plain(u(BA))]).map((span) => span.text)).toEqual(['a', u(BA)]);
  });

  test('a span that needs no joiner is given back as it is, and the others are new objects', () => {
    const first = plain(u(DAL));
    const second = plain(u(BA));
    const third = plain(u(LAM));
    const out = withJoiners([first, second, third]);
    expect(out[0]).toBe(first);
    expect(out[1]).toEqual(plain(u(BA) + ZWJ));
    expect(out[2]).toEqual(plain(ZWJ + u(LAM)));
    expect(second.text).toBe(u(BA));
    expect(withJoiners([])).toEqual([]);
    expect(withJoiners([first])).toEqual([first]);
  });

  test('a span of marks alone, or an empty one, has no letter to join', () => {
    const marks: TajweedSpan[] = [plain(u(BA)), plain(u(FATHA, SHADDA)), plain(u(BA))];
    expect(withJoiners(marks)).toEqual(joinRunsOfTheApp(marks));
    expect(withJoiners(marks)).toEqual(marks);
    const empty: TajweedSpan[] = [plain(u(BA)), plain(''), plain(u(BA))];
    expect(withJoiners(empty)).toEqual(joinRunsOfTheApp(empty));
    expect(withJoiners(empty)).toEqual(empty);
  });
});
