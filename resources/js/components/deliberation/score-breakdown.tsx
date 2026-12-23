import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { Ranking } from '@/types';

export function ScoreBreakdown({ ranking }: { ranking: Ranking }) {
    const hasHighVariance = ranking.criteria.some(
        (criterion) => criterion.high_variance,
    );

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button size="sm" variant="ghost">
                    Details
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>
                        #{ranking.team_number} <bdi>{ranking.team_name}</bdi>
                    </DialogTitle>
                    <DialogDescription>
                        Final score {ranking.weighted_score.toFixed(4)} out of 1
                    </DialogDescription>
                </DialogHeader>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Criterion</TableHead>
                            <TableHead className="text-right">Weight</TableHead>
                            <TableHead className="text-right">
                                Average
                            </TableHead>
                            <TableHead className="text-right">
                                Contribution
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody className="tabular-nums">
                        {ranking.criteria.map((criterion) => (
                            <TableRow key={criterion.id}>
                                <TableCell dir="auto">
                                    {criterion.name}
                                </TableCell>
                                <TableCell className="text-right">
                                    {criterion.weight}%
                                </TableCell>
                                <TableCell className="text-right">
                                    {criterion.average === null
                                        ? 'Not scored'
                                        : `${criterion.average.toFixed(2)} / ${criterion.max_score}`}
                                </TableCell>
                                <TableCell className="text-right font-medium">
                                    {criterion.contribution.toFixed(4)}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Judge</TableHead>
                            {ranking.criteria.map((criterion) => (
                                <TableHead
                                    key={criterion.id}
                                    className="py-2 text-center text-xs whitespace-normal"
                                >
                                    {criterion.name}
                                </TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody className="tabular-nums">
                        {ranking.judges.map((judge) => (
                            <TableRow key={judge.id}>
                                <TableCell dir="auto">{judge.name}</TableCell>
                                {ranking.criteria.map((criterion) => (
                                    <TableCell
                                        key={criterion.id}
                                        className={cn(
                                            'text-center',
                                            criterion.high_variance &&
                                                'bg-red-50 dark:bg-red-950/40',
                                        )}
                                    >
                                        {judge.scores[criterion.id] ?? '–'}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                {hasHighVariance && (
                    <p className="flex items-start gap-2 text-sm text-red-700 dark:text-red-300">
                        <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                        Judges disagree on the highlighted criteria by more than
                        20% of the maximum score. Review them before deciding.
                    </p>
                )}
            </DialogContent>
        </Dialog>
    );
}
