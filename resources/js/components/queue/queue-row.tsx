import {
    ArrowDown,
    ArrowUp,
    ChevronsUp,
    EllipsisVertical,
    NotebookPen,
    Undo2,
    UserX,
} from 'lucide-react';
import { NotesButton } from '@/components/queue/team-notes';
import {
    reorderTeam,
    teamLabelId,
    teamMenuId,
    useMoveTeam,
} from '@/components/queue/queue-actions';
import { ToneBadge } from '@/components/tone-badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { QueueTeam } from '@/types';

const MENU_ITEM = 'pointer-coarse:min-h-11';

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
    const { isMoving, moveTeam } = useMoveTeam(eventId);
    const labelId = teamLabelId(team.id);
    const otherStatus = isWaiting ? 'absent' : 'waiting';
    const otherStatusLabel = isWaiting ? t('Not here') : t('Back to queue');

    return (
        <li className="flex flex-wrap items-center gap-3 p-3">
            {isWaiting && (
                <span className="w-6 shrink-0 text-center text-sm text-muted-foreground tabular-nums">
                    {place}
                </span>
            )}
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 font-medium tabular-nums">
                    <bdi id={labelId}>#{team.team_number}</bdi>
                    {team.is_rookie && (
                        <ToneBadge tone="info">{t('Rookie')}</ToneBadge>
                    )}
                    {team.status === 'done' && team.room !== null && (
                        <span className="text-sm font-normal text-muted-foreground">
                            {t('Room :room', { room: team.room })}
                        </span>
                    )}
                </div>
                <div className="text-sm wrap-anywhere text-muted-foreground">
                    <bdi>{team.team_name}</bdi>
                </div>
            </div>
            <div className="flex shrink-0 items-center gap-1 @md:gap-2">
                <div
                    className={cn(
                        'hidden items-center gap-2',
                        isWaiting ? '@2xl:flex' : '@md:flex',
                    )}
                >
                    {isWaiting && (
                        <div className="flex gap-1">
                            <Button
                                size="icon"
                                variant="ghost"
                                disabled={place === 1}
                                aria-label={t(
                                    'Move team :number to the front',
                                    { number: team.team_number },
                                )}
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
                                onClick={() =>
                                    reorderTeam(eventId, team.id, 'up')
                                }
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
                    <Button
                        size="sm"
                        variant="outline"
                        aria-describedby={labelId}
                        disabled={isMoving}
                        onClick={() => moveTeam(team.id, otherStatus)}
                    >
                        {otherStatusLabel}
                    </Button>
                </div>
                {team.status !== 'done' && (
                    <SendInButton
                        team={team}
                        freeRooms={freeRooms}
                        disabled={isMoving}
                        onSend={(room) => moveTeam(team.id, 'in_room', room)}
                    />
                )}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            id={teamMenuId(team.id)}
                            size="icon"
                            variant="ghost"
                            className={isWaiting ? '@2xl:hidden' : '@md:hidden'}
                            aria-label={t('More')}
                            aria-describedby={labelId}
                        >
                            <EllipsisVertical />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem
                            className={MENU_ITEM}
                            onSelect={() => onOpenNotes(team)}
                        >
                            <NotebookPen />
                            {t('Notes')}
                            {team.notes.length > 0 && (
                                <span className="tabular-nums">
                                    {team.notes.length}
                                </span>
                            )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className={MENU_ITEM}
                            disabled={isMoving}
                            onSelect={() => moveTeam(team.id, otherStatus)}
                        >
                            {isWaiting ? <UserX /> : <Undo2 />}
                            {otherStatusLabel}
                        </DropdownMenuItem>
                        {isWaiting && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    className={MENU_ITEM}
                                    disabled={place === 1}
                                    onSelect={() =>
                                        reorderTeam(eventId, team.id, 'first')
                                    }
                                >
                                    <ChevronsUp />
                                    {t('Move to the front')}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    className={MENU_ITEM}
                                    disabled={place === 1}
                                    onSelect={() =>
                                        reorderTeam(eventId, team.id, 'up')
                                    }
                                >
                                    <ArrowUp />
                                    {t('Move up')}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    className={MENU_ITEM}
                                    disabled={isLast}
                                    onSelect={() =>
                                        reorderTeam(eventId, team.id, 'down')
                                    }
                                >
                                    <ArrowDown />
                                    {t('Move down')}
                                </DropdownMenuItem>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            {team.notes[0] && (
                <div
                    className={cn('-mt-2 w-full text-sm', isWaiting && 'ps-9')}
                >
                    <p className="line-clamp-2 wrap-anywhere" dir="auto">
                        {team.notes[0].body}
                    </p>
                </div>
            )}
        </li>
    );
}

function SendInButton({
    team,
    freeRooms,
    disabled,
    onSend,
}: {
    team: QueueTeam;
    freeRooms: number[];
    disabled: boolean;
    onSend: (room: number) => void;
}) {
    if (freeRooms.length <= 1) {
        return (
            <Button
                size="sm"
                aria-describedby={teamLabelId(team.id)}
                disabled={disabled || freeRooms.length === 0}
                onClick={() => onSend(freeRooms[0])}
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
                <Button
                    size="sm"
                    aria-label={t('Send in team :number', {
                        number: team.team_number,
                    })}
                    disabled={disabled}
                >
                    {t('Send in')}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {freeRooms.map((room) => (
                    <DropdownMenuItem
                        key={room}
                        className={MENU_ITEM}
                        onSelect={() => onSend(room)}
                    >
                        {t('Room :room', { room })}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
