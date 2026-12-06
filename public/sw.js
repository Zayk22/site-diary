/* Site Diary service worker. Plain JavaScript. No imports, no build step.
   It keeps the app's own files so the app opens with no signal.
   It never touches other sites, non-GET requests, or anything the app sends out.
   Requests for blob: and data: addresses never reach a service worker, so file
   downloads (backup) and in-page data are not affected. */

const CACHE_PREFIX = 'site-diary-';
// Bump CACHE_VERSION when un-hashed assets such as the icon change, or when this
// worker's saving rules change. The activate step deletes every older site-diary-* cache.
const CACHE_VERSION = 'v2';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

// A page that gets no answer from the network in this time is served from the saved copy.
const NAVIGATION_TIMEOUT_MS = 3000;

const MAX_URLS = 300;
const ASSET_DESTINATIONS = ['script', 'style', 'image', 'font', 'manifest'];
const ICON_PATH = /^\/(icon|favicon|apple-icon|apple-touch-icon)[^/]*\.(svg|png|ico|jpg)$/;
const OFFLINE_TEXT =
  'You are offline and this page has not been saved yet. Open the app once while you have a signal.';

// No precache list: there is no build-time file list. The page sends what it loaded.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

function isAssetRequest(request, url) {
  if (url.pathname.startsWith('/_next/static/')) return true;
  if (ASSET_DESTINATIONS.includes(request.destination)) return true;
  return ICON_PATH.test(url.pathname);
}

function isPageAddress(url) {
  return url.pathname === '/' || url.pathname.endsWith('/index.html');
}

function offlineResponse() {
  return new Response(OFFLINE_TEXT, {
    status: 503,
    headers: { 'content-type': 'text/plain' },
  });
}

/** The saved page for this request, or the saved '/' page, or undefined. */
async function findSavedPage(request) {
  const cache = await caches.open(CACHE_NAME);
  return (await cache.match(request, { ignoreSearch: true })) || (await cache.match('/'));
}

/** Saves a copy of a good page. Takes its own clone. Never throws. */
async function savePage(request, copy) {
  try {
    const cache = await caches.open(CACHE_NAME);
    const url = new URL(request.url);
    const forHome = isPageAddress(url) ? copy.clone() : null;
    await cache.put(request, copy);
    if (forHome) await cache.put('/', forHome);
  } catch {
    // A failed save must never break the page or the background refresh.
  }
}

/*
  Pages race the network against a timer (NAVIGATION_TIMEOUT_MS):
  1. The network answers first: use it and save a copy.
  2. The network fails first: use the saved page, or the plain offline text.
  3. The timer ends first and a saved page exists: use the saved page now.
     The network request keeps running and saves its answer when it finishes.
  4. The timer ends first and nothing is saved: keep waiting for the network.
  Only one answer is ever returned, because the code below returns once.
*/
async function handleNavigation(event) {
  const request = event.request;

  // Start the network request first. It settles into { ok, response } and never rejects.
  const network = fetch(request).then(
    (response) => {
      let saving = Promise.resolve();
      if (response.ok && !response.redirected) {
        // Clone before the response is used, so the body is never read twice.
        saving = savePage(request, response.clone());
      }
      return { ok: true, response, saving };
    },
    () => ({ ok: false, response: null, saving: Promise.resolve() }),
  );
  // Keep the worker alive until the save is done, even after a timeout answer.
  event.waitUntil(network.then((result) => result.saving));

  let timer = 0;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve('timeout'), NAVIGATION_TIMEOUT_MS);
  });

  const first = await Promise.race([network, timeout]);

  if (first !== 'timeout') {
    clearTimeout(timer);
    if (first.ok) return first.response;
    return (await findSavedPage(request)) || offlineResponse();
  }

  // The timer ended first.
  const saved = await findSavedPage(request);
  if (saved) return saved;
  const late = await network;
  return late.ok ? late.response : offlineResponse();
}

async function handleAsset(request) {
  const cache = await caches.open(CACHE_NAME);
  const saved = await cache.match(request);
  if (saved) return saved;
  try {
    const response = await fetch(request);
    if (response.status === 200 && response.type === 'basic') {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  // Leave non-GET and cross-origin requests (wa.me, share, anything else) to the browser.
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(event));
    return;
  }

  // Framework data requests are not app files. The browser handles them.
  if (url.searchParams.has('_rsc') || request.headers.has('RSC')) return;

  if (isAssetRequest(request, url)) {
    event.respondWith(handleAsset(request));
  }
});

/* Page to worker: { type: 'CACHE_URLS', urls: string[] } with a MessageChannel port.
   Worker to page: { type: 'CACHE_READY', ok: boolean, cached: number, failed: number }. */

function cleanUrls(value) {
  if (!Array.isArray(value)) return null;
  const seen = new Set();
  const list = [];
  for (const item of value.slice(0, MAX_URLS)) {
    if (typeof item !== 'string') continue;
    let parsed;
    try {
      parsed = new URL(item, self.location.origin);
    } catch {
      continue;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
    if (parsed.origin !== self.location.origin) continue;
    parsed.hash = '';
    const href = parsed.href;
    if (seen.has(href)) continue;
    seen.add(href);
    list.push(href);
  }
  return list;
}

async function cacheUrls(urls) {
  const cache = await caches.open(CACHE_NAME);
  let cached = 0;
  let failed = 0;
  for (const href of urls) {
    try {
      if (await cache.match(href)) {
        cached += 1;
        continue;
      }
      // cache: 'reload' skips the browser's own HTTP cache, so no stale file is saved.
      const response = await fetch(href, { cache: 'reload' });
      if (response.ok && !response.redirected) {
        await cache.put(href, response);
        cached += 1;
      } else {
        failed += 1;
      }
    } catch {
      failed += 1;
    }
  }
  const pageSaved = urls.length > 0 ? Boolean(await cache.match(urls[0])) : false;
  return { type: 'CACHE_READY', ok: pageSaved, cached, failed };
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object' || data.type !== 'CACHE_URLS') return;
  const port = event.ports && event.ports[0];
  if (!port) return;

  const failure = { type: 'CACHE_READY', ok: false, cached: 0, failed: 0 };
  const urls = cleanUrls(data.urls);
  if (!urls || urls.length === 0) {
    port.postMessage(failure);
    return;
  }
  event.waitUntil(
    cacheUrls(urls).then(
      (reply) => port.postMessage(reply),
      () => port.postMessage(failure),
    ),
  );
});
