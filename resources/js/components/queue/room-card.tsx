import { NotesButton } from '@/components/queue/team-notes';
import { teamLabelId, useMoveTeam } from '@/components/queue/queue-actions';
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
    const { isMoving, moveTeam } = useMoveTeam(eventId);
    const minutes = team?.entered_at
        ? Math.max(0, Math.floor((now - Date.parse(team.entered_at)) / MINUTE))
        : 0;

    return (
        <article className="flex flex-col gap-3 rounded-xl border p-4">
            <header className="flex items-center justify-between gap-2">
                <h3 className="font-medium">{t('Room :room', { room })}</h3>
                {team ? (
                    <ToneBadge tone="warning" className="tabular-nums">
                        {minutes === 0
                            ? t('Less than a minute')
                            : tChoice(':count minute|:count minutes', minutes)}
                    </ToneBadge>
                ) : (
                    <ToneBadge tone="success">{t('Free')}</ToneBadge>
                )}
            </header>
            {team ? (
                <>
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <div className="text-lg font-semibold tabular-nums">
                                <bdi id={teamLabelId(team.id)}>
                                    #{team.team_number}
                                </bdi>
                            </div>
                            <div className="text-sm wrap-anywhere text-muted-foreground">
                                <bdi>{team.team_name}</bdi>
                            </div>
                        </div>
                        <NotesButton team={team} onOpen={onOpenNotes} />
                    </div>
                    <div className="mt-auto flex flex-wrap gap-2">
                        <Button
                            size="sm"
                            className="flex-1"
                            aria-describedby={teamLabelId(team.id)}
                            disabled={isMoving}
                            onClick={() => moveTeam(team.id, 'done')}
                        >
                            {t('Finished')}
                        </Button>
                        <Button
                            size="sm"
                            className="flex-1"
                            variant="outline"
                            aria-describedby={teamLabelId(team.id)}
                            disabled={isMoving}
                            onClick={() => moveTeam(team.id, 'waiting')}
                        >
                            {t('Back to queue')}
                        </Button>
                    </div>
                </>
            ) : (
                <Button
                    className="mt-auto w-full"
                    variant="outline"
                    disabled={isMoving || next === null}
                    onClick={() => next && moveTeam(next.id, 'in_room', room)}
                >
                    {next
                        ? t('Send in #:number', { number: next.team_number })
                        : t('No team is waiting.')}
                </Button>
            )}
        </article>
    );
}
