import { usePage } from '@inertiajs/react';
import { useEffect, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FilterSelect } from '@/components/filter-select';
import { EmptyState, Page } from '@/components/page';
import { ScoreCard, ScoreTable } from '@/components/scoring/score-sheets';
import { RefusedSheets, SyncStatus } from '@/components/scoring/sync-status';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useScoreSheets } from '@/hooks/use-score-sheets';
import { useScoreSync } from '@/hooks/use-score-sync';
import { scoreStoreFor } from '@/lib/score-store';
import { index } from '@/routes/scoring';
import type { NamedOption, ScoringData } from '@/types';
import { t, tChoice } from '@/lib/i18n';

const selectedMode =
    'data-[state=on]:bg-primary data-[state=on]:text-primary-foreground';
const tableQuery = '(min-width: 80rem)';

export default function Scoring({
    generated_at,
    events,
    scores,
    notices,
}: ScoringData) {
    const { auth } = usePage().props;
    const store = scoreStoreFor(auth.user.id);
    const scoring = useScoreSheets(store, {
        generated_at,
        events,
        scores,
        notices,
    });
    const syncing = useScoreSync(
        store,
        auth.user.id,
        scoring.waitingCount,
        generated_at,
    );
    const hasRoomForTable = useHasRoomForTable();
    const { event, award, team, mode, sheets, select } = scoring;
    const awards = event?.awards ?? [];
    const teams = event?.teams ?? [];
    const isByAward = mode === 'award';

    useEffect(() => {
        const warn = () =>
            toast.error(
                t(
                    'This device cannot store scores. Stay online and keep this page open.',
                ),
                { id: 'score-storage' },
            );
        window.addEventListener('score-storage-failed', warn);

        return () => window.removeEventListener('score-storage-failed', warn);
    }, []);

    const dirtySheets = sheets.filter(scoring.isDirty);
    const completeSheets = sheets.filter(scoring.isComplete);
    const submitted = sheets.filter((sheet) => sheet.status === 'submitted');
    const drafts = sheets.filter((sheet) => sheet.status === 'draft');
    const progress =
        sheets.length === 0
            ? 0
            : Math.round((submitted.length / sheets.length) * 100);

    if (events.length === 0) {
        return (
            <Page title={t('Score teams')}>
                <SyncStatus
                    {...syncing}
                    waitingCount={scoring.waitingCount}
                    refusedCount={scoring.refused.length}
                />
                <RefusedSheets scoring={scoring} />
                <EmptyState title={t('Nothing to score right now')}>
                    {t('Your events appear here when judging starts.')}
                </EmptyState>
            </Page>
        );
    }

    return (
        <Page
            title={t('Score teams')}
            description={t(
                'Save drafts as you go, then submit. You can edit submitted scores until the award is locked.',
            )}
            actions={
                sheets.length > 0 && (
                    <>
                        <Button
                            variant="outline"
                            className="grow sm:grow-0"
                            disabled={
                                dirtySheets.length === 0 ||
                                !dirtySheets.every(scoring.isValid)
                            }
                            onClick={() => scoring.save(dirtySheets, false)}
                        >
                            {t('Save all drafts (:count)', {
                                count: dirtySheets.length,
                            })}
                        </Button>
                        <ConfirmDialog
                            trigger={
                                <Button
                                    className="grow sm:grow-0"
                                    disabled={completeSheets.length === 0}
                                >
                                    {t('Submit all complete (:count)', {
                                        count: completeSheets.length,
                                    })}
                                </Button>
                            }
                            title={tChoice(
                                'Submit :count complete score sheet?|Submit :count complete score sheets?',
                                completeSheets.length,
                            )}
                            description={t(
                                'Incomplete sheets are left as they are. You can still edit submitted scores until the award is locked.',
                            )}
                            confirmLabel={t('Submit all')}
                            onConfirm={() => scoring.save(completeSheets, true)}
                        />
                    </>
                )
            }
        >
            <SyncStatus
                {...syncing}
                waitingCount={scoring.waitingCount}
                refusedCount={scoring.refused.length}
            />
            <RefusedSheets scoring={scoring} />
            <div className="flex flex-wrap items-end gap-4">
                <div className="w-full min-w-0 lg:w-auto lg:flex-1">
                    <FilterSelect
                        label={t('Event')}
                        placeholder={t('Choose an event')}
                        value={String(event?.id ?? '')}
                        options={events.map(toOption)}
                        onChange={(id) =>
                            select({
                                event: Number(id),
                                award: null,
                                team: null,
                            })
                        }
                    />
                </div>
                <ToggleGroup
                    type="single"
                    variant="outline"
                    className="w-fit"
                    aria-label={t('Score by')}
                    value={mode}
                    onValueChange={(value) =>
                        (value === 'award' || value === 'team') &&
                        select({ mode: value })
                    }
                >
                    <ToggleGroupItem value="award" className={selectedMode}>
                        {t('By award')}
                    </ToggleGroupItem>
                    <ToggleGroupItem value="team" className={selectedMode}>
                        {t('By team')}
                    </ToggleGroupItem>
                </ToggleGroup>
                <div className="min-w-0 flex-1 basis-56 lg:basis-0">
                    {isByAward ? (
                        <FilterSelect
                            label={t('Award')}
                            placeholder={t('Choose an award')}
                            value={String(award?.id ?? '')}
                            options={awards.map(toOption)}
                            onChange={(id) => select({ award: Number(id) })}
                        />
                    ) : (
                        <FilterSelect
                            label={t('Team')}
                            placeholder={t('Choose a team')}
                            value={String(team?.id ?? '')}
                            options={teams.map((item) => ({
                                value: String(item.id),
                                label: `#${item.team_number} ${item.team_name}`,
                            }))}
                            onChange={(id) => select({ team: Number(id) })}
                        />
                    )}
                </div>
            </div>

            {sheets.length > 0 && (
                <div className="space-y-2">
                    <div className="flex flex-wrap justify-between gap-x-4 text-sm">
                        <span>
                            {t(
                                isByAward
                                    ? 'Teams submitted: :done of :total'
                                    : 'Awards submitted: :done of :total',
                                {
                                    done: submitted.length,
                                    total: sheets.length,
                                },
                            )}
                        </span>
                        <span className="text-muted-foreground">
                            {t('Drafts: :drafts, pending: :pending', {
                                drafts: drafts.length,
                                pending:
                                    sheets.length -
                                    submitted.length -
                                    drafts.length,
                            })}
                        </span>
                    </div>
                    <progress
                        className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
                        value={progress}
                        max={100}
                        aria-label={t('Submitted')}
                    />
                </div>
            )}

            {sheets.length === 0 && (
                <EmptyState
                    title={
                        event !== null && awards.length === 0
                            ? t('No open awards')
                            : t(
                                  event === null
                                      ? 'Choose an event'
                                      : isByAward
                                        ? 'Choose an award'
                                        : 'Choose a team',
                              )
                    }
                >
                    {event !== null &&
                        awards.length === 0 &&
                        t(
                            'You are not assigned to an award in this event, or its awards are locked.',
                        )}
                </EmptyState>
            )}

            {sheets.length > 0 && isByAward && hasRoomForTable ? (
                <ScoreTable sheets={sheets} scoring={scoring} />
            ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {sheets.map((sheet) => (
                        <ScoreCard
                            key={sheet.key}
                            sheet={sheet}
                            scoring={scoring}
                            title={isByAward ? 'team' : 'award'}
                        />
                    ))}
                </div>
            )}
        </Page>
    );
}

function subscribeToTableQuery(listener: () => void) {
    const query = window.matchMedia(tableQuery);
    query.addEventListener('change', listener);

    return () => query.removeEventListener('change', listener);
}

function useHasRoomForTable(): boolean {
    return useSyncExternalStore(
        subscribeToTableQuery,
        () => window.matchMedia(tableQuery).matches,
        () => true,
    );
}

function toOption({ id, name }: NamedOption) {
    return { value: String(id), label: t(name) };
}

Scoring.layout = {
    breadcrumbs: [{ title: t('Score teams'), href: index() }],
};
