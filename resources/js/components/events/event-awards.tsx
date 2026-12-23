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

export type EventAward = {
    id: number;
    name: string;
    criteria_count: number;
    judges_count: number;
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
            title="Awards"
            description="Awards are copied from templates with their judging criteria."
        >
            <ul className="divide-y">
                {awards.map((award) => (
                    <li
                        key={award.id}
                        className="flex items-center justify-between gap-4 py-2.5 text-sm"
                    >
                        <div>
                            <Link
                                href={edit(award.id)}
                                className="font-medium hover:underline"
                            >
                                <bdi>{award.name}</bdi>
                            </Link>
                            <div className="text-muted-foreground">
                                {award.criteria_count} criteria,{' '}
                                {award.judges_count} judges
                            </div>
                        </div>
                        <ToneBadge tone={awardStatusTone[award.status]}>
                            {award.status}
                        </ToneBadge>
                    </li>
                ))}
            </ul>
            <div className="flex flex-wrap gap-2">
                {awards.length > 0 && (
                    <Button variant="outline" asChild>
                        <Link href={editAssignments(eventId)}>
                            Assign judges to awards
                        </Link>
                    </Button>
                )}
                {templates.length > 0 && (
                    <AddAwardsDialog eventId={eventId} templates={templates} />
                )}
            </div>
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
    const [excluded, setExcluded] = useState<number[]>([]);
    const selected = templates.filter(({ id }) => !excluded.includes(id));

    const add = () =>
        router.post(
            initializeAwards(eventId),
            { template_ids: selected.map(({ id }) => id) },
            {
                preserveScroll: true,
                onSuccess: () => setIsOpen(false),
                onError: toastErrors,
            },
        );

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button>Add awards from templates</Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Add awards from templates</DialogTitle>
                    <DialogDescription>
                        Templates this event already uses are not listed.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                    {templates.map((template) => (
                        <CheckboxField
                            key={template.id}
                            label={template.name}
                            hint={template.description ?? undefined}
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
                    <Button disabled={selected.length === 0} onClick={add}>
                        Add {selected.length} awards
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
