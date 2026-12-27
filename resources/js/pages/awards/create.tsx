import { useForm, usePage } from '@inertiajs/react';
import { FormSection, SelectField, TextField } from '@/components/fields';
import { EmptyState, Page } from '@/components/page';
import { useFocusFirstError } from '@/hooks/use-focus-first-error';
import { Button } from '@/components/ui/button';
import { index, store } from '@/routes/awards';
import type { NamedOption } from '@/types';
import { t } from '@/lib/i18n';

export default function CreateAward({
    events,
    templates,
}: {
    events: NamedOption[];
    templates: NamedOption[];
}) {
    const { auth } = usePage().props;
    const { data, setData, errors, processing, submit } = useForm({
        event_id: events.length === 1 ? String(events[0].id) : '',
        award_template_id: '',
        name: '',
    });
    const form = useFocusFirstError(errors);

    return (
        <Page
            narrow
            title={t('New award')}
            description={t(
                'To add all standard awards at once, use the event page.',
            )}
        >
            {events.length === 0 ? (
                <EmptyState title={t('No events yet')}>
                    {auth.user.role === 'super_admin'
                        ? t('Create an event to start.')
                        : t('A super admin has to add you to an event first.')}
                </EmptyState>
            ) : (
                <form
                    ref={form}
                    onSubmit={(event) => {
                        event.preventDefault();
                        submit(store());
                    }}
                >
                    <FormSection
                        title={t('Award details')}
                        description={t(
                            'The judging criteria are copied from the template.',
                        )}
                    >
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <SelectField
                                label={t('Event')}
                                placeholder={t('Choose an event')}
                                value={data.event_id}
                                options={events.map(toOption)}
                                error={errors.event_id}
                                onChange={(value) => setData('event_id', value)}
                            />
                            <SelectField
                                label={t('Template')}
                                placeholder={
                                    templates.length === 0
                                        ? t('No templates found')
                                        : t('Choose a template')
                                }
                                disabled={templates.length === 0}
                                value={data.award_template_id}
                                options={templates.map(toOption)}
                                error={errors.award_template_id}
                                onChange={(value) =>
                                    setData('award_template_id', value)
                                }
                            />
                            <TextField
                                label={t('Name')}
                                hint={t(
                                    'Leave empty to use the template name.',
                                )}
                                value={data.name}
                                error={errors.name}
                                onChange={(value) => setData('name', value)}
                            />
                        </div>
                        <Button disabled={processing}>
                            {t('Create award')}
                        </Button>
                    </FormSection>
                </form>
            )}
        </Page>
    );
}

function toOption({ id, name }: NamedOption) {
    return { value: String(id), label: t(name) };
}

CreateAward.layout = {
    breadcrumbs: [{ title: t('Awards'), href: index() }],
};
