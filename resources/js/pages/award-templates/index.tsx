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
import { t, tChoice } from '@/lib/i18n';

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
            title={t('Award templates')}
            description={t('Reusable awards and criteria for every event.')}
            actions={
                <Button asChild>
                    <Link href={create()}>{t('New template')}</Link>
                </Button>
            }
        >
            <div className="flex">
                <SearchBox
                    value={filters.search}
                    placeholder={t('Search by name or code')}
                    onSearch={(search) => apply({ search })}
                />
            </div>
            {templates.total === 0 ? (
                <EmptyState title={t('No templates found')} />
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
                                    {t('Template')}
                                </SortableHead>
                                <SortableHead
                                    column="code"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    {t('Code')}
                                </SortableHead>
                                <TableHead>{t('Criteria')}</TableHead>
                                <TableHead>{t('Used by')}</TableHead>
                                <TableHead>{t('Type')}</TableHead>
                                <TableHead>{t('Status')}</TableHead>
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
                                        {t(template.name)}
                                    </TableCell>
                                    <TableCell label={t('Code')}>
                                        {template.code}
                                    </TableCell>
                                    <TableCell
                                        label={t('Criteria')}
                                        className="tabular-nums"
                                    >
                                        {template.criteria_templates_count}
                                    </TableCell>
                                    <TableCell
                                        label={t('Used by')}
                                        className="tabular-nums"
                                    >
                                        {tChoice(
                                            ':count award|:count awards',
                                            template.awards_count,
                                        )}
                                    </TableCell>
                                    <TableCell label={t('Type')}>
                                        {template.is_ranked
                                            ? t('Ranked')
                                            : t('Single winner')}
                                        {template.is_hierarchical &&
                                            ', hierarchical'}
                                    </TableCell>
                                    <TableCell label={t('Status')}>
                                        <ToneBadge
                                            tone={
                                                template.is_active
                                                    ? 'success'
                                                    : 'neutral'
                                            }
                                        >
                                            {template.is_active
                                                ? t('Active')
                                                : t('Inactive')}
                                        </ToneBadge>
                                    </TableCell>
                                    <TableCell className="text-end">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <Link href={edit(template.id)}>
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
            <PaginationLinks page={templates} />
        </Page>
    );
}

AwardTemplates.layout = {
    breadcrumbs: [{ title: t('Award templates'), href: index() }],
};
