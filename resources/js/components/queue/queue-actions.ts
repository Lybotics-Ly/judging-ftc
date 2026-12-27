import { router } from '@inertiajs/react';
import { toastErrors } from '@/lib/feedback';
import { move, reorder } from '@/routes/queue';
import type { QueueStatus } from '@/types';

const visitOptions = {
    preserveScroll: true,
    preserveState: true,
    onError: toastErrors,
};

export function moveTeam(
    eventId: number,
    teamId: number,
    status: QueueStatus,
    room: number | null = null,
): void {
    router.put(
        move({ event: eventId, team: teamId }),
        { status, room },
        visitOptions,
    );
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
