# Saving and migrating

A store with a `persistKey` keeps its state on disk. This guide covers what is written, where, and how to change
the shape of the state in a later release without losing what users saved.

## What is written

The state as JSON, under the key, 250 ms after the last change:

```ts
const tasbih = createStore({ count: 0, target: 33 }, { persistKey: 'tasbih.v1' });
tasbih.set({ count: 7 });
// 250 ms later, under "tasbih.v1":  {"count":7,"target":33}
```

- `writeDelay` changes the 250 ms.
- `await store.flush()` writes at once and resolves when it is done.
- A write that fails is dropped without an error; the next change writes the whole state again.

## Loading

The read starts when the store is created. Until it ends the store holds its defaults, and it can be used:

| Moment                       | `get()`                          | `isHydrated()` |
| ---------------------------- | -------------------------------- | -------------- |
| just created                 | the defaults                     | `false`        |
| a `set` before the read ends | the defaults with that change    | `false`        |
| the read ends                | the saved state with that change | `true`         |

The change made in between is applied a second time, on the saved state. With an updater this does what you
mean: `set((s) => ({ count: s.count + 1 }))` on a saved count of 7 ends at 8, not at 1.

Nothing saved, a read that fails, a save that is not JSON: the store stays on its defaults, `hydrated()` still
resolves and `isHydrated()` turns `true`.

## Saving some fields only

Some state is only for this run: a download in progress, an open panel. Name the fields to keep:

```ts
const readings = createStore(
  { installed: [] as string[], status: {} as Record<string, 'downloading' | 'ready' | 'failed'> },
  { persistKey: 'readings.v1', persist: ['installed'] },
);
// on disk:  {"installed":["warsh"]}
```

On loading, `status` takes its default.

## Filling in what a save lacks: `merge`

By default the loaded state is `{ ...defaults, ...saved }`: a field added since the save takes its default. That
is one level deep, so a nested object is taken whole from the save. `merge` builds the state by hand:

```ts
const log = createStore(
  { days: {}, qada: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
  {
    persistKey: 'prayerlog.v1',
    merge: (saved, defaults) => ({ days: saved.days ?? {}, qada: { ...defaults.qada, ...saved.qada } }),
  },
);
```

`merge` runs on every load, so it is also the place to drop values the app no longer offers (a removed theme, a
retired recording).

## Changing the shape: `version` and `migrate`

When a release renames a field or changes what it holds, give the store a version number and say how to convert
older saves:

```ts
interface Settings {
  language: string;
  textScale: number;
}

const settings = createStore<Settings>(
  { language: 'en', textScale: 1 },
  {
    persistKey: 'settings.v1',
    version: 2,
    migrate: (saved, version) => {
      // Before version 2 the language was saved as `lang`, and the text size as a percentage.
      if (version < 2) return { language: saved.lang as string, textScale: (saved.textPercent as number) / 100 };
      return saved;
    },
  },
);
```

- The number is written with the state, as a `__version` field: `{"language":"ar","textScale":1.2,"__version":2}`.
  Do not name a field of your own `__version`.
- `migrate` is called only when the saved number differs from the store's. It gets the saved fields (without
  `__version`) and the number they carried.
- A save made before the store had a `version` counts as version 0. So adding `version: 1` to a store that is
  already in users' hands is safe: their saves arrive in `migrate` as version 0.
- What `migrate` returns then goes through `merge` (or the default merge).
- After loading, the next write carries the new number, so a save is migrated once.
- A `migrate` that throws leaves the store on its defaults. Write it to cope with fields that are missing.

The key can stay the same across versions. Change the key only to start afresh and leave the old save behind.

## Where it is saved

Left to itself, a store picks the first of these that is there:

1. AsyncStorage (`@react-native-async-storage/async-storage`), in a React Native app,
2. the browser's `localStorage`,
3. memory, which is gone when the program ends (a server render, a script).

To choose, pass `storage`:

```ts
import { createStore, createWebStorage } from '@istaqem/store';

// One browser tab only.
const wizard = createStore({ step: 1 }, { persistKey: 'wizard.v1', storage: createWebStorage(() => sessionStorage) });
```

A storage is two functions, so any disk fits. Each may answer at once or with a promise:

```ts
import { createStore, type StoreStorage } from '@istaqem/store';
import { MMKV } from 'react-native-mmkv';

const mmkv = new MMKV();
const storage: StoreStorage = {
  getItem: (key) => mmkv.getString(key) ?? null,
  setItem: (key, value) => mmkv.set(key, value),
};
const tasbih = createStore({ count: 0 }, { persistKey: 'tasbih.v1', storage });
```

## Before the app is stopped

The 250 ms wait means the last change may not be on disk when the system stops the app. Flush where that
matters:

```ts
import { AppState } from 'react-native';

AppState.addEventListener('change', (state) => {
  if (state !== 'active') void settings.flush();
});
```
