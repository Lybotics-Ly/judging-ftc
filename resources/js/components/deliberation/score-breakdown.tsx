import { TriangleAlert } from 'lucide-react';
import { JudgeSheets } from '@/components/deliberation/judge-sheets';
import { ScoreHistory } from '@/components/deliberation/score-history';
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
import type { DeliberationAward, Ranking } from '@/types';
import { t } from '@/lib/i18n';

export function ScoreBreakdown({
    award,
    ranking,
}: {
    award: DeliberationAward;
    ranking: Ranking;
}) {
    const hasHighVariance = ranking.criteria.some(
        (criterion) => criterion.high_variance,
    );

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button
                    size="sm"
                    variant="ghost"
                    className="-me-2"
                    aria-label={t('Details for team :number', {
                        number: ranking.team_number,
                    })}
                >
                    {t('Details')}
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle className="px-6 leading-snug wrap-anywhere sm:ps-0">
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
                                    {criterion.high_variance && (
                                        <>
                                            <TriangleAlert
                                                aria-hidden
                                                className="ms-1.5 inline size-4 align-text-bottom text-red-700 dark:text-red-300"
                                            />
                                            <span className="sr-only">
                                                {t('Judge variance')}:{' '}
                                                {t('high')}
                                            </span>
                                        </>
                                    )}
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
                <JudgeSheets award={award} ranking={ranking} />
                {hasHighVariance && (
                    <p className="flex items-start gap-2 text-sm text-red-700 dark:text-red-300">
                        <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                        {t(
                            'Judges disagree on the highlighted criteria by more than 20% of the maximum score. Review them before deciding.',
                        )}
                    </p>
                )}
                <ScoreHistory
                    entries={award.history.filter(
                        ({ team_id }) => team_id === ranking.team_id,
                    )}
                />
            </DialogContent>
        </Dialog>
    );
}
