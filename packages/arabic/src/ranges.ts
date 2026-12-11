/**
 * Character classes shared by the files of this package, as the inside of a regular expression's `[...]`. Not
 * part of the public API. Each list was read from the Unicode character database and is checked by the tests
 * against the JavaScript engine's own tables (`\p{...}`), which the package itself does not use: older Hermes
 * versions lack them.
 */

/** The Arabic blocks: Arabic, Arabic Supplement, Extended-B and Extended-A, and the two Presentation Forms. */
export const ARABIC_BLOCKS = '\u0600-\u06FF\u0750-\u077F\u0870-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC';

/** Arabic letters (general category Lo): no marks, no digits, no punctuation, no tatweel, no small waw or ya. */
export const ARABIC_LETTERS =
  '\u0620-\u063F\u0641-\u064A\u066E\u066F\u0671-\u06D3\u06D5\u06EE\u06EF\u06FA-\u06FC\u06FF\u0750-\u077F' +
  '\u0870-\u0887\u0889-\u088F\u08A0-\u08C8\uFB50-\uFBB1\uFBD3-\uFD3D\uFD50-\uFD8F\uFD92-\uFDC7\uFDF0-\uFDFB' +
  '\uFE70-\uFE74\uFE76-\uFEFC';

/** Hebrew letters, for the direction of a text. */
export const HEBREW_LETTERS =
  '\u05D0-\u05EA\u05EF-\u05F2\uFB1D\uFB1F-\uFB28\uFB2A-\uFB36\uFB38-\uFB3C\uFB3E\uFB40\uFB41\uFB43\uFB44\uFB46-\uFB4F';

/** The marks {@link stripTashkeel} removes: harakat, tanwin, shadda, sukun, superscript alif, Quranic annotation. */
export const ARABIC_MARKS = '\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED';
