# In the Istaqem app

Everything the Istaqem app shows about the Hijri calendar comes from this package. This page walks through the
real code, trimmed, with the file each piece is in. The user's sighting adjustment is one setting,
`settings.hijriOffset`, passed to every call.

## The date on the home screen and in the widgets

`src/lib/hijri.ts` wraps the package's formatting with the app's language and digit setting, so every screen
writes dates the same way:

```ts
import { formatHijri as formatHijriDate, formatHijriRange, type HijriDate, hijriMonthName } from '@istaqem/hijri';

import { formatNumber, lang } from './i18n';

/** The Hijri month's name in the app's language. */
export function monthName(month: number): string {
  return hijriMonthName(month, lang);
}

/** The date in words in the app's language and digits: "1 Ramadan 1448 AH". */
export function formatHijri(h: HijriDate): string {
  return formatHijriDate(h, { lang, digits: formatNumber });
}

/** Day number alone, or day + month name (first row of a month in the timetable). */
export function formatHijriDay(h: HijriDate, withMonth: boolean): string {
  return formatHijriDate(h, { lang, digits: formatNumber, pattern: withMonth ? 'D MMMM' : 'D' });
}
```

`formatNumber` is the app's own digit writer (Western or Arabic-Indic, the user's choice), given as `digits`. The
home screen (`src/app/(tabs)/(today)/index.tsx`) and the widgets (`src/lib/widgets.ts`) then need one line:

```ts
const hijri = formatHijri(hijriFor(day, hijriOffset));
```

```ts
hijri: formatHijri(hijriFor(ymdDate(live.today.ymd), settings.hijriOffset)),
```

In the widget, "today" is the calendar day at the user's saved place, not the phone's.

## The Hijri calendar screen

`src/components/CalendarScreen.tsx` keeps the month shown as a year and a month, steps it with `stepHijriMonth`,
and draws `hijriMonthGrid`:

```tsx
const offset = useSettings((s) => s.hijriOffset);
const today = useMemo(() => hijriFor(new Date(), offset), [offset]);
const [cursor, setCursor] = useState({ year: today.year, month: today.month, delta: 0 });

const shift = (delta: number) => {
  setCursor((c) => ({ ...stepHijriMonth(c.year, c.month, delta), delta }));
};

// Sunday-first grid: the blanks before day 1, then each day with its Gregorian date and its event.
const grid = useMemo(() => hijriMonthGrid(cursor.year, cursor.month, { offset }), [cursor.year, cursor.month, offset]);
const cells = [...Array.from({ length: grid.leading }, () => null), ...grid.days];
const upcoming = useMemo(() => upcomingEvents(new Date(), offset), [offset]);
```

Each cell shows the Hijri day, the Gregorian day under it, and is tinted when it is today or an event:

```tsx
{
  cells.map((cell, i) => {
    if (!cell) return <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1 }} />;
    const { event, date: greg } = cell;
    const day = cell.hijri.day;
    const isToday = isSameHijriDate(cell.hijri, today);
    // … a tinted square with formatNumber(day) and formatNumber(greg.getDate())
  });
}
```

Before the grid function existed, the screen worked out the month length, the weekday of the first day, and the
Gregorian date and the event of every cell itself. Under the grid, `upcomingEvents` fills the "coming up" list
with its countdown (`e.days === 0` reads "Today").

## The monthly prayer timetable

`src/app/(tabs)/more/timetable.tsx` shows a Gregorian month with a Hijri column. Each row converts its day, and
the title names the Hijri months the page covers:

```tsx
const hijri = hijriFor(date, hijriOffset);
rows.push({
  hijri: formatHijriDay(hijri, false),
  hijriMonth: hijri.month !== lastHijriMonth ? monthName(hijri.month) : null,
  // … the day's prayer times
});
```

```tsx
// The Hijri months the page covers. A month that crosses Muharram spans two Hijri years: both are shown.
const hijriSpan = hijriSpanOfMonth(cursor.year, cursor.month + 1, hijriOffset);
const hijriRange = formatHijriMonths(hijriSpan.first, hijriSpan.last);
```

`formatHijriMonths` is the app's wrapper of `formatHijriRange` with its language and digits. `cursor.month` is a
`Date` month (from 0), hence the `+ 1`.

## The Ramadan timetable

`src/features/ramadan/ramadan.ts` asks `ramadanAt` for the Ramadan in progress or the next one, on the calendar
day of the user's place, and then computes the prayer times of each of its days with `@istaqem/prayer`:

```ts
/** The Ramadan in progress at the place (its own calendar day), or the next one. */
export function ramadanInfo(place: Place, now: Date, hijriOffset: number): RamadanInfo {
  const { year, start, length, day, daysUntil } = ramadanAt(ymdDate(placeToday(place, now)), hijriOffset);
  return { year, start: toYmd(start), length, today: day, daysUntil };
}
```

`daysUntil` drives the countdown before Ramadan, and the suhoor and iftar reminders are scheduled only once it is
1 or less.

## Reminders the evening before

`src/lib/hijriReminders.ts` schedules a notification on the eve of the white days, Ashura, the first of Ramadan,
both Eids and Arafah. It builds the candidate Hijri dates, converts each to its Gregorian day, and takes Maghrib
of the day before:

```ts
const today = hijriFor(ymdDate(placeToday(place, now)), s.hijriOffset);

// This year's and next year's date (or this month's and the next two months' for the white days).
const candidates: HijriDate[] = r.month
  ? [today.year, today.year + 1].map((year) => ({ year, month: r.month!, day: r.day }))
  : [0, 1, 2].map((i) => ({ ...stepHijriMonth(today.year, today.month, i), day: r.day }));
for (const h of candidates) {
  const date = gregorianFor(h, s.hijriOffset);
  // … 30 minutes after Maghrib on the day before `date`; the first one still to come is kept
}
```

## Seasonal themes

`src/lib/season.ts` switches the app's theme when Ramadan begins and for the days of Eid al-Adha. `seasonOn`
says which season a day is in, and the Hijri year makes a key so that it happens once per season:

```ts
/** Today's season and its key (one per season per Hijri year), or null outside the seasons. */
export function currentSeason(now = new Date(), offset = getSettings().hijriOffset) {
  const h = hijriFor(now, offset);
  const season = seasonOn(h);
  return season ? { season, key: `${season}-${h.year}` } : null;
}
```

## The sky card

`src/lib/sky.ts` builds what the home screen's sky card shows. The occasion line under the card ("Ramadan · day
12", "The white days", "Jumu'ah Mubarak") comes from `occasionOn`, and the moon is drawn in the phase `moonOn`
gives for the Hijri day:

```ts
/** The season or day worth marking on the card. Sunni calendar only. */
export function occasionFor(h: HijriDate, now: Date): Occasion | null {
  return occasionOn(h, now.getDay());
}

export function moonFromHijri(day: number): SkyState['moon'] {
  return moonOn(day);
}
```

`src/components/SkyArc.tsx` labels it with the day and the month: `formatNumber(hijri.day)` and
`monthName(hijri.month)`.

## The settings preview

`src/components/settings/model.ts` shows the date the chosen adjustment gives, next to the -2 to +2 control:

```ts
export function hijriPreview(offset: number, arabicDigits: boolean) {
  return formatHijri(hijriFor(new Date(), offset));
}
```

## The website

istaqem.com builds its calendar pages from the same table: `web/site/features/calendar.mjs` imports `toHijri`
and `toGregorian` from the package's source, and a test (`web/test/calendar-table.test.mjs`) checks the table the
pages carry against `daysInMonth`, month by month.
