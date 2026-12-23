const PAGES = 'ftc-pages';
const ASSETS = 'ftc-assets';
const SCORING_PAGE = '/scoring';
const SLOW_NETWORK = 8000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) =>
    event.waitUntil(self.clients.claim()),
);

async function openPage(request) {
    const pages = await caches.open(PAGES);
    const saved = await pages.match(SCORING_PAGE);

    if (!saved) {
        return fetch(request);
    }

    const network = fetch(request);
    const slow = new Promise((resolve) =>
        setTimeout(resolve, SLOW_NETWORK, saved),
    );
    const isScoringPage = new URL(request.url).pathname === SCORING_PAGE;

    return (isScoringPage ? Promise.race([network, slow]) : network).catch(
        () => saved,
    );
}

async function openAsset(request) {
    const assets = await caches.open(ASSETS);
    const saved = await assets.match(request, { ignoreVary: true });

    if (saved) {
        return saved;
    }

    const response = await fetch(request);

    if (response.ok) {
        await assets.put(request, response.clone());
    }

    return response;
}

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    if (request.method !== 'GET' || url.origin !== self.location.origin) {
        return;
    }

    if (request.mode === 'navigate') {
        event.respondWith(openPage(request));
    } else if (url.pathname.startsWith('/build/')) {
        event.respondWith(openAsset(request));
    }
});
