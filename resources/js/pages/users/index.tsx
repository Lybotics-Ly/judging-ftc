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
import { assignAwards, create, edit, index } from '@/routes/users';
import type {
    NamedOption,
    Option,
    Paginated,
    Sorting,
    UserRole,
} from '@/types';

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
            title="Users"
            actions={
                <Button asChild>
                    <Link href={create()}>New user</Link>
                </Button>
            }
        >
            <div className="flex flex-wrap gap-4">
                <SearchBox
                    value={filters.search}
                    placeholder="Search by name or email"
                    onSearch={(search) => apply({ search })}
                />
                <div className="w-44">
                    <FilterSelect
                        label="Role"
                        value={filters.role ?? 'all'}
                        options={[
                            { value: 'all', label: 'All roles' },
                            ...roles,
                        ]}
                        onChange={(role) => apply({ role })}
                    />
                </div>
            </div>
            {selected.length > 0 && (
                <AssignBar
                    selected={selected}
                    events={events}
                    onDone={() => setSelected([])}
                />
            )}
            {users.total === 0 ? (
                <EmptyState title="No users found" />
            ) : (
                <div className="overflow-hidden rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-10">
                                    <span className="sr-only">Select</span>
                                </TableHead>
                                <SortableHead
                                    column="name"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    Name
                                </SortableHead>
                                <SortableHead
                                    column="email"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    Email
                                </SortableHead>
                                <SortableHead
                                    column="role"
                                    sorting={filters}
                                    onSort={apply}
                                >
                                    Role
                                </SortableHead>
                                <TableHead>Events</TableHead>
                                <TableHead>Awards</TableHead>
                                <TableHead />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.data.map((user) => (
                                <TableRow key={user.id}>
                                    <TableCell>
                                        {user.role === 'judge' && (
                                            <Checkbox
                                                aria-label={`Select ${user.name}`}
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
                                        className="font-medium"
                                        dir="auto"
                                    >
                                        {user.name}
                                    </TableCell>
                                    <TableCell>{user.email}</TableCell>
                                    <TableCell>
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
                                    <TableCell className="tabular-nums">
                                        {user.events_count}
                                    </TableCell>
                                    <TableCell className="tabular-nums">
                                        {user.awards_count}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {user.can_update && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                asChild
                                            >
                                                <Link href={edit(user.id)}>
                                                    Edit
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
    const target =
        events.find((event) => String(event.id) === eventId)?.name ??
        'every event you manage';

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
                onSuccess: onDone,
                onError: toastErrors,
            },
        );

    return (
        <div className="flex flex-wrap items-end gap-4 rounded-xl border bg-muted/50 p-4">
            <div className="w-64">
                <FilterSelect
                    label={`Add ${selected.length} selected judges to all awards of`}
                    value={eventId}
                    options={[
                        { value: 'all', label: 'Every event' },
                        ...events.map(({ id, name }) => ({
                            value: String(id),
                            label: name,
                        })),
                    ]}
                    onChange={setEventId}
                />
            </div>
            <ConfirmDialog
                trigger={<Button>Add to awards</Button>}
                title="Add judges to all awards?"
                description={`${selected.length} judges are added to every award in ${target}. Existing assignments are kept.`}
                confirmLabel="Add judges"
                onConfirm={assign}
            />
            <Button variant="ghost" onClick={onDone}>
                Clear selection
            </Button>
        </div>
    );
}

Users.layout = {
    breadcrumbs: [{ title: 'Users', href: index() }],
};
