import { Link } from '@inertiajs/react';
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
import { create, edit, index } from '@/routes/award-templates';
import type { Paginated, Sorting } from '@/types';

type TemplateRow = {
    id: number;
    name: string;
    code: string;
    criteria_templates_count: number;
    awards_count: number;
    is_ranked: boolean;
    is_hierarchical: boolean;
    is_active: boolean;
};

export default function AwardTemplates({
    templates,
    filters,
}: {
    templates: Paginated<TemplateRow>;
    filters: Sorting & { search: string };
}) {
    const apply = useFilters(index.url(), filters);

    return (
        <Page
            title="Award templates"
            description="Reusable awards and criteria for every event."
            actions={
                <Button asChild>
                    <Link href={create()}>New template</Link>
                </Button>
            }
        >
            <div className="flex">
                <SearchBox
                    value={filters.search}
                    placeholder="Search by name or code"
                    onSearch={(search) => apply({ search })}
                />
            </div>
            {templates.total === 0 ? (
                <EmptyState title="No templates found" />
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
                                    Template
                                </SortableHead>
                                <SortableHead
                                    column="code"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    Code
                                </SortableHead>
                                <TableHead>Criteria</TableHead>
                                <TableHead>Used by</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {templates.data.map((template) => (
                                <TableRow key={template.id}>
                                    <TableCell
                                        className="font-medium"
                                        dir="auto"
                                    >
                                        {template.name}
                                    </TableCell>
                                    <TableCell>{template.code}</TableCell>
                                    <TableCell className="tabular-nums">
                                        {template.criteria_templates_count}
                                    </TableCell>
                                    <TableCell className="tabular-nums">
                                        {template.awards_count} awards
                                    </TableCell>
                                    <TableCell>
                                        {template.is_ranked
                                            ? 'Ranked'
                                            : 'Single winner'}
                                        {template.is_hierarchical &&
                                            ', hierarchical'}
                                    </TableCell>
                                    <TableCell>
                                        <ToneBadge
                                            tone={
                                                template.is_active
                                                    ? 'success'
                                                    : 'neutral'
                                            }
                                        >
                                            {template.is_active
                                                ? 'Active'
                                                : 'Inactive'}
                                        </ToneBadge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <Link href={edit(template.id)}>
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
            <PaginationLinks page={templates} />
        </Page>
    );
}

AwardTemplates.layout = {
    breadcrumbs: [{ title: 'Award templates', href: index() }],
};
