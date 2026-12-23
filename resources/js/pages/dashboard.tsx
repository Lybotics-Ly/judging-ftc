import { Link } from '@inertiajs/react';
import { EmptyState, Page } from '@/components/page';
import { eventStatusTone, ToneBadge } from '@/components/tone-badge';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { overview } from '@/routes/deliberation';
import { create, edit } from '@/routes/events';

type DashboardEvent = {
    id: number;
    name: string;
    code: string;
    location: string | null;
    date: string;
    status: string;
    status_label: string;
    is_active: boolean;
    teams_count: number;
    awards_count: number;
    judges_count: number;
    finalized_awards_count: number;
    can_deliberate: boolean;
};

export default function Dashboard({
    events,
    canCreateEvents,
}: {
    events: DashboardEvent[];
    canCreateEvents: boolean;
}) {
    return (
        <Page
            title="Dashboard"
            description="Your events"
            actions={
                canCreateEvents && (
                    <Button asChild>
                        <Link href={create()}>New event</Link>
                    </Button>
                )
            }
        >
            {events.length === 0 && (
                <EmptyState title="No events yet">
                    {canCreateEvents
                        ? 'Create an event to start.'
                        : 'A super admin has to add you to an event first.'}
                </EmptyState>
            )}
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {events.map((event) => (
                    <article
                        key={event.id}
                        className="flex flex-col gap-4 rounded-xl border p-4"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 className="font-medium" dir="auto">
                                    {event.name}
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    {event.date}
                                    {event.location && (
                                        <>
                                            {' · '}
                                            <bdi>{event.location}</bdi>
                                        </>
                                    )}
                                </p>
                            </div>
                            <ToneBadge tone={eventStatusTone(event.status)}>
                                {event.status_label}
                            </ToneBadge>
                        </div>
                        <dl className="grid grid-cols-3 gap-2 text-sm">
                            <Count label="Teams" value={event.teams_count} />
                            <Count label="Judges" value={event.judges_count} />
                            <Count
                                label="Final awards"
                                value={`${event.finalized_awards_count}/${event.awards_count}`}
                            />
                        </dl>
                        <div className="mt-auto flex gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={edit(event.id)}>Manage</Link>
                            </Button>
                            {event.can_deliberate && (
                                <Button variant="outline" size="sm" asChild>
                                    <Link
                                        href={overview({
                                            query: { event: event.id },
                                        })}
                                    >
                                        Awards overview
                                    </Link>
                                </Button>
                            )}
                        </div>
                    </article>
                ))}
            </div>
        </Page>
    );
}

function Count({ label, value }: { label: string; value: string | number }) {
    return (
        <div>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{value}</dd>
        </div>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: dashboard() }],
};
