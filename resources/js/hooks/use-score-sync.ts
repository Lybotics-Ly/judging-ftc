import { router } from '@inertiajs/react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { saveOfflinePage } from '@/lib/offline-page';
import type { ScoreStore } from '@/lib/score-store';
import { syncScores } from '@/lib/score-sync';
import type { SyncOutcome } from '@/lib/score-sync';

const RETRY_INTERVAL = 15_000;
const REFRESH_INTERVAL = 60_000;

export function useScoreSync(
    store: ScoreStore,
    judgeId: number,
    waitingCount: number,
    generatedAt: number,
) {
    const [outcome, setOutcome] = useState<SyncOutcome>(
        navigator.onLine ? 'idle' : 'offline',
    );
    const [isSyncing, setIsSyncing] = useState(false);
    const [isOfflineReady, setIsOfflineReady] = useState(false);
    const isRunning = useRef(false);

    const refresh = () => {
        router.reload({ onNetworkError: () => false });
        void saveOfflinePage().then(
            (isSaved) => isSaved && setIsOfflineReady(true),
        );
    };

    const sync = useEffectEvent(async () => {
        if (isRunning.current) {
            return;
        }

        if (!navigator.onLine) {
            setOutcome('offline');

            return;
        }

        isRunning.current = true;
        setIsSyncing(true);
        const result = await syncScores(store, judgeId).catch(
            (): SyncOutcome => 'failed',
        );
        setOutcome(result);
        setIsSyncing(false);
        isRunning.current = false;

        if (result === 'synced') {
            refresh();
        }
    });

    const reconnect = useEffectEvent(() => {
        if (waitingCount > 0) {
            void sync();
        } else {
            setOutcome('idle');
            refresh();
        }
    });

    useEffect(() => {
        void saveOfflinePage().then(setIsOfflineReady);

        const goOffline = () => setOutcome('offline');
        const onVisible = () =>
            document.visibilityState === 'visible' &&
            navigator.onLine &&
            reconnect();
        const goOnline = () => reconnect();

        window.addEventListener('online', goOnline);
        window.addEventListener('offline', goOffline);
        document.addEventListener('visibilitychange', onVisible);
        const refreshTimer = setInterval(onVisible, REFRESH_INTERVAL);

        return () => {
            clearInterval(refreshTimer);
            window.removeEventListener('online', goOnline);
            window.removeEventListener('offline', goOffline);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, []);

    useEffect(() => {
        if (waitingCount === 0) {
            return;
        }

        void sync();
        const timer = setInterval(() => void sync(), RETRY_INTERVAL);

        return () => clearInterval(timer);
    }, [waitingCount]);

    useEffect(() => {
        const isConfirmed = ([, sheet]: [
            string,
            { state: string; synced_at: number | null },
        ]) => sheet.state === 'synced' && (sheet.synced_at ?? 0) <= generatedAt;

        if (Object.entries(store.get().queue).some(isConfirmed)) {
            store.update((state) => ({
                ...state,
                queue: Object.fromEntries(
                    Object.entries(state.queue).filter(
                        (entry) => !isConfirmed(entry),
                    ),
                ),
            }));
        }
    }, [store, generatedAt]);

    return { outcome, isSyncing, isOfflineReady };
}
