import { router } from '@inertiajs/react';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { InspireContenders } from '@/components/deliberation/inspire-contenders';
import { ReturnedSheets } from '@/components/deliberation/returned-sheets';
import { RankValue } from '@/components/deliberation/rank-value';
import { ScoreBreakdown } from '@/components/deliberation/score-breakdown';
import { WinnerButtons } from '@/components/deliberation/winner-buttons';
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
    exportRankings,
    finalize,
    index,
    lock,
    unlock,
} from '@/routes/deliberation';
import type { DeliberationAward, NamedOption, Ranking } from '@/types';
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
            description={
                award?.is_chosen_from_other_awards
                    ? t(
                          'Suggested order from the results of the other awards. The final decision is yours.',
                      )
                    : t(
                          "Suggested order from the judges' weighted scores. The final decision is yours.",
                      )
            }
            actions={award && <AwardActions award={award} />}
        >
            <div className="grid gap-4 md:grid-cols-2">
                <FilterSelect
                    label={t('Event')}
                    placeholder={t('Choose an event')}
                    value={String(selection.event ?? '')}
                    options={events.map(toOption)}
                    onChange={(event) => select({ event, award: null })}
                />
                <FilterSelect
                    label={t('Award')}
                    placeholder={t('Choose an award')}
                    value={String(selection.award ?? '')}
                    options={awards.map(toOption)}
                    onChange={(value) => select({ award: value })}
                />
            </div>
            {award === null ? (
                <EmptyState title={emptyTitle({ events, awards, selection })}>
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
    const [isPending, setIsPending] = useState(false);
    const send = (action: { url: string; method: 'post' }) =>
        router.post(
            action,
            {},
            {
                ...visitOptions,
                onStart: () => setIsPending(true),
                onFinish: () => setIsPending(false),
            },
        );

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
                    trigger={
                        <Button disabled={isPending}>{t('Lock award')}</Button>
                    }
                    title={t('Lock :name?', { name: t(award.name) })}
                    description={
                        award.is_chosen_from_other_awards
                            ? t(
                                  'Its winners cannot change until you unlock it.',
                              )
                            : t(
                                  'Judges can no longer score it, and its winners cannot change until you unlock it.',
                              )
                    }
                    confirmLabel={t('Lock award')}
                    onConfirm={() => send(lock(award.id))}
                />
            )}
            {award.is_locked && !award.is_finalized && (
                <>
                    <Button
                        variant="outline"
                        disabled={isPending}
                        onClick={() => send(unlock(award.id))}
                    >
                        {t('Unlock award')}
                    </Button>
                    <ConfirmDialog
                        trigger={
                            <Button disabled={isPending}>
                                {t('Finalize award')}
                            </Button>
                        }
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
                        onConfirm={() => send(finalize(award.id))}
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
            <ReturnedSheets sheets={award.returned_sheets} />
            {award.weights_valid && award.rankings.length === 0 && (
                <EmptyState title={t('No scores yet')}>
                    {t('Teams appear here after judges submit scores.')}
                </EmptyState>
            )}
            {award.is_chosen_from_other_awards && (
                <InspireContenders award={award} />
            )}
            {!award.is_chosen_from_other_awards &&
                award.rankings.length > 0 && (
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
        <Alert role="status">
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
    return (
        <TableRow>
            <TableCell label={t('Rank')}>
                <RankValue ranking={ranking} />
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
                <div className="inline-flex items-center gap-1">
                    {ranking.weighted_score.toFixed(4)}
                    <ScoreBreakdown award={award} ranking={ranking} />
                </div>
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
                <WinnerButtons award={award} ranking={ranking} />
            </TableCell>
        </TableRow>
    );
}

function emptyTitle({
    events,
    awards,
    selection,
}: {
    events: NamedOption[];
    awards: NamedOption[];
    selection: { event: number | null };
}): string {
    if (events.length === 0) {
        return t('You have no events to deliberate');
    }

    if (selection.event === null) {
        return t('Choose an event and an award');
    }

    return awards.length === 0
        ? t('This event has no awards')
        : t('Choose an award');
}

function toOption({ id, name }: NamedOption) {
    return { value: String(id), label: t(name) };
}

Deliberation.layout = {
    breadcrumbs: [{ title: t('Rankings'), href: index() }],
};
