import { useSyncExternalStore } from 'react';

/** Can the app open with no signal? Shared by OfflineSupport (sets it) and the Data screen (shows it). */
export type OfflineStatus = 'unsupported' | 'checking' | 'ready' | 'not-ready';

let status: OfflineStatus = 'checking';
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): OfflineStatus {
  return status;
}

// The server and the first client render both show 'checking', so hydration matches.
function getServerSnapshot(): OfflineStatus {
  return 'checking';
}

export function setOfflineStatus(next: OfflineStatus): void {
  if (next === status) return;
  status = next;
  listeners.forEach((listener) => listener());
}

export function useOfflineStatus(): OfflineStatus {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
