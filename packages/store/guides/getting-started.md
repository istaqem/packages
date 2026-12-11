# Getting started

This guide makes a tasbih counter: a store, a component that reads it, a button that changes it, and the count
kept on the phone between launches. It takes a React Native app (Expo or not) or a React website.

## Install

```sh
npm install @istaqem/store
```

React 18 or later is the only thing it needs. To keep state on a phone, also install AsyncStorage:

```sh
npm install @react-native-async-storage/async-storage
```

On a website nothing more is needed: the store saves in the browser's `localStorage`.

## A store

A store holds one object, its state. Create it once, in the module that owns that state, with the values it
starts from:

```ts
// tasbih.ts
import { createStore, useStore } from '@istaqem/store';

const store = createStore({ count: 0, target: 33 });

export const increment = () => store.set((s) => ({ count: s.count + 1 }));
export const setTarget = (target: number) => store.set({ target });
export const restart = () => store.reset();

export const useCount = () => useStore(store, (s) => s.count);
export const useDone = () => useStore(store, (s) => s.count >= s.target);
```

- `set` takes the fields to replace, or a function that works them out from the current state. Use the function
  whenever the new value depends on the old one.
- `reset` puts the starting values back.
- The store itself stays inside the module. The rest of the app gets functions that say what they do.

## Read it in a component

`useStore` takes the store and a selector, a function that picks what the component shows. The component
re-renders when that value changes, and only then:

```tsx
import { Pressable, Text } from 'react-native';
import { increment, useCount, useDone } from './tasbih';

export function Tasbih() {
  const count = useCount();
  const done = useDone();
  return (
    <Pressable onPress={increment}>
      <Text>{done ? 'Done' : count}</Text>
    </Pressable>
  );
}
```

There is no provider to wrap the app in. Any component that calls `useCount()` shows the same count.

## Keep it between launches

Give the store a key to save under:

```ts
const store = createStore({ count: 0, target: 33 }, { persistKey: 'tasbih.v1' });
```

That is all. The store now:

- reads what was saved as soon as it is created (it holds `{ count: 0, target: 33 }` until then, and components
  update when the saved state arrives),
- writes the state 250 ms after each change, so that ten quick taps are one write,
- never writes before it has read, so a slow disk cannot replace a saved count with 0,
- applies a tap made before the read finished on top of the saved count.

Two things to remember. The state is saved as JSON, so keep to numbers, strings, booleans, arrays and plain
objects. And each store needs its own key.

## Outside components

```ts
store.get(); // the state now
await store.hydrated(); // wait until the saved state has been read
await store.flush(); // write now: before the app goes to the background
```

To do something when one value changes (schedule a notification, play a sound), use `watch`:

```ts
import { watch } from '@istaqem/store';

watch(
  store,
  (s) => s.count >= s.target,
  (done) => {
    if (done) playChime();
  },
);
```

## What to read next

- [Function guide](../choosing-a-function/): which function for which need.
- [Saving and migrating](../saving/): choosing the storage, saving some fields only, and changing the shape of
  the state in a later release.
- [Testing your stores](../testing/).
- [In the Istaqem app](../in-the-app/): how a real app is built on it.
