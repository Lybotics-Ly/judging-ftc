import { router, useForm } from '@inertiajs/react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FormSection, SelectField, TextField } from '@/components/fields';
import { Page } from '@/components/page';
import { Button } from '@/components/ui/button';
import { destroy, index, store, update } from '@/routes/users';
import type { Option, UserRole } from '@/types';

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

    return (
        <Page
            narrow
            title={person?.name ?? 'New user'}
            actions={
                person &&
                !person.is_self && (
                    <ConfirmDialog
                        destructive
                        trigger={<Button variant="destructive">Delete</Button>}
                        title={`Delete ${person.name}?`}
                        description={
                            person.scores_count > 0
                                ? `This also deletes the ${person.scores_count} scores they gave, which changes rankings. It cannot be undone.`
                                : 'It cannot be undone.'
                        }
                        confirmLabel="Delete user"
                        onConfirm={() => router.delete(destroy(person.id))}
                    />
                )
            }
        >
            <form
                className="space-y-6"
                onSubmit={(event) => {
                    event.preventDefault();
                    submit(person ? update(person.id) : store());
                }}
            >
                <FormSection title="User">
                    <div className="grid gap-4 md:grid-cols-2">
                        <TextField
                            label="Name"
                            required
                            value={data.name}
                            error={errors.name}
                            onChange={(value) => setData('name', value)}
                        />
                        <TextField
                            label="Email"
                            type="email"
                            required
                            autoComplete="off"
                            value={data.email}
                            error={errors.email}
                            onChange={(value) => setData('email', value)}
                        />
                        <SelectField
                            label="Role"
                            value={data.role}
                            options={roles}
                            disabled={person?.is_self}
                            error={errors.role}
                            onChange={(value) =>
                                setData('role', value as UserRole)
                            }
                        />
                    </div>
                </FormSection>
                <FormSection
                    title="Password"
                    description={
                        person
                            ? 'Leave empty to keep the current password.'
                            : undefined
                    }
                >
                    <div className="grid gap-4 md:grid-cols-2">
                        <TextField
                            label="Password"
                            type="password"
                            autoComplete="new-password"
                            required={!person}
                            value={data.password}
                            error={errors.password}
                            onChange={(value) => setData('password', value)}
                        />
                        <TextField
                            label="Confirm password"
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
                    {person ? 'Save user' : 'Create user'}
                </Button>
            </form>
        </Page>
    );
}

EditUser.layout = {
    breadcrumbs: [{ title: 'Users', href: index() }],
};
