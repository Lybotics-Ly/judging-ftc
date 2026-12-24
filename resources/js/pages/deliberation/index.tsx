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
import { formatList, t, tChoice } from '@/lib/i18n';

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
            title={t('Rankings')}
            description={t(
                "Suggested order from the judges' weighted scores. The final decision is yours.",
            )}
            actions={award && <AwardActions award={award} />}
        >
            <div className="grid gap-4 md:grid-cols-2">
                <FilterSelect
                    label={t('Event')}
                    value={String(selection.event ?? '')}
                    options={events.map(toOption)}
                    onChange={(event) => select({ event, award: null })}
                />
                <FilterSelect
                    label={t('Award')}
                    value={String(selection.award ?? '')}
                    options={awards.map(toOption)}
                    onChange={(value) => select({ award: value })}
                />
            </div>
            {award === null ? (
                <EmptyState
                    title={
                        events.length === 0
                            ? t('You have no events to deliberate')
                            : t('Choose an event and an award')
                    }
                >
                    {events.length === 0 &&
                        t(
                            'A super admin has to give you deliberation access to an event.',
                        )}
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
                        {t('Export CSV')}
                    </a>
                </Button>
            )}
            {!award.is_locked && !award.is_finalized && (
                <ConfirmDialog
                    trigger={<Button>{t('Lock award')}</Button>}
                    title={t('Lock :name?', { name: t(award.name) })}
                    description={t(
                        'Judges can no longer score it, and its winners cannot change until you unlock it.',
                    )}
                    confirmLabel={t('Lock award')}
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
                        {t('Unlock award')}
                    </Button>
                    <ConfirmDialog
                        trigger={<Button>{t('Finalize award')}</Button>}
                        title={t('Finalize :name?', { name: t(award.name) })}
                        description={
                            award.winners.length === 0
                                ? t(
                                      'No winner is assigned yet. Finalizing makes this result official.',
                                  )
                                : t(
                                      'This makes the winners official. You cannot unlock the award from this page afterwards.',
                                  )
                        }
                        confirmLabel={t('Finalize award')}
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
                <Stat label={t('Teams')} value={award.stats.teams} />
                <Stat label={t('Judges')} value={award.stats.judges} />
                <Stat
                    label={t('Scores submitted')}
                    value={`${award.stats.submitted} / ${award.stats.possible}`}
                />
                <Stat
                    label={t('Completion')}
                    value={`${award.stats.completion}%`}
                />
            </div>
            <AwardNotice award={award} />
            {award.weights_valid && award.rankings.length === 0 && (
                <EmptyState title={t('No scores yet')}>
                    {t('Teams appear here after judges submit scores.')}
                </EmptyState>
            )}
            {award.rankings.length > 0 && (
                <div className="overflow-hidden rounded-xl border">
                    <Table stacked>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('Rank')}</TableHead>
                                <TableHead>{t('Team')}</TableHead>
                                <TableHead className="text-end">
                                    {t('Score')}
                                </TableHead>
                                <TableHead>{t('Judge variance')}</TableHead>
                                <TableHead className="text-end">
                                    {t('Criteria scored')}
                                </TableHead>
                                <TableHead className="text-end">
                                    {t('Winner')}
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
                <AlertTitle>{t('Rankings are not available')}</AlertTitle>
                <AlertDescription>
                    {t(
                        'The criteria weights add up to :total% instead of 100%. Fix them in the award template.',
                        { total: award.weights_total },
                    )}
                </AlertDescription>
            </Alert>
        );
    }

    const available = award.levels.filter((level) => level.is_available);
    const extra = award.levels.filter((level) => !level.is_available);
    const notices = [
        award.is_finalized &&
            t('This award is finalized. The result is official.'),
        award.is_locked &&
            !award.is_finalized &&
            t(
                'This award is locked. Judges cannot score it. Unlock it to change winners.',
            ),
        award.is_ranked &&
            available.length < 3 &&
            tChoice(
                'With :count team, only these places can be awarded: :places.|With :count teams, only these places can be awarded: :places.',
                award.team_count,
                { places: formatList(available.map((level) => level.label)) },
            ),
        !award.is_finalized &&
            extra.length > 0 &&
            t(
                'This event is too small for these places: :places. Remove their winners before you finalize the award.',
                { places: formatList(extra.map((level) => level.label)) },
            ),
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
            <TableCell label={t('Rank')} className="tabular-nums">
                {ranking.rank}
                {ranking.is_tied && (
                    <span className="ms-2 text-xs text-muted-foreground">
                        {t('tied')}
                    </span>
                )}
            </TableCell>
            <TableCell>
                <div className="font-medium tabular-nums">
                    #{ranking.team_number}
                    {ranking.is_rookie && (
                        <ToneBadge tone="info" className="ms-2">
                            {t('Rookie')}
                        </ToneBadge>
                    )}
                </div>
                <div className="text-muted-foreground" dir="auto">
                    {ranking.team_name}
                </div>
            </TableCell>
            <TableCell
                label={t('Score')}
                className="text-end whitespace-nowrap tabular-nums"
            >
                {ranking.weighted_score.toFixed(4)}
                <ScoreBreakdown ranking={ranking} />
            </TableCell>
            <TableCell label={t('Judge variance')}>
                <ToneBadge
                    tone={varianceTone[ranking.variance]}
                    className="capitalize"
                >
                    {t(ranking.variance)}
                </ToneBadge>
            </TableCell>
            <TableCell
                label={t('Criteria scored')}
                className="text-end tabular-nums"
            >
                {ranking.completion}%
            </TableCell>
            <TableCell label={t('Winner')}>
                {award.is_locked || award.is_finalized ? (
                    <div className="text-end font-medium">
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
            aria-label={t(':place, team :number', {
                place: label,
                number: ranking.team_number,
            })}
            onClick={current?.comment ? undefined : change}
        >
            {label}
        </Button>
    );

    return current?.comment ? (
        <ConfirmDialog
            trigger={button}
            title={t('Remove team :number as :place?', {
                number: current.team_number,
                place: label,
            })}
            description={t("Its Judges' Comment will be deleted.")}
            confirmLabel={t('Remove team')}
            destructive
            onConfirm={change}
        />
    ) : (
        button
    );
}

function toOption({ id, name }: NamedOption) {
    return { value: String(id), label: t(name) };
}

Deliberation.layout = {
    breadcrumbs: [{ title: t('Rankings'), href: index() }],
};
