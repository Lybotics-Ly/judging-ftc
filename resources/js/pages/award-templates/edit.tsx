import { router, useForm } from '@inertiajs/react';
import { useFocusFirstError } from '@/hooks/use-focus-first-error';
import {
    CriteriaEditor,
    emptyCriterion,
} from '@/components/award-templates/criteria-editor';
import type { CriterionDraft } from '@/components/award-templates/criteria-editor';
import { ConfirmDialog } from '@/components/confirm-dialog';
import {
    CheckboxField,
    FormSection,
    TextareaField,
    TextField,
} from '@/components/fields';
import { Page } from '@/components/page';
import { Button } from '@/components/ui/button';
import { destroy, index, store, update } from '@/routes/award-templates';
import { t, tChoice } from '@/lib/i18n';

type EditableTemplate = {
    id: number;
    name: string;
    code: string;
    description: string | null;
    judging_guidelines: string | null;
    is_ranked: boolean;
    is_hierarchical: boolean;
    is_active: boolean;
    display_order: number;
    linked_awards: number;
    criteria: {
        id: number;
        name: string;
        description: string | null;
        weight: number;
        max_score: number;
    }[];
};

function toDrafts(template: EditableTemplate | null): CriterionDraft[] {
    if (!template) {
        return [emptyCriterion()];
    }

    return template.criteria.map((criterion) => ({
        key: String(criterion.id),
        id: criterion.id,
        name: criterion.name,
        description: criterion.description ?? '',
        weight: String(criterion.weight),
        max_score: String(criterion.max_score),
    }));
}

export default function EditAwardTemplate({
    template,
}: {
    template: EditableTemplate | null;
}) {
    const form = useForm({
        name: template?.name ?? '',
        code: template?.code ?? '',
        description: template?.description ?? '',
        judging_guidelines: template?.judging_guidelines ?? '',
        is_ranked: template?.is_ranked ?? true,
        is_hierarchical: template?.is_hierarchical ?? false,
        is_active: template?.is_active ?? true,
        display_order: String(template?.display_order ?? 0),
        criteria: toDrafts(template),
    });
    const { data, setData, processing } = form;
    const errors: Record<string, string | undefined> = form.errors;
    const formElement = useFocusFirstError(form.errors);

    const save = (confirmReset: boolean) => {
        form.transform((current) => ({
            ...current,
            confirm_reset: confirmReset,
        }));
        form.submit(template ? update(template.id) : store(), {
            preserveScroll: true,
            preserveState: 'errors',
        });
    };

    return (
        <Page
            narrow
            title={template ? t(template.name) : t('New award template')}
            description={
                template && template.linked_awards > 0
                    ? tChoice(
                          ':count open award follows this template and updates when you save.|:count open awards follow this template and update when you save.',
                          template.linked_awards,
                      )
                    : undefined
            }
            actions={
                template && (
                    <ConfirmDialog
                        destructive
                        trigger={
                            <Button variant="destructive">{t('Delete')}</Button>
                        }
                        title={t('Delete the :name template?', {
                            name: t(template.name),
                        })}
                        description={t(
                            'Awards already created from it keep their criteria and scores.',
                        )}
                        confirmLabel={t('Delete template')}
                        onConfirm={() => router.delete(destroy(template.id))}
                    />
                )
            }
        >
            <form
                ref={formElement}
                className="space-y-6"
                onSubmit={(event) => {
                    event.preventDefault();
                    save(false);
                }}
            >
                <FormSection title={t('Template details')}>
                    <div className="grid gap-4 md:grid-cols-2">
                        <TextField
                            label={t('Name')}
                            required
                            value={data.name}
                            error={errors.name}
                            onChange={(value) => setData('name', value)}
                        />
                        <TextField
                            label={t('Code')}
                            required
                            hint={t('Unique, for example inspire')}
                            value={data.code}
                            error={errors.code}
                            onChange={(value) => setData('code', value)}
                        />
                        <TextareaField
                            className="md:col-span-2"
                            label={t('Description')}
                            value={data.description}
                            error={errors.description}
                            onChange={(value) => setData('description', value)}
                        />
                        <TextareaField
                            className="md:col-span-2"
                            label={t('Judging guidelines')}
                            value={data.judging_guidelines}
                            error={errors.judging_guidelines}
                            onChange={(value) =>
                                setData('judging_guidelines', value)
                            }
                        />
                        <CheckboxField
                            label={t('Ranked')}
                            hint={t(
                                'Has 1st, 2nd and 3rd places. Otherwise it has one winner.',
                            )}
                            checked={data.is_ranked}
                            onChange={(value) => setData('is_ranked', value)}
                        />
                        <CheckboxField
                            label={t('Hierarchical')}
                            hint={t('Marks awards like Inspire.')}
                            checked={data.is_hierarchical}
                            onChange={(value) =>
                                setData('is_hierarchical', value)
                            }
                        />
                        <CheckboxField
                            label={t('Active')}
                            hint={t(
                                'Inactive templates cannot be added to events.',
                            )}
                            checked={data.is_active}
                            onChange={(value) => setData('is_active', value)}
                        />
                        <TextField
                            label={t('Display order')}
                            type="number"
                            required
                            min={0}
                            hint={t('Lower numbers come first.')}
                            value={data.display_order}
                            error={errors.display_order}
                            onChange={(value) =>
                                setData('display_order', value)
                            }
                        />
                    </div>
                </FormSection>
                <FormSection
                    title={t('Criteria')}
                    description={
                        data.criteria.length === 0
                            ? t(
                                  'Inspire has no criteria: it is chosen from the results of the other awards. If you add criteria, judges score it like any other award.',
                              )
                            : t(
                                  'Judges score each criterion. Weights must add up to 100%.',
                              )
                    }
                >
                    <CriteriaEditor
                        criteria={data.criteria}
                        errors={errors}
                        canBeEmpty={template?.criteria.length === 0}
                        onChange={(criteria) => setData('criteria', criteria)}
                    />
                </FormSection>
                <Button disabled={processing}>
                    {template ? t('Save template') : t('Create template')}
                </Button>
            </form>
            <ConfirmDialog
                destructive
                open={errors.confirm_reset !== undefined}
                onOpenChange={(open) => !open && form.clearErrors()}
                title={t('Delete existing scores?')}
                description={errors.confirm_reset}
                confirmLabel={t('Save and delete scores')}
                onConfirm={() => save(true)}
                onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    formElement.current
                        ?.querySelector<HTMLElement>(
                            'button:not([type="button"])',
                        )
                        ?.focus();
                }}
            />
        </Page>
    );
}

EditAwardTemplate.layout = {
    breadcrumbs: [{ title: t('Award templates'), href: index() }],
};
