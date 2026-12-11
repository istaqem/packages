// Detection: the letters of a verse and the rule of each.
export {
  type Cluster,
  clustersOf,
  TAJWEED_RULES,
  type TajweedOptions,
  type TajweedRule,
  tajweedRules,
  type TajweedSpan,
  tajweedSpans,
} from './tajweed';

// Shapes for a renderer: offsets, ranges, words, joined forms.
export {
  segmentsOf,
  spansByWord,
  type TajweedRange,
  tajweedRanges,
  tajweedRuleAt,
  type TajweedSegment,
  tajweedSegments,
  tajweedWords,
  withJoiners,
} from './spans';

// The words and colours of each rule.
export {
  isTajweedRule,
  TAJWEED_COUNTS,
  TAJWEED_DESCRIPTIONS,
  TAJWEED_LABELS,
  TAJWEED_LANGS,
  TAJWEED_NAMES,
  TAJWEED_PALETTES,
  tajweedColor,
  tajweedLabel,
  type TajweedLang,
  tajweedName,
  type TajweedPalette,
  tajweedPalette,
  type TajweedRuleInfo,
  tajweedRuleInfo,
  type TajweedScheme,
  type TajweedVision,
} from './rules';

// A colour key: which rules, how many, the rows to draw.
export {
  countRules,
  ruleCounts,
  rulesIn,
  rulesWithCount,
  sumRuleCounts,
  tajweedLegend,
  type TajweedLegendEntry,
  type TajweedLegendOptions,
  type TajweedRuleCounts,
} from './legend';

// HTML and CSS strings.
export { escapeHtml, spansToHtml, tajweedCss, tajweedHtml, type TajweedHtmlOptions } from './html';

// The letter groups and marks the rules are read from.
export {
  HAMZA_LETTERS,
  IDGHAM_GHUNNAH_LETTERS,
  IDGHAM_LETTERS,
  IDGHAM_NO_GHUNNAH_LETTERS,
  IKHFA_LETTERS,
  IQLAB_LETTER,
  isHamzaLetter,
  isIstilaLetter,
  isMaddLetter,
  isMuqattaat,
  isQalqalahLetter,
  isQuranLetter,
  isQuranMark,
  ISTILA_LETTERS,
  IZHAR_LETTERS,
  MADD_LETTERS,
  type MeemSakinahRule,
  meemSakinahRule,
  MUQATTAAT_VERSES,
  type NoonSakinahRule,
  noonSakinahRule,
  QALQALAH_LETTERS,
  QURAN_MARKS,
  type QuranMarks,
  type VerseRef,
  vowelOfCluster,
} from './letters';
