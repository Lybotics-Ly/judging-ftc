import { formatDateTime, t } from '@/lib/i18n';
import type { ScoreHistoryEntry } from '@/types';

export function ScoreHistory({ entries }: { entries: ScoreHistoryEntry[] }) {
    return (
        <section className="min-w-0 space-y-2">
            <h3 className="text-sm font-medium">{t('Score history')}</h3>
            {entries.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    {t('No changes since the scores were submitted.')}
                </p>
            ) : (
                <ol className="divide-y rounded-lg border text-sm">
                    {entries.map((entry) => (
                        <li key={entry.id} className="space-y-1 px-3 py-2.5">
                            <div className="flex flex-wrap justify-between gap-x-4">
                                <span className="font-medium wrap-anywhere">
                                    {summary(entry)}
                                </span>
                                <time
                                    dateTime={entry.at}
                                    className="text-muted-foreground"
                                >
                                    {formatDateTime(entry.at)}
                                </time>
                            </div>
                            {entry.changes.length > 0 && (
                                <ul className="text-muted-foreground">
                                    {entry.changes.map((change) => (
                                        <li key={change.name}>
                                            <bdi>{t(change.name)}</bdi>:{' '}
                                            {t('from :from to :to', {
                                                from: change.from ?? '–',
                                                to: change.to,
                                            })}
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {entry.note && (
                                <p
                                    className="wrap-anywhere text-muted-foreground"
                                    dir="auto"
                                >
                                    {entry.note}
                                </p>
                            )}
                        </li>
                    ))}
                </ol>
            )}
        </section>
    );
}

function summary({ action, judge, editor }: ScoreHistoryEntry): string {
    const names = { judge, editor: editor ?? t('Deleted account') };

    if (action === 'returned') {
        return t(':editor sent the scores back to :judge', names);
    }

    if (action === 'submitted') {
        return t(':judge submitted', { judge });
    }

    return editor === judge
        ? t(':judge changed their scores', { judge })
        : t(':editor changed the scores of :judge', names);
}
