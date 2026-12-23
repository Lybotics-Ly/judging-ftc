import { useForm } from '@inertiajs/react';
import { FormSection, SelectField, TextField } from '@/components/fields';
import { Page } from '@/components/page';
import { Button } from '@/components/ui/button';
import { index, store } from '@/routes/awards';
import type { NamedOption } from '@/types';

export default function CreateAward({
    events,
    templates,
}: {
    events: NamedOption[];
    templates: NamedOption[];
}) {
    const { data, setData, errors, processing, submit } = useForm({
        event_id: events.length === 1 ? String(events[0].id) : '',
        award_template_id: '',
        name: '',
    });

    return (
        <Page
            narrow
            title="New award"
            description="To add all standard awards at once, use the event page."
        >
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    submit(store());
                }}
            >
                <FormSection
                    title="Award details"
                    description="The judging criteria are copied from the template."
                >
                    <div className="grid gap-4 md:grid-cols-2">
                        <SelectField
                            label="Event"
                            placeholder="Choose an event"
                            value={data.event_id}
                            options={events.map(toOption)}
                            error={errors.event_id}
                            onChange={(value) => setData('event_id', value)}
                        />
                        <SelectField
                            label="Template"
                            placeholder="Choose a template"
                            value={data.award_template_id}
                            options={templates.map(toOption)}
                            error={errors.award_template_id}
                            onChange={(value) =>
                                setData('award_template_id', value)
                            }
                        />
                        <TextField
                            label="Name"
                            hint="Leave empty to use the template name."
                            value={data.name}
                            error={errors.name}
                            onChange={(value) => setData('name', value)}
                        />
                    </div>
                    <Button disabled={processing}>Create award</Button>
                </FormSection>
            </form>
        </Page>
    );
}

function toOption({ id, name }: NamedOption) {
    return { value: String(id), label: name };
}

CreateAward.layout = {
    breadcrumbs: [{ title: 'Awards', href: index() }],
};
