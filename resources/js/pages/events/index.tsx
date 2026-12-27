import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FilterSelect } from '@/components/filter-select';
import { PaginationLinks, SearchBox, SortableHead } from '@/components/listing';
import { EmptyState, Page } from '@/components/page';
import { eventStatusTone, ToneBadge } from '@/components/tone-badge';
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
import { create, edit, forceDestroy, index, restore } from '@/routes/events';
import type { Option, Paginated, Sorting } from '@/types';
import { t } from '@/lib/i18n';

type EventRow = {
    id: number;
    name: string;
    code: string;
    description: string | null;
    location: string | null;
    date: string;
    status: string;
    status_label: string;
    is_active: boolean;
    is_trashed: boolean;
    teams_count: number;
    awards_count: number;
    judges_count: number;
};

export default function Events({
    events,
    filters,
    statuses,
    canManage,
}: {
    events: Paginated<EventRow>;
    filters: Sorting & {
        search: string;
        status: string | null;
        trashed: boolean;
    };
    statuses: Option[];
    canManage: boolean;
}) {
    const apply = useFilters(index.url(), filters);
    const isAllDeleted =
        filters.trashed && filters.search === '' && filters.status === null;

    return (
        <Page
            title={t('Events')}
            actions={
                canManage && (
                    <Button asChild>
                        <Link href={create()}>{t('New event')}</Link>
                    </Button>
                )
            }
        >
            <div className="flex flex-wrap gap-4">
                <SearchBox
                    value={filters.search}
                    placeholder={t('Search by name, code or location')}
                    onSearch={(search) => apply({ search })}
                />
                <div className="flex w-full gap-4 sm:w-auto">
                    <div className="flex-1 sm:w-48 sm:flex-none">
                        <FilterSelect
                            label={t('Status')}
                            value={filters.status ?? 'all'}
                            options={[
                                { value: 'all', label: t('All statuses') },
                                ...statuses,
                            ]}
                            onChange={(status) => apply({ status })}
                        />
                    </div>
                    {canManage && (
                        <div className="flex-1 sm:w-40 sm:flex-none">
                            <FilterSelect
                                label={t('Show')}
                                value={filters.trashed ? 'trashed' : 'current'}
                                options={[
                                    { value: 'current', label: t('Current') },
                                    { value: 'trashed', label: t('Deleted') },
                                ]}
                                onChange={(value) =>
                                    apply({ trashed: value === 'trashed' })
                                }
                            />
                        </div>
                    )}
                </div>
            </div>
            {events.total === 0 ? (
                <EmptyState
                    title={
                        isAllDeleted
                            ? t('No deleted events')
                            : t('No events found')
                    }
                />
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
                                    {t('Event')}
                                </SortableHead>
                                <SortableHead
                                    column="event_date"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    {t('Date')}
                                </SortableHead>
                                <TableHead>{t('Status')}</TableHead>
                                <SortableHead
                                    column="teams_count"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    {t('Teams')}
                                </SortableHead>
                                <TableHead>{t('Awards')}</TableHead>
                                <TableHead>{t('Judges')}</TableHead>
                                <TableHead>
                                    <span className="sr-only">
                                        {t('Actions')}
                                    </span>
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {events.data.map((event) => (
                                <TableRow key={event.id}>
                                    <TableCell>
                                        <div
                                            className="font-medium wrap-anywhere"
                                            dir="auto"
                                        >
                                            {event.name}
                                        </div>
                                        <div className="text-muted-foreground">
                                            <bdi>{event.code}</bdi>
                                        </div>
                                    </TableCell>
                                    <TableCell label={t('Date')}>
                                        <div className="max-lg:text-end">
                                            <div className="whitespace-nowrap">
                                                {event.date}
                                            </div>
                                            {event.location && (
                                                <div className="text-muted-foreground">
                                                    <bdi>{event.location}</bdi>
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell label={t('Status')}>
                                        <div className="flex flex-wrap gap-1">
                                            <ToneBadge
                                                tone={eventStatusTone(
                                                    event.status,
                                                )}
                                            >
                                                {event.status_label}
                                            </ToneBadge>
                                            {!event.is_active && (
                                                <ToneBadge>
                                                    {t('Inactive')}
                                                </ToneBadge>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell
                                        label={t('Teams')}
                                        className="tabular-nums"
                                    >
                                        {event.teams_count}
                                    </TableCell>
                                    <TableCell
                                        label={t('Awards')}
                                        className="tabular-nums"
                                    >
                                        {event.awards_count}
                                    </TableCell>
                                    <TableCell
                                        label={t('Judges')}
                                        className="tabular-nums"
                                    >
                                        {event.judges_count}
                                    </TableCell>
                                    <TableCell>
                                        <EventActions event={event} />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
            <PaginationLinks page={events} />
        </Page>
    );
}

function EventActions({ event }: { event: EventRow }) {
    const [isProcessing, setIsProcessing] = useState(false);
    const visitOptions = {
        preserveScroll: true,
        onStart: () => setIsProcessing(true),
        onFinish: () => setIsProcessing(false),
    };

    if (!event.is_trashed) {
        return (
            <div className="lg:text-end">
                <Button variant="outline" size="sm" asChild>
                    <Link
                        href={edit(event.id)}
                        aria-label={t('Manage :name', { name: event.name })}
                    >
                        {t('Manage')}
                    </Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="flex gap-2 lg:justify-end lg:max-xl:flex-col lg:max-xl:items-end">
            <Button
                variant="outline"
                size="sm"
                aria-label={t('Restore :name', { name: event.name })}
                disabled={isProcessing}
                onClick={() => router.post(restore(event.id), {}, visitOptions)}
            >
                {t('Restore')}
            </Button>
            <ConfirmDialog
                destructive
                trigger={
                    <Button
                        variant="destructive"
                        size="sm"
                        aria-label={t('Delete forever: :name', {
                            name: event.name,
                        })}
                        disabled={isProcessing}
                    >
                        {t('Delete forever')}
                    </Button>
                }
                title={t('Delete :name forever?', { name: event.name })}
                description={t(
                    'This deletes its awards, scores and winners. It cannot be undone.',
                )}
                confirmLabel={t('Delete forever')}
                onConfirm={() =>
                    router.delete(forceDestroy(event.id), visitOptions)
                }
            />
        </div>
    );
}

Events.layout = {
    breadcrumbs: [{ title: t('Events'), href: index() }],
};
