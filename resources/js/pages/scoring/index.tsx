import { usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FilterSelect } from '@/components/filter-select';
import { EmptyState, Page } from '@/components/page';
import { ScoreCard, ScoreTable } from '@/components/scoring/score-sheets';
import { RefusedSheets, SyncStatus } from '@/components/scoring/sync-status';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useIsMobile } from '@/hooks/use-mobile';
import { useScoreSheets } from '@/hooks/use-score-sheets';
import { useScoreSync } from '@/hooks/use-score-sync';
import { scoreStoreFor } from '@/lib/score-store';
import { index } from '@/routes/scoring';
import type { NamedOption, ScoringData } from '@/types';

export default function Scoring({ generated_at, events, scores }: ScoringData) {
    const { auth } = usePage().props;
    const store = scoreStoreFor(auth.user.id);
    const scoring = useScoreSheets(store, { generated_at, events, scores });
    const syncing = useScoreSync(
        store,
        auth.user.id,
        scoring.waitingCount,
        generated_at,
    );
    const isMobile = useIsMobile();
    const { event, award, team, mode, sheets, select } = scoring;
    const awards = event?.awards ?? [];
    const teams = event?.teams ?? [];
    const isByAward = mode === 'award';

    useEffect(() => {
        const warn = () =>
            toast.error(
                'This device cannot store scores. Stay online and keep this page open.',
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
            <Page title="Score teams">
                <SyncStatus
                    {...syncing}
                    waitingCount={scoring.waitingCount}
                    refusedCount={scoring.refused.length}
                />
                <RefusedSheets scoring={scoring} />
                <EmptyState title="Nothing to score right now">
                    Your events appear here when judging starts.
                </EmptyState>
            </Page>
        );
    }

    return (
        <Page
            title="Score teams"
            description="Save drafts as you go, then submit when a team is final."
            actions={
                sheets.length > 0 && (
                    <>
                        <Button
                            variant="outline"
                            disabled={
                                dirtySheets.length === 0 ||
                                !dirtySheets.every(scoring.isValid)
                            }
                            onClick={() => scoring.save(dirtySheets, false)}
                        >
                            Save all drafts ({dirtySheets.length})
                        </Button>
                        <ConfirmDialog
                            trigger={
                                <Button disabled={completeSheets.length === 0}>
                                    Submit all complete ({completeSheets.length}
                                    )
                                </Button>
                            }
                            title={`Submit ${completeSheets.length} complete score sheets?`}
                            description="Incomplete sheets are left as they are. You cannot change scores after you submit them."
                            confirmLabel="Submit all"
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
            <div className="grid items-end gap-4 md:grid-cols-3">
                <FilterSelect
                    label="Event"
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
                <ToggleGroup
                    type="single"
                    variant="outline"
                    className="w-fit"
                    aria-label="Score by"
                    value={mode}
                    onValueChange={(value) =>
                        (value === 'award' || value === 'team') &&
                        select({ mode: value })
                    }
                >
                    <ToggleGroupItem value="award">By award</ToggleGroupItem>
                    <ToggleGroupItem value="team">By team</ToggleGroupItem>
                </ToggleGroup>
                {isByAward ? (
                    <FilterSelect
                        label="Award"
                        value={String(award?.id ?? '')}
                        options={awards.map(toOption)}
                        onChange={(id) => select({ award: Number(id) })}
                    />
                ) : (
                    <FilterSelect
                        label="Team"
                        value={String(team?.id ?? '')}
                        options={teams.map((item) => ({
                            value: String(item.id),
                            label: `#${item.team_number} ${item.team_name}`,
                        }))}
                        onChange={(id) => select({ team: Number(id) })}
                    />
                )}
            </div>

            {sheets.length > 0 && (
                <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                        <span>
                            {submitted.length} of {sheets.length}{' '}
                            {isByAward ? 'teams' : 'awards'} submitted
                        </span>
                        <span className="text-muted-foreground">
                            {drafts.length} drafts,{' '}
                            {sheets.length - submitted.length - drafts.length}{' '}
                            pending
                        </span>
                    </div>
                    <progress
                        className="h-2 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
                        value={progress}
                        max={100}
                        aria-label="Submitted"
                    />
                </div>
            )}

            {sheets.length === 0 && (
                <EmptyState
                    title={
                        event !== null && awards.length === 0
                            ? 'No open awards'
                            : `Choose ${event === null ? 'an event' : isByAward ? 'an award' : 'a team'}`
                    }
                >
                    {event !== null &&
                        awards.length === 0 &&
                        'You are not assigned to an award in this event, or its awards are locked.'}
                </EmptyState>
            )}

            {sheets.length > 0 && isByAward && !isMobile ? (
                <ScoreTable sheets={sheets} scoring={scoring} />
            ) : (
                <div className="grid gap-4 xl:grid-cols-2">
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

function toOption({ id, name }: NamedOption) {
    return { value: String(id), label: name };
}

Scoring.layout = {
    breadcrumbs: [{ title: 'Score teams', href: index() }],
};
