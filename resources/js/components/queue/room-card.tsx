import { NotesButton } from '@/components/queue/team-notes';
import { moveTeam } from '@/components/queue/queue-actions';
import { ToneBadge } from '@/components/tone-badge';
import { Button } from '@/components/ui/button';
import { t, tChoice } from '@/lib/i18n';
import type { QueueTeam } from '@/types';

const MINUTE = 60_000;

export function RoomCard({
    room,
    team,
    next,
    now,
    eventId,
    onOpenNotes,
}: {
    room: number;
    team: QueueTeam | null;
    next: QueueTeam | null;
    now: number;
    eventId: number;
    onOpenNotes: (team: QueueTeam) => void;
}) {
    const minutes = team?.entered_at
        ? Math.max(0, Math.floor((now - Date.parse(team.entered_at)) / MINUTE))
        : 0;

    return (
        <article className="flex flex-col gap-3 rounded-xl border p-4">
            <header className="flex items-center justify-between gap-2">
                <h3 className="font-medium">{t('Room :room', { room })}</h3>
                {team ? (
                    <ToneBadge tone="warning" className="tabular-nums">
                        {tChoice(':count minute|:count minutes', minutes)}
                    </ToneBadge>
                ) : (
                    <ToneBadge tone="success">{t('Free')}</ToneBadge>
                )}
            </header>
            {team ? (
                <>
                    <div className="min-w-0">
                        <div className="text-lg font-semibold tabular-nums">
                            <bdi>#{team.team_number}</bdi>
                        </div>
                        <div
                            className="truncate text-sm text-muted-foreground"
                            dir="auto"
                        >
                            {team.team_name}
                        </div>
                    </div>
                    <div className="mt-auto flex flex-wrap gap-2">
                        <Button
                            size="sm"
                            onClick={() => moveTeam(eventId, team.id, 'done')}
                        >
                            {t('Finished')}
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                                moveTeam(eventId, team.id, 'waiting')
                            }
                        >
                            {t('Back to queue')}
                        </Button>
                        <NotesButton team={team} onOpen={onOpenNotes} />
                    </div>
                </>
            ) : (
                <Button
                    className="mt-auto w-full"
                    variant="outline"
                    disabled={next === null}
                    onClick={() =>
                        next && moveTeam(eventId, next.id, 'in_room', room)
                    }
                >
                    {next
                        ? t('Send in #:number', { number: next.team_number })
                        : t('No team is waiting.')}
                </Button>
            )}
        </article>
    );
}
