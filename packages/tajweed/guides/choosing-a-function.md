# Function guide

Which function to reach for, and the mistakes each one invites. Every function that reads a verse takes
`(surah, ayah, verse)` first; the verse must be the King Fahd Complex Uthmanic Hafs text.

| I want to…                                              | Use this                                                              |
| ------------------------------------------------------- | --------------------------------------------------------------------- |
| draw a verse in colours with one loop                   | `tajweedSpans(surah, ayah, verse)`                                    |
| the same, with where each run starts and ends           | `tajweedSegments(surah, ayah, verse)`                                 |
| only the coloured ranges, for an attributed string      | `tajweedRanges(surah, ayah, verse)`                                   |
| lay a verse out word by word                            | `tajweedWords(surah, ayah, verse)`                                    |
| cut spans I already have into words                     | `spansByWord(spans)`                                                  |
| add offsets to spans I already have                     | `segmentsOf(spans)`                                                   |
| know the rule of each letter                            | `tajweedRules(surah, ayah, verse)`                                    |
| know the rule of the letter that was tapped             | `tajweedRuleAt(surah, ayah, verse, index)`                            |
| split a text into letters with their marks              | `clustersOf(text)`                                                    |
| colour one or two rules only                            | `{ only: ['qalqalah'] }` as the last argument                         |
| one span per coloured letter                            | `{ merge: false }` as the last argument                               |
| keep letters joined when each run is drawn on its own   | `withJoiners(spans)`                                                  |
| get HTML for a web page                                 | `tajweedHtml(surah, ayah, verse)`                                     |
| get HTML with the colours inline (an e-mail)            | `tajweedHtml(…, { colors: tajweedPalette() })`                        |
| turn my own spans into HTML                             | `spansToHtml(spans)`                                                  |
| the style sheet for that HTML                           | `tajweedCss(palette)`                                                 |
| make my own markup safe                                 | `escapeHtml(text)`                                                    |
| the colours for a light or a dark page                  | `tajweedPalette(scheme)`                                              |
| colours for a reader with a colour-vision deficiency    | `tajweedPalette(scheme, 'deutan')`                                    |
| the colour of one rule                                  | `tajweedColor(rule, scheme)`                                          |
| the words of a rule in a colour key                     | `tajweedLabel(rule, lang)`                                            |
| the name of a rule alone                                | `tajweedName(rule, lang)`                                             |
| everything about a rule, for a detail sheet             | `tajweedRuleInfo(rule, lang)`                                         |
| the rows of a colour key                                | `tajweedLegend(rules, { lang, scheme })`                              |
| which rules a verse shows                               | `rulesIn(surah, ayah, verse)`                                         |
| how many letters follow each rule                       | `ruleCounts(surah, ayah, verse)`                                      |
| the counts of a page or a surah                         | `sumRuleCounts(counts)`, then `rulesWithCount`                        |
| count rules I already have                              | `countRules(rules)`                                                   |
| check a value read from storage is a rule               | `isTajweedRule(value)`                                                |
| know whether a verse opens with separate letters        | `isMuqattaat(surah, ayah)`                                            |
| explain how a noon with a sukun is read before a letter | `noonSakinahRule(next, sameWord)`                                     |
| the same for a meem with a sukun                        | `meemSakinahRule(next)`                                               |
| test a letter against a group                           | `isQalqalahLetter`, `isMaddLetter`, `isIstilaLetter`, `isHamzaLetter` |
| tell letters from marks in the Quran text               | `isQuranLetter(char)`, `isQuranMark(char)`                            |
| the vowel a letter carries                              | `vowelOfCluster(cluster)`                                             |

## Detecting: `tajweedSpans`, `tajweedRules`, `clustersOf`

`tajweedSpans` is the one to start with: runs of text, each with a rule or `null`. `tajweedRules` gives the same
answer letter by letter, with the position of each letter. `clustersOf` only splits the text and knows no rule.

- **When.** `tajweedSpans` to draw. `tajweedRules` when you need positions or counts, or when you draw glyph by
  glyph. `clustersOf` to walk a text by letter (a letter and its marks are several JavaScript characters).
- **Options.** `only` keeps the rules you list: a lesson on qalqalah colours qalqalah alone. `merge: false` gives
  every coloured letter its own span, for a reader that highlights letter by letter.
- **Mistakes.** Passing one word, half a verse or two verses: the last letter of what you pass is read as a stop.
  Passing 0 or the wrong numbers for the surah and ayah: the 30 opening verses lose their madd. Passing text that
  is not the KFGQPC Hafs text: nothing throws, and the colours mean nothing. Calling the detector on every render:
  it is pure, so compute once per verse and keep the result (`useMemo`, a cache keyed by surah and ayah).

## Shapes for a renderer: segments, ranges, words, joiners

The detector's spans, rearranged for what a renderer wants. None of them detects anything new.

- **`tajweedSegments`** adds `start` and `end` to each span. Use `start` as a key, or to map a tap back to the
  verse. **`tajweedRanges`** drops the text and the plain runs: for APIs that take a whole string and a list of
  styled ranges.
- **`tajweedWords`** gives the spans word by word, for justified lines or words that can be tapped. It cuts after
  the rules are known, so a letter that depends on the next word keeps its rule. Words are separated by the plain
  space only: a no-break space keeps a sign with its word.
- **`tajweedRuleAt`** answers for one position. For many positions of the same verse, call `tajweedRules` once.
- **`withJoiners`** is only for text engines that shape each coloured run on its own (React Native on Android, a
  canvas drawn run by run). Without it a letter loses its joined form where the colour changes. Call it last, on
  the spans of one word or line, and only for display: the joiners it adds are characters.
- **Mistakes.** Taking a slice of the spans before `segmentsOf` (the offsets count from the first span you pass).
  Using `withJoiners` on iOS or in a browser, where it is not needed. Searching or copying text that went through
  `withJoiners`.

## HTML and CSS: `tajweedHtml`, `spansToHtml`, `tajweedCss`, `escapeHtml`

Strings, with no DOM: they work on a server, in a build script and in a browser.

- **When.** A static or server-rendered page, an e-mail, a `WebView`. In React, Vue or Svelte, map over
  `tajweedSegments` instead of injecting a string.
- **Class names or inline colours.** By default each run is `<span class="tj-…">` and you ship `tajweedCss()`
  once; a dark page is a second `tajweedCss(tajweedPalette('dark'))` inside your media query. With `colors` the
  colour is written on each span and no style sheet is needed.
- **Mistakes.** Escaping the result again (it is already escaped). Changing `classPrefix` in `tajweedHtml` and not
  in `tajweedCss`. Forgetting `dir="rtl"` and a font that has the KFGQPC marks on the element around it.

## Words and colours: labels, names, palettes

Plain data about the seven rules. The words are those of the Istaqem app's colour key, in English, French,
Arabic, Spanish and Russian; the colours are those of its mushaf page.

- **`tajweedLabel` or `tajweedName`.** The label is the line of a key ("Necessary madd · 6 counts"); the name is
  its opening words ("Necessary madd"). `tajweedRuleInfo` gives both, with the counts as numbers and a longer
  line in English.
- **Palettes.** `tajweedPalette(scheme, vision)` returns a copy you may change. Use the dark palette on a dark
  page. The `deutan`, `protan` and `tritan` palettes keep the rules apart for those colour visions; offer them as
  a setting.
- **Mistakes.** Using the light palette on a dark page. Changing `TAJWEED_PALETTES` itself (take a copy with
  `tajweedPalette`). Expecting `TAJWEED_DESCRIPTIONS` in other languages: it is English only.

## A colour key: `tajweedLegend`, `rulesIn`, `ruleCounts`

- **When.** `tajweedLegend()` for a full key of seven rows. `tajweedLegend(rulesIn(…))` for a key with only the
  colours of the verse on screen. For a page, add the verses with `sumRuleCounts` and list the rules with
  `rulesWithCount`.
- **What is counted.** Letters, not runs: "al-" before a sun letter is two silent letters and one span.
- **Mistakes.** Joining the verses of a page into one string to count them: the stops move, and so do the rules.
  Giving the key a different palette from the text.

## Letters and marks

The groups the rules rest on, as constants (`QALQALAH_LETTERS`, `IKHFA_LETTERS`, `IDGHAM_LETTERS`,
`IZHAR_LETTERS`, `IQLAB_LETTER`, `MADD_LETTERS`, `ISTILA_LETTERS`, `HAMZA_LETTERS`), the marks of the text by name
(`QURAN_MARKS`), and questions about one letter.

- **When.** A lesson or a quiz ("which letters are qalqalah?"), an explanation shown next to a coloured letter,
  your own analysis of the text.
- **`noonSakinahRule` and `meemSakinahRule`** give the classic rule for a noon or a meem with a sukun before a
  letter. They explain; they do not colour. The detector does not call them: it reads the same answer from the
  marks of the verse.
- **Mistakes.** Taking a group for a rule: a dal is a letter of qalqalah, but it is a qalqalah only with a sukun
  or at a stop, which `tajweedRules` decides. Passing a letter with its marks to a predicate: pass the letter
  alone (`cluster.base`).
