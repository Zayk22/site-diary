// In-memory stand-in for localStorage, for the node test environment.

export interface MemoryLocalStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  /** When true, setItem throws (quota full or storage disabled). */
  failWrites: boolean;
}

export function createMemoryLocalStorage(
  initial: Record<string, string> = {},
): MemoryLocalStorage {
  const items = new Map<string, string>(Object.entries(initial));

  return {
    failWrites: false,
    getItem(key) {
      return items.has(key) ? (items.get(key) as string) : null;
    },
    setItem(key, value) {
      if (this.failWrites) {
        throw new Error("QuotaExceededError: storage is full or disabled");
      }
      items.set(key, String(value));
    },
    removeItem(key) {
      items.delete(key);
    },
  };
}
