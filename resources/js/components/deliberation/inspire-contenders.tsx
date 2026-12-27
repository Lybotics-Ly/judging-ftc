import { WinnerButtons } from '@/components/deliberation/winner-buttons';
import { ToneBadge } from '@/components/tone-badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { t } from '@/lib/i18n';
import type { DeliberationAward, InspireCategory, Ranking } from '@/types';

const STRONG_RANK = 3;

const categories: { id: InspireCategory; label: string }[] = [
    { id: 'robot', label: t('Best robot award') },
    { id: 'team', label: t('Best team award') },
    { id: 'think', label: t('Think Award') },
];

export function InspireContenders({ award }: { award: DeliberationAward }) {
    return (
        <>
            <section className="space-y-2 rounded-xl border p-4 text-sm">
                <h2 className="font-medium">{t('How Inspire is chosen')}</h2>
                <p className="text-muted-foreground">
                    {t(
                        'Judges do not score Inspire. A winner must be a strong contender in all three: a robot award (Control, Design, Innovate), a team award (Connect, Reach, Sustain) and Think. Teams with the best ranks across the three come first.',
                    )}
                </p>
                <p className="text-muted-foreground">
                    {t(
                        'Check these yourself: the team submitted a portfolio, is positive and inclusive, and can share its experience with the judges.',
                    )}
                </p>
            </section>
            {award.rankings.length > 0 && (
                <div className="overflow-hidden rounded-xl border">
                    <Table stacked>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('Order')}</TableHead>
                                <TableHead>{t('Team')}</TableHead>
                                {categories.map(({ id, label }) => (
                                    <TableHead key={id}>{label}</TableHead>
                                ))}
                                <TableHead className="text-end">
                                    {t('Winner')}
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {award.rankings.map((ranking) => (
                                <ContenderRow
                                    key={ranking.team_id}
                                    {...{ award, ranking }}
                                />
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
        </>
    );
}

function ContenderRow({
    award,
    ranking,
}: {
    award: DeliberationAward;
    ranking: Ranking;
}) {
    return (
        <TableRow>
            <TableCell label={t('Order')} className="tabular-nums">
                {ranking.rank}
                {ranking.is_tied && (
                    <span className="ms-2 text-xs text-muted-foreground">
                        {t('tied')}
                    </span>
                )}
            </TableCell>
            <TableCell>
                <div className="font-medium tabular-nums">
                    #{ranking.team_number}
                    {ranking.is_rookie && (
                        <ToneBadge tone="info" className="ms-2">
                            {t('Rookie')}
                        </ToneBadge>
                    )}
                </div>
                <div className="text-muted-foreground" dir="auto">
                    {ranking.team_name}
                </div>
                {ranking.other_win && (
                    <ToneBadge tone="warning" className="mt-1">
                        {t('Already won :award', {
                            award: t(ranking.other_win.award),
                        })}
                    </ToneBadge>
                )}
            </TableCell>
            {categories.map(({ id, label }) => {
                const result = ranking.categories?.find(
                    ({ category }) => category === id,
                );

                return (
                    <TableCell key={id} label={label}>
                        {result ? (
                            <div className="flex items-center gap-2">
                                <ToneBadge
                                    tone={
                                        result.rank <= STRONG_RANK
                                            ? 'success'
                                            : 'neutral'
                                    }
                                    className="tabular-nums"
                                >
                                    {t('Rank :rank', { rank: result.rank })}
                                </ToneBadge>
                                {id !== 'think' && (
                                    <span className="text-muted-foreground">
                                        {t(result.award)}
                                    </span>
                                )}
                            </div>
                        ) : (
                            <span className="text-muted-foreground">
                                {t('Not scored')}
                            </span>
                        )}
                    </TableCell>
                );
            })}
            <TableCell label={t('Winner')}>
                <WinnerButtons award={award} ranking={ranking} />
            </TableCell>
        </TableRow>
    );
}
