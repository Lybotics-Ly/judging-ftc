import { router, useForm } from '@inertiajs/react';
import { NotebookPen } from 'lucide-react';
import type { FormEvent } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { TextareaField } from '@/components/fields';
import {
    focusTeamActions,
    teamNotesId,
} from '@/components/queue/queue-actions';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { toastErrors } from '@/lib/feedback';
import { formatDateTime, t } from '@/lib/i18n';
import { destroy, store } from '@/routes/queue/notes';
import type { QueueTeam } from '@/types';

export function NotesButton({
    team,
    onOpen,
}: {
    team: QueueTeam;
    onOpen: (team: QueueTeam) => void;
}) {
    return (
        <Button
            id={teamNotesId(team.id)}
            size="sm"
            variant="outline"
            className="shrink-0"
            aria-label={t('Notes for team :number (:count)', {
                number: team.team_number,
                count: team.notes.length,
            })}
            onClick={() => onOpen(team)}
        >
            <NotebookPen />
            {t('Notes')}
            {team.notes.length > 0 && (
                <span className="tabular-nums">{team.notes.length}</span>
            )}
        </Button>
    );
}

export function TeamNotesDialog({
    eventId,
    team,
    onClose,
}: {
    eventId: number;
    team: QueueTeam | null;
    onClose: () => void;
}) {
    const form = useForm({ body: '' });

    if (team === null) {
        return null;
    }

    const save = (event: FormEvent) => {
        event.preventDefault();
        form.submit(store({ event: eventId, team: team.id }), {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => form.reset(),
        });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent
                onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    focusTeamActions(team.id);
                }}
                onInteractOutside={(event) => {
                    if (form.data.body.trim() !== '') {
                        event.preventDefault();
                    }
                }}
            >
                <DialogHeader>
                    <DialogTitle className="leading-snug">
                        {t('Notes')} · <bdi>#{team.team_number}</bdi>{' '}
                        <bdi>{team.team_name}</bdi>
                    </DialogTitle>
                    <DialogDescription>
                        {t(
                            'Judging assistants and admins of this event can read these notes. Judges and teams cannot.',
                        )}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={save} className="space-y-3">
                    <TextareaField
                        label={t('New note')}
                        maxLength={2000}
                        required
                        value={form.data.body}
                        error={form.errors.body}
                        onChange={(value) => form.setData('body', value)}
                    />
                    <Button
                        disabled={
                            form.processing || form.data.body.trim() === ''
                        }
                    >
                        {t('Save note')}
                    </Button>
                </form>
                {team.notes.length > 0 && (
                    <ul className="divide-y border-t text-sm">
                        {team.notes.map((note) => (
                            <li key={note.id} className="space-y-1 py-3">
                                <p
                                    className="break-words whitespace-pre-wrap"
                                    dir="auto"
                                >
                                    {note.body}
                                </p>
                                <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                                    <span>
                                        <bdi>
                                            {note.author ??
                                                t('Deleted account')}
                                        </bdi>{' '}
                                        · {formatDateTime(note.at)}
                                    </span>
                                    {note.can_delete && (
                                        <ConfirmDialog
                                            destructive
                                            trigger={
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                >
                                                    {t('Delete')}
                                                </Button>
                                            }
                                            title={t('Delete this note?')}
                                            description={t(
                                                'It cannot be undone.',
                                            )}
                                            confirmLabel={t('Delete')}
                                            onConfirm={() =>
                                                router.delete(
                                                    destroy(note.id),
                                                    {
                                                        preserveScroll: true,
                                                        preserveState: true,
                                                        onError: toastErrors,
                                                    },
                                                )
                                            }
                                        />
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </DialogContent>
        </Dialog>
    );
}
