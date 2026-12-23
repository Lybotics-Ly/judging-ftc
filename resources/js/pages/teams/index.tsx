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
            title="Teams"
            actions={
                <Button asChild>
                    <Link href={create()}>New team</Link>
                </Button>
            }
        >
            <div className="flex flex-wrap gap-4">
                <SearchBox
                    value={filters.search}
                    placeholder="Search by number, name, school or city"
                    onSearch={(search) => apply({ search })}
                />
                <div className="w-56">
                    <FilterSelect
                        label="Event"
                        value={String(filters.event ?? 'all')}
                        options={[
                            { value: 'all', label: 'All events' },
                            ...events.map(({ id, name }) => ({
                                value: String(id),
                                label: name,
                            })),
                        ]}
                        onChange={(event) => apply({ event })}
                    />
                </div>
                <div className="w-40">
                    <FilterSelect
                        label="Experience"
                        value={filters.experience ?? 'all'}
                        options={[
                            { value: 'all', label: 'All teams' },
                            { value: 'rookie', label: 'Rookie' },
                            { value: 'veteran', label: 'Veteran' },
                        ]}
                        onChange={(experience) => apply({ experience })}
                    />
                </div>
            </div>
            {teams.total === 0 ? (
                <EmptyState title="No teams found" />
            ) : (
                <div className="overflow-hidden rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <SortableHead
                                    column="team_number"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    Number
                                </SortableHead>
                                <SortableHead
                                    column="team_name"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    Team
                                </SortableHead>
                                <SortableHead
                                    column="city"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    Location
                                </SortableHead>
                                <TableHead>Events</TableHead>
                                <TableHead />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {teams.data.map((team) => (
                                <TableRow key={team.id}>
                                    <TableCell className="font-medium tabular-nums">
                                        {team.team_number}
                                    </TableCell>
                                    <TableCell>
                                        <bdi className="font-medium">
                                            {team.team_name}
                                        </bdi>
                                        {team.is_rookie && (
                                            <ToneBadge
                                                tone="info"
                                                className="ml-2"
                                            >
                                                Rookie
                                            </ToneBadge>
                                        )}
                                        <div
                                            className="text-muted-foreground"
                                            dir="auto"
                                        >
                                            {team.school_organization}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <bdi>{team.location}</bdi>
                                    </TableCell>
                                    <TableCell className="space-x-1">
                                        {team.events.map((event) => (
                                            <ToneBadge key={event.id}>
                                                {event.name}
                                            </ToneBadge>
                                        ))}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <Link href={edit(team.id)}>
                                                Edit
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
    breadcrumbs: [{ title: 'Teams', href: index() }],
};
