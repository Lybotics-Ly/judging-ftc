import { t } from '@/lib/i18n';
import type { Ranking } from '@/types';

export function RankValue({ ranking }: { ranking: Ranking }) {
    return (
        <div className="flex items-baseline gap-2 tabular-nums">
            {ranking.rank}
            {ranking.is_tied && (
                <span className="text-xs text-muted-foreground">
                    {t('tied')}
                </span>
            )}
        </div>
    );
}
