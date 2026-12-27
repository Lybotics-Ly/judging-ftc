import { router, useForm, usePage } from '@inertiajs/react';
import { useId } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { CheckboxField, FormSection, TextField } from '@/components/fields';
import InputError from '@/components/input-error';
import { EmptyState, Page } from '@/components/page';
import { useFocusFirstError } from '@/hooks/use-focus-first-error';
import { Button } from '@/components/ui/button';
import { destroy, index, store, update } from '@/routes/teams';
import type { NamedOption } from '@/types';
import { t } from '@/lib/i18n';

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
    const { auth } = usePage().props;
    const eventsErrorId = useId();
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
    const form = useFocusFirstError(errors);
    const eventsError =
        errors.event_ids ??
        Object.entries(errors).find(([field]) =>
            field.startsWith('event_ids.'),
        )?.[1];

    return (
        <Page
            narrow
            title={
                team
                    ? t('Team #:number', { number: team.team_number })
                    : t('New team')
            }
            actions={
                team &&
                canDelete && (
                    <ConfirmDialog
                        destructive
                        trigger={
                            <Button variant="destructive">{t('Delete')}</Button>
                        }
                        title={t('Delete team #:number?', {
                            number: team.team_number,
                        })}
                        description={t(
                            'This deletes all of its scores and awards in every event. It cannot be undone.',
                        )}
                        confirmLabel={t('Delete team')}
                        onConfirm={() => router.delete(destroy(team.id))}
                    />
                )
            }
        >
            {!team && events.length === 0 ? (
                <EmptyState title={t('No events yet')}>
                    {auth.user.role === 'super_admin'
                        ? t('Create an event to start.')
                        : t('A super admin has to add you to an event first.')}
                </EmptyState>
            ) : (
                <form
                    ref={form}
                    className="space-y-6"
                    onSubmit={(event) => {
                        event.preventDefault();
                        submit(team ? update(team.id) : store(), {
                            preserveScroll: 'errors',
                        });
                    }}
                >
                    <FormSection title={t('Team')}>
                        <div className="grid gap-4 md:grid-cols-2">
                            <TextField
                                label={t('Team number')}
                                type="number"
                                min={1}
                                max={99999}
                                required
                                value={data.team_number}
                                error={errors.team_number}
                                onChange={(value) =>
                                    setData('team_number', value)
                                }
                            />
                            <TextField
                                label={t('Team name')}
                                required
                                value={data.team_name}
                                error={errors.team_name}
                                onChange={(value) =>
                                    setData('team_name', value)
                                }
                            />
                            <TextField
                                className="md:col-span-2"
                                label={t('School or organization')}
                                value={data.school_organization}
                                error={errors.school_organization}
                                onChange={(value) =>
                                    setData('school_organization', value)
                                }
                            />
                            <TextField
                                label={t('City')}
                                value={data.city}
                                error={errors.city}
                                onChange={(value) => setData('city', value)}
                            />
                            <TextField
                                label={t('State or province')}
                                value={data.state_province}
                                error={errors.state_province}
                                onChange={(value) =>
                                    setData('state_province', value)
                                }
                            />
                            <TextField
                                label={t('Country')}
                                value={data.country}
                                error={errors.country}
                                onChange={(value) => setData('country', value)}
                            />
                            <CheckboxField
                                className="self-center"
                                label={t('Rookie team')}
                                hint={t('First year competing in FTC')}
                                checked={data.is_rookie}
                                onChange={(value) =>
                                    setData('is_rookie', value)
                                }
                            />
                        </div>
                    </FormSection>
                    <FormSection title={t('Events')}>
                        <div
                            role="group"
                            aria-label={t('Events')}
                            aria-describedby={
                                eventsError ? eventsErrorId : undefined
                            }
                            data-invalid={eventsError ? true : undefined}
                            className="space-y-3 pointer-coarse:space-y-6"
                        >
                            {events.map((event) => (
                                <CheckboxField
                                    key={event.id}
                                    className="wrap-anywhere"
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
                            <InputError
                                id={eventsErrorId}
                                message={eventsError}
                            />
                        </div>
                    </FormSection>
                    <Button disabled={processing}>
                        {team ? t('Save team') : t('Create team')}
                    </Button>
                </form>
            )}
        </Page>
    );
}

EditTeam.layout = {
    breadcrumbs: [{ title: t('Teams'), href: index() }],
};
