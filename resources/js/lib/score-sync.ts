import type { ScoreStore } from '@/lib/score-store';
import { index, store as storeScores } from '@/routes/scoring';

export type SyncOutcome =
    | 'idle'
    | 'synced'
    | 'offline'
    | 'signed-out'
    | 'failed';

type SyncResponse = {
    synced_at: number;
    results: {
        award_id: number;
        team_id: number;
        status: 'saved' | 'rejected' | 'conflict';
        message: string | null;
    }[];
};

const BATCH_SIZE = 50;
const TIMEOUT = 20_000;

function csrfToken(): string {
    const cookie = document.cookie
        .split('; ')
        .find((entry) => entry.startsWith('XSRF-TOKEN='));

    return decodeURIComponent(cookie?.split('=')[1] ?? '');
}

function send(body: string): Promise<Response> {
    return fetch(storeScores.url(), {
        method: 'POST',
        body,
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': csrfToken(),
        },
        signal: AbortSignal.timeout(TIMEOUT),
    });
}

async function sendWithFreshToken(body: string): Promise<Response> {
    const response = await send(body);

    if (response.status !== 419) {
        return response;
    }

    await fetch(index.url(), {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT),
    });

    return send(body);
}

async function pushBatch(
    store: ScoreStore,
    judgeId: number,
): Promise<SyncOutcome> {
    const batch = Object.entries(store.get().queue)
        .filter(([, sheet]) => sheet.state === 'waiting')
        .slice(0, BATCH_SIZE);

    if (batch.length === 0) {
        return 'idle';
    }

    let response: Response;

    try {
        response = await sendWithFreshToken(
            JSON.stringify({
                judge_id: judgeId,
                sheets: batch.map(([, sheet]) => ({
                    award_id: sheet.award_id,
                    team_id: sheet.team_id,
                    submit: sheet.submit,
                    scores: sheet.scores,
                    known: sheet.known,
                })),
            }),
        );
    } catch {
        return 'offline';
    }

    if ([401, 403, 409, 419].includes(response.status)) {
        return 'signed-out';
    }

    if (!response.ok) {
        return 'failed';
    }

    let answer: SyncResponse;

    try {
        answer = (await response.json()) as SyncResponse;
    } catch {
        return 'offline';
    }

    const { results, synced_at } = answer;

    store.update((state) => {
        const queue = { ...state.queue };

        batch.forEach(([key, sent], position) => {
            const current = queue[key];
            const result = results[position];

            if (current?.revision !== sent.revision) {
                return;
            }

            queue[key] = {
                ...current,
                state: result.status === 'saved' ? 'synced' : result.status,
                message: result.message,
                synced_at,
            };
        });

        return { ...state, queue };
    });

    return 'synced';
}

async function pushAll(
    store: ScoreStore,
    judgeId: number,
): Promise<SyncOutcome> {
    let outcome: SyncOutcome = 'idle';

    for (;;) {
        const result = await pushBatch(store, judgeId);

        if (result === 'idle') {
            return outcome;
        }

        if (result !== 'synced') {
            return result;
        }

        outcome = result;
    }
}

export async function syncScores(
    store: ScoreStore,
    judgeId: number,
): Promise<SyncOutcome> {
    if (!('locks' in navigator)) {
        return pushAll(store, judgeId);
    }

    return await navigator.locks.request(
        'score-sync',
        async () => await pushAll(store, judgeId),
    );
}
