import { defaultStorage, type StoreStorage } from './storage';

/** A change to a store: the fields to replace, or a function that works them out from the current state. */
export type StorePatch<T> = Partial<T> | ((state: T) => Partial<T>);

/**
 * Something that holds a value, can be read at any time and tells its listeners when the value may have
 * changed: a {@link Store}, or a value worked out from stores by {@link createDerived}. {@link useStore} and
 * {@link watch} read either.
 */
export interface Readable<T> {
  /** The current value. */
  get: () => T;
  /** The value before anything is loaded, and on a server render. */
  defaults: T;
  /** Calls `listener` when the value may have changed. Returns the function that stops it. */
  subscribe: (listener: () => void) => () => void;
}

/**
 * Tiny external store: state and listeners, read in React through {@link useStore}. With `persistKey` it loads
 * its saved state when created and writes back (debounced) on every change.
 */
export interface Store<T> extends Readable<T> {
  /** The current state. A change makes a new object, so the one returned here is never modified afterwards. */
  get: () => T;
  /**
   * Replaces the fields of the patch (a shallow merge) and tells the listeners, also when nothing differs. Give
   * a function to work the patch out from the current state: `set((s) => ({ count: s.count + 1 }))`.
   */
  set: (patch: StorePatch<T>) => void;
  /**
   * Puts the state back to `defaults` (the very object the store was created with), tells the listeners and,
   * for a saved store, writes the defaults. Called before the saved state has loaded, it wins over what was
   * saved.
   *
   * Unlike `set(defaults)` it also drops fields that are not in the defaults, such as optional ones set later.
   */
  reset: () => void;
  /**
   * Runs `change` and tells the listeners once at the end, however many times it called `set` or `reset`; not
   * at all if it called neither. Gives back what `change` returned. A batch inside a batch joins the outer one.
   *
   * The state itself changes at each `set`, so `get()` inside the batch is up to date. Only the telling waits.
   */
  batch: <R>(change: () => R) => R;
  /** The state the store was created with: what it holds before anything is loaded, and on a server render. */
  defaults: T;
  /**
   * Calls `listener` after every `set` and `reset`, and once when a saved state has been loaded. Returns the
   * function that stops it. A function is held once, however often it is subscribed.
   */
  subscribe: (listener: () => void) => () => void;
  /**
   * Resolves when the saved state has been read (at once for a store without `persistKey`). It never rejects:
   * a failed read or an unreadable save leaves the store on its defaults.
   */
  hydrated: () => Promise<void>;
  /**
   * Whether the saved state has been read: `true` from the start for a store without `persistKey`, and for a
   * saved one once `hydrated()` has resolved (also when there was nothing to read, or reading failed).
   */
  isHydrated: () => boolean;
  /**
   * Saves now, without waiting for the debounce, and resolves when it is written: before the app goes to the
   * background, for example. Does nothing for a store without `persistKey`. It never rejects: a write that
   * fails is dropped.
   */
  flush: () => Promise<void>;
}

/** What {@link createStore} can be told. */
export interface StoreOptions<T> {
  /** The key to save the state under, as JSON. Without it the store lives in memory only. */
  persistKey?: string;
  /**
   * Where to save. Left out: what {@link defaultStorage} picks (AsyncStorage if it is installed, else the
   * browser's `localStorage`, else memory). Read only when `persistKey` is given.
   */
  storage?: StoreStorage;
  /**
   * The fields to save, when some of the state is only for this run (a download in progress, an open panel).
   * Left out: the whole state. On loading, the fields that were not saved take their defaults.
   */
  persist?: readonly (keyof T)[];
  /**
   * The number of the saved shape, starting at 1. It is written with the state (as a `__version` field) and
   * handed to `migrate` when what was saved carries another number. A save made before the store had a
   * `version` counts as 0. Raise it when a change to the state needs old saves to be converted.
   */
  version?: number;
  /**
   * Converts what an older version saved into today's fields. Called only when the saved `version` differs
   * from the store's; `saved` is the stored JSON without its `__version`, and `version` is the number it
   * carried (0 when none). What it returns then goes through `merge`.
   */
  migrate?: (saved: Record<string, unknown>, version: number) => Partial<T>;
  /**
   * Builds the state from what was saved, in place of the default `{ ...defaults, ...saved }`: to merge nested
   * objects, or to drop values the app no longer has. `saved` is whatever JSON was stored (after `migrate`).
   */
  merge?: (saved: Partial<T>, defaults: T) => T;
  /**
   * How long a change waits before it is written, in milliseconds, so that a burst of changes is one write.
   * Left out: 250.
   */
  writeDelay?: number;
}

/** How long a change waits before it is written, so that a burst of changes is one write. */
const WRITE_DELAY_MS = 250;

/** The field a versioned store adds to what it saves. */
const VERSION_FIELD = '__version';

/** What was saved, brought to the store's version: the fields without the version number. */
function readSaved<T>(parsed: Record<string, unknown>, options: StoreOptions<T>): Partial<T> {
  if (options.version === undefined) return parsed as Partial<T>;
  const { [VERSION_FIELD]: carried, ...fields } = parsed;
  const from = typeof carried === 'number' ? carried : 0;
  return from !== options.version && options.migrate ? options.migrate(fields, from) : (fields as Partial<T>);
}

/** The JSON to write for a state: the fields that are saved, and the version number if the store has one. */
function toSave<T extends object>(state: T, options: StoreOptions<T>): string {
  const kept: Partial<T> = options.persist ? {} : state;
  for (const field of options.persist ?? []) kept[field] = state[field];
  return JSON.stringify(options.version === undefined ? kept : { ...kept, [VERSION_FIELD]: options.version });
}

/**
 * Creates a store: an object that holds a state, changes it with `set`, and tells its listeners. With
 * `persistKey` it also keeps the state on disk between runs.
 *
 * @param defaults The starting state. With `persistKey` it must survive JSON (no Dates, Maps or functions).
 * @param options Saving: `persistKey`, and with it `storage`, `persist`, `version`, `migrate`, `merge` and
 *   `writeDelay`. See {@link StoreOptions}.
 * @returns The store. With `persistKey` it starts reading the saved state at once; until that is done it holds
 *   `defaults`, and can already be read and changed.
 * @remarks Create a store once, at the top of the module that owns it, and export functions that change it;
 *   create one inside a component (in `useState`) only for state that belongs to that one screen.
 *
 *   Loading never loses a change: one made before the saved state arrived is applied again on top of it, and
 *   nothing is written before the read is done. `hydrated()` and `flush()` never reject.
 *
 *   The mistakes people make: modifying the object `get()` returned (make a new one in `set`), expecting `set`
 *   to merge nested objects (it replaces them whole), and reusing one `persistKey` for two stores.
 * @example
 * ```ts
 * const tasbih = createStore({ count: 0, target: 33 });
 * tasbih.set({ count: 5 });
 * tasbih.set((s) => ({ count: s.count + 1 }));
 * tasbih.get(); // → { count: 6, target: 33 }
 * tasbih.reset();
 * tasbih.get(); // → { count: 0, target: 33 }
 * ```
 * @example
 * ```ts
 * // Saved under a key, with a nested object merged by hand and an old shape converted.
 * const settings = createStore(
 *   { language: 'en', alarm: { hour: 5, minute: 30 } },
 *   {
 *     persistKey: 'settings.v1',
 *     version: 2,
 *     migrate: (saved, version) => (version < 2 ? { language: saved.lang as string } : saved),
 *     merge: (saved, defaults) => ({ ...defaults, ...saved, alarm: { ...defaults.alarm, ...saved.alarm } }),
 *   },
 * );
 * await settings.hydrated(); // the saved state has been read
 * settings.set({ language: 'ar' });
 * await settings.flush(); // written now, without waiting 250 ms
 * ```
 */
export function createStore<T extends object>(defaults: T, options: StoreOptions<T> = {}): Store<T> {
  let state = defaults;
  const listeners = new Set<() => void>();
  // Inside batch() the listeners wait: `owed` remembers that they are to be told when it ends.
  let batches = 0;
  let owed = false;
  const emit = () => {
    if (batches > 0) {
      owed = true;
      return;
    }
    for (const listener of listeners) listener();
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  // Where the state is saved, if it is. The storage is picked here, once, and only for a saved store.
  const disk = options.persistKey ? { key: options.persistKey, storage: options.storage ?? defaultStorage() } : undefined;
  /** The saved string. A storage that throws instead of answering counts as a failed read. */
  const read = (from: StoreStorage, under: string): Promise<string | null> => {
    try {
      return Promise.resolve(from.getItem(under));
    } catch (error) {
      return Promise.reject(error);
    }
  };

  // Changes made before hydration finished are replayed on what was on disk. An updater runs again on the saved
  // state, so `items: [new, ...s.items]` adds to the saved list instead of replacing it.
  let early: ((state: T) => T)[] = [];
  const hydration: Promise<void> = disk
    ? read(disk.storage, disk.key)
        .then((raw) => {
          if (!raw) return;
          const saved = readSaved(JSON.parse(raw) as Record<string, unknown>, options);
          let merged = options.merge ? options.merge(saved, defaults) : { ...defaults, ...saved };
          for (const change of early) merged = change(merged);
          state = merged;
          emit();
        })
        .catch(() => {})
    : Promise.resolve();
  let isHydrated = !disk;
  hydration.then(() => {
    isHydrated = true;
    early = [];
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const write = async () => {
    if (!disk) return;
    // Never write the pre-hydration state over what is on disk.
    await hydration;
    try {
      await disk.storage.setItem(disk.key, toSave(state, options));
    } catch {
      // A write that fails, or a state that JSON cannot hold, is dropped: the next change is written whole again.
    }
  };

  const apply = (change: (state: T) => T) => {
    state = change(state);
    if (!isHydrated) early.push(change);
    // Scheduled before the listeners run, so that one of them throwing cannot leave the change unsaved.
    if (disk) {
      clearTimeout(timer);
      timer = setTimeout(write, options.writeDelay ?? WRITE_DELAY_MS);
    }
    emit();
  };

  return {
    get: () => state,
    set(patch) {
      apply((current) => ({ ...current, ...(typeof patch === 'function' ? patch(current) : patch) }));
    },
    reset() {
      apply(() => defaults);
    },
    batch(change) {
      batches++;
      try {
        return change();
      } finally {
        batches--;
        if (batches === 0 && owed) {
          owed = false;
          emit();
        }
      }
    },
    defaults,
    subscribe,
    hydrated: () => hydration,
    isHydrated: () => isHydrated,
    async flush() {
      clearTimeout(timer);
      await write();
    },
  };
}
