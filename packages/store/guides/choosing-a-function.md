# Function guide

Which function to reach for, and the mistakes each one invites.

| I want to…                                             | Use this                                          |
| ------------------------------------------------------ | ------------------------------------------------- |
| hold some state                                        | `createStore(defaults)`                           |
| keep it between launches                               | `createStore(defaults, { persistKey })`           |
| change some fields                                     | `store.set({ field })`                            |
| change a field from its current value                  | `store.set((s) => ({ count: s.count + 1 }))`      |
| go back to the starting state                          | `store.reset()`                                   |
| make several changes and re-render once                | `store.batch(() => { … })`                        |
| show a value in a component                            | `useStore(store, (s) => s.value)`                 |
| show the whole state in a component                    | `useStore(store)`                                 |
| select an array or object built on the spot            | `useStore(store, selector, shallowEqual)`         |
| read the state outside a component                     | `store.get()`                                     |
| run code when one value changes                        | `watch(store, selector, listener)`                |
| run code on every change                               | `store.subscribe(listener)`                       |
| share a value worked out from one or more stores       | `createDerived([a, b], (a, b) => …)`              |
| wait for the saved state before acting on it           | `await store.hydrated()`                          |
| hold a screen back until the saved state is in         | `useHydrated(store)`                              |
| know, right now, whether the saved state is in         | `store.isHydrated()`                              |
| make sure a change is on disk                          | `await store.flush()`                             |
| save some fields only                                  | `{ persist: ['field'] }`                          |
| convert what an older release saved                    | `{ version, migrate }`, or `{ merge }`            |
| save in `localStorage`, `sessionStorage`, MMKV, a file | `{ storage }` with `createWebStorage` or your own |
| test a store's loading and saving                      | `createTestStore(defaults, { saved })`            |

## Creating and changing

`createStore` makes the store; `set`, `reset` and `batch` change it.

- **When.** One store per subject (settings, the audio player, the download queue), created once in the module
  that owns it. A store created inside a component, in `useState(() => createStore(…))`, suits state that one
  screen shares with its many children.
- **`set` or `reset`.** `set(defaults)` copies the default fields over the state; `reset()` puts the defaults
  object itself back, so optional fields set since are gone too. Use `reset` to mean "as new".
- **`batch`.** Only needed when one action makes several `set` calls and a listener must not see the state
  half-way. One `set` with all the fields is simpler when you can write it.
- **Mistakes.** Changing the object `get()` returned instead of calling `set` (nobody is told, and React does not
  re-render). Expecting `set({ alarm: { hour: 6 } })` to keep `alarm.minute`: the merge is one level deep, so
  write `set((s) => ({ alarm: { ...s.alarm, hour: 6 } }))`.

## Reading in React

`useStore` reads; `useHydrated` tells whether the saved state has loaded.

- **Select little.** `useStore(store, (s) => s.count)` re-renders for `count` alone. `useStore(store)` re-renders
  for every change: fine for a small store, wasteful for a large one read by a list row.
- **A value worked out in the selector is fine** when it is a number, a string or a boolean:
  `(s) => s.items.length`, `(s) => s.count >= s.target`.
- **A selector that builds an array or an object needs `shallowEqual`** as the third argument. Without it the
  slice looks new on every read and React stops with "Maximum update depth exceeded".
- **`useHydrated` is for the few places that must not show defaults first**: the splash screen, the choice
  between onboarding and home. Elsewhere, render the defaults and let the component update.

## Reading outside React

`store.get()` reads; `watch` and `store.subscribe` tell you about changes; `createDerived` shares a computed
value.

- **`watch` or `subscribe`.** `subscribe` calls you after every `set`, whatever changed, and gives you nothing:
  it is what `useStore` is built on. `watch` calls you only when the value you selected changed, with the new
  and the old one. Reach for `watch` first.
- **`watch` on a saved store.** Start it after `await store.hydrated()`. Started earlier, the saved state
  arriving counts as a change, and your listener runs once at every launch.
- **`createDerived` or a selector.** A selector lives in one `useStore` call. A derived value has a name, can be
  read anywhere (`total.get()`), is computed once for all its readers, and can join two stores.
- **Mistake.** A `compute` that reads the clock or a module variable: the value only updates when a source store
  changes.

## Saving

`persistKey` turns saving on; `storage`, `persist`, `version`, `migrate`, `merge` and `writeDelay` adjust it. The
[saving guide](../saving/) has the details.

- **`merge` or `migrate`.** `merge` runs on every load: use it to fill in nested defaults and to drop values the
  app no longer offers. `migrate` runs once, when the saved version number differs: use it to rename or reshape
  fields.
- **`flush`.** Changes are written 250 ms after the last one. Call `await store.flush()` where the app may be
  stopped sooner: when it goes to the background, at the end of a background task, before a backup.
- **Mistakes.** Two stores with one `persistKey` (the last write wins). State that JSON cannot hold (a Date
  comes back as a string, a Map as `{}`). Adding `persist` and expecting the dropped fields to load: they take
  their defaults.

## Storage

`createAsyncStorage`, `createWebStorage` and `createMemoryStorage` make the three storages; `defaultStorage`
picks one the way a store does.

- **Usually none of them.** A store with a `persistKey` and no `storage` uses AsyncStorage when it is installed,
  else `localStorage`, else memory.
- **`createWebStorage(() => sessionStorage)`** keeps state for one browser tab.
- **`createMemoryStorage`** is for tests and for a server, one per request.
- **Your own.** Any object with `getItem(key)` and `setItem(key, value)` is a storage; either may return a
  promise.

## Testing

`createTestStore` makes a saved store over a memory storage. See [Testing your stores](../testing/).
