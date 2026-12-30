import { isDemoSnapshot, type DemoSnapshot } from "../server/snapshot";

export const DEMO_STORAGE_KEY = "clearloop-demo-v1";

export type StringStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

const memory: { current: DemoSnapshot | null } = { current: null };

export function memoryStore(): StringStore {
  const data = new Map<string, string>();
  return {
    getItem(key) {
      return data.has(key) ? (data.get(key) as string) : null;
    },
    setItem(key, value) {
      data.set(key, value);
    },
    removeItem(key) {
      data.delete(key);
    },
  };
}

export function browserSessionStore(): StringStore | null {
  try {
    const store = globalThis.sessionStorage;
    if (!store) return null;
    const probe = `${DEMO_STORAGE_KEY}-probe`;
    store.setItem(probe, "1");
    store.removeItem(probe);
    return store;
  } catch {
    return null;
  }
}

function parseSnapshot(raw: string | null): DemoSnapshot | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isDemoSnapshot(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function readFromStore(store: StringStore | null): DemoSnapshot | null {
  if (!store) return null;
  try {
    return parseSnapshot(store.getItem(DEMO_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeToStore(store: StringStore | null, snapshot: DemoSnapshot): void {
  if (!store) return;
  try {
    store.setItem(DEMO_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Storage can be blocked. Callers keep an in-memory copy.
  }
}

export function clearStore(store: StringStore | null): void {
  if (!store) return;
  try {
    store.removeItem(DEMO_STORAGE_KEY);
  } catch {
    // Storage can be blocked.
  }
}

export function readStoredSnapshot(): DemoSnapshot | null {
  if (memory.current) return memory.current;
  const snapshot = readFromStore(browserSessionStore());
  memory.current = snapshot;
  return snapshot;
}

export function writeStoredSnapshot(snapshot: DemoSnapshot): void {
  memory.current = snapshot;
  writeToStore(browserSessionStore(), snapshot);
}

export function clearStoredSnapshot(): void {
  memory.current = null;
  clearStore(browserSessionStore());
}

export function resetMemorySnapshot(): void {
  memory.current = null;
}
