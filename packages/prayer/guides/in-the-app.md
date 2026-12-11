# In the Istaqem app

`@istaqem/prayer` comes out of the [Istaqem](https://istaqem.com) app, and the app runs on it: 30 of its source
files import it. This page shows the main places, with the code as it is in the app (trimmed). Paths are from the root
of the app's repository.

## Today: the times, the prayer in progress, the countdown

`src/app/(tabs)/(today)/index.tsx` works out the day once a minute and the countdown once a second. The day
comes from `computeDay`, another day of the week strip from `computeDayOn`, and the card from `currentAndNext`:

```tsx
const now = useNow(60_000);
// Days are the place's calendar days (its time zone), shown through a local-noon Date for formatDate.
const todayDay = useMemo(() => computeDay(place, calc, now), [place, calc, now]);
const times = useMemo(
  () => (dayOffset === 0 ? todayDay : computeDayOn(place, calc, shiftYmd(todayDay.ymd, dayOffset))),
  [place, calc, todayDay, dayOffset],
);
const live = useMemo(() => currentAndNext(place, calc, now), [place, calc, now]);
```

The hero card counts down to the next prayer, or to the iqama while the mosque has not started yet.
`iqamaWindow` decides which, and `progressBetween` fills the ring:

```tsx
const prayerTime = iqamaWindow(live, iqamaMinutes, now);

const key = prayerTime ? prayerTime.key : live.next.key;
const target = prayerTime ? prayerTime.iqama : live.next.time;
const start = prayerTime ? prayerTime.adhan : live.currentStart;
const remaining = target.getTime() - now.getTime();
const progress = progressBetween(start, target, now);
```

## The monthly timetable

`src/app/(tabs)/more/timetable.tsx` builds its table from `computeMonth` and formats each time on the place's
clock (`placeZone`). `sameYmd` finds today's row:

```tsx
function buildRows(place: Place, calc: CalcSettings, year: number, month: number, hijriOffset: number, today: Ymd) {
  const zone = placeZone(place);
  const rows = [];
  // `month` is the cursor's, from 0; the package counts months from 1.
  for (const [i, day] of computeMonth(place, calc, year, month + 1).entries()) {
    const { ymd } = day;
    const date = new Date(year, month, i + 1, 12);
    rows.push({
      date,
      times: PRAYERS.map((key) => formatClock(day.times[key], zone)),
      isToday: sameYmd(ymd, today),
      isFriday: date.getDay() === 5,
    });
  }
  return rows;
}
```

## Ramadan: imsak, Fajr, iftar

`src/features/ramadan/ramadan.ts` takes the first day and the length of Ramadan from `@istaqem/hijri` (with the
user's sighting adjustment) and the times from this package. Imsak is `imsakTime`, with the minutes the user
chose (0, 5, 10, 15 or 20):

```ts
return Array.from({ length: info.length }, (_, i) => {
  const ymd = shiftYmd(info.start, i);
  const { times } = computeDayOn(place, settings, ymd);
  return {
    day: i + 1,
    date: ymdDate(ymd),
    isToday: sameYmd(ymd, today),
    imsak: imsakTime(times.fajr, imsakMinutes),
    fajr: times.fajr,
    maghrib: times.maghrib,
    isha: times.isha,
  };
});
```

## The Qibla screen

`src/app/(tabs)/qibla/index.tsx` gets the bearing and the distance from the place, and the declination once,
rounded so that it stays the same from one render to the next:

```tsx
const bearing = qiblaBearing(place);
const distance = distanceToKaaba(place);
// Rounded to a tenth of a degree: steady from one render to the next, and far finer than any phone's compass.
const declination = Math.round(magneticDeclination(place.latitude, place.longitude) * 10) / 10;
```

On iOS it takes Core Location's true heading where there is one, and turns the magnetic one to true north
otherwise; on Android the magnetic heading always goes through `trueHeading`:

```tsx
const heading = h.trueHeading >= 0 ? h.trueHeading : h.magHeading >= 0 ? trueHeading(h.magHeading, declination) : -1;
```

The hint and the "facing the Qibla" state are `turnTo` and `isFacing`, and the letter beside the bearing is
`cardinalLabel` in the app's language:

```tsx
const diff = live ? turnTo(bearing, current) : 0;
const low = live && heading.accuracy <= 1;
const aligned = live && !tilted && !low && isFacing(bearing, current);

const message = low
  ? null
  : tilted
    ? t('qibla.holdFlat')
    : !live
      ? null
      : aligned
        ? t('qibla.facing')
        : `${diff > 0 ? t('qibla.turnRight') : t('qibla.turnLeft')} ${formatNumber(Math.round(Math.abs(diff)))}°`;

function cardinal(deg: number) {
  return cardinalLabel(deg, lang);
}
```

## The Android compass

`src/lib/compass.ts` reads the sensors with expo-sensors and leaves the arithmetic to the package. The fused
rotation sensor comes first: `headingFromRotation` reads it, `isTilted` holds the heading while the phone is
tipped up, `smoothHeading` steadies it, and `angleDiff` decides whether it moved enough to redraw:

```ts
fused = DeviceMotion.addListener(({ rotation }) => {
  if (!rotation || !Number.isFinite(rotation.alpha) || !Number.isFinite(rotation.beta)) return;
  const r = headingFromRotation(rotation.alpha, rotation.beta);
  if (!level(r)) return; // the tilt gate: isTilted(r.level, tilted), and the hint to hold the phone flat
  steady = smoothHeading(steady, r.heading, FUSED_SMOOTH);
  const smoothed = steady.heading;
  const now = Date.now();
  const change = last < 0 ? 360 : Math.abs(angleDiff(smoothed, last));
  if (change < MIN_CHANGE || now - lastAt < MIN_INTERVAL_MS) return;
  last = smoothed;
  lastAt = now;
  onHeading(smoothed);
});
```

Phones without a gyroscope fall back to `headingFromSensors` on the accelerometer and the magnetometer. The same
file warns of a magnet near the phone when `isFieldDisturbed` has held for 0.9 s:

```ts
const strength = Math.hypot(x, y, z);
if (!interference) {
  if (isFieldDisturbed(strength, false)) {
    outsideSince ||= now;
    if (now - outsideSince >= FIELD_HOLD_MS) interference = true;
  } else outsideSince = 0;
} else if (!isFieldDisturbed(strength, true)) {
  insideSince ||= now;
  if (now - insideSince >= FIELD_HOLD_MS) interference = false;
} else insideSince = 0;
```

## Notifications

`src/lib/notifications.ts` plans the prayer alerts inside iOS's limit of 64 pending notifications: the budget
first, then the plan, then a last trim once everything else is known.

```ts
const budget = alertBudget({ prayers: enabled.length, early: settings.reminderMinutes > 0, reserved: repeating, hijri: hijri.length });
if (!budget.keepHijri) hijri = [];

const plan = planPrayerAlerts({
  place: settings.place,
  calc: settings,
  prayers: enabled,
  leadMinutes: settings.reminderMinutes,
  days: budget.days,
  now,
});

// …each planned alert becomes a notification request, with plan[i].id as its identifier…

const fitted = fitPending(alerts, repeating, hijri.length);
```

## Settings

`src/lib/settings.ts` starts from the method of the device's region, and repairs a saved method that no longer
exists:

```ts
const defaults: Settings = {
  place: null,
  ...defaultMethodFor(region),
  highLatitude: 'auto',
  // …
};

// A method no longer offered (e.g. Tehran) falls back to the default for where the user is.
if (!isMethodId(state.method)) state.method = defaultMethodFor(state.place?.country).method;
```

`src/components/settings/prayerAdjust.ts` stores a prayer's offset as the calculation will apply it:

```ts
export function setPrayerOffset(prayer: PrayerKey, minutes: number) {
  const n = clampOffset(minutes);
  updateSettings((s: Settings) => {
    const next = { ...s.prayerOffsets, [prayer]: n };
    if (!n) delete next[prayer];
    return { prayerOffsets: next };
  });
}
```

## The sky on Today

`src/lib/sky.ts` chooses what the card draws from the day's times: `dayPart` for the light, `skyProgress` for
where the sun or the moon sits on its arc.

```ts
const { body, progress } = skyProgress(now, { sunrise, sunset, prevSunset, nextSunrise });
return {
  part: dayPart(now, { fajr, sunrise, maghrib: sunset, isha }),
  body,
  progress,
  // …
};
```

## Other uses

- `src/lib/location.ts`: `distanceKm` to offer the new place when the phone has moved far from the saved one, and
  `defaultMethodFor` to follow the new country's method when the user never changed it.
- `src/lib/prayerName.ts`: `isJumuah` to name Friday's Dhuhr.
- `src/app/location.tsx`: `parseCoordinate` and `validCoordinates` for coordinates typed by hand.
- `src/app/(tabs)/(today)/prayer.tsx`: `prayerOnSheet` for the drawer of one prayer.
- `src/lib/widgets.ts`, `src/lib/alarms.ts`, `src/lib/hijriReminders.ts`: `computeDayOn`, `placeToday`, `shiftYmd`
  and `zoneMidnight` for the home-screen widgets, the alarms and the reminders.
- The website's city pages and the browser extension bundle the same package for their timetables.
