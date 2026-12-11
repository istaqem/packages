/**
 * What the colouring must give for each verse of the fixture (verses.json).
 *
 * `coloured` lists every coloured letter of the verse, word by word: "position:letter=rule", with words and
 * letters counted from 0 the way `clustersOf` counts them (a letter and its marks are one position; the rub'
 * al-hizb sign is a word). A letter that is not listed must stay plain, so each row checks the whole verse.
 *
 * How the rows were made: printed by the function, then every row read by hand, letter by letter, against the
 * marks of the verse and the rule named in `shows`. The letters where that reading disagrees with the function
 * are not here: they are in the "known limits" tests.
 */
import type { TajweedRule } from '../../src';

export interface Expected {
  /** Surah and ayah, "surah:ayah". */
  ref: string;
  /** Read only this many words and stop there; left out, the whole verse is read. */
  words?: number;
  /** How the verse is read, for the reader of this file. */
  reads: string;
  /** What the verse is in the fixture for. */
  shows: string;
  coloured: Record<number, string>;
}

/** Names of the base letters, by code point, as used in `coloured`. */
export const LETTER_NAMES: Record<number, string> = {
  0x0621: 'hamza',
  0x0623: 'alif-hamza',
  0x0624: 'waw-hamza',
  0x0625: 'alif-hamza-below',
  0x0626: 'ya-hamza',
  0x0627: 'alif',
  0x0628: 'ba',
  0x0629: 'ta-marbuta',
  0x062a: 'ta',
  0x062b: 'tha',
  0x062c: 'jim',
  0x062d: 'hha',
  0x062e: 'kha',
  0x062f: 'dal',
  0x0630: 'dhal',
  0x0631: 'raa',
  0x0632: 'zay',
  0x0633: 'sin',
  0x0634: 'shin',
  0x0635: 'sad',
  0x0636: 'dad',
  0x0637: 'tta',
  0x0638: 'dha',
  0x0639: 'ayn',
  0x063a: 'ghayn',
  0x0640: 'tatweel',
  0x0641: 'fa',
  0x0642: 'qaf',
  0x0643: 'kaf',
  0x0644: 'lam',
  0x0645: 'mim',
  0x0646: 'noon',
  0x0647: 'ha',
  0x0648: 'waw',
  0x0649: 'alif-maqsura',
  0x064a: 'ya',
  0x0671: 'wasl',
};

/** One entry of `coloured`. */
export const entry = (pos: number, base: string, rule: TajweedRule) => `${pos}:${LETTER_NAMES[base.codePointAt(0) ?? 0] ?? base}=${rule}`;

export const EXPECTED: Expected[] = [
  {
    ref: '1:1',
    reads: 'bismi llahi r-rahmani r-rahim',
    shows: 'hamzat al-wasl and the lam before a sun letter are not read; raa with shaddah and fatha is heavy',
    coloured: {
      1: '0:wasl=silent 1:lam=silent',
      2: '0:wasl=silent 1:lam=silent 2:raa=tafkhim',
      3: '0:wasl=silent 1:lam=silent 2:raa=tafkhim',
    },
  },
  {
    ref: '1:7',
    reads: 'sirata lladhina ... wa-la d-dallin',
    shows: 'madd lazim before a shaddah (ad-dallin); raa heavy with fatha (sirat), light with kasra (ghayri)',
    coloured: {
      0: '1:raa=tafkhim',
      1: '0:wasl=silent',
      5: '0:wasl=silent',
      8: '0:wasl=silent 1:lam=silent 3:alif=maddLazim',
    },
  },
  {
    ref: '112:1',
    reads: 'qul huwa llahu ahad',
    shows: 'stopping on a dal: qalqalah, whatever tanween it carries',
    coloured: { 2: '0:wasl=silent 1:lam=silent', 3: '2:dal=qalqalah' },
  },
  {
    ref: '112:2',
    reads: 'allahu s-samad',
    shows: 'lam before a sun letter; qalqalah at the stop',
    coloured: { 0: '0:wasl=silent 1:lam=silent', 1: '0:wasl=silent 1:lam=silent 4:dal=qalqalah' },
  },
  {
    ref: '112:3',
    reads: 'lam yalid wa-lam yulad',
    shows: 'dal with sukun: qalqalah inside the verse and at its end',
    coloured: { 1: '2:dal=qalqalah', 3: '3:dal=qalqalah' },
  },
  {
    ref: '2:1',
    reads: 'alif lam mim',
    shows: "muqatta'at: lam and mim carry the maddah (six counts); alif has none and is not a silent letter here",
    coloured: { 0: '1:lam=maddLazim 2:mim=maddLazim' },
  },
  {
    ref: '19:1',
    reads: "kaf ha ya 'ayn sad",
    shows: "muqatta'at: ha and ya are read with two counts, so they carry no maddah and get no colour",
    coloured: { 0: '0:kaf=maddLazim 3:ayn=maddLazim 4:sad=maddLazim' },
  },
  {
    ref: '20:1',
    reads: 'ta ha',
    shows: "muqatta'at with no maddah at all: nothing is coloured, though both letters are bare",
    coloured: {},
  },
  {
    ref: '42:2',
    reads: "'ayn sin qaf",
    shows: "the second verse of ash-Shura is muqatta'at too; its qaf is not a qalqalah",
    coloured: { 0: '0:ayn=maddLazim 1:sin=maddLazim 2:qaf=maddLazim' },
  },
  {
    ref: '68:1',
    reads: 'nun, wa-l-qalami wa-ma yasturun',
    shows: "only the first word is muqatta'at: the rest follows the ordinary rules",
    coloured: { 0: '0:noon=maddLazim', 1: '1:wasl=silent', 3: '3:raa=tafkhim' },
  },
  {
    ref: '38:1',
    reads: 'sad, wa-l-qurani dhi dh-dhikr',
    shows: 'raa with sukun after a damma is heavy; stopping on dhikr, after a sukun after a kasra, it is light',
    coloured: { 0: '0:sad=maddLazim', 1: '1:wasl=silent 4:raa=tafkhim', 3: '0:wasl=silent 1:lam=silent' },
  },
  {
    ref: '109:1',
    reads: 'qul ya-ayyuha l-kafirun',
    shows: 'the ya of calling is a word of its own joined to the next: munfasil (jaiz), not muttasil',
    coloured: { 1: '0:ya=maddJaiz', 2: '0:wasl=silent 4:raa=tafkhim' },
  },
  {
    ref: '109:2',
    reads: "la a'budu ma ta'budun",
    shows: 'madd munfasil: la before a hamza; ba and dal with a vowel are no qalqalah',
    coloured: { 0: '1:alif=maddJaiz' },
  },
  {
    ref: '109:4',
    reads: "wa-la ana 'abidun ma 'abadtum",
    shows: 'the alif of ana is never read (rectangular zero); tanween merged into mim; dal merged into ta',
    coloured: { 0: '2:alif=maddJaiz', 1: '2:alif=silent', 3: '0:mim=ghunnah', 4: '2:dal=silent' },
  },
  {
    ref: '108:1',
    reads: "inna a'taynaka l-kawthar",
    shows: 'noon with shaddah; madd munfasil; stopping on a raa after a fatha: heavy',
    coloured: { 0: '1:noon=ghunnah 2:alif=maddJaiz', 2: '0:wasl=silent 5:raa=tafkhim' },
  },
  {
    ref: '104:3',
    reads: 'yahsabu anna malahu akhladah',
    shows: 'silah kubra: the small waw of malahu before a hamza carries the maddah',
    coloured: { 1: '1:noon=ghunnah', 2: '3:ha=maddJaiz' },
  },
  {
    ref: '110:1',
    reads: "idha ja'a nasru llahi wa-l-fath",
    shows: 'madd muttasil (wajib): alif before a hamza in the same word; raa with damma is heavy',
    coloured: { 1: '1:alif=maddWajib', 2: '2:raa=tafkhim', 3: '0:wasl=silent 1:lam=silent', 4: '1:wasl=silent' },
  },
  {
    ref: '96:7',
    reads: "an ra'ahu staghna",
    shows: 'noon merged into raa without ghunnah: not read; the last maddah meets the hamza of the next verse',
    coloured: { 0: '1:noon=silent', 1: '0:raa=tafkhim', 2: '0:wasl=silent 5:alif-maqsura=maddJaiz' },
  },
  {
    ref: '78:22',
    reads: "li-t-taghina ma'aba",
    shows: 'a tatweel that seats a hamza is a letter of its own; fathatan with its alif at the stop is plain',
    coloured: { 0: '1:lam=silent' },
  },
  {
    ref: '75:11',
    reads: 'kalla la wazar',
    shows: 'a tatweel that only carries a vowel belongs to the kaf; stopping on a raa after a fatha: heavy',
    coloured: { 2: '2:raa=tafkhim' },
  },
  {
    ref: '53:57',
    reads: 'azifati l-azifah',
    shows: 'hamza-alif with maddah is a hamza and an alif (madd badal, two counts): no colour',
    coloured: { 1: '0:wasl=silent' },
  },
  {
    ref: '11:122',
    reads: 'wa-ntaziru inna muntazirun',
    shows: 'the silent alif after a plural waw is skipped, so the waw meets the next hamza (munfasil)',
    coloured: {
      0: '1:wasl=silent 2:noon=ghunnah 5:raa=tafkhim 6:waw=maddJaiz 7:alif=silent',
      1: '1:noon=ghunnah',
      2: '1:noon=ghunnah 4:raa=tafkhim',
    },
  },
  {
    ref: '10:91',
    reads: "al-ana wa-qad 'asayta qablu ...",
    shows: 'madd lazim before a sukun (al-ana); qalqalah on dal and ba with sukun',
    coloured: {
      0: '1:alif=maddLazim',
      1: '2:dal=qalqalah',
      3: '1:ba=qalqalah',
      4: '2:noon=ghunnah',
      6: '0:wasl=silent',
    },
  },
  {
    ref: '27:59',
    reads: 'quli l-hamdu lillahi ... allahu khayrun amma yushrikun',
    shows: 'madd lazim before a letter merged into the next (a-allahu); raa with stacked tanween is heavy',
    coloured: {
      1: '0:wasl=silent',
      6: '0:wasl=silent',
      7: '0:wasl=silent 4:alif-maqsura=maddJaiz',
      8: '1:alif=maddLazim 2:lam=silent',
      9: '2:raa=tafkhim',
      10: '1:mim=ghunnah',
    },
  },
  {
    ref: '69:1',
    reads: 'al-haqqah',
    shows: 'madd lazim before a shaddah, in one word',
    coloured: { 0: '0:wasl=silent 3:alif=maddLazim' },
  },
  {
    ref: '78:26',
    reads: "jaza'an wifaqa",
    shows: 'madd muttasil, and open tanween merged into waw with ghunnah',
    coloured: { 0: '2:alif=maddWajib 3:hamza=ghunnah' },
  },
  {
    ref: '81:9',
    reads: 'bi-ayyi dhanbin qutilat',
    shows: 'iqlab: the noon before ba carries a small mim; open tanween hidden before qaf',
    coloured: { 1: '1:noon=ghunnah 2:ba=ghunnah' },
  },
  {
    ref: '90:2',
    reads: 'wa-anta hillun bi-hadha l-balad',
    shows: 'iqlab of a tanween (small high mim); qalqalah stopping on dal',
    coloured: { 0: '2:noon=ghunnah', 1: '1:lam=ghunnah', 3: '0:wasl=silent 4:dal=qalqalah' },
  },
  {
    ref: '80:16',
    reads: 'kiramin bararah',
    shows: 'iqlab of a kasratan (small low mim); open tanween at the stop is plain',
    coloured: { 0: '1:raa=tafkhim 3:mim=ghunnah', 1: '1:raa=tafkhim 2:raa=tafkhim' },
  },
  {
    ref: '78:34',
    reads: "wa-ka'san dihaqa",
    shows: 'open fathatan hidden before dal: the letter that carries it is coloured, not its alif',
    coloured: { 0: '3:sin=ghunnah' },
  },
  {
    ref: '56:29',
    reads: 'wa-talhin mandud',
    shows: 'open tanween merged into mim is plain, the mim carries the ghunnah; stopping on a dal: qalqalah',
    coloured: { 1: '0:mim=ghunnah 1:noon=ghunnah 4:dal=qalqalah' },
  },
  {
    ref: '53:46',
    reads: 'min nutfatin idha tumna',
    shows: 'noon merged into noon: the first is not read, the second carries the ghunnah; tta with sukun: qalqalah',
    coloured: { 0: '1:noon=silent', 1: '0:noon=ghunnah 1:tta=qalqalah' },
  },
  {
    ref: '86:6',
    reads: "khuliqa min ma'in dafiq",
    shows: 'noon merged into mim; madd muttasil; open tanween hidden before dal; stopping on a qaf: qalqalah',
    coloured: { 1: '1:noon=silent', 2: '0:mim=ghunnah 1:alif=maddWajib 2:hamza=ghunnah', 3: '3:qaf=qalqalah' },
  },
  {
    ref: '74:2',
    reads: 'qum fa-andhir',
    shows: 'noon hidden before dhal; stopping on a raa after a kasra: light',
    coloured: { 1: '2:noon=ghunnah' },
  },
  {
    ref: '79:14',
    reads: 'fa-idha hum bi-s-sahirah',
    shows: 'mim before ba: hidden with ghunnah (ikhfa shafawi)',
    coloured: { 1: '1:mim=ghunnah', 2: '1:wasl=silent 2:lam=silent 6:raa=tafkhim' },
  },
  {
    ref: '26:60',
    reads: "fa-atba'uhum mushriqin",
    shows: 'mim before mim: the first is merged, the second carries the ghunnah',
    coloured: { 0: '7:mim=silent', 1: '0:mim=ghunnah' },
  },
  {
    ref: '89:28',
    reads: "irji'i ila rabbiki radiyatan mardiyyah",
    shows: 'raa with sukun after hamzat al-wasl is heavy; open tanween merged into mim is plain',
    coloured: {
      0: '0:wasl=silent 1:raa=tafkhim 4:ya=maddJaiz',
      2: '0:raa=tafkhim',
      3: '0:raa=tafkhim',
      4: '0:mim=ghunnah 1:raa=tafkhim',
    },
  },
  {
    ref: '56:11',
    reads: "ula'ika l-muqarrabun",
    shows: 'the waw of ula-ika is never read (round sukun); madd muttasil before a hamza on its seat',
    coloured: { 0: '1:waw=silent 2:lam=maddWajib', 1: '0:wasl=silent 4:raa=tafkhim' },
  },
  {
    ref: '2:2',
    reads: 'dhalika l-kitabu la rayba fihi hudan li-l-muttaqin',
    shows: 'qalqalah on a ba that carries a pause sign; open tanween merged into lam is plain',
    coloured: { 1: '0:wasl=silent', 3: '0:raa=tafkhim 2:ba=qalqalah' },
  },
  {
    ref: '2:5',
    reads: "ula'ika 'ala hudan min rabbihim ...",
    shows: 'noon merged into raa; wa-ula-ika: the lam is not a ya or ha of calling, so the madd is muttasil',
    coloured: {
      0: '1:waw=silent 2:lam=maddWajib',
      3: '0:mim=ghunnah 1:noon=silent',
      4: '0:raa=tafkhim',
      5: '2:waw=silent 3:lam=maddWajib',
      7: '0:wasl=silent',
    },
  },
  {
    ref: '89:14',
    reads: 'inna rabbaka la-bi-l-mirsad',
    shows: 'raa with sukun after a kasra is heavy when a heavy letter follows in the word (mirsad)',
    coloured: { 0: '1:noon=ghunnah', 1: '0:raa=tafkhim', 2: '2:wasl=silent 5:raa=tafkhim 8:dal=qalqalah' },
  },
  {
    ref: '70:5',
    reads: 'fa-sbir sabran jamila',
    shows: 'raa with sukun after a kasra, heavy letter only in the next word: light; hidden tanween on a raa: ghunnah',
    coloured: { 0: '1:wasl=silent', 1: '1:ba=qalqalah 2:raa=ghunnah' },
  },
  {
    ref: '79:17',
    reads: "idhhab ila fir'awna innahu tagha",
    shows: "raa with sukun after a kasra and no heavy letter after: light (fir'awn)",
    coloured: { 0: '0:wasl=silent 3:ba=qalqalah', 3: '1:noon=ghunnah' },
  },
  {
    ref: '35:23',
    reads: 'in anta illa nadhir',
    shows: 'stopping on a raa after a ya: light',
    coloured: { 1: '1:noon=ghunnah' },
  },
  {
    ref: '52:1',
    reads: 'wa-t-tur',
    shows: 'stopping on a raa after a waw of madd: heavy',
    coloured: { 0: '1:wasl=silent 2:lam=silent 5:raa=tafkhim' },
  },
  {
    ref: '103:1',
    reads: "wa-l-'asr",
    shows: 'stopping on a raa after a heavy letter with sukun, itself after a fatha: heavy',
    coloured: { 0: '1:wasl=silent 5:raa=tafkhim' },
  },
  {
    ref: '103:2',
    reads: 'inna l-insana la-fi khusr',
    shows: 'stopping on a raa after a sukun after a damma: heavy',
    coloured: { 0: '1:noon=ghunnah', 1: '0:wasl=silent 3:noon=ghunnah', 3: '2:raa=tafkhim' },
  },
  {
    ref: '89:1',
    reads: 'wa-l-fajr',
    shows: 'stopping on a raa after a sukun after a fatha: heavy; the jim before it is a qalqalah',
    coloured: { 0: '1:wasl=silent 4:jim=qalqalah 5:raa=tafkhim' },
  },
  {
    ref: '54:16',
    reads: "fa-kayfa kana 'adhabi wa-nudhur",
    shows: 'stopping on a raa after a damma: heavy',
    coloured: { 3: '3:raa=tafkhim' },
  },
  {
    ref: '54:3',
    reads: "wa-kadhdhabu wa-ttaba'u ahwa'ahum ...",
    shows: 'stopping on a raa with shaddah after a kasra: light (mustaqirr)',
    coloured: {
      0: '5:alif=silent',
      1: '1:wasl=silent 5:waw=maddJaiz 6:alif=silent',
      2: '3:alif=maddWajib',
      5: '0:mim=ghunnah',
    },
  },
  {
    ref: '99:7',
    reads: "fa-man ya'mal mithqala dharratin khayran yarah",
    shows: 'noon merged into ya with ghunnah; stacked tanween before a throat letter is plain',
    coloured: { 0: '2:noon=ghunnah', 3: '1:raa=tafkhim', 4: '2:raa=ghunnah', 5: '1:raa=tafkhim' },
  },
  {
    ref: '53:62',
    reads: "fa-sjudu lillahi wa-'budu",
    shows: 'the sajdah sign after the last word is no letter; the last letter is still the one before it',
    coloured: { 0: '1:wasl=silent 6:alif=silent', 2: '1:wasl=silent 6:alif=silent' },
  },
  {
    ref: '70:19',
    reads: "inna l-insana khuliqa halu'a",
    shows: "a verse that opens with the rub' al-hizb sign and a no-break space",
    coloured: { 1: '1:noon=ghunnah', 2: '0:wasl=silent 3:noon=ghunnah' },
  },
  {
    ref: '17:20',
    reads: "kullan numiddu ha'ula'i wa-ha'ula'i ...",
    shows: 'the ha of attention after wa is still a word of its own (munfasil); alif before the last hamza: muttasil',
    coloured: {
      1: '0:noon=ghunnah',
      2: '0:ha=maddJaiz 3:alif=maddWajib',
      3: '1:ha=maddJaiz 4:alif=maddWajib',
      5: '2:alif=maddWajib',
      6: '0:raa=tafkhim',
      9: '2:alif=maddWajib',
      10: '0:raa=tafkhim',
      11: '4:raa=tafkhim',
    },
  },
  {
    ref: '52:19',
    reads: "kulu wa-shrabu hani'an bima kuntum ta'malun",
    shows: 'madd muttasil before a hamza seated on a tatweel; that hamza carries a fathatan with iqlab',
    coloured: {
      0: '3:alif=silent',
      1: '1:wasl=silent 3:raa=tafkhim 6:alif=silent',
      2: '2:ya=maddWajib 3:tatweel=ghunnah',
      4: '1:noon=ghunnah',
    },
  },
  {
    ref: '56:23',
    reads: "ka-amthali l-lu'lu'i l-maknun",
    shows: 'a hamza written as a mark under its waw is part of the letter',
    coloured: { 1: '0:wasl=silent 1:lam=silent', 2: '0:wasl=silent' },
  },
  {
    ref: '26:63',
    reads: 'fa-awhayna ila musa ani drib ...',
    shows: 'ba merged into ba (idrib bi-); raa with sukun after a kasra before a qaf that has a kasra: light (firq)',
    coloured: {
      0: '6:alif=maddJaiz',
      2: '3:alif-maqsura=maddJaiz',
      4: '0:wasl=silent 3:ba=silent',
      6: '0:wasl=silent 4:raa=tafkhim',
      7: '1:wasl=silent 2:noon=ghunnah',
      10: '2:qaf=ghunnah',
      11: '1:wasl=silent 2:lam=silent',
      12: '0:wasl=silent',
    },
  },
  {
    ref: '11:77',
    words: 6,
    reads: "wa-lamma ja'at rusuluna lutan si'a bihim",
    shows: 'si-a: a ya in second place after a letter that is no prefix is one word with its hamza: muttasil',
    coloured: {
      0: '2:mim=ghunnah',
      1: '1:alif=maddWajib',
      2: '0:raa=tafkhim',
      3: '2:tta=ghunnah',
      4: '1:ya=maddWajib',
    },
  },
  {
    ref: '34:40',
    reads: "wa-yawma yahshuruhum ... a-ha'ula'i iyyakum kanu ya'budun",
    shows: 'the ha of attention after the question hamza: munfasil',
    coloured: {
      1: '3:raa=tafkhim',
      2: '3:ayn=ghunnah',
      3: '1:mim=ghunnah',
      5: '3:lam=maddWajib',
      6: '1:ha=maddJaiz 4:alif=maddWajib',
      8: '4:alif=silent',
    },
  },
  {
    ref: '16:17',
    reads: 'a-fa-man yakhluqu ka-man la yakhluq, a-fa-la tadhakkarun',
    shows: 'noon merged into lam: not read; a qaf with a vowel is a qalqalah only under a pause sign',
    coloured: { 0: '3:noon=ghunnah', 2: '2:noon=silent', 4: '3:qaf=qalqalah', 6: '3:raa=tafkhim' },
  },
  {
    ref: '19:6',
    reads: "yarithuni wa-yarithu min ali ya'qub, wa-j'alhu rabbi radiyya",
    shows: "qalqalah on a ba that carries the 'better to read on' pause sign",
    coloured: { 4: '4:ba=qalqalah', 5: '1:wasl=silent 2:jim=qalqalah', 6: '0:raa=tafkhim', 7: '0:raa=tafkhim' },
  },
  {
    ref: '21:112',
    reads: 'qala rabbi hkum bi-l-haqq, wa-rabbuna r-rahmanu ...',
    shows: "qalqalah on a qaf that carries the 'better to stop' pause sign; mim hidden before ba",
    coloured: {
      1: '0:raa=tafkhim',
      2: '0:wasl=silent 3:mim=ghunnah',
      3: '1:wasl=silent 4:qaf=qalqalah',
      4: '1:raa=tafkhim',
      5: '0:wasl=silent 1:lam=silent 2:raa=tafkhim',
      6: '0:wasl=silent',
    },
  },
  {
    ref: '26:85',
    reads: "wa-j'alni min warathati jannati n-na'im",
    shows: 'noon merged into waw with ghunnah',
    coloured: {
      0: '1:wasl=silent 2:jim=qalqalah',
      1: '1:noon=ghunnah',
      2: '1:raa=tafkhim',
      3: '1:noon=ghunnah',
      4: '0:wasl=silent 1:lam=silent 2:noon=ghunnah',
    },
  },
  {
    ref: '6:7',
    words: 6,
    reads: "wa-law nazzalna 'alayka kitaban fi qirtas",
    shows: 'raa with sukun after a kasra before a tta: heavy (qirtas)',
    coloured: { 3: '2:ba=ghunnah', 5: '1:raa=tafkhim' },
  },
  {
    ref: '9:122',
    words: 11,
    reads: '... fa-lawla nafara min kulli firqah',
    shows: 'raa with sukun after a kasra before a qaf with fatha: heavy (firqah); madd lazim in kaffah',
    coloured: {
      3: '0:wasl=silent',
      4: '2:noon=ghunnah 4:raa=tafkhim 6:alif=silent',
      5: '1:alif=maddLazim 3:ta-marbuta=ghunnah',
      7: '2:raa=tafkhim',
      8: '1:noon=ghunnah',
      10: '1:raa=tafkhim',
    },
  },
  {
    ref: '11:41',
    words: 11,
    reads: 'wa-qala rkabu fiha bismi llahi majraha wa-mursaha, inna rabbi la-ghafur',
    shows: 'the raa of majraha carries the imalah sign: never heavy',
    coloured: {
      2: '0:wasl=silent 1:raa=tafkhim 5:alif=silent',
      5: '0:wasl=silent 1:lam=silent',
      6: '1:jim=qalqalah',
      7: '2:raa=tafkhim 6:alif=maddJaiz',
      8: '1:noon=ghunnah',
      9: '0:raa=tafkhim',
      10: '4:raa=tafkhim',
    },
  },
  {
    ref: '55:14',
    reads: 'khalaqa l-insana min salsalin ka-l-fakhkhar',
    shows: 'stopping on a raa after an alif: heavy, though the raa carries a kasra',
    coloured: {
      1: '0:wasl=silent 3:noon=ghunnah',
      2: '1:noon=ghunnah',
      3: '3:lam=ghunnah',
      4: '1:wasl=silent 6:raa=tafkhim',
    },
  },
  {
    ref: '97:3',
    words: 3,
    reads: 'laylatu l-qadri khayr',
    shows: 'stopping on a raa after a ya with sukun: light (khayr)',
    coloured: { 1: '0:wasl=silent 3:dal=qalqalah' },
  },
  {
    ref: '34:12',
    words: 10,
    reads: "... wa-asalna lahu 'ayna l-qitr",
    shows: 'stopping on a raa after a heavy letter with sukun, itself after a kasra: light (al-qitr)',
    coloured: {
      1: '0:wasl=silent 1:lam=silent',
      3: '2:raa=ghunnah',
      4: '1:raa=tafkhim',
      5: '2:raa=ghunnah',
      9: '0:wasl=silent 3:tta=qalqalah',
    },
  },
];
