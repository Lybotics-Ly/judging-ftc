import { router } from '@inertiajs/react';
import { Download } from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ScoreBreakdown } from '@/components/deliberation/score-breakdown';
import { WinnerComments } from '@/components/deliberation/winner-comments';
import { FilterSelect } from '@/components/filter-select';
import { EmptyState, Page, Stat } from '@/components/page';
import { ToneBadge, varianceTone } from '@/components/tone-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useFilters } from '@/hooks/use-filters';
import { toastErrors } from '@/lib/feedback';
import {
    assign,
    exportRankings,
    finalize,
    index,
    lock,
    unassign,
    unlock,
} from '@/routes/deliberation';
import type { DeliberationAward, Level, NamedOption, Ranking } from '@/types';

const visitOptions = { preserveScroll: true, onError: toastErrors };

export default function Deliberation({
    events,
    awards,
    selection,
    award,
}: {
    events: NamedOption[];
    awards: NamedOption[];
    selection: { event: number | null; award: number | null };
    award: DeliberationAward | null;
}) {
    const select = useFilters(index.url(), selection);

    return (
        <Page
            title="Rankings"
            description="Suggested order from the judges' weighted scores. The final decision is yours."
            actions={award && <AwardActions award={award} />}
        >
            <div className="grid gap-4 md:grid-cols-2">
                <FilterSelect
                    label="Event"
                    value={String(selection.event ?? '')}
                    options={events.map(toOption)}
                    onChange={(event) => select({ event, award: null })}
                />
                <FilterSelect
                    label="Award"
                    value={String(selection.award ?? '')}
                    options={awards.map(toOption)}
                    onChange={(value) => select({ award: value })}
                />
            </div>
            {award === null ? (
                <EmptyState
                    title={
                        events.length === 0
                            ? 'You have no events to deliberate'
                            : 'Choose an event and an award'
                    }
                >
                    {events.length === 0 &&
                        'A super admin has to give you deliberation access to an event.'}
                </EmptyState>
            ) : (
                <AwardRankings award={award} />
            )}
        </Page>
    );
}

function AwardActions({ award }: { award: DeliberationAward }) {
    return (
        <>
            {award.rankings.length > 0 && (
                <Button variant="outline" asChild>
                    <a href={exportRankings.url(award.id)}>
                        <Download />
                        Export CSV
                    </a>
                </Button>
            )}
            {!award.is_locked && !award.is_finalized && (
                <ConfirmDialog
                    trigger={<Button>Lock award</Button>}
                    title={`Lock ${award.name}?`}
                    description="Judges can no longer score it, and its winners cannot change until you unlock it."
                    confirmLabel="Lock award"
                    onConfirm={() =>
                        router.post(lock(award.id), {}, visitOptions)
                    }
                />
            )}
            {award.is_locked && !award.is_finalized && (
                <>
                    <Button
                        variant="outline"
                        onClick={() =>
                            router.post(unlock(award.id), {}, visitOptions)
                        }
                    >
                        Unlock award
                    </Button>
                    <ConfirmDialog
                        trigger={<Button>Finalize award</Button>}
                        title={`Finalize ${award.name}?`}
                        description={
                            award.winners.length === 0
                                ? 'No winner is assigned yet. Finalizing makes this result official.'
                                : 'This makes the winners official. You cannot unlock the award from this page afterwards.'
                        }
                        confirmLabel="Finalize award"
                        onConfirm={() =>
                            router.post(finalize(award.id), {}, visitOptions)
                        }
                    />
                </>
            )}
        </>
    );
}

function AwardRankings({ award }: { award: DeliberationAward }) {
    return (
        <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Stat label="Teams" value={award.stats.teams} />
                <Stat label="Judges" value={award.stats.judges} />
                <Stat
                    label="Scores submitted"
                    value={`${award.stats.submitted} / ${award.stats.possible}`}
                />
                <Stat label="Completion" value={`${award.stats.completion}%`} />
            </div>
            <AwardNotice award={award} />
            {award.weights_valid && award.rankings.length === 0 && (
                <EmptyState title="No scores yet">
                    Teams appear here after judges submit scores.
                </EmptyState>
            )}
            {award.rankings.length > 0 && (
                <div className="overflow-hidden rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Rank</TableHead>
                                <TableHead>Team</TableHead>
                                <TableHead className="text-right">
                                    Score
                                </TableHead>
                                <TableHead>Judge variance</TableHead>
                                <TableHead className="text-right">
                                    Criteria scored
                                </TableHead>
                                <TableHead className="text-right">
                                    Winner
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {award.rankings.map((ranking) => (
                                <RankingRow
                                    key={ranking.team_id}
                                    {...{ award, ranking }}
                                />
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
            {award.winners.length > 0 && (
                <WinnerComments key={award.id} award={award} />
            )}
        </>
    );
}

function AwardNotice({ award }: { award: DeliberationAward }) {
    if (!award.weights_valid) {
        return (
            <Alert variant="destructive">
                <AlertTitle>Rankings are not available</AlertTitle>
                <AlertDescription>
                    The criteria weights add up to {award.weights_total}%
                    instead of 100%. Fix them in the award template.
                </AlertDescription>
            </Alert>
        );
    }

    const available = award.levels.filter((level) => level.is_available);
    const extra = award.levels.filter((level) => !level.is_available);
    const notices = [
        award.is_finalized &&
            'This award is finalized. The result is official.',
        award.is_locked &&
            !award.is_finalized &&
            'This award is locked. Judges cannot score it. Unlock it to change winners.',
        award.is_ranked &&
            available.length < 3 &&
            `With ${award.team_count} teams, only ${available.map((level) => level.label).join(' and ')} place can be awarded.`,
        !award.is_finalized &&
            extra.length > 0 &&
            `This event is too small for the winner in ${extra.map((level) => level.label).join(' and ')} place. Remove it before you finalize the award.`,
    ].filter((notice) => notice !== false);

    return notices.length === 0 ? null : (
        <Alert>
            <AlertDescription>
                {notices.map((notice) => (
                    <p key={notice}>{notice}</p>
                ))}
            </AlertDescription>
        </Alert>
    );
}

function RankingRow({
    award,
    ranking,
}: {
    award: DeliberationAward;
    ranking: Ranking;
}) {
    const winner = award.winners.find(
        (candidate) => candidate.team_id === ranking.team_id,
    );
    const winnerLabel = award.levels.find(
        (level) => level.level === winner?.level,
    )?.label;

    return (
        <TableRow>
            <TableCell className="tabular-nums">
                {ranking.rank}
                {ranking.is_tied && (
                    <span className="ml-2 text-xs text-muted-foreground">
                        tied
                    </span>
                )}
            </TableCell>
            <TableCell>
                <div className="font-medium tabular-nums">
                    #{ranking.team_number}
                    {ranking.is_rookie && (
                        <ToneBadge tone="info" className="ml-2">
                            Rookie
                        </ToneBadge>
                    )}
                </div>
                <div className="text-muted-foreground" dir="auto">
                    {ranking.team_name}
                </div>
            </TableCell>
            <TableCell className="text-right whitespace-nowrap tabular-nums">
                {ranking.weighted_score.toFixed(4)}
                <ScoreBreakdown ranking={ranking} />
            </TableCell>
            <TableCell>
                <ToneBadge
                    tone={varianceTone[ranking.variance]}
                    className="capitalize"
                >
                    {ranking.variance}
                </ToneBadge>
            </TableCell>
            <TableCell className="text-right tabular-nums">
                {ranking.completion}%
            </TableCell>
            <TableCell>
                {award.is_locked || award.is_finalized ? (
                    <div className="text-right font-medium">
                        {winnerLabel ?? '–'}
                    </div>
                ) : (
                    <div className="flex justify-end gap-1">
                        {award.levels
                            .filter(
                                ({ level, is_available }) =>
                                    is_available || level === winner?.level,
                            )
                            .map((level) => (
                                <PlaceButton
                                    key={level.level}
                                    {...{ award, ranking, level }}
                                />
                            ))}
                    </div>
                )}
            </TableCell>
        </TableRow>
    );
}

function PlaceButton({
    award,
    ranking,
    level: { level, label },
}: {
    award: DeliberationAward;
    ranking: Ranking;
    level: Level;
}) {
    const current = award.winners.find((winner) => winner.level === level);
    const isAssigned = current?.team_id === ranking.team_id;

    function change() {
        if (isAssigned) {
            router.delete(unassign({ award: award.id, level }), visitOptions);
        } else {
            router.post(
                assign(award.id),
                { team_id: ranking.team_id, level },
                visitOptions,
            );
        }
    }

    const button = (
        <Button
            size="sm"
            variant={isAssigned ? 'default' : 'outline'}
            aria-pressed={isAssigned}
            aria-label={`${label}, team ${ranking.team_number}`}
            onClick={current?.comment ? undefined : change}
        >
            {label}
        </Button>
    );

    return current?.comment ? (
        <ConfirmDialog
            trigger={button}
            title={`Remove team ${current.team_number} as ${label}?`}
            description="Its Judges' Comment will be deleted."
            confirmLabel="Remove team"
            destructive
            onConfirm={change}
        />
    ) : (
        button
    );
}

function toOption({ id, name }: NamedOption) {
    return { value: String(id), label: name };
}

Deliberation.layout = {
    breadcrumbs: [{ title: 'Rankings', href: index() }],
};
