import { Link, router, useForm } from '@inertiajs/react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EventAwards } from '@/components/events/event-awards';
import type {
    EventAward,
    TemplateOption,
} from '@/components/events/event-awards';
import { EventPeople } from '@/components/events/event-people';
import type { Candidate, EventPerson } from '@/components/events/event-people';
import {
    CheckboxField,
    FormSection,
    SelectField,
    TextareaField,
    TextField,
} from '@/components/fields';
import { Page } from '@/components/page';
import { Button } from '@/components/ui/button';
import { overview } from '@/routes/deliberation';
import { destroy, index, store, update } from '@/routes/events';
import type { Option } from '@/types';

type EditableEvent = {
    id: number;
    name: string;
    code: string;
    description: string | null;
    event_date: string;
    location: string | null;
    status: string;
    is_active: boolean;
    teams_count: number;
};

type Props = {
    event: EditableEvent | null;
    statuses: Option[];
    awards?: EventAward[];
    templates?: TemplateOption[];
    people?: EventPerson[];
    candidates?: Candidate[];
    can?: { delete: boolean; deliberate: boolean };
};

export default function EditEvent({
    event,
    statuses,
    awards = [],
    templates = [],
    people = [],
    candidates = [],
    can = { delete: false, deliberate: false },
}: Props) {
    return (
        <Page
            narrow
            title={event?.name ?? 'New event'}
            description={event && `${event.teams_count} teams`}
            actions={
                event && (
                    <>
                        {can.deliberate && (
                            <Button variant="outline" asChild>
                                <Link
                                    href={overview({
                                        query: { event: event.id },
                                    })}
                                >
                                    Awards overview
                                </Link>
                            </Button>
                        )}
                        {can.delete && (
                            <ConfirmDialog
                                destructive
                                trigger={
                                    <Button variant="destructive">
                                        Delete
                                    </Button>
                                }
                                title={`Delete ${event.name}?`}
                                description="It is hidden from everyone. You can restore it from the deleted events list."
                                confirmLabel="Delete event"
                                onConfirm={() =>
                                    router.delete(destroy(event.id))
                                }
                            />
                        )}
                    </>
                )
            }
        >
            <EventForm event={event} statuses={statuses} />
            {event && (
                <>
                    <EventAwards
                        eventId={event.id}
                        awards={awards}
                        templates={templates}
                    />
                    <EventPeople
                        eventId={event.id}
                        people={people}
                        candidates={candidates}
                        canGrantDeliberation={can.deliberate}
                    />
                </>
            )}
        </Page>
    );
}

function EventForm({ event, statuses }: Pick<Props, 'event' | 'statuses'>) {
    const { data, setData, errors, processing, submit } = useForm({
        name: event?.name ?? '',
        code: event?.code ?? '',
        description: event?.description ?? '',
        event_date: event?.event_date ?? '',
        location: event?.location ?? '',
        status: event?.status ?? 'planning',
        is_active: event?.is_active ?? true,
    });

    return (
        <form
            onSubmit={(submission) => {
                submission.preventDefault();
                submit(event ? update(event.id) : store(), {
                    preserveScroll: true,
                });
            }}
        >
            <FormSection title="Event details">
                <div className="grid gap-4 md:grid-cols-2">
                    <TextField
                        label="Name"
                        required
                        value={data.name}
                        error={errors.name}
                        onChange={(value) => setData('name', value)}
                    />
                    <TextField
                        label="Code"
                        required
                        hint="Unique, for example TRIPOLI-2026"
                        value={data.code}
                        error={errors.code}
                        onChange={(value) => setData('code', value)}
                    />
                    <TextField
                        label="Date"
                        type="date"
                        required
                        value={data.event_date}
                        error={errors.event_date}
                        onChange={(value) => setData('event_date', value)}
                    />
                    <TextField
                        label="Location"
                        value={data.location}
                        error={errors.location}
                        onChange={(value) => setData('location', value)}
                    />
                    <SelectField
                        label="Status"
                        hint="Judges can only score during Judging."
                        value={data.status}
                        options={statuses}
                        error={errors.status}
                        onChange={(value) => setData('status', value)}
                    />
                    <CheckboxField
                        className="self-center"
                        label="Active"
                        hint="Inactive events are hidden from judges."
                        checked={data.is_active}
                        error={errors.is_active}
                        onChange={(value) => setData('is_active', value)}
                    />
                    <TextareaField
                        className="md:col-span-2"
                        label="Description"
                        value={data.description}
                        error={errors.description}
                        onChange={(value) => setData('description', value)}
                    />
                </div>
                <Button disabled={processing}>
                    {event ? 'Save event' : 'Create event'}
                </Button>
            </FormSection>
        </form>
    );
}

EditEvent.layout = {
    breadcrumbs: [{ title: 'Events', href: index() }],
};
