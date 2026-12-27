import { Link, router } from '@inertiajs/react';
import { Download, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { FtcLiveExport } from '@/components/deliberation/ftc-live-export';
import { FilterSelect } from '@/components/filter-select';
import { EmptyState, Page, Stat } from '@/components/page';
import { awardStatusTone, ToneBadge } from '@/components/tone-badge';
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
import { exportOverview, index, overview } from '@/routes/deliberation';
import type { AwardSummary, NamedOption } from '@/types';
import { t, tChoice } from '@/lib/i18n';

export default function Overview({
    events,
    selection,
    awards,
}: {
    events: NamedOption[];
    selection: { event: number | null };
    awards: AwardSummary[];
}) {
    const select = useFilters(overview.url(), selection);

    return (
        <Page
            title={t('All awards')}
            actions={
                selection.event !== null &&
                awards.length > 0 && (
                    <>
                        <RefreshButton />
                        <Button variant="outline" asChild>
                            <a href={exportOverview.url(selection.event)}>
                                <Download />
                                {t('Export CSV')}
                            </a>
                        </Button>
                        <FtcLiveExport
                            eventId={selection.event}
                            awards={awards}
                        />
                    </>
                )
            }
        >
            <div className="max-w-md">
                <FilterSelect
                    label={t('Event')}
                    value={String(selection.event ?? '')}
                    options={events.map(({ id, name }) => ({
                        value: String(id),
                        label: name,
                    }))}
                    onChange={(event) => select({ event })}
                />
            </div>
            {awards.length === 0 ? (
                <EmptyState
                    title={
                        events.length === 0
                            ? t('You have no events to deliberate')
                            : selection.event === null
                              ? t('Choose an event')
                              : t('No awards in this event')
                    }
                >
                    {events.length === 0 &&
                        t(
                            'A super admin has to give you deliberation access to an event.',
                        )}
                    {selection.event !== null &&
                        t('Add awards from templates on the event page.')}
                </EmptyState>
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <Stat label={t('Awards')} value={awards.length} />
                        <Stat
                            label={t('With winners')}
                            value={
                                awards.filter(
                                    (award) => award.winners.length > 0,
                                ).length
                            }
                        />
                        <Stat
                            label={t('Locked')}
                            value={
                                awards.filter((award) => award.is_locked).length
                            }
                        />
                        <Stat
                            label={t('Finalized')}
                            value={
                                awards.filter((award) => award.is_finalized)
                                    .length
                            }
                        />
                    </div>
                    <AwardsTable event={selection.event} awards={awards} />
                </>
            )}
        </Page>
    );
}

function RefreshButton() {
    const [isRefreshing, setIsRefreshing] = useState(false);

    const refresh = () => {
        if (isRefreshing) {
            return;
        }

        router.reload({
            onStart: () => setIsRefreshing(true),
            onFinish: () => setIsRefreshing(false),
        });
    };

    return (
        <Button
            variant="outline"
            className="aria-disabled:opacity-50"
            aria-busy={isRefreshing}
            aria-disabled={isRefreshing}
            onClick={refresh}
        >
            <RefreshCw className={isRefreshing ? 'animate-spin' : undefined} />
            {t('Refresh')}
        </Button>
    );
}

function AwardsTable({
    event,
    awards,
}: {
    event: number | null;
    awards: AwardSummary[];
}) {
    return (
        <div className="overflow-hidden rounded-xl border">
            <Table stacked className="lg:max-xl:[&_:is(th,td)]:px-2">
                <TableHeader>
                    <TableRow>
                        <TableHead>{t('Award')}</TableHead>
                        <TableHead>{t('Status')}</TableHead>
                        <TableHead className="text-end">
                            {t('Judges')}
                        </TableHead>
                        <TableHead className="text-end">
                            {t('Completion')}
                        </TableHead>
                        <TableHead>{t('Top ranked')}</TableHead>
                        <TableHead>{t('Winners')}</TableHead>
                        <TableHead>
                            <span className="sr-only">{t('Actions')}</span>
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {awards.map((award) => (
                        <TableRow key={award.id}>
                            <TableCell className="xl:min-w-36">
                                <div
                                    className="font-medium wrap-anywhere"
                                    dir="auto"
                                >
                                    {t(award.name)}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {tChoice(
                                        ':count team scored|:count teams scored',
                                        award.scored_teams,
                                    )}
                                </div>
                            </TableCell>
                            <TableCell label={t('Status')}>
                                <ToneBadge tone={awardStatusTone[award.status]}>
                                    {t(award.status)}
                                </ToneBadge>
                            </TableCell>
                            <TableCell
                                label={t('Judges')}
                                className="text-end tabular-nums"
                            >
                                {award.is_chosen_from_other_awards
                                    ? '–'
                                    : award.stats.judges}
                            </TableCell>
                            <TableCell
                                label={t('Completion')}
                                className="text-end tabular-nums"
                            >
                                {award.stats.completion}%
                            </TableCell>
                            <TableCell
                                label={t('Top ranked')}
                                className="whitespace-nowrap tabular-nums"
                            >
                                <div className="max-lg:ms-auto max-lg:text-end">
                                    {award.weights_valid &&
                                        award.top_teams.length === 0 &&
                                        '–'}
                                    {!award.weights_valid && (
                                        <span className="text-destructive-foreground">
                                            {t('Weights are not 100%')}
                                        </span>
                                    )}
                                    {award.top_teams.map((team) => (
                                        <div key={team.team_id}>
                                            {team.rank}.{' '}
                                            <bdi>#{team.team_number}</bdi>{' '}
                                            {!award.is_chosen_from_other_awards && (
                                                <span className="ms-1 text-muted-foreground">
                                                    {team.weighted_score.toFixed(
                                                        4,
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </TableCell>
                            <TableCell label={t('Winners')}>
                                <div className="max-lg:ms-auto max-lg:text-end">
                                    {award.levels.map(({ level, label }) => {
                                        const winner = award.winners.find(
                                            (candidate) =>
                                                candidate.level === level,
                                        );

                                        return (
                                            <div key={level}>
                                                <span className="text-muted-foreground">
                                                    {label}:
                                                </span>{' '}
                                                {winner ? (
                                                    <>
                                                        <bdi>
                                                            #
                                                            {winner.team_number}
                                                        </bdi>{' '}
                                                        <bdi className="wrap-anywhere">
                                                            {winner.team_name}
                                                        </bdi>
                                                    </>
                                                ) : (
                                                    '–'
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </TableCell>
                            <TableCell className="text-end">
                                <Button variant="outline" size="sm" asChild>
                                    <Link
                                        href={index({
                                            query: { event, award: award.id },
                                        })}
                                        aria-label={`${t('Rankings')}: ${t(award.name)}`}
                                    >
                                        {t('Rankings')}
                                    </Link>
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

Overview.layout = {
    breadcrumbs: [{ title: t('All awards'), href: overview() }],
};
