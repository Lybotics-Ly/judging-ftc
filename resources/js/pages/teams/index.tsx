import { Link } from '@inertiajs/react';
import { FilterSelect } from '@/components/filter-select';
import { PaginationLinks, SearchBox, SortableHead } from '@/components/listing';
import { EmptyState, Page } from '@/components/page';
import { ToneBadge } from '@/components/tone-badge';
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
import { create, edit, index } from '@/routes/teams';
import type { NamedOption, Paginated, Sorting } from '@/types';
import { t } from '@/lib/i18n';

type TeamRow = {
    id: number;
    team_number: number;
    team_name: string;
    school_organization: string | null;
    is_rookie: boolean;
    location: string;
    events: NamedOption[];
};

export default function Teams({
    teams,
    filters,
    events,
}: {
    teams: Paginated<TeamRow>;
    filters: Sorting & {
        search: string;
        event: number | null;
        experience: string | null;
    };
    events: NamedOption[];
}) {
    const apply = useFilters(index.url(), filters);

    return (
        <Page
            title={t('Teams')}
            actions={
                <Button asChild>
                    <Link href={create()}>{t('New team')}</Link>
                </Button>
            }
        >
            <div className="flex flex-wrap gap-4">
                <SearchBox
                    value={filters.search}
                    placeholder={t('Search by number, name, school or city')}
                    onSearch={(search) => apply({ search })}
                />
                <div className="flex w-full gap-4 lg:w-auto">
                    <div className="min-w-0 flex-1 lg:w-56 lg:flex-none">
                        <FilterSelect
                            label={t('Event')}
                            value={String(filters.event ?? 'all')}
                            options={[
                                { value: 'all', label: t('All events') },
                                ...events.map(({ id, name }) => ({
                                    value: String(id),
                                    label: name,
                                })),
                            ]}
                            onChange={(event) => apply({ event })}
                        />
                    </div>
                    <div className="min-w-0 flex-1 lg:w-40 lg:flex-none">
                        <FilterSelect
                            label={t('Experience')}
                            value={filters.experience ?? 'all'}
                            options={[
                                { value: 'all', label: t('All teams') },
                                { value: 'rookie', label: t('Rookie') },
                                { value: 'veteran', label: t('Veteran') },
                            ]}
                            onChange={(experience) => apply({ experience })}
                        />
                    </div>
                </div>
            </div>
            {teams.total === 0 ? (
                <EmptyState title={t('No teams found')} />
            ) : (
                <div className="overflow-hidden rounded-xl border">
                    <Table stacked>
                        <TableHeader>
                            <TableRow>
                                <SortableHead
                                    column="team_number"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    {t('Number')}
                                </SortableHead>
                                <SortableHead
                                    column="team_name"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    {t('Team')}
                                </SortableHead>
                                <SortableHead
                                    column="city"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    {t('Location')}
                                </SortableHead>
                                <TableHead>{t('Events')}</TableHead>
                                <TableHead>
                                    <span className="sr-only">
                                        {t('Actions')}
                                    </span>
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {teams.data.map((team) => (
                                <TableRow key={team.id}>
                                    <TableCell className="font-medium tabular-nums">
                                        {team.team_number}
                                    </TableCell>
                                    <TableCell className="wrap-anywhere lg:min-w-48">
                                        <div className="flex flex-wrap items-center gap-x-2">
                                            <div className="min-w-0 font-medium">
                                                <bdi>{team.team_name}</bdi>
                                            </div>
                                            {team.is_rookie && (
                                                <ToneBadge tone="info">
                                                    {t('Rookie')}
                                                </ToneBadge>
                                            )}
                                        </div>
                                        {team.school_organization && (
                                            <div
                                                className="text-muted-foreground"
                                                dir="auto"
                                            >
                                                {team.school_organization}
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell label={t('Location')}>
                                        <div className="min-w-0 wrap-break-word max-lg:text-end">
                                            <bdi>{team.location}</bdi>
                                        </div>
                                    </TableCell>
                                    <TableCell label={t('Events')}>
                                        {team.events.length > 0 && (
                                            <div className="flex min-w-0 flex-1 flex-wrap gap-1 max-lg:justify-end">
                                                {team.events.map((event) => (
                                                    <ToneBadge
                                                        key={event.id}
                                                        className="max-w-full shrink whitespace-normal"
                                                    >
                                                        <bdi className="min-w-0 wrap-break-word">
                                                            {event.name}
                                                        </bdi>
                                                    </ToneBadge>
                                                ))}
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-end">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <Link
                                                href={edit(team.id)}
                                                aria-label={t(
                                                    'Edit team :number',
                                                    {
                                                        number: team.team_number,
                                                    },
                                                )}
                                            >
                                                {t('Edit')}
                                            </Link>
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
            <PaginationLinks page={teams} />
        </Page>
    );
}

Teams.layout = {
    breadcrumbs: [{ title: t('Teams'), href: index() }],
};
