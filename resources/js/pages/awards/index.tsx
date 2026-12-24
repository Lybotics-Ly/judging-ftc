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
import { t } from '@/lib/i18n';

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
            title={t('Awards')}
            actions={
                <Button asChild>
                    <Link href={create()}>{t('New award')}</Link>
                </Button>
            }
        >
            <div className="flex flex-wrap gap-4">
                <SearchBox
                    value={filters.search}
                    placeholder={t('Search by name or code')}
                    onSearch={(search) => apply({ search })}
                />
                <div className="w-52">
                    <FilterSelect
                        label={t('Event')}
                        value={String(filters.event ?? 'all')}
                        options={[
                            { value: 'all', label: t('All events') },
                            ...events.map(toOption),
                        ]}
                        onChange={(event) => apply({ event })}
                    />
                </div>
                <div className="w-48">
                    <FilterSelect
                        label={t('Template')}
                        value={String(filters.template ?? 'all')}
                        options={[
                            { value: 'all', label: t('All templates') },
                            ...templates.map(toOption),
                        ]}
                        onChange={(template) => apply({ template })}
                    />
                </div>
                <div className="w-36">
                    <FilterSelect
                        label={t('Status')}
                        value={filters.status ?? 'all'}
                        options={[
                            { value: 'all', label: t('All') },
                            { value: 'open', label: t('Open') },
                            { value: 'locked', label: t('Locked') },
                            { value: 'finalized', label: t('Finalized') },
                        ]}
                        onChange={(status) => apply({ status })}
                    />
                </div>
            </div>
            {awards.total === 0 ? (
                <EmptyState title={t('No awards found')} />
            ) : (
                <div className="overflow-hidden rounded-xl border">
                    <Table stacked>
                        <TableHeader>
                            <TableRow>
                                <SortableHead
                                    column="name"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    {t('Award')}
                                </SortableHead>
                                <TableHead>{t('Event')}</TableHead>
                                <SortableHead
                                    column="criteria_count"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    {t('Criteria')}
                                </SortableHead>
                                <SortableHead
                                    column="judges_count"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    {t('Judges')}
                                </SortableHead>
                                <TableHead>{t('Type')}</TableHead>
                                <TableHead>{t('Status')}</TableHead>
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
                                        {t(award.name)}
                                    </TableCell>
                                    <TableCell label={t('Event')}>
                                        <bdi>{award.event.name}</bdi>
                                        <div className="text-muted-foreground">
                                            {award.event.code}
                                        </div>
                                    </TableCell>
                                    <TableCell
                                        label={t('Criteria')}
                                        className="tabular-nums"
                                    >
                                        {award.criteria_count}
                                    </TableCell>
                                    <TableCell
                                        label={t('Judges')}
                                        className="tabular-nums"
                                    >
                                        {award.judges_count}
                                    </TableCell>
                                    <TableCell label={t('Type')}>
                                        {award.is_ranked
                                            ? t('Ranked')
                                            : t('Single winner')}
                                        {award.is_hierarchical &&
                                            ', hierarchical'}
                                    </TableCell>
                                    <TableCell label={t('Status')}>
                                        <ToneBadge
                                            tone={awardStatusTone[award.status]}
                                        >
                                            {t(award.status)}
                                        </ToneBadge>
                                    </TableCell>
                                    <TableCell className="text-end">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <Link href={edit(award.id)}>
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
            <PaginationLinks page={awards} />
        </Page>
    );
}

function toOption({ id, name }: NamedOption) {
    return { value: String(id), label: t(name) };
}

Awards.layout = {
    breadcrumbs: [{ title: t('Awards'), href: index() }],
};
