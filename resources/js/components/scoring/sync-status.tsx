import { CloudOff, CloudUpload, RefreshCw } from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { ScoreSheets } from '@/hooks/use-score-sheets';
import type { SyncOutcome } from '@/lib/score-sync';
import { login } from '@/routes';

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
    const waiting = `${waitingCount} score ${waitingCount === 1 ? 'sheet is' : 'sheets are'} saved on this device`;

    if (outcome === 'signed-out') {
        return (
            <Alert variant="destructive">
                <AlertTitle>Sign in again to sync</AlertTitle>
                <AlertDescription>
                    <p>
                        {waiting}. Sign in with the same account to send them.{' '}
                        <a href={login.url()} className="underline">
                            Sign in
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
                <AlertTitle>You are offline</AlertTitle>
                <AlertDescription>
                    {waitingCount > 0
                        ? `${waiting} and will sync when the internet is back.`
                        : 'Keep scoring. Your work is saved on this device and syncs when the internet is back.'}
                </AlertDescription>
            </Alert>
        );
    }

    if (outcome === 'failed' && waitingCount > 0) {
        return (
            <Alert variant="destructive">
                <AlertTitle>The server could not save your scores</AlertTitle>
                <AlertDescription>
                    {waiting}. Trying again automatically. Tell an admin if this
                    stays here.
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
                    Syncing {waitingCount} score{' '}
                    {waitingCount === 1 ? 'sheet' : 'sheets'}
                </>
            ) : (
                <>
                    <CloudUpload className="size-4" />
                    {refusedCount === 0
                        ? 'All saved scores are synced.'
                        : 'Connected.'}
                    {isOfflineReady && ' This page also works offline.'}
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
                    {scoring.refused.length} score{' '}
                    {scoring.refused.length === 1 ? 'sheet was' : 'sheets were'}{' '}
                    not accepted
                </h2>
                <p className="text-sm text-muted-foreground">
                    They are still on this device. Nothing is deleted until you
                    discard it.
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
                            <div className="text-destructive">
                                {sheet.message}
                            </div>
                            <div className="text-muted-foreground" dir="auto">
                                Your scores: {sheet.summary}
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => scoring.retry(key)}
                            >
                                {sheet.state === 'conflict'
                                    ? 'Use these scores'
                                    : 'Try again'}
                            </Button>
                            <ConfirmDialog
                                destructive
                                trigger={
                                    <Button size="sm" variant="ghost">
                                        Discard
                                    </Button>
                                }
                                title={`Discard your scores for ${sheet.title}?`}
                                description="They are deleted from this device. Scores already on the server stay as they are."
                                confirmLabel="Discard scores"
                                onConfirm={() => scoring.discard(key)}
                            />
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}
