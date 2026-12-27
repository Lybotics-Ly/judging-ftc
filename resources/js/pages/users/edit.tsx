import { router, useForm } from '@inertiajs/react';
import { useFocusFirstError } from '@/hooks/use-focus-first-error';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FormSection, SelectField, TextField } from '@/components/fields';
import { Page } from '@/components/page';
import { Button } from '@/components/ui/button';
import { destroy, index, store, update } from '@/routes/users';
import type { Option, UserRole } from '@/types';
import { t, tChoice } from '@/lib/i18n';

type EditableUser = {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    scores_count: number;
    is_self: boolean;
};

export default function EditUser({
    person,
    roles,
}: {
    person: EditableUser | null;
    roles: Option[];
}) {
    const { data, setData, errors, processing, submit } = useForm({
        name: person?.name ?? '',
        email: person?.email ?? '',
        role: person?.role ?? 'judge',
        password: '',
        password_confirmation: '',
    });
    const form = useFocusFirstError(errors);

    return (
        <Page
            narrow
            title={person?.name ?? t('New user')}
            actions={
                person &&
                !person.is_self && (
                    <ConfirmDialog
                        destructive
                        trigger={
                            <Button variant="destructive">{t('Delete')}</Button>
                        }
                        title={t('Delete :name?', { name: person.name })}
                        description={
                            person.scores_count > 0
                                ? tChoice(
                                      'This also deletes the :count score they gave, which changes rankings. It cannot be undone.|This also deletes the :count scores they gave, which changes rankings. It cannot be undone.',
                                      person.scores_count,
                                  )
                                : t('It cannot be undone.')
                        }
                        confirmLabel={t('Delete user')}
                        onConfirm={() => router.delete(destroy(person.id))}
                    />
                )
            }
        >
            <form
                ref={form}
                className="space-y-6"
                onSubmit={(event) => {
                    event.preventDefault();
                    submit(person ? update(person.id) : store());
                }}
            >
                <FormSection title={t('User')}>
                    <div className="grid gap-4 md:grid-cols-2">
                        <TextField
                            label={t('Name')}
                            required
                            autoComplete="off"
                            value={data.name}
                            error={errors.name}
                            onChange={(value) => setData('name', value)}
                        />
                        <TextField
                            label={t('Email')}
                            type="email"
                            required
                            autoComplete="off"
                            value={data.email}
                            error={errors.email}
                            onChange={(value) => setData('email', value)}
                        />
                        <SelectField
                            label={t('Role')}
                            value={data.role}
                            options={roles}
                            disabled={person?.is_self}
                            hint={
                                person?.is_self
                                    ? t('You cannot change your own role.')
                                    : undefined
                            }
                            error={errors.role}
                            onChange={(value) =>
                                setData('role', value as UserRole)
                            }
                        />
                    </div>
                </FormSection>
                <FormSection
                    title={t('Password')}
                    description={
                        person
                            ? t('Leave empty to keep the current password.')
                            : undefined
                    }
                >
                    <div className="grid gap-4 md:grid-cols-2">
                        <TextField
                            label={t('Password')}
                            type="password"
                            autoComplete="new-password"
                            required={!person}
                            value={data.password}
                            error={errors.password}
                            onChange={(value) => setData('password', value)}
                        />
                        <TextField
                            label={t('Confirm password')}
                            type="password"
                            autoComplete="new-password"
                            required={!person || data.password !== ''}
                            value={data.password_confirmation}
                            onChange={(value) =>
                                setData('password_confirmation', value)
                            }
                        />
                    </div>
                </FormSection>
                <Button disabled={processing}>
                    {person ? t('Save user') : t('Create user')}
                </Button>
            </form>
        </Page>
    );
}

EditUser.layout = {
    breadcrumbs: [{ title: t('Users'), href: index() }],
};
