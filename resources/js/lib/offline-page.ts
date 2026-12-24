import { index } from '@/routes/scoring';

const PAGES = 'ftc-pages';
const ASSETS = 'ftc-assets';

export function canWorkOffline(): boolean {
    return (
        import.meta.env.PROD &&
        'serviceWorker' in navigator &&
        'caches' in window
    );
}

function assetUrls(html: string): string[] {
    const page = new DOMParser().parseFromString(html, 'text/html');
    const linked = [
        ...page.querySelectorAll<HTMLElement>('link[href], script[src]'),
    ].map(
        (element) =>
            element.getAttribute('href') ?? element.getAttribute('src'),
    );
    const loaded = performance
        .getEntriesByType('resource')
        .map((entry) => entry.name);

    return [...linked, ...loaded]
        .filter((url) => url !== null)
        .map((url) => new URL(url, window.location.origin))
        .filter(
            (url) =>
                url.origin === window.location.origin &&
                url.pathname.startsWith('/build/'),
        )
        .map((url) => url.href);
}

export async function saveOfflinePage(): Promise<boolean> {
    if (!canWorkOffline()) {
        return false;
    }

    try {
        await navigator.serviceWorker.register('/sw.js');

        const response = await fetch(index.url(), {
            headers: { Accept: 'text/html' },
        });

        if (!response.ok || response.redirected) {
            return false;
        }

        const assets = await caches.open(ASSETS);
        const urls = new Set(assetUrls(await response.clone().text()));

        await Promise.all(
            [...urls].map(
                async (url) =>
                    (await assets.match(url)) !== undefined || assets.add(url),
            ),
        );

        const pages = await caches.open(PAGES);
        await pages.put(index.url(), response);

        return true;
    } catch {
        return false;
    }
}

export async function hasOfflinePage(): Promise<boolean> {
    return (
        canWorkOffline() &&
        (await caches.match(index.url(), { cacheName: PAGES })) !== undefined
    );
}

export async function forgetOfflinePage(): Promise<void> {
    if (canWorkOffline()) {
        await caches.delete(PAGES);
    }
}
