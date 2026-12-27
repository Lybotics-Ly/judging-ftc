import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FilterSelect } from '@/components/filter-select';
import { PaginationLinks, SearchBox, SortableHead } from '@/components/listing';
import { EmptyState, Page } from '@/components/page';
import { ToneBadge } from '@/components/tone-badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { cn } from '@/lib/utils';
import { assignAwards, create, edit, index } from '@/routes/users';
import type {
    NamedOption,
    Option,
    Paginated,
    Sorting,
    UserRole,
} from '@/types';
import { t, tChoice } from '@/lib/i18n';

type UserRow = {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    role_label: string;
    events_count: number;
    awards_count: number;
    can_update: boolean;
};

export default function Users({
    users,
    filters,
    roles,
    events,
}: {
    users: Paginated<UserRow>;
    filters: Sorting & { search: string; role: string | null };
    roles: Option[];
    events: NamedOption[];
}) {
    const apply = useFilters(index.url(), filters);
    const [selected, setSelected] = useState<number[]>([]);

    return (
        <Page
            title={t('Users')}
            actions={
                <Button asChild>
                    <Link href={create()}>{t('New user')}</Link>
                </Button>
            }
        >
            <div className="flex flex-wrap gap-4">
                <SearchBox
                    value={filters.search}
                    placeholder={t('Search by name or email')}
                    onSearch={(search) => apply({ search })}
                />
                <div className="w-44">
                    <FilterSelect
                        label={t('Role')}
                        value={filters.role ?? 'all'}
                        options={[
                            { value: 'all', label: t('All roles') },
                            ...roles,
                        ]}
                        onChange={(role) => apply({ role })}
                    />
                </div>
            </div>
            {users.total === 0 ? (
                <EmptyState title={t('No users found')} />
            ) : (
                <div
                    className={cn(
                        'overflow-hidden rounded-xl border',
                        selected.length > 0 &&
                            '[&_a]:scroll-mb-52 [&_button]:scroll-mb-52',
                    )}
                >
                    <Table stacked>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-10">
                                    <span className="sr-only">
                                        {t('Select')}
                                    </span>
                                </TableHead>
                                <SortableHead
                                    column="name"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    {t('Name')}
                                </SortableHead>
                                <SortableHead
                                    column="email"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    {t('Email')}
                                </SortableHead>
                                <SortableHead
                                    column="role"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    {t('Role')}
                                </SortableHead>
                                <TableHead>{t('Events')}</TableHead>
                                <TableHead>{t('Awards')}</TableHead>
                                <TableHead />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.data.map((user) => (
                                <TableRow key={user.id}>
                                    <TableCell label={t('Select')}>
                                        {user.role === 'judge' && (
                                            <Checkbox
                                                className="block"
                                                aria-label={t('Select :name', {
                                                    name: user.name,
                                                })}
                                                checked={selected.includes(
                                                    user.id,
                                                )}
                                                onCheckedChange={(state) =>
                                                    setSelected((current) =>
                                                        state === true
                                                            ? [
                                                                  ...current,
                                                                  user.id,
                                                              ]
                                                            : current.filter(
                                                                  (id) =>
                                                                      id !==
                                                                      user.id,
                                                              ),
                                                    )
                                                }
                                            />
                                        )}
                                    </TableCell>
                                    <TableCell
                                        className="font-medium wrap-anywhere"
                                        dir="auto"
                                    >
                                        {user.name}
                                    </TableCell>
                                    <TableCell className="wrap-anywhere">
                                        <bdi>{user.email}</bdi>
                                    </TableCell>
                                    <TableCell label={t('Role')}>
                                        <ToneBadge
                                            tone={
                                                user.role === 'judge'
                                                    ? 'neutral'
                                                    : 'info'
                                            }
                                        >
                                            {user.role_label}
                                        </ToneBadge>
                                    </TableCell>
                                    <TableCell
                                        label={t('Events')}
                                        className="tabular-nums"
                                    >
                                        {user.events_count}
                                    </TableCell>
                                    <TableCell
                                        label={t('Awards')}
                                        className="tabular-nums"
                                    >
                                        {user.awards_count}
                                    </TableCell>
                                    <TableCell className="text-end">
                                        {user.can_update && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                asChild
                                            >
                                                <Link
                                                    href={edit(user.id)}
                                                    aria-label={t(
                                                        'Edit :name',
                                                        { name: user.name },
                                                    )}
                                                >
                                                    {t('Edit')}
                                                </Link>
                                            </Button>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
            {selected.length > 0 && (
                <AssignBar
                    selected={selected}
                    events={events}
                    onDone={() => setSelected([])}
                />
            )}
            <PaginationLinks page={users} />
        </Page>
    );
}

function AssignBar({
    selected,
    events,
    onDone,
}: {
    selected: number[];
    events: NamedOption[];
    onDone: () => void;
}) {
    const [eventId, setEventId] = useState('all');
    const [isAssigning, setIsAssigning] = useState(false);
    const target =
        events.find((event) => String(event.id) === eventId)?.name ??
        t('every event you manage');

    const assign = () =>
        router.post(
            assignAwards(),
            {
                user_ids: selected,
                event_id: eventId === 'all' ? null : Number(eventId),
            },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setIsAssigning(true),
                onSuccess: onDone,
                onError: toastErrors,
                onFinish: () => setIsAssigning(false),
            },
        );

    return (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-end gap-x-2 gap-y-3 rounded-xl border bg-muted p-4 sm:gap-4">
            <div className="w-full lg:w-64">
                <FilterSelect
                    label={tChoice(
                        'Add :count selected judge to all awards of|Add :count selected judges to all awards of',
                        selected.length,
                    )}
                    value={eventId}
                    options={[
                        { value: 'all', label: t('Every event') },
                        ...events.map(({ id, name }) => ({
                            value: String(id),
                            label: name,
                        })),
                    ]}
                    onChange={setEventId}
                />
            </div>
            <ConfirmDialog
                trigger={
                    <Button disabled={isAssigning}>{t('Add to awards')}</Button>
                }
                title={t('Add judges to all awards?')}
                description={tChoice(
                    ':count judge is added to every award in :target. Existing assignments are kept.|:count judges are added to every award in :target. Existing assignments are kept.',
                    selected.length,
                    { target },
                )}
                confirmLabel={t('Add judges')}
                onConfirm={assign}
            />
            <Button variant="outline" disabled={isAssigning} onClick={onDone}>
                {t('Clear selection')}
            </Button>
        </div>
    );
}

Users.layout = {
    breadcrumbs: [{ title: t('Users'), href: index() }],
};
