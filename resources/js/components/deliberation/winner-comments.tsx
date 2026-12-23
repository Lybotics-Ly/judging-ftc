import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { comment } from '@/routes/deliberation';
import type { DeliberationAward, Winner } from '@/types';

export function WinnerComments({ award }: { award: DeliberationAward }) {
    return (
        <section className="space-y-4 rounded-xl border p-6">
            <div>
                <h2 className="font-semibold">Judges&apos; Comments</h2>
                <p className="text-sm text-muted-foreground">
                    Included in the FTC Live export.
                </p>
            </div>
            {award.winners.map((winner) => (
                <CommentForm
                    key={winner.team_id}
                    awardId={award.id}
                    winner={winner}
                    place={
                        award.levels.find(({ level }) => level === winner.level)
                            ?.label
                    }
                />
            ))}
        </section>
    );
}

function CommentForm({
    awardId,
    winner,
    place,
}: {
    awardId: number;
    winner: Winner;
    place?: string;
}) {
    const form = useForm({ comment: winner.comment ?? '' });
    const inputId = `comment-${winner.team_id}`;

    function save(event: FormEvent) {
        event.preventDefault();
        form.put(comment.url({ award: awardId, team: winner.team_id }), {
            preserveScroll: true,
            onSuccess: () => form.setDefaults(),
        });
    }

    return (
        <form onSubmit={save} className="grid gap-2">
            <Label htmlFor={inputId}>
                {place}: #{winner.team_number} <bdi>{winner.team_name}</bdi>
            </Label>
            <Textarea
                id={inputId}
                dir="auto"
                maxLength={2000}
                value={form.data.comment}
                onChange={(event) =>
                    form.setData('comment', event.target.value)
                }
            />
            <InputError message={form.errors.comment} />
            <div className="flex items-center gap-3">
                <Button
                    size="sm"
                    disabled={!form.isDirty || form.processing}
                    aria-label={`Save comment for team ${winner.team_number}`}
                >
                    Save comment
                </Button>
                {form.isDirty && (
                    <span className="text-sm text-muted-foreground">
                        Not saved yet
                    </span>
                )}
            </div>
        </form>
    );
}
