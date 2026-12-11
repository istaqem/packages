# In the Istaqem app

The Istaqem app keeps the state of its features in `@istaqem/store`: 25 files create or read a store. This page
shows the patterns it uses, with the code as it is in the app (trimmed).

## A feature module owns its store

The store is a `const` at the top of the feature's module and is not exported. The module exports hooks that
select from it and functions that change it. The compass state shared between the Qibla screen and its
calibration drawer, in `src/features/qibla/trust.ts`:

```ts
import { createStore, useStore } from '@istaqem/store';

const store = createStore({ low: false, interference: false, calibrating: false });

export const useCompassTrust = () => useStore(store, (s) => s.low);
export const useCompassInterference = () => useStore(store, (s) => s.interference);
export const useCalibrating = () => useStore(store, (s) => s.calibrating);
```

Each hook selects one boolean, so a component that shows the calibration drawer does not re-render when the
compass trust changes.

## Saved state, with a merge for nested objects

The prayer log (`src/features/prayerlog/log.ts`) is saved under its own key. Its `qada` counters are a nested
object, so `merge` fills in the counters a save lacks:

```ts
const store = createStore<PrayerLog>(
  { days: {}, qada: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
  {
    persistKey: 'noor.prayerlog.v1',
    merge: (saved, defaults) => ({ days: saved.days ?? {}, qada: { ...defaults.qada, ...saved.qada } }),
  },
);

export function usePrayerLog(): PrayerLog {
  return useStore(store);
}

/** One prayer's status on a day (re-renders only when it changes). For a "Mark prayed" control on Today. */
export function usePrayerStatus(prayer: LoggedPrayer, day: string = todayKey()): PrayerStatus | undefined {
  return useStore(store, (s) => s.days[day]?.[prayer]);
}

export async function getPrayerLog(): Promise<PrayerLog> {
  await store.hydrated();
  return store.get();
}
```

`usePrayerLog` reads the whole state with `useStore(store)`; `usePrayerStatus` selects one value for the control
on the Today screen. `getPrayerLog` is for code outside React: it waits for the saved log before answering.

## A merge that reads an older release's save

The Quran preferences (`src/features/quran/prefs.ts`) gained two fields after the first release. `merge` works
them out for a save that does not have them:

```ts
export const prefsStore = createStore<QuranPrefs>(
  { reciter: DEFAULT_RECITER, fontSize: 27, rate: 1, continueNext: false, repeatAyah: 1, repeatRange: 1, follow: true },
  {
    persistKey: 'noor.quran.prefs.v1',
    // Saved before reciterChosen existed: anything but the old default must have been picked by hand.
    merge: (saved, defaults) => ({
      ...defaults,
      ...saved,
      reciterChosen: saved.reciterChosen ?? (saved.reciter != null && saved.reciter !== DEFAULT_RECITER),
      // Before riwayaChosen existed a reading was only ever saved by a tap.
      riwayaChosen: saved.riwayaChosen ?? saved.riwaya != null,
    }),
  },
);
```

## Saving some fields only

The downloaded readings (`src/features/quran/riwayat.ts`) keep the list of installed readings and, for this run
only, the status of each download. `persist` names what goes to disk:

```ts
const state = createStore<{ installed: RiwayaId[]; status: Partial<Record<RiwayaId, Status>> }>(
  { installed: [], status: {} },
  // Only the list of installed readings is kept: a download's status is for this run.
  {
    persistKey: 'noor.riwayat.v1',
    persist: ['installed'],
    merge: (saved, defaults) => ({ ...defaults, installed: saved.installed ?? [] }),
  },
);
```

## Acting on a change outside React: `watch`

The khatma plan (`src/features/quran/khatma.ts`) drives a daily reminder. The notifications are rescheduled when
one of the fields the schedule depends on changes, and not when, say, the reading position inside a page does.
The fields are joined into one string, and `watch` calls back when that string changes:

```ts
const scheduleSignature = (k: Khatma) =>
  `${k.active}|${k.reminder}|${k.reminderHour}|${k.page}|${k.startedOn}|${k.mode}|${k.days}|${k.pagesPerDay}`;
store.hydrated().then(() => {
  watch(store, scheduleSignature, () => {
    clearTimeout(rescheduleTimer);
    rescheduleTimer = setTimeout(() => {
      import('@/lib/notifications').then((n) => n.rescheduleAll()).catch(() => {});
    }, 1500);
  });
});
```

`watch` starts after `hydrated()`, so loading the saved plan at launch does not count as a change. The Ramadan
reminders (`src/features/ramadan/ramadan.ts`) do the same with their four fields. Before `watch` existed, both
files kept a `last` variable and compared inside a `subscribe` listener.

## Waiting for the saved state

Some work must not run on defaults. The Quran preferences follow the user's country until a reciter is picked by
hand, and that rule may only run once the saved preferences are in (`src/features/quran/prefs.ts`):

```ts
function followCountry() {
  if (!prefsStore.isHydrated() || !settingsHydrated()) return;
  const prefs = prefsStore.get();
  const { reciter, riwaya } = defaultsFor(prefs, getSettings().place?.country ?? getLocales()[0]?.regionCode);
  const patch: Partial<QuranPrefs> = {};
  if (prefs.reciter !== reciter) patch.reciter = reciter;
  if ((prefs.riwaya ?? 'hafs') !== riwaya) patch.riwaya = riwaya;
  if (Object.keys(patch).length) prefsStore.set(patch);
}
prefsStore.hydrated().then(followCountry);
subscribeSettings(followCountry);
```

`followCountry` also runs whenever the settings change, which can be before the preferences have loaded:
`isHydrated()` makes it wait. The audio downloads (`src/features/quran/downloads.ts`) wait for two stores before
carrying on with a queue saved when the app was closed:

```ts
// A queue saved when the app was closed carries on (a job that was running starts again; finished files are kept).
Promise.all([queue.hydrated(), manifest.hydrated()]).then(() => {
  // …
});
```

## Back to idle: `reset`

The players hold their state in a store created from an `IDLE` constant. Stopping puts it back
(`src/features/radio/player.ts`):

```ts
const IDLE: RadioState = { stationId: null, playing: false, buffering: false, error: null, sleepAt: null };
const radio = createStore<RadioState>(IDLE);

export function stopRadio() {
  startToken++;
  wanted = false;
  releaseAudio('radio');
  sleep.clear();
  teardown();
  radio.reset();
}
```

The Quran player (`src/features/quran/audio.ts`) resets two stores, and the adhkar player
(`src/features/adhkar/listen.ts`) does the same with its own.

## Fast-changing state in its own store

The Quran player's position changes four times a second. It lives in a second store, so that only the progress
bar re-renders (`src/features/quran/audio.ts`):

```ts
const player = createStore<PlayerState>(IDLE);
/** High-frequency (4 Hz) position, kept apart so only the progress bar re-renders. */
const progress = createStore<{ time: number; duration: number }>({ time: 0, duration: 0 });
```

## A store that belongs to one screen

The book view of the Quran (`src/features/quran/components/MushafPager.tsx`) creates a store inside the
component, for which pages are drawn. Each page slot selects its own boolean, so marking one page as drawn
re-renders that slot and not the others:

```tsx
const [drawn] = useState<Store<Drawn>>(() => createStore<Drawn>({ pages: new Set([startPage]) }));
// …in each page slot:
const on = useStore(drawn, (s) => s.pages.has(page));
```

This store has no `persistKey`, so a `Set` in its state is fine. A saved store must hold JSON.

## What the app does not use yet

`createDerived`, `batch`, `useHydrated`, `version` with `migrate`, the `equal` argument of `useStore` and
`createTestStore` are not called by the app today. Its settings (`src/lib/settings.ts`) and its sync state
(`src/lib/sync.ts`) are older than the package and still hold their state by hand.
