import { Link } from '@inertiajs/react';
import { EmptyState, Page } from '@/components/page';
import { eventStatusTone, ToneBadge } from '@/components/tone-badge';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { overview } from '@/routes/deliberation';
import { create, edit, index } from '@/routes/events';
import { t } from '@/lib/i18n';

type DashboardEvent = {
    id: number;
    name: string;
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
    hasMoreEvents,
}: {
    events: DashboardEvent[];
    canCreateEvents: boolean;
    hasMoreEvents: boolean;
}) {
    return (
        <Page
            title={t('Dashboard')}
            description={t('Your events')}
            actions={
                canCreateEvents && (
                    <Button asChild>
                        <Link href={create()}>{t('New event')}</Link>
                    </Button>
                )
            }
        >
            {events.length === 0 ? (
                <EmptyState title={t('No events yet')}>
                    {canCreateEvents
                        ? t('Create an event to start.')
                        : t('A super admin has to add you to an event first.')}
                </EmptyState>
            ) : (
                <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
                    {events.map((event) => (
                        <EventCard key={event.id} event={event} />
                    ))}
                </div>
            )}
            {hasMoreEvents && (
                <Button variant="outline" className="self-start" asChild>
                    <Link href={index()}>{t('All events')}</Link>
                </Button>
            )}
        </Page>
    );
}

function EventCard({ event }: { event: DashboardEvent }) {
    const nameId = `event-${event.id}-name`;
    const manageId = `event-${event.id}-manage`;
    const overviewId = `event-${event.id}-overview`;

    return (
        <article
            aria-labelledby={nameId}
            className="flex min-w-0 flex-col gap-4 rounded-xl border p-4"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 wrap-anywhere">
                    <h2 id={nameId} className="font-medium">
                        <bdi>{event.name}</bdi>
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
                <div className="flex shrink-0 flex-col items-end gap-1">
                    <ToneBadge tone={eventStatusTone(event.status)}>
                        {event.status_label}
                    </ToneBadge>
                    {!event.is_active && <ToneBadge>{t('Inactive')}</ToneBadge>}
                </div>
            </div>
            <dl className="grid grid-cols-3 gap-2 text-sm">
                <Count label={t('Teams')} value={event.teams_count} />
                <Count label={t('Judges')} value={event.judges_count} />
                <Count
                    label={t('Final awards')}
                    value={`${event.finalized_awards_count}/${event.awards_count}`}
                />
            </dl>
            <div className="mt-auto flex flex-wrap gap-2">
                <Button variant="outline" size="sm" asChild>
                    <Link
                        id={manageId}
                        aria-labelledby={`${manageId} ${nameId}`}
                        href={edit(event.id)}
                    >
                        {t('Manage')}
                    </Link>
                </Button>
                {event.can_deliberate && (
                    <Button variant="outline" size="sm" asChild>
                        <Link
                            id={overviewId}
                            aria-labelledby={`${overviewId} ${nameId}`}
                            href={overview({ query: { event: event.id } })}
                        >
                            {t('Awards overview')}
                        </Link>
                    </Button>
                )}
            </div>
        </article>
    );
}

function Count({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="flex flex-col justify-between">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{value}</dd>
        </div>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: t('Dashboard'), href: dashboard() }],
};
