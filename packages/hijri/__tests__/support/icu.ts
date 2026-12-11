/**
 * An independent Umm al-Qura calendar to check the package's table against: the one ICU ships (Intl's
 * 'islamic-umalqura'), which was compiled separately from the table in src/ummalqura.ts.
 */
const umalqura = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

/** False on a JavaScript engine built without ICU's calendars: the comparison is then skipped, not failed. */
export const hasIcuUmmAlQura = umalqura.resolvedOptions().calendar === 'islamic-umalqura';

/** The Hijri date ICU gives a Gregorian day (month 1 to 12). */
export function icuHijri(year: number, month: number, day: number): { year: number; month: number; day: number } {
  const parts = umalqura.formatToParts(new Date(Date.UTC(year, month - 1, day, 12)));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value.replace(/\D/g, ''));
  return { year: get('year') || get('relatedYear'), month: get('month'), day: get('day') };
}
