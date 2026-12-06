'use client';

import { useEffect } from 'react';
import { setOfflineStatus } from '@/components/offlineStatus';

const REPLY_TIMEOUT_MS = 20000;

interface CacheReady {
  type: 'CACHE_READY';
  ok: boolean;
}

function isCacheReady(value: unknown): value is CacheReady {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    value.type === 'CACHE_READY' &&
    'ok' in value &&
    typeof value.ok === 'boolean'
  );
}

/** The address as text if it is a same-origin http(s) address, without the hash. */
function sameOriginAddress(raw: string): string | null {
  try {
    const url = new URL(raw, window.location.href);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (url.origin !== window.location.origin) return null;
    url.hash = '';
    return url.href;
  } catch {
    return null;
  }
}

/** Same-origin addresses this page has already loaded, the page itself first. */
function loadedAddresses(): string[] {
  const raw: string[] = [window.location.href, `${window.location.origin}/`];
  document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]').forEach((link) => {
    raw.push(link.href);
  });
  performance.getEntriesByType('resource').forEach((entry) => {
    raw.push(entry.name);
  });
  const seen = new Set<string>();
  const list: string[] = [];
  for (const item of raw) {
    const address = sameOriginAddress(item);
    if (address === null || seen.has(address)) continue;
    seen.add(address);
    list.push(address);
  }
  return list;
}

/**
 * Registers the offline worker (production only) and asks it to keep the files this
 * page has loaded. Shows nothing. The result goes to the shared offline status.
 */
export function OfflineSupport() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      setOfflineStatus('not-ready');
      return;
    }
    if (!('serviceWorker' in navigator)) {
      setOfflineStatus('unsupported');
      return;
    }

    let cancelled = false;
    const cleanups: Array<() => void> = [];

    /** The active worker. If it is not active yet, waits for it once. */
    function activeWorker(registration: ServiceWorkerRegistration): Promise<ServiceWorker | null> {
      if (registration.active) return Promise.resolve(registration.active);
      const pending = registration.installing ?? registration.waiting;
      if (!pending) return Promise.resolve(null);
      return new Promise((resolve) => {
        const onChange = () => {
          if (pending.state === 'activated') {
            pending.removeEventListener('statechange', onChange);
            resolve(registration.active);
          } else if (pending.state === 'redundant') {
            pending.removeEventListener('statechange', onChange);
            resolve(null);
          }
        };
        pending.addEventListener('statechange', onChange);
        cleanups.push(() => pending.removeEventListener('statechange', onChange));
      });
    }

    /** Sends the address list and waits for the answer. True only when the worker says ok. */
    function askWorkerToSave(worker: ServiceWorker): Promise<boolean> {
      return new Promise((resolve) => {
        const channel = new MessageChannel();
        const timer = window.setTimeout(() => finish(false), REPLY_TIMEOUT_MS);
        function finish(ok: boolean) {
          window.clearTimeout(timer);
          channel.port1.onmessage = null;
          channel.port1.close();
          resolve(ok);
        }
        channel.port1.onmessage = (event: MessageEvent<unknown>) => {
          if (isCacheReady(event.data)) finish(event.data.ok);
        };
        cleanups.push(() => {
          window.clearTimeout(timer);
          channel.port1.onmessage = null;
          channel.port1.close();
        });
        worker.postMessage({ type: 'CACHE_URLS', urls: loadedAddresses() }, [channel.port2]);
      });
    }

    async function run() {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        await navigator.serviceWorker.ready;
        if (cancelled) return;
        const worker = await activeWorker(registration);
        if (cancelled) return;
        if (!worker) {
          setOfflineStatus('not-ready');
          return;
        }
        const ok = await askWorkerToSave(worker);
        if (!cancelled) setOfflineStatus(ok ? 'ready' : 'not-ready');
      } catch {
        if (!cancelled) setOfflineStatus('not-ready');
      }
    }

    const start = () => {
      void run();
    };
    if (document.readyState === 'complete') {
      start();
    } else {
      window.addEventListener('load', start, { once: true });
      cleanups.push(() => window.removeEventListener('load', start));
    }

    return () => {
      cancelled = true;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  return null;
}
