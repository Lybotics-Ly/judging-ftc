import { CloudOff, CloudUpload, RefreshCw } from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { ScoreSheets } from '@/hooks/use-score-sheets';
import type { SyncOutcome } from '@/lib/score-sync';
import { login } from '@/routes';
import { t, tChoice } from '@/lib/i18n';

export function SyncStatus({
    outcome,
    isSyncing,
    isOfflineReady,
    waitingCount,
    refusedCount,
}: {
    outcome: SyncOutcome;
    isSyncing: boolean;
    isOfflineReady: boolean;
    waitingCount: number;
    refusedCount: number;
}) {
    const waiting = tChoice(
        ':count score sheet is saved on this device.|:count score sheets are saved on this device.',
        waitingCount,
    );

    if (outcome === 'signed-out') {
        return (
            <Alert variant="destructive">
                <AlertTitle>{t('Sign in again to sync')}</AlertTitle>
                <AlertDescription>
                    <p>
                        {waiting}{' '}
                        {t('Sign in with the same account to send them.')}{' '}
                        <a href={login.url()} className="underline">
                            {t('Sign in')}
                        </a>
                    </p>
                </AlertDescription>
            </Alert>
        );
    }

    if (outcome === 'offline') {
        return (
            <Alert>
                <CloudOff />
                <AlertTitle>{t('You are offline')}</AlertTitle>
                <AlertDescription>
                    {waitingCount > 0
                        ? `${waiting} ${t('They sync when the internet is back.')}`
                        : t(
                              'Keep scoring. Your work is saved on this device and syncs when the internet is back.',
                          )}
                </AlertDescription>
            </Alert>
        );
    }

    if (outcome === 'failed' && waitingCount > 0) {
        return (
            <Alert variant="destructive">
                <AlertTitle>
                    {t('The server could not save your scores')}
                </AlertTitle>
                <AlertDescription>
                    {waiting}{' '}
                    {t(
                        'Trying again automatically. Tell an admin if this stays here.',
                    )}
                </AlertDescription>
            </Alert>
        );
    }

    return (
        <p
            className="flex items-center gap-2 text-sm text-muted-foreground"
            role="status"
        >
            {isSyncing || waitingCount > 0 ? (
                <>
                    <RefreshCw className="size-4 animate-spin" />
                    {tChoice(
                        'Syncing :count score sheet|Syncing :count score sheets',
                        waitingCount,
                    )}
                </>
            ) : (
                <>
                    <CloudUpload className="size-4" />
                    {refusedCount === 0
                        ? t('All saved scores are synced.')
                        : t('Connected.')}
                    {isOfflineReady && ` ${t('This page also works offline.')}`}
                </>
            )}
        </p>
    );
}

export function RefusedSheets({ scoring }: { scoring: ScoreSheets }) {
    if (scoring.refused.length === 0) {
        return null;
    }

    return (
        <section className="space-y-3 rounded-xl border border-destructive/50 p-4">
            <div>
                <h2 className="font-medium">
                    {tChoice(
                        ':count score sheet was not accepted|:count score sheets were not accepted',
                        scoring.refused.length,
                    )}
                </h2>
                <p className="text-sm text-muted-foreground">
                    {t(
                        'They are still on this device. Nothing is deleted until you discard it.',
                    )}
                </p>
            </div>
            <ul className="divide-y">
                {scoring.refused.map(([key, sheet]) => (
                    <li
                        key={key}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                        <div className="min-w-0 flex-1 basis-72">
                            <div className="font-medium" dir="auto">
                                {sheet.title}
                            </div>
                            <div
                                className="text-destructive-foreground"
                                dir="auto"
                            >
                                {sheet.message}
                            </div>
                            <div className="text-muted-foreground" dir="auto">
                                {t('Your scores: :scores', {
                                    scores: sheet.summary,
                                })}
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => scoring.retry(key)}
                            >
                                {sheet.state === 'conflict'
                                    ? t('Use these scores')
                                    : t('Try again')}
                            </Button>
                            <ConfirmDialog
                                destructive
                                trigger={
                                    <Button size="sm" variant="ghost">
                                        {t('Discard')}
                                    </Button>
                                }
                                title={t('Discard your scores for :title?', {
                                    title: sheet.title,
                                })}
                                description={t(
                                    'They are deleted from this device. Scores already on the server stay as they are.',
                                )}
                                confirmLabel={t('Discard scores')}
                                onConfirm={() => scoring.discard(key)}
                            />
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}
