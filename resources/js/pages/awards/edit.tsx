import { Link, router, useForm } from '@inertiajs/react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import {
    CheckboxField,
    FormSection,
    TextareaField,
    TextField,
} from '@/components/fields';
import { Page } from '@/components/page';
import { Button } from '@/components/ui/button';
import { toastErrors } from '@/lib/feedback';
import { edit as editTemplate } from '@/routes/award-templates';
import { destroy, index, update } from '@/routes/awards';
import { index as deliberation } from '@/routes/deliberation';
import { edit as editEvent } from '@/routes/events';
import { update as updateAssignments } from '@/routes/events/assignments';
import type { NamedOption } from '@/types';
import { t, tChoice } from '@/lib/i18n';

type EditableAward = {
    id: number;
    name: string;
    code: string;
    description: string | null;
    is_ranked: boolean;
    is_hierarchical: boolean;
    is_locked: boolean;
    is_finalized: boolean;
    is_chosen_from_other_awards: boolean;
    event: NamedOption;
    template: NamedOption | null;
    judge_ids: number[];
    criteria: {
        id: number;
        name: string;
        description: string | null;
        weight: string;
        max_score: number;
    }[];
};

export default function EditAward({
    award,
    judges,
    can,
}: {
    award: EditableAward;
    judges: { id: number; name: string; email: string }[];
    can: { delete: boolean; deliberate: boolean };
}) {
    const setAssigned = (judgeId: number, assigned: boolean) =>
        router
            .optimistic<{ award: EditableAward }>((props) => {
                const others = props.award.judge_ids.filter(
                    (id) => id !== judgeId,
                );

                return {
                    award: {
                        ...props.award,
                        judge_ids: assigned ? [...others, judgeId] : others,
                    },
                };
            })
            .put(
                updateAssignments(award.event.id),
                {
                    award_ids: [award.id],
                    judge_ids: [judgeId],
                    assigned,
                },
                {
                    preserveScroll: true,
                    preserveState: true,
                    onError: toastErrors,
                },
            );

    return (
        <Page
            narrow
            title={t(award.name)}
            description={<bdi>{award.event.name}</bdi>}
            actions={
                <>
                    {can.deliberate && (
                        <Button variant="outline" asChild>
                            <Link
                                href={deliberation({
                                    query: {
                                        event: award.event.id,
                                        award: award.id,
                                    },
                                })}
                            >
                                {t('Rankings')}
                            </Link>
                        </Button>
                    )}
                    {can.delete && (
                        <ConfirmDialog
                            destructive
                            trigger={
                                <Button variant="destructive">
                                    {t('Delete')}
                                </Button>
                            }
                            title={t('Delete :name?', { name: t(award.name) })}
                            description={t(
                                'This deletes its criteria, scores and winners. It cannot be undone.',
                            )}
                            confirmLabel={t('Delete award')}
                            onConfirm={() => router.delete(destroy(award.id))}
                        />
                    )}
                </>
            }
        >
            <AwardForm award={award} canChangeStatus={can.deliberate} />
            {award.is_chosen_from_other_awards ? (
                <FormSection
                    title={t('Chosen from the other awards')}
                    description={t(
                        'Judges do not score this award. Its page under Rankings shows the strongest teams across the other awards.',
                    )}
                >
                    {null}
                </FormSection>
            ) : (
                <>
                    <FormSection
                        title={t('Judges')}
                        description={t(
                            'Only judges who can score in this event are listed.',
                        )}
                    >
                        {judges.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                {t('This event has no judges yet.')}{' '}
                                <Link
                                    href={editEvent(award.event.id)}
                                    className="text-foreground underline"
                                >
                                    {t('Add them on the event page')}
                                </Link>
                            </p>
                        ) : (
                            <div
                                role="group"
                                aria-label={t('Judges')}
                                className="grid gap-x-4 gap-y-3 md:grid-cols-2"
                            >
                                {judges.map((judge) => (
                                    <CheckboxField
                                        key={judge.id}
                                        className="wrap-anywhere"
                                        label={judge.name}
                                        hint={judge.email}
                                        checked={award.judge_ids.includes(
                                            judge.id,
                                        )}
                                        onChange={(assigned) =>
                                            setAssigned(judge.id, assigned)
                                        }
                                    />
                                ))}
                            </div>
                        )}
                    </FormSection>
                    <FormSection title={t('Criteria')}>
                        {award.criteria.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                {tChoice(':count criterion|:count criteria', 0)}
                            </p>
                        ) : (
                            <ul className="divide-y text-sm">
                                {award.criteria.map((criterion) => (
                                    <li
                                        key={criterion.id}
                                        className="flex justify-between gap-4 py-2.5"
                                    >
                                        <div className="min-w-0 wrap-anywhere">
                                            <div className="font-medium">
                                                <bdi>{t(criterion.name)}</bdi>
                                            </div>
                                            {criterion.description && (
                                                <div className="text-muted-foreground">
                                                    <bdi>
                                                        {t(
                                                            criterion.description,
                                                        )}
                                                    </bdi>
                                                </div>
                                            )}
                                        </div>
                                        <div className="shrink-0 text-end tabular-nums">
                                            {Number(criterion.weight)}%
                                            <div className="text-muted-foreground">
                                                {t('max :max', {
                                                    max: criterion.max_score,
                                                })}
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                        {award.template && (
                            <p className="text-sm wrap-anywhere text-muted-foreground">
                                {t('Criteria come from this template:')}{' '}
                                <Link
                                    href={editTemplate(award.template.id)}
                                    className="text-foreground underline"
                                >
                                    <bdi>{t(award.template.name)}</bdi>
                                </Link>
                            </p>
                        )}
                    </FormSection>
                </>
            )}
        </Page>
    );
}

function AwardForm({
    award,
    canChangeStatus,
}: {
    award: EditableAward;
    canChangeStatus: boolean;
}) {
    const { data, setData, errors, processing, submit } = useForm({
        name: award.name,
        code: award.code,
        description: award.description ?? '',
        is_ranked: award.is_ranked,
        is_hierarchical: award.is_hierarchical,
        is_locked: award.is_locked,
        is_finalized: award.is_finalized,
    });

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                submit(update(award.id), { preserveScroll: true });
            }}
        >
            <FormSection title={t('Award details')}>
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
                        onChange={(value) => setData('is_hierarchical', value)}
                    />
                    <CheckboxField
                        label={t('Locked')}
                        hint={t('Judges cannot score a locked award.')}
                        disabled={!canChangeStatus}
                        checked={data.is_locked}
                        error={errors.is_locked}
                        onChange={(value) =>
                            setData({
                                ...data,
                                is_locked: value,
                                is_finalized: value && data.is_finalized,
                            })
                        }
                    />
                    <CheckboxField
                        label={t('Finalized')}
                        hint={t('The award must be locked first.')}
                        disabled={!canChangeStatus || !data.is_locked}
                        checked={data.is_finalized}
                        error={errors.is_finalized}
                        onChange={(value) => setData('is_finalized', value)}
                    />
                </div>
                <Button disabled={processing}>{t('Save award')}</Button>
            </FormSection>
        </form>
    );
}

EditAward.layout = {
    breadcrumbs: [{ title: t('Awards'), href: index() }],
};
