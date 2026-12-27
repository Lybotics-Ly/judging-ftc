import { Link, router } from '@inertiajs/react';
import { toast } from 'sonner';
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
import { cn } from '@/lib/utils';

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
        router
            .optimistic<{ awards: AssignedAward[] }>((props) => ({
                awards: props.awards.map((award) => {
                    if (!award_ids.includes(award.id)) {
                        return award;
                    }

                    const others = award.judge_ids.filter(
                        (id) => !judge_ids.includes(id),
                    );

                    return {
                        ...award,
                        judge_ids: assigned
                            ? [...others, ...judge_ids]
                            : others,
                    };
                }),
            }))
            .put(
                update(event.id),
                { award_ids, judge_ids, assigned },
                {
                    preserveScroll: true,
                    preserveState: true,
                    onError: toastErrors,
                    onNetworkError: () => {
                        toast.error(
                            t(
                                'The change was not saved. Check your connection and try again.',
                            ),
                        );

                        return false;
                    },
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
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="sticky start-0 z-10 bg-background py-3.5 align-bottom">
                                    {t('Award')}
                                </TableHead>
                                {judges.map((judge) => (
                                    <TableHead
                                        key={judge.id}
                                        className="min-w-28 py-2 align-bottom whitespace-normal max-lg:flex max-lg:w-full max-lg:items-center max-lg:justify-between max-lg:gap-3 lg:text-center"
                                    >
                                        <span className="min-w-0 wrap-break-word text-foreground lg:block">
                                            <bdi>{judge.name}</bdi>
                                        </span>
                                        <AllOrNone
                                            className="lg:mt-1 lg:flex-col"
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
                                <TableHead className="py-3.5 text-end align-bottom">
                                    {t('Judges')}
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {awards.map((award) => (
                                <TableRow
                                    key={award.id}
                                    className="group max-lg:grid-cols-2"
                                >
                                    <TableCell className="sticky start-0 z-10 bg-background transition-colors group-hover:bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))] max-lg:static max-lg:col-span-full max-lg:bg-transparent!">
                                        <div className="flex items-center justify-between gap-3">
                                            <span
                                                className="min-w-0 font-medium wrap-break-word lg:min-w-30"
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
                                            className="text-center max-lg:relative max-lg:min-h-11 max-lg:flex-nowrap! max-lg:justify-start! max-lg:gap-3! max-lg:before:order-1 max-lg:before:min-w-0 max-lg:before:wrap-break-word"
                                        >
                                            <Checkbox
                                                className="size-6 align-middle max-lg:static max-lg:after:absolute max-lg:after:inset-0!"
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
    className,
    onChange,
}: {
    subject: string;
    className?: string;
    onChange: (assigned: boolean) => void;
}) {
    return (
        <span
            className={cn(
                'inline-flex shrink-0 items-center text-muted-foreground max-lg:-me-2',
                className,
            )}
        >
            <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs pointer-coarse:min-h-11"
                aria-label={t('Assign all for :subject', { subject })}
                onClick={() => onChange(true)}
            >
                {t('Assign all')}
            </Button>
            <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs pointer-coarse:min-h-11"
                aria-label={t('Remove all for :subject', { subject })}
                onClick={() => onChange(false)}
            >
                {t('Remove all')}
            </Button>
        </span>
    );
}

Assignments.layout = {
    breadcrumbs: [{ title: t('Events'), href: index() }],
};
