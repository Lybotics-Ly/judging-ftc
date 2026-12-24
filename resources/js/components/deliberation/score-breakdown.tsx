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
import { t } from '@/lib/i18n';

export function ScoreBreakdown({ ranking }: { ranking: Ranking }) {
    const hasHighVariance = ranking.criteria.some(
        (criterion) => criterion.high_variance,
    );

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button size="sm" variant="ghost">
                    {t('Details')}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>
                        #{ranking.team_number} <bdi>{ranking.team_name}</bdi>
                    </DialogTitle>
                    <DialogDescription>
                        {t('Final score :score out of 1', {
                            score: ranking.weighted_score.toFixed(4),
                        })}
                    </DialogDescription>
                </DialogHeader>
                <Table stacked>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('Criterion')}</TableHead>
                            <TableHead className="text-end">
                                {t('Weight')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('Average')}
                            </TableHead>
                            <TableHead className="text-end">
                                {t('Contribution')}
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody className="tabular-nums">
                        {ranking.criteria.map((criterion) => (
                            <TableRow key={criterion.id}>
                                <TableCell dir="auto" className="font-medium">
                                    {t(criterion.name)}
                                </TableCell>
                                <TableCell
                                    label={t('Weight')}
                                    className="text-end"
                                >
                                    {criterion.weight}%
                                </TableCell>
                                <TableCell
                                    label={t('Average')}
                                    className="text-end"
                                >
                                    {criterion.average === null ? (
                                        t('Not scored')
                                    ) : (
                                        <bdi dir="ltr">
                                            {criterion.average.toFixed(2)} /{' '}
                                            {criterion.max_score}
                                        </bdi>
                                    )}
                                </TableCell>
                                <TableCell
                                    label={t('Contribution')}
                                    className="text-end font-medium"
                                >
                                    {criterion.contribution.toFixed(4)}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                <Table stacked>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('Judge')}</TableHead>
                            {ranking.criteria.map((criterion) => (
                                <TableHead
                                    key={criterion.id}
                                    className="py-2 text-center text-xs whitespace-normal"
                                >
                                    {t(criterion.name)}
                                </TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody className="tabular-nums">
                        {ranking.judges.map((judge) => (
                            <TableRow key={judge.id}>
                                <TableCell dir="auto" className="font-medium">
                                    {judge.name}
                                </TableCell>
                                {ranking.criteria.map((criterion) => (
                                    <TableCell
                                        key={criterion.id}
                                        label={t(criterion.name)}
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
                        {t(
                            'Judges disagree on the highlighted criteria by more than 20% of the maximum score. Review them before deciding.',
                        )}
                    </p>
                )}
            </DialogContent>
        </Dialog>
    );
}
