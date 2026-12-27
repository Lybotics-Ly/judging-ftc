import { router, usePoll } from '@inertiajs/react';
import { Minus, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FilterSelect } from '@/components/filter-select';
import { EmptyState, Page, Stat } from '@/components/page';
import { QueueRow } from '@/components/queue/queue-row';
import { RoomCard } from '@/components/queue/room-card';
import { TeamNotesDialog } from '@/components/queue/team-notes';
import { Button } from '@/components/ui/button';
import { useFilters } from '@/hooks/use-filters';
import { toastErrors } from '@/lib/feedback';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { index, rooms as updateRooms } from '@/routes/queue';
import type {
    JudgingQueue,
    NamedOption,
    QueueStatus,
    QueueTeam,
} from '@/types';

const REFRESH_INTERVAL = 10_000;
const CLOCK_INTERVAL = 30_000;

export default function Queue({
    events,
    selection,
    queue,
    max_rooms,
}: {
    events: NamedOption[];
    selection: { event: number | null };
    queue: JudgingQueue | null;
    max_rooms: number;
}) {
    const select = useFilters(index.url(), selection);
    usePoll(REFRESH_INTERVAL, {
        only: ['queue'],
        onNetworkError: () => false,
    });

    return (
        <Page
            title={t('Judging queue')}
            description={t(
                'Send teams into the judging rooms and keep notes about them. Everyone sees changes within a few seconds.',
            )}
        >
            {events.length > 1 && (
                <div className="max-w-md">
                    <FilterSelect
                        label={t('Event')}
                        value={String(selection.event ?? '')}
                        options={events.map(({ id, name }) => ({
                            value: String(id),
                            label: name,
                        }))}
                        onChange={(event) => select({ event })}
                    />
                </div>
            )}
            {queue === null ? (
                <EmptyState
                    title={
                        events.length === 0
                            ? t('You have no events yet')
                            : t('Choose an event')
                    }
                >
                    {events.length === 0 &&
                        t('An admin has to add you to an event.')}
                </EmptyState>
            ) : (
                <QueueBoard
                    key={queue.event_id}
                    queue={queue}
                    maxRooms={max_rooms}
                />
            )}
        </Page>
    );
}

function QueueBoard({
    queue,
    maxRooms,
}: {
    queue: JudgingQueue;
    maxRooms: number;
}) {
    const [notesFor, setNotesFor] = useState<number | null>(null);
    const now = useNow();
    const withStatus = (status: QueueStatus) =>
        queue.teams.filter((team) => team.status === status);
    const waiting = withStatus('waiting');
    const inRooms = withStatus('in_room');
    const absent = withStatus('absent');
    const done = withStatus('done').toSorted((first, second) =>
        (second.finished_at ?? '').localeCompare(first.finished_at ?? ''),
    );
    const roomNumbers = Array.from(
        { length: queue.rooms },
        (_, position) => position + 1,
    );
    const freeRooms = roomNumbers.filter(
        (room) => !inRooms.some((team) => team.room === room),
    );
    const notesTeam = queue.teams.find((team) => team.id === notesFor) ?? null;
    const rowProps = {
        eventId: queue.event_id,
        freeRooms,
        onOpenNotes: (team: QueueTeam) => setNotesFor(team.id),
    };

    return (
        <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Stat label={t('Waiting')} value={waiting.length} />
                <Stat label={t('In rooms')} value={inRooms.length} />
                <Stat label={t('Done')} value={done.length} />
                <Stat label={t('Not here')} value={absent.length} />
            </div>

            <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-medium">{t('Judging rooms')}</h2>
                    <RoomCount queue={queue} maxRooms={maxRooms} />
                </div>
                {queue.rooms === 0 ? (
                    <EmptyState title={t('No rooms yet')}>
                        {t('Set how many judging rooms you have.')}
                    </EmptyState>
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {roomNumbers.map((room) => (
                            <RoomCard
                                key={room}
                                room={room}
                                team={
                                    inRooms.find(
                                        (team) => team.room === room,
                                    ) ?? null
                                }
                                next={waiting[0] ?? null}
                                now={now}
                                {...rowProps}
                            />
                        ))}
                    </div>
                )}
            </section>

            <TeamList
                title={t('Waiting')}
                teams={waiting}
                empty={t('No team is waiting.')}
                {...rowProps}
            />
            {absent.length > 0 && (
                <TeamList title={t('Not here')} teams={absent} {...rowProps} />
            )}
            {done.length > 0 && (
                <TeamList title={t('Done')} teams={done} {...rowProps} />
            )}

            <TeamNotesDialog
                key={notesFor}
                eventId={queue.event_id}
                team={notesTeam}
                onClose={() => setNotesFor(null)}
            />
        </>
    );
}

function RoomCount({
    queue,
    maxRooms,
}: {
    queue: JudgingQueue;
    maxRooms: number;
}) {
    const [isSaving, setIsSaving] = useState(false);
    const change = (rooms: number) =>
        router.put(
            updateRooms(queue.event_id),
            { rooms },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setIsSaving(true),
                onFinish: () => setIsSaving(false),
                onError: toastErrors,
            },
        );

    return (
        <div
            role="group"
            aria-labelledby="room-count-label"
            className="flex items-center gap-2"
        >
            <span
                id="room-count-label"
                className="text-sm text-muted-foreground"
            >
                {t('Number of rooms')}
            </span>
            <Button
                size="icon"
                variant="outline"
                aria-label={t('Remove a room')}
                disabled={queue.rooms === 0}
                onClick={() => change(queue.rooms - 1)}
            >
                <Minus />
            </Button>
            <span
                className={cn(
                    'w-8 text-center font-semibold tabular-nums',
                    isSaving && 'opacity-50',
                )}
                aria-live="polite"
            >
                {queue.rooms}
            </span>
            <Button
                size="icon"
                variant="outline"
                aria-label={t('Add a room')}
                disabled={queue.rooms >= maxRooms}
                onClick={() => change(queue.rooms + 1)}
            >
                <Plus />
            </Button>
        </div>
    );
}

function TeamList({
    title,
    teams,
    empty,
    ...rowProps
}: {
    title: string;
    teams: QueueTeam[];
    empty?: string;
    eventId: number;
    freeRooms: number[];
    onOpenNotes: (team: QueueTeam) => void;
}) {
    return (
        <section className="space-y-3">
            <h2 className="font-medium">
                {title}{' '}
                <span className="font-normal text-muted-foreground tabular-nums">
                    {teams.length}
                </span>
            </h2>
            {teams.length === 0 ? (
                <p className="text-sm text-muted-foreground">{empty}</p>
            ) : (
                <ol className="@container divide-y rounded-xl border">
                    {teams.map((team, position) => (
                        <QueueRow
                            key={team.id}
                            team={team}
                            place={position + 1}
                            isLast={position === teams.length - 1}
                            {...rowProps}
                        />
                    ))}
                </ol>
            )}
        </section>
    );
}

function useNow(): number {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), CLOCK_INTERVAL);

        return () => clearInterval(timer);
    }, []);

    return now;
}

Queue.layout = {
    breadcrumbs: [{ title: t('Judging queue'), href: index() }],
};
