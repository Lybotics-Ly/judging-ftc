import { Link, router } from '@inertiajs/react';
import { Download, RefreshCw } from 'lucide-react';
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
            title="All awards"
            actions={
                selection.event !== null &&
                awards.length > 0 && (
                    <>
                        <Button
                            variant="outline"
                            onClick={() => router.reload()}
                        >
                            <RefreshCw />
                            Refresh
                        </Button>
                        <Button variant="outline" asChild>
                            <a href={exportOverview.url(selection.event)}>
                                <Download />
                                Export CSV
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
                    label="Event"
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
                        selection.event === null
                            ? 'Choose an event'
                            : 'No awards in this event'
                    }
                >
                    {selection.event !== null &&
                        'Add awards from templates on the event page.'}
                </EmptyState>
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <Stat label="Awards" value={awards.length} />
                        <Stat
                            label="With winners"
                            value={
                                awards.filter(
                                    (award) => award.winners.length > 0,
                                ).length
                            }
                        />
                        <Stat
                            label="Locked"
                            value={
                                awards.filter((award) => award.is_locked).length
                            }
                        />
                        <Stat
                            label="Finalized"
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

function AwardsTable({
    event,
    awards,
}: {
    event: number | null;
    awards: AwardSummary[];
}) {
    return (
        <div className="overflow-hidden rounded-xl border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Award</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Judges</TableHead>
                        <TableHead className="text-right">Completion</TableHead>
                        <TableHead>Top ranked</TableHead>
                        <TableHead>Winners</TableHead>
                        <TableHead />
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {awards.map((award) => (
                        <TableRow key={award.id}>
                            <TableCell>
                                <div className="font-medium" dir="auto">
                                    {award.name}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {award.scored_teams}{' '}
                                    {award.scored_teams === 1
                                        ? 'team'
                                        : 'teams'}{' '}
                                    scored
                                </div>
                            </TableCell>
                            <TableCell>
                                <ToneBadge tone={awardStatusTone[award.status]}>
                                    {award.status}
                                </ToneBadge>
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                                {award.stats.judges}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                                {award.stats.completion}%
                            </TableCell>
                            <TableCell className="whitespace-nowrap tabular-nums">
                                {!award.weights_valid && (
                                    <span className="text-destructive">
                                        Weights are not 100%
                                    </span>
                                )}
                                {award.top_teams.map((team) => (
                                    <div key={team.team_id}>
                                        {team.rank}. #{team.team_number}{' '}
                                        <span className="text-muted-foreground">
                                            {team.weighted_score.toFixed(4)}
                                        </span>
                                    </div>
                                ))}
                            </TableCell>
                            <TableCell>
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
                                                    #{winner.team_number}{' '}
                                                    <bdi>
                                                        {winner.team_name}
                                                    </bdi>
                                                </>
                                            ) : (
                                                '–'
                                            )}
                                        </div>
                                    );
                                })}
                            </TableCell>
                            <TableCell className="text-right">
                                <Button variant="outline" size="sm" asChild>
                                    <Link
                                        href={index({
                                            query: { event, award: award.id },
                                        })}
                                    >
                                        Rankings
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
    breadcrumbs: [{ title: 'All awards', href: overview() }],
};
