import { Link } from '@inertiajs/react';
import { FilterSelect } from '@/components/filter-select';
import { PaginationLinks, SearchBox, SortableHead } from '@/components/listing';
import { EmptyState, Page } from '@/components/page';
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
import { create, edit, index } from '@/routes/awards';
import type { AwardStatus, NamedOption, Paginated, Sorting } from '@/types';

type AwardRow = {
    id: number;
    name: string;
    code: string;
    event: NamedOption & { code: string };
    criteria_count: number;
    judges_count: number;
    is_ranked: boolean;
    is_hierarchical: boolean;
    status: AwardStatus;
};

export default function Awards({
    awards,
    filters,
    events,
    templates,
}: {
    awards: Paginated<AwardRow>;
    filters: Sorting & {
        search: string;
        event: number | null;
        template: number | null;
        status: string | null;
    };
    events: NamedOption[];
    templates: NamedOption[];
}) {
    const apply = useFilters(index.url(), filters);

    return (
        <Page
            title="Awards"
            actions={
                <Button asChild>
                    <Link href={create()}>New award</Link>
                </Button>
            }
        >
            <div className="flex flex-wrap gap-4">
                <SearchBox
                    value={filters.search}
                    placeholder="Search by name or code"
                    onSearch={(search) => apply({ search })}
                />
                <div className="w-52">
                    <FilterSelect
                        label="Event"
                        value={String(filters.event ?? 'all')}
                        options={[
                            { value: 'all', label: 'All events' },
                            ...events.map(toOption),
                        ]}
                        onChange={(event) => apply({ event })}
                    />
                </div>
                <div className="w-48">
                    <FilterSelect
                        label="Template"
                        value={String(filters.template ?? 'all')}
                        options={[
                            { value: 'all', label: 'All templates' },
                            ...templates.map(toOption),
                        ]}
                        onChange={(template) => apply({ template })}
                    />
                </div>
                <div className="w-36">
                    <FilterSelect
                        label="Status"
                        value={filters.status ?? 'all'}
                        options={[
                            { value: 'all', label: 'All' },
                            { value: 'open', label: 'Open' },
                            { value: 'locked', label: 'Locked' },
                            { value: 'finalized', label: 'Finalized' },
                        ]}
                        onChange={(status) => apply({ status })}
                    />
                </div>
            </div>
            {awards.total === 0 ? (
                <EmptyState title="No awards found" />
            ) : (
                <div className="overflow-hidden rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <SortableHead
                                    column="name"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    Award
                                </SortableHead>
                                <TableHead>Event</TableHead>
                                <SortableHead
                                    column="criteria_count"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    Criteria
                                </SortableHead>
                                <SortableHead
                                    column="judges_count"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    Judges
                                </SortableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {awards.data.map((award) => (
                                <TableRow key={award.id}>
                                    <TableCell
                                        className="font-medium"
                                        dir="auto"
                                    >
                                        {award.name}
                                    </TableCell>
                                    <TableCell>
                                        <bdi>{award.event.name}</bdi>
                                        <div className="text-muted-foreground">
                                            {award.event.code}
                                        </div>
                                    </TableCell>
                                    <TableCell className="tabular-nums">
                                        {award.criteria_count}
                                    </TableCell>
                                    <TableCell className="tabular-nums">
                                        {award.judges_count}
                                    </TableCell>
                                    <TableCell>
                                        {award.is_ranked
                                            ? 'Ranked'
                                            : 'Single winner'}
                                        {award.is_hierarchical &&
                                            ', hierarchical'}
                                    </TableCell>
                                    <TableCell>
                                        <ToneBadge
                                            tone={awardStatusTone[award.status]}
                                        >
                                            {award.status}
                                        </ToneBadge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <Link href={edit(award.id)}>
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
            <PaginationLinks page={awards} />
        </Page>
    );
}

function toOption({ id, name }: NamedOption) {
    return { value: String(id), label: name };
}

Awards.layout = {
    breadcrumbs: [{ title: 'Awards', href: index() }],
};
