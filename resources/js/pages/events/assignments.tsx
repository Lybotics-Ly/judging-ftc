import { Link, router } from '@inertiajs/react';
import { Check, X } from 'lucide-react';
import { EmptyState, Page } from '@/components/page';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { toastErrors } from '@/lib/feedback';
import { edit, index } from '@/routes/events';
import { update } from '@/routes/events/assignments';
import type { NamedOption } from '@/types';
import { t } from '@/lib/i18n';

type AssignedAward = NamedOption & { code: string; judge_ids: number[] };

export default function Assignments({
    event,
    judges,
    awards,
}: {
    event: NamedOption;
    judges: NamedOption[];
    awards: AssignedAward[];
}) {
    const awardIds = awards.map(({ id }) => id);
    const judgeIds = judges.map(({ id }) => id);

    const setAssigned = (
        award_ids: number[],
        judge_ids: number[],
        assigned: boolean,
    ) =>
        router.put(
            update(event.id),
            { award_ids, judge_ids, assigned },
            {
                preserveScroll: true,
                preserveState: true,
                onError: toastErrors,
            },
        );

    const assignedJudges = (award: AssignedAward) =>
        award.judge_ids.filter((id) => judgeIds.includes(id));

    return (
        <Page
            title={t('Judge assignments')}
            description={
                <Link href={edit(event.id)} className="hover:underline">
                    <bdi>{event.name}</bdi>
                </Link>
            }
        >
            {judges.length === 0 || awards.length === 0 ? (
                <EmptyState
                    title={
                        judges.length === 0
                            ? t('This event has no judges who can score')
                            : t('This event has no awards')
                    }
                >
                    <Link href={edit(event.id)} className="underline">
                        {t('Add them on the event page')}
                    </Link>
                </EmptyState>
            ) : (
                <div className="overflow-hidden rounded-xl border">
                    <Table stacked>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="sticky start-0 z-10 bg-background">
                                    {t('Award')}
                                </TableHead>
                                {judges.map((judge) => (
                                    <TableHead
                                        key={judge.id}
                                        className="min-w-28 py-2 text-center whitespace-normal"
                                    >
                                        <bdi>{judge.name}</bdi>
                                        <AllOrNone
                                            subject={judge.name}
                                            onChange={(assigned) =>
                                                setAssigned(
                                                    awardIds,
                                                    [judge.id],
                                                    assigned,
                                                )
                                            }
                                        />
                                    </TableHead>
                                ))}
                                <TableHead className="text-end">
                                    {t('Judges')}
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {awards.map((award) => (
                                <TableRow key={award.id}>
                                    <TableCell className="sticky start-0 z-10 bg-background">
                                        <div className="flex items-center justify-between gap-3">
                                            <span
                                                className="font-medium"
                                                dir="auto"
                                            >
                                                {t(award.name)}
                                            </span>
                                            <AllOrNone
                                                subject={t(award.name)}
                                                onChange={(assigned) =>
                                                    setAssigned(
                                                        [award.id],
                                                        judgeIds,
                                                        assigned,
                                                    )
                                                }
                                            />
                                        </div>
                                    </TableCell>
                                    {judges.map((judge) => (
                                        <TableCell
                                            key={judge.id}
                                            label={judge.name}
                                            className="text-center"
                                        >
                                            <Checkbox
                                                className="size-6"
                                                aria-label={t(
                                                    ':judge judges :award',
                                                    {
                                                        judge: judge.name,
                                                        award: t(award.name),
                                                    },
                                                )}
                                                checked={award.judge_ids.includes(
                                                    judge.id,
                                                )}
                                                onCheckedChange={(state) =>
                                                    setAssigned(
                                                        [award.id],
                                                        [judge.id],
                                                        state === true,
                                                    )
                                                }
                                            />
                                        </TableCell>
                                    ))}
                                    <TableCell
                                        label={t('Judges')}
                                        className="text-end tabular-nums"
                                    >
                                        <bdi dir="ltr">
                                            {assignedJudges(award).length} /{' '}
                                            {judges.length}
                                        </bdi>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
        </Page>
    );
}

function AllOrNone({
    subject,
    onChange,
}: {
    subject: string;
    onChange: (assigned: boolean) => void;
}) {
    return (
        <span className="inline-flex justify-center">
            <Button
                variant="ghost"
                size="icon"
                className="size-7"
                title={t('Assign all')}
                aria-label={t('Assign all for :subject', { subject })}
                onClick={() => onChange(true)}
            >
                <Check />
            </Button>
            <Button
                variant="ghost"
                size="icon"
                className="size-7"
                title={t('Remove all')}
                aria-label={t('Remove all for :subject', { subject })}
                onClick={() => onChange(false)}
            >
                <X />
            </Button>
        </span>
    );
}

Assignments.layout = {
    breadcrumbs: [{ title: t('Events'), href: index() }],
};
