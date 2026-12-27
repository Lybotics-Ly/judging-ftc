import { ArrowDown, ArrowUp, ChevronsUp } from 'lucide-react';
import { NotesButton } from '@/components/queue/team-notes';
import { moveTeam, reorderTeam } from '@/components/queue/queue-actions';
import { ToneBadge } from '@/components/tone-badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { t } from '@/lib/i18n';
import type { QueueTeam } from '@/types';

export function QueueRow({
    team,
    place,
    isLast,
    eventId,
    freeRooms,
    onOpenNotes,
}: {
    team: QueueTeam;
    place: number;
    isLast: boolean;
    eventId: number;
    freeRooms: number[];
    onOpenNotes: (team: QueueTeam) => void;
}) {
    const isWaiting = team.status === 'waiting';

    return (
        <li className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3">
            {isWaiting && (
                <span className="w-6 text-center text-sm text-muted-foreground tabular-nums">
                    {place}
                </span>
            )}
            <div className="min-w-0 flex-1 basis-48">
                <div className="font-medium tabular-nums">
                    <bdi>#{team.team_number}</bdi>
                    {team.is_rookie && (
                        <ToneBadge tone="info" className="ms-2">
                            {t('Rookie')}
                        </ToneBadge>
                    )}
                    {team.status === 'done' && team.room !== null && (
                        <span className="ms-2 text-sm font-normal text-muted-foreground">
                            {t('Room :room', { room: team.room })}
                        </span>
                    )}
                </div>
                <div
                    className="truncate text-sm text-muted-foreground"
                    dir="auto"
                >
                    {team.team_name}
                </div>
                {team.notes[0] && (
                    <p className="line-clamp-2 text-sm break-words" dir="auto">
                        {team.notes[0].body}
                    </p>
                )}
            </div>
            <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
                {isWaiting && (
                    <div className="flex gap-1">
                        <Button
                            size="icon"
                            variant="ghost"
                            disabled={place === 1}
                            aria-label={t('Move team :number to the front', {
                                number: team.team_number,
                            })}
                            onClick={() =>
                                reorderTeam(eventId, team.id, 'first')
                            }
                        >
                            <ChevronsUp />
                        </Button>
                        <Button
                            size="icon"
                            variant="ghost"
                            disabled={place === 1}
                            aria-label={t('Move team :number up', {
                                number: team.team_number,
                            })}
                            onClick={() => reorderTeam(eventId, team.id, 'up')}
                        >
                            <ArrowUp />
                        </Button>
                        <Button
                            size="icon"
                            variant="ghost"
                            disabled={isLast}
                            aria-label={t('Move team :number down', {
                                number: team.team_number,
                            })}
                            onClick={() =>
                                reorderTeam(eventId, team.id, 'down')
                            }
                        >
                            <ArrowDown />
                        </Button>
                    </div>
                )}
                <NotesButton team={team} onOpen={onOpenNotes} />
                {isWaiting ? (
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => moveTeam(eventId, team.id, 'absent')}
                    >
                        {t('Not here')}
                    </Button>
                ) : (
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => moveTeam(eventId, team.id, 'waiting')}
                    >
                        {t('Back to queue')}
                    </Button>
                )}
                {team.status !== 'done' && (
                    <SendInButton {...{ team, eventId, freeRooms }} />
                )}
            </div>
        </li>
    );
}

function SendInButton({
    team,
    eventId,
    freeRooms,
}: {
    team: QueueTeam;
    eventId: number;
    freeRooms: number[];
}) {
    const label = t('Send in team :number', { number: team.team_number });

    if (freeRooms.length <= 1) {
        return (
            <Button
                size="sm"
                aria-label={label}
                disabled={freeRooms.length === 0}
                onClick={() =>
                    moveTeam(eventId, team.id, 'in_room', freeRooms[0])
                }
            >
                {freeRooms.length === 0
                    ? t('No free room')
                    : t('To room :room', { room: freeRooms[0] })}
            </Button>
        );
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button size="sm" aria-label={label}>
                    {t('Send in')}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {freeRooms.map((room) => (
                    <DropdownMenuItem
                        key={room}
                        className="pointer-coarse:min-h-11"
                        onSelect={() =>
                            moveTeam(eventId, team.id, 'in_room', room)
                        }
                    >
                        {t('Room :room', { room })}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
