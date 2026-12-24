export type ScoreValues = Record<number, number | null>;

export type QueuedSheet = {
    award_id: number;
    team_id: number;
    title: string;
    summary: string;
    submit: boolean;
    scores: ScoreValues;
    known: Record<number, (number | null)[]>;
    revision: string;
    state: 'waiting' | 'synced' | 'rejected' | 'conflict';
    synced_at: number | null;
    message: string | null;
};

export type ScoringSelection = {
    event: number | null;
    mode: 'award' | 'team';
    award: number | null;
    team: number | null;
};

export type ScoreState = {
    selection: ScoringSelection;
    edits: Record<string, Record<number, string>>;
    queue: Record<string, QueuedSheet>;
};

export type ScoreStore = {
    get: () => ScoreState;
    subscribe: (listener: () => void) => () => void;
    update: (change: (state: ScoreState) => ScoreState) => void;
};

const emptyState: ScoreState = {
    selection: { event: null, mode: 'award', award: null, team: null },
    edits: {},
    queue: {},
};

function storageKey(judgeId: number): string {
    return `ftc-scores:${judgeId}`;
}

function read(judgeId: number): ScoreState | null {
    try {
        const saved = localStorage.getItem(storageKey(judgeId));

        return saved === null
            ? null
            : { ...emptyState, ...(JSON.parse(saved) as Partial<ScoreState>) };
    } catch {
        return null;
    }
}

function createStore(judgeId: number): ScoreStore {
    let state = read(judgeId) ?? emptyState;
    const listeners = new Set<() => void>();
    const notify = () => listeners.forEach((listener) => listener());

    window.addEventListener('storage', (event) => {
        if (event.key === storageKey(judgeId)) {
            state = read(judgeId) ?? emptyState;
            notify();
        }
    });

    return {
        get: () => state,
        subscribe: (listener) => {
            listeners.add(listener);

            return () => listeners.delete(listener);
        },
        update: (change) => {
            state = change(state);

            try {
                localStorage.setItem(
                    storageKey(judgeId),
                    JSON.stringify(state),
                );
            } catch {
                window.dispatchEvent(new Event('score-storage-failed'));
            }

            notify();
        },
    };
}

const stores = new Map<number, ScoreStore>();

export function scoreStoreFor(judgeId: number): ScoreStore {
    const store = stores.get(judgeId) ?? createStore(judgeId);
    stores.set(judgeId, store);

    return store;
}

export function countUnsynced(judgeId: number): number {
    return Object.values(read(judgeId)?.queue ?? {}).filter(
        (sheet) => sheet.state !== 'synced',
    ).length;
}
