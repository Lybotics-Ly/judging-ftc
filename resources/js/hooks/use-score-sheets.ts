import { t } from '@/lib/i18n';
import { useSyncExternalStore } from 'react';
import type {
    QueuedSheet,
    ScoreState,
    ScoreStore,
    ScoringSelection,
} from '@/lib/score-store';
import type {
    ScoreSheet,
    ScoringAward,
    ScoringData,
    ScoringTeam,
    SheetCriterion,
    SheetStatus,
} from '@/types';

export function isValidScore(value: string, maximum: number): boolean {
    return value === '' || (/^\d+$/.test(value) && Number(value) <= maximum);
}

function pendingSheet(
    state: ScoreState,
    key: string,
    generatedAt: number,
): QueuedSheet | null {
    const queued = state.queue[key];

    if (queued?.state === 'waiting') {
        return queued;
    }

    return queued?.state === 'synced' && (queued.synced_at ?? 0) > generatedAt
        ? queued
        : null;
}

function sheetStatus(criteria: SheetCriterion[]): SheetStatus {
    if (criteria.every((criterion) => criterion.score === null)) {
        return 'pending';
    }

    return criteria.every((criterion) => criterion.is_submitted)
        ? 'submitted'
        : 'draft';
}

function withKnown(
    sheet: ScoreSheet,
    previous: QueuedSheet | undefined,
): QueuedSheet['known'] {
    return Object.fromEntries(
        sheet.criteria.map(({ id, score }) => [
            id,
            [
                ...new Set([
                    score,
                    ...(previous?.known[id] ?? []),
                    ...(previous ? [previous.scores[id] ?? null] : []),
                ]),
            ],
        ]),
    );
}

export function useScoreSheets(store: ScoreStore, data: ScoringData) {
    const state = useSyncExternalStore(store.subscribe, store.get);
    const stored = new Map(
        data.scores.map((score) => [
            `${score.team_id}-${score.criterion_id}`,
            score,
        ]),
    );

    const event =
        data.events.find(({ id }) => id === state.selection.event) ??
        (data.events.length === 1 ? data.events[0] : null);
    const { mode } = state.selection;
    const award =
        event?.awards.find(({ id }) => id === state.selection.award) ?? null;
    const team =
        event?.teams.find(({ id }) => id === state.selection.team) ?? null;

    const buildSheet = (
        sheetAward: ScoringAward,
        sheetTeam: ScoringTeam,
    ): ScoreSheet => {
        const key = `${sheetAward.id}-${sheetTeam.id}`;
        const pending = pendingSheet(state, key, data.generated_at);
        const criteria = sheetAward.criteria.map((criterion) => {
            const saved = stored.get(`${sheetTeam.id}-${criterion.id}`);
            const isStoredFinal = saved?.is_submitted ?? false;
            const isPending =
                pending?.scores[criterion.id] !== undefined &&
                (pending.submit || !isStoredFinal);

            return {
                ...criterion,
                score: isPending
                    ? pending.scores[criterion.id]
                    : (saved?.score ?? null),
                is_submitted: isPending ? pending.submit : isStoredFinal,
            };
        });

        return {
            key,
            award: sheetAward,
            team: sheetTeam,
            criteria,
            status: sheetStatus(criteria),
            is_waiting: pending?.state === 'waiting',
            notice: pending
                ? null
                : ((data.notices ?? []).find(
                      ({ award_id, team_id }) =>
                          award_id === sheetAward.id &&
                          team_id === sheetTeam.id,
                  ) ?? null),
        };
    };

    const sheets: ScoreSheet[] = !event
        ? []
        : mode === 'award'
          ? award
              ? event.teams.map((item) => buildSheet(award, item))
              : []
          : team
            ? event.awards.map((item) => buildSheet(item, team))
            : [];

    const valueOf = (sheet: ScoreSheet, criterion: SheetCriterion): string =>
        state.edits[sheet.key]?.[criterion.id] ?? String(criterion.score ?? '');

    const isValid = (sheet: ScoreSheet): boolean =>
        sheet.criteria.every((criterion) =>
            isValidScore(valueOf(sheet, criterion), criterion.max_score),
        );

    const isFilled = (sheet: ScoreSheet): boolean =>
        sheet.criteria.length > 0 &&
        isValid(sheet) &&
        sheet.criteria.every((criterion) => valueOf(sheet, criterion) !== '');

    const queueSheet = (
        sheet: ScoreSheet,
        submit: boolean,
        previous: QueuedSheet | undefined,
    ): QueuedSheet => {
        const values = sheet.criteria.map((criterion) => ({
            criterion,
            value: valueOf(sheet, criterion),
        }));

        return {
            award_id: sheet.award.id,
            team_id: sheet.team.id,
            title: t(':award, team #:number', {
                award: t(sheet.award.name),
                number: sheet.team.team_number,
            }),
            summary: values
                .map(
                    ({ criterion, value }) =>
                        `${t(criterion.name)}: ${value || '–'}`,
                )
                .join(', '),
            submit,
            scores: Object.fromEntries(
                values.map(({ criterion, value }) => [
                    criterion.id,
                    value === '' ? null : Number(value),
                ]),
            ),
            known: withKnown(sheet, previous),
            revision: `${Date.now()}-${Math.random()}`,
            state: 'waiting',
            synced_at: null,
            message: null,
        };
    };

    return {
        event,
        award,
        team,
        mode,
        sheets,
        waitingCount: Object.values(state.queue).filter(
            (sheet) => sheet.state === 'waiting',
        ).length,
        refused: Object.entries(state.queue).filter(
            ([, sheet]) =>
                sheet.state === 'rejected' || sheet.state === 'conflict',
        ),
        valueOf,
        isValid,
        isDirty: (sheet: ScoreSheet): boolean =>
            state.edits[sheet.key] !== undefined &&
            sheet.status !== 'submitted',
        isComplete: (sheet: ScoreSheet): boolean =>
            sheet.status !== 'submitted' && isFilled(sheet),
        isEditing: (sheet: ScoreSheet): boolean =>
            state.edits[sheet.key] !== undefined &&
            sheet.status === 'submitted',
        canSaveEdit: (sheet: ScoreSheet): boolean =>
            isFilled(sheet) &&
            sheet.criteria.some(
                (criterion) =>
                    valueOf(sheet, criterion) !== String(criterion.score ?? ''),
            ),
        startEdit: (sheet: ScoreSheet) =>
            store.update((current) => ({
                ...current,
                edits: { ...current.edits, [sheet.key]: {} },
            })),
        cancelEdit: (sheet: ScoreSheet) =>
            store.update((current) => ({
                ...current,
                edits: Object.fromEntries(
                    Object.entries(current.edits).filter(
                        ([key]) => key !== sheet.key,
                    ),
                ),
            })),
        select: (selection: Partial<ScoringSelection>) =>
            store.update((current) => ({
                ...current,
                selection: { ...current.selection, ...selection },
            })),
        change: (sheet: ScoreSheet, criterion: SheetCriterion, value: string) =>
            store.update((current) => ({
                ...current,
                edits: {
                    ...current.edits,
                    [sheet.key]: {
                        ...current.edits[sheet.key],
                        [criterion.id]: value,
                    },
                },
            })),
        save: (saved: ScoreSheet[], submit: boolean) =>
            store.update((current) => {
                const queue = { ...current.queue };
                const edits = { ...current.edits };

                for (const sheet of saved) {
                    queue[sheet.key] = queueSheet(
                        sheet,
                        submit,
                        queue[sheet.key],
                    );
                    delete edits[sheet.key];
                }

                return { ...current, queue, edits };
            }),
        retry: (key: string) =>
            store.update((current) => ({
                ...current,
                queue: {
                    ...current.queue,
                    [key]: {
                        ...current.queue[key],
                        state: 'waiting',
                        message: null,
                        known: {},
                    },
                },
            })),
        discard: (key: string) =>
            store.update((current) => ({
                ...current,
                queue: Object.fromEntries(
                    Object.entries(current.queue).filter(
                        ([candidate]) => candidate !== key,
                    ),
                ),
            })),
    };
}

export type ScoreSheets = ReturnType<typeof useScoreSheets>;
