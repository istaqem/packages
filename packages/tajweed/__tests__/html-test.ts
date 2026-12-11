/**
 * HTML and CSS strings. The HTML is parsed back by hand: tags are removed and entities read, and what is left must
 * be the verse.
 */
import {
  escapeHtml,
  spansToHtml,
  TAJWEED_PALETTES,
  TAJWEED_RULES,
  tajweedCss,
  tajweedHtml,
  tajweedPalette,
  tajweedSpans,
  type TajweedSpan,
} from '../src';
import { args, REFS, verse } from './support/fixture';

const unescape = (html: string) =>
  html
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
const textOf = (html: string) => unescape(html.replace(/<[^>]*>/g, ''));

describe('escapeHtml', () => {
  test('writes the five characters as entities, the ampersand first', () => {
    expect(escapeHtml(`<a href="x" title='y'>&amp;</a>`)).toBe('&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;amp;&lt;/a&gt;');
    expect(escapeHtml('')).toBe('');
  });

  test('leaves Quran text as it is', () => {
    for (const ref of REFS) expect(escapeHtml(verse(ref))).toBe(verse(ref));
  });
});

describe('spansToHtml', () => {
  const spans: TajweedSpan[] = [
    { text: 'a < b & ', rule: null },
    { text: '"c"', rule: 'qalqalah' },
    { text: " 'd'", rule: 'ghunnah' },
  ];

  test('a span per coloured run, by class name, with everything escaped', () => {
    expect(spansToHtml(spans)).toBe(
      'a &lt; b &amp; <span class="tj-qalqalah">&quot;c&quot;</span><span class="tj-ghunnah"> &#39;d&#39;</span>',
    );
    expect(spansToHtml([])).toBe('');
  });

  test('the prefix of the class is yours, and cannot break out of the attribute', () => {
    expect(spansToHtml(spans, { classPrefix: 'rule ' })).toContain('<span class="rule qalqalah">');
    expect(spansToHtml(spans, { classPrefix: '' })).toContain('<span class="ghunnah">');
    expect(spansToHtml(spans, { classPrefix: '"><script>' })).toContain('<span class="&quot;&gt;&lt;script&gt;qalqalah">');
  });

  test('with colours, the colour is written inline and a rule without one is left plain', () => {
    expect(spansToHtml(spans, { colors: { qalqalah: '#2C97D3' } })).toBe(
      'a &lt; b &amp; <span style="color:#2C97D3">&quot;c&quot;</span> &#39;d&#39;',
    );
    expect(spansToHtml(spans, { colors: {}, classPrefix: 'x-' })).toBe('a &lt; b &amp; &quot;c&quot; &#39;d&#39;');
    expect(spansToHtml(spans, { colors: { ghunnah: 'red" onclick="x' } })).toContain('<span style="color:red&quot; onclick=&quot;x">');
  });
});

describe('tajweedHtml', () => {
  test('112:2 by class name', () => {
    const text = verse('112:2');
    expect(tajweedHtml(112, 2, text)).toBe(
      `<span class="tj-silent">${text.slice(0, 2)}</span>${text.slice(2, 8)}<span class="tj-silent">${text.slice(8, 10)}</span>` +
        `${text.slice(10, 15)}<span class="tj-qalqalah">${text.slice(15)}</span>`,
    );
  });

  test.each(REFS)('%s: without its tags the HTML is the verse, and there is one span per coloured run', (ref) => {
    const [surah, ayah, text] = args(ref);
    const coloured = tajweedSpans(surah, ayah, text).filter((span) => span.rule);
    for (const html of [tajweedHtml(surah, ayah, text), tajweedHtml(surah, ayah, text, { colors: tajweedPalette('dark') })]) {
      expect(textOf(html)).toBe(text);
      expect(html.match(/<span /g) ?? []).toHaveLength(coloured.length);
      expect(html.match(/<\/span>/g) ?? []).toHaveLength(coloured.length);
    }
    expect(tajweedHtml(surah, ayah, text).match(/class="tj-(\w+)"/g) ?? []).toEqual(coloured.map((span) => `class="tj-${span.rule}"`));
  });

  test('the options of the detector and of the writing go together', () => {
    const [surah, ayah, text] = args('112:2');
    expect(tajweedHtml(surah, ayah, text, { only: ['qalqalah'], colors: tajweedPalette() })).toBe(
      `${text.slice(0, 15)}<span style="color:#2C97D3">${text.slice(15)}</span>`,
    );
    expect(tajweedHtml(surah, ayah, text, { only: [] })).toBe(text);
    expect(tajweedHtml(surah, ayah, text, { merge: false, classPrefix: 'r-' }).match(/<span class="r-silent">/g)).toHaveLength(4);
    expect(tajweedHtml(1, 1, '')).toBe('');
  });

  test('text that is not Quran text is escaped too', () => {
    expect(tajweedHtml(1, 1, '<b>&</b>')).toBe('&lt;b&gt;&amp;&lt;/b&gt;');
  });
});

describe('tajweedCss', () => {
  test('one line per rule, in the order of the key, with the light palette of the mushaf by default', () => {
    const lines = tajweedCss().split('\n');
    expect(lines).toEqual(TAJWEED_RULES.map((rule) => `.tj-${rule}{color:${TAJWEED_PALETTES.normal.light[rule]}}`));
    expect(lines[0]).toBe('.tj-maddLazim{color:#A0001C}');
  });

  test('another palette, another prefix, and no line for a rule left out', () => {
    expect(tajweedCss(tajweedPalette('dark'))).toContain('.tj-qalqalah{color:#6CCBFF}');
    expect(tajweedCss({ qalqalah: 'blue' }, 'rule-')).toBe('.rule-qalqalah{color:blue}');
    expect(tajweedCss({ silent: 'grey', maddLazim: 'red' }, '')).toBe('.maddLazim{color:red}\n.silent{color:grey}');
    expect(tajweedCss({})).toBe('');
  });

  test('its class names are the ones tajweedHtml writes', () => {
    const css = tajweedCss();
    for (const ref of REFS) {
      for (const name of tajweedHtml(...args(ref)).match(/class="[^"]+"/g) ?? []) expect(css).toContain(`.${name.slice(7, -1)}{`);
    }
  });
});
