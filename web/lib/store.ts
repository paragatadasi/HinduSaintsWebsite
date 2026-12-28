"use client";

import { useSyncExternalStore } from "react";

/** One value that parts of the page know together although they stand far apart, such as the header and the page below it. */
export function makeStore<Value>(first: Value) {
  let value = first;
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  return {
    get: () => value,
    set: (next: Value) => {
      value = next;
      for (const listener of listeners) listener();
    },
    /** The value as it is now. On the server, and until the page has woken up, the first one. */
    use: () => useSyncExternalStore(subscribe, () => value, () => first)
  };
}
