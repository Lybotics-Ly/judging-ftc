import { router } from '@inertiajs/react';
import { useState } from 'react';
import { toastErrors } from '@/lib/feedback';
import { move, reorder } from '@/routes/queue';
import type { QueueStatus } from '@/types';

const visitOptions = {
    preserveScroll: true,
    preserveState: true,
    onError: toastErrors,
};

export function useMoveTeam(eventId: number) {
    const [isMoving, setIsMoving] = useState(false);
    const moveTeam = (
        teamId: number,
        status: QueueStatus,
        room: number | null = null,
    ) =>
        router.put(
            move({ event: eventId, team: teamId }),
            { status, room },
            {
                ...visitOptions,
                onStart: () => setIsMoving(true),
                onFinish: () => setIsMoving(false),
            },
        );

    return { isMoving, moveTeam };
}

export function teamLabelId(teamId: number): string {
    return `queue-team-${teamId}`;
}

export function teamNotesId(teamId: number): string {
    return `queue-notes-${teamId}`;
}

export function teamMenuId(teamId: number): string {
    return `queue-menu-${teamId}`;
}

export function focusTeamActions(teamId: number): void {
    document.getElementById(teamNotesId(teamId))?.focus();
    document.getElementById(teamMenuId(teamId))?.focus();
}

export function reorderTeam(
    eventId: number,
    teamId: number,
    direction: 'first' | 'up' | 'down',
): void {
    router.put(
        reorder({ event: eventId, team: teamId }),
        { direction },
        visitOptions,
    );
}
