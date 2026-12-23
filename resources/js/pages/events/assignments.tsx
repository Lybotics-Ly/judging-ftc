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
            title="Judge assignments"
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
                            ? 'This event has no judges who can score'
                            : 'This event has no awards'
                    }
                >
                    <Link href={edit(event.id)} className="underline">
                        Add them on the event page
                    </Link>
                </EmptyState>
            ) : (
                <div className="overflow-hidden rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="sticky left-0 z-10 bg-background">
                                    Award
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
                                <TableHead className="text-right">
                                    Judges
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {awards.map((award) => (
                                <TableRow key={award.id}>
                                    <TableCell className="sticky left-0 z-10 bg-background">
                                        <div className="flex items-center justify-between gap-3">
                                            <span
                                                className="font-medium"
                                                dir="auto"
                                            >
                                                {award.name}
                                            </span>
                                            <AllOrNone
                                                subject={award.name}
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
                                            className="text-center"
                                        >
                                            <Checkbox
                                                className="size-6"
                                                aria-label={`${judge.name} judges ${award.name}`}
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
                                    <TableCell className="text-right tabular-nums">
                                        {assignedJudges(award).length} /{' '}
                                        {judges.length}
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
                title="Assign all"
                aria-label={`Assign all for ${subject}`}
                onClick={() => onChange(true)}
            >
                <Check />
            </Button>
            <Button
                variant="ghost"
                size="icon"
                className="size-7"
                title="Remove all"
                aria-label={`Remove all for ${subject}`}
                onClick={() => onChange(false)}
            >
                <X />
            </Button>
        </span>
    );
}

Assignments.layout = {
    breadcrumbs: [{ title: 'Events', href: index() }],
};
