import { router, useForm } from '@inertiajs/react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { CheckboxField, FormSection, TextField } from '@/components/fields';
import InputError from '@/components/input-error';
import { Page } from '@/components/page';
import { Button } from '@/components/ui/button';
import { destroy, index, store, update } from '@/routes/teams';
import type { NamedOption } from '@/types';

type EditableTeam = {
    id: number;
    team_number: number;
    team_name: string;
    school_organization: string | null;
    city: string | null;
    state_province: string | null;
    country: string | null;
    is_rookie: boolean;
    event_ids: number[];
};

export default function EditTeam({
    team,
    events,
    canDelete,
}: {
    team: EditableTeam | null;
    events: NamedOption[];
    canDelete: boolean;
}) {
    const { data, setData, errors, processing, submit } = useForm({
        team_number: String(team?.team_number ?? ''),
        team_name: team?.team_name ?? '',
        school_organization: team?.school_organization ?? '',
        city: team?.city ?? '',
        state_province: team?.state_province ?? '',
        country: team?.country ?? 'Libya',
        is_rookie: team?.is_rookie ?? false,
        event_ids:
            team?.event_ids ??
            (events.length === 1 ? events.map(({ id }) => id) : []),
    });

    return (
        <Page
            narrow
            title={team ? `Team #${team.team_number}` : 'New team'}
            actions={
                team &&
                canDelete && (
                    <ConfirmDialog
                        destructive
                        trigger={<Button variant="destructive">Delete</Button>}
                        title={`Delete team #${team.team_number}?`}
                        description="This deletes all of its scores and awards in every event. It cannot be undone."
                        confirmLabel="Delete team"
                        onConfirm={() => router.delete(destroy(team.id))}
                    />
                )
            }
        >
            <form
                className="space-y-6"
                onSubmit={(event) => {
                    event.preventDefault();
                    submit(team ? update(team.id) : store());
                }}
            >
                <FormSection title="Team">
                    <div className="grid gap-4 md:grid-cols-2">
                        <TextField
                            label="Team number"
                            type="number"
                            min={1}
                            max={99999}
                            required
                            value={data.team_number}
                            error={errors.team_number}
                            onChange={(value) => setData('team_number', value)}
                        />
                        <TextField
                            label="Team name"
                            required
                            value={data.team_name}
                            error={errors.team_name}
                            onChange={(value) => setData('team_name', value)}
                        />
                        <TextField
                            className="md:col-span-2"
                            label="School or organization"
                            value={data.school_organization}
                            error={errors.school_organization}
                            onChange={(value) =>
                                setData('school_organization', value)
                            }
                        />
                        <TextField
                            label="City"
                            value={data.city}
                            error={errors.city}
                            onChange={(value) => setData('city', value)}
                        />
                        <TextField
                            label="State or province"
                            value={data.state_province}
                            error={errors.state_province}
                            onChange={(value) =>
                                setData('state_province', value)
                            }
                        />
                        <TextField
                            label="Country"
                            value={data.country}
                            error={errors.country}
                            onChange={(value) => setData('country', value)}
                        />
                        <CheckboxField
                            className="self-center"
                            label="Rookie team"
                            hint="First year competing in FTC"
                            checked={data.is_rookie}
                            onChange={(value) => setData('is_rookie', value)}
                        />
                    </div>
                </FormSection>
                <FormSection title="Events">
                    <div className="space-y-3">
                        {events.map((event) => (
                            <CheckboxField
                                key={event.id}
                                label={event.name}
                                checked={data.event_ids.includes(event.id)}
                                onChange={(checked) =>
                                    setData(
                                        'event_ids',
                                        checked
                                            ? [...data.event_ids, event.id]
                                            : data.event_ids.filter(
                                                  (id) => id !== event.id,
                                              ),
                                    )
                                }
                            />
                        ))}
                        <InputError message={errors.event_ids} />
                    </div>
                </FormSection>
                <Button disabled={processing}>
                    {team ? 'Save team' : 'Create team'}
                </Button>
            </form>
        </Page>
    );
}

EditTeam.layout = {
    breadcrumbs: [{ title: 'Teams', href: index() }],
};
