import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { CheckboxField, FormSection } from '@/components/fields';
import { awardStatusTone, ToneBadge } from '@/components/tone-badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { toastErrors } from '@/lib/feedback';
import { edit } from '@/routes/awards';
import { initializeAwards } from '@/routes/events';
import { edit as editAssignments } from '@/routes/events/assignments';
import type { AwardStatus } from '@/types';
import { formatList, t, tChoice } from '@/lib/i18n';

export type EventAward = {
    id: number;
    name: string;
    criteria_count: number;
    judges_count: number;
    is_chosen_from_other_awards: boolean;
    status: AwardStatus;
};

export type TemplateOption = {
    id: number;
    name: string;
    description: string | null;
};

export function EventAwards({
    eventId,
    awards,
    templates,
}: {
    eventId: number;
    awards: EventAward[];
    templates: TemplateOption[];
}) {
    return (
        <FormSection
            title={t('Awards')}
            description={t(
                'Awards are copied from templates with their judging criteria.',
            )}
        >
            {awards.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    {t('This event has no awards')}
                </p>
            ) : (
                <ul className="divide-y">
                    {awards.map((award) => (
                        <li
                            key={award.id}
                            className="flex items-center justify-between gap-4 py-2.5 text-sm"
                        >
                            <div className="min-w-0 wrap-anywhere">
                                <Link
                                    href={edit(award.id)}
                                    className="relative font-medium hover:underline pointer-coarse:after:absolute pointer-coarse:after:-inset-x-2 pointer-coarse:after:-inset-y-3.5"
                                >
                                    <bdi>{t(award.name)}</bdi>
                                </Link>
                                <div className="text-muted-foreground">
                                    {award.is_chosen_from_other_awards
                                        ? t('Chosen from the other awards')
                                        : formatList([
                                              tChoice(
                                                  ':count criterion|:count criteria',
                                                  award.criteria_count,
                                              ),
                                              tChoice(
                                                  ':count judge|:count judges',
                                                  award.judges_count,
                                              ),
                                          ])}
                                </div>
                            </div>
                            <ToneBadge tone={awardStatusTone[award.status]}>
                                {t(award.status)}
                            </ToneBadge>
                        </li>
                    ))}
                </ul>
            )}
            {(awards.length > 0 || templates.length > 0) && (
                <div className="flex flex-wrap gap-2">
                    {awards.length > 0 && (
                        <Button variant="outline" asChild>
                            <Link href={editAssignments(eventId)}>
                                {t('Assign judges to awards')}
                            </Link>
                        </Button>
                    )}
                    {templates.length > 0 && (
                        <AddAwardsDialog
                            eventId={eventId}
                            templates={templates}
                        />
                    )}
                </div>
            )}
        </FormSection>
    );
}

function AddAwardsDialog({
    eventId,
    templates,
}: {
    eventId: number;
    templates: TemplateOption[];
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [isAdding, setIsAdding] = useState(false);
    const [excluded, setExcluded] = useState<number[]>([]);
    const selected = templates.filter(({ id }) => !excluded.includes(id));

    const add = () =>
        router.post(
            initializeAwards(eventId),
            { template_ids: selected.map(({ id }) => id) },
            {
                preserveScroll: true,
                onStart: () => setIsAdding(true),
                onSuccess: () => setIsOpen(false),
                onError: toastErrors,
                onFinish: () => setIsAdding(false),
            },
        );

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button>{t('Add awards from templates')}</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('Add awards from templates')}</DialogTitle>
                    <DialogDescription>
                        {t('Templates this event already uses are not listed.')}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                    {templates.map((template) => (
                        <CheckboxField
                            key={template.id}
                            className="wrap-anywhere"
                            label={t(template.name)}
                            hint={
                                template.description
                                    ? t(template.description)
                                    : undefined
                            }
                            checked={!excluded.includes(template.id)}
                            onChange={(checked) =>
                                setExcluded((current) =>
                                    checked
                                        ? current.filter(
                                              (id) => id !== template.id,
                                          )
                                        : [...current, template.id],
                                )
                            }
                        />
                    ))}
                </div>
                <DialogFooter>
                    <Button
                        disabled={selected.length === 0 || isAdding}
                        onClick={add}
                    >
                        {tChoice(
                            'Add :count award|Add :count awards',
                            selected.length,
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
