import { router } from '@inertiajs/react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { CheckboxField, FormSection } from '@/components/fields';
import { ToneBadge } from '@/components/tone-badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { toastErrors } from '@/lib/feedback';
import { destroy, store, update } from '@/routes/events/people';
import type { UserRole } from '@/types';

export type EventPerson = {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    role_label: string;
    can_score: boolean;
    can_deliberate: boolean;
};

export type Candidate = Pick<
    EventPerson,
    'id' | 'name' | 'role' | 'role_label'
>;

const visitOptions = { preserveScroll: true, onError: toastErrors };

export function EventPeople({
    eventId,
    people,
    candidates,
    canGrantDeliberation,
}: {
    eventId: number;
    people: EventPerson[];
    candidates: Candidate[];
    canGrantDeliberation: boolean;
}) {
    return (
        <FormSection
            title="Judges and admins"
            description="Judges must be here before you can assign them to awards. Admins only see the events they are added to."
        >
            <ul className="divide-y">
                {people.map((person) => (
                    <li
                        key={person.id}
                        className="flex flex-wrap items-center justify-between gap-4 py-2.5 text-sm"
                    >
                        <div>
                            <div className="font-medium">
                                <bdi>{person.name}</bdi>
                                <ToneBadge className="ml-2">
                                    {person.role_label}
                                </ToneBadge>
                            </div>
                            <div className="text-muted-foreground">
                                {person.email}
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            {person.role === 'judge' ? (
                                <CheckboxField
                                    label="Can score"
                                    checked={person.can_score}
                                    onChange={(can_score) =>
                                        router.patch(
                                            update({
                                                event: eventId,
                                                person: person.id,
                                            }),
                                            { can_score },
                                            visitOptions,
                                        )
                                    }
                                />
                            ) : (
                                <CheckboxField
                                    label="Can deliberate"
                                    checked={
                                        person.role === 'super_admin' ||
                                        person.can_deliberate
                                    }
                                    disabled={
                                        !canGrantDeliberation ||
                                        person.role === 'super_admin'
                                    }
                                    onChange={(can_deliberate) =>
                                        router.patch(
                                            update({
                                                event: eventId,
                                                person: person.id,
                                            }),
                                            { can_deliberate },
                                            visitOptions,
                                        )
                                    }
                                />
                            )}
                            <ConfirmDialog
                                destructive
                                trigger={
                                    <Button variant="ghost" size="sm">
                                        Remove
                                    </Button>
                                }
                                title={`Remove ${person.name} from this event?`}
                                description="They lose their award assignments here. Scores they already submitted are kept."
                                confirmLabel="Remove"
                                onConfirm={() =>
                                    router.delete(
                                        destroy({
                                            event: eventId,
                                            person: person.id,
                                        }),
                                        visitOptions,
                                    )
                                }
                            />
                        </div>
                    </li>
                ))}
            </ul>
            {candidates.length > 0 && (
                <AddPeopleDialog eventId={eventId} candidates={candidates} />
            )}
        </FormSection>
    );
}

function AddPeopleDialog({
    eventId,
    candidates,
}: {
    eventId: number;
    candidates: Candidate[];
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [selected, setSelected] = useState<number[]>([]);

    const add = () =>
        router.post(
            store(eventId),
            { user_ids: selected },
            {
                ...visitOptions,
                onSuccess: () => {
                    setSelected([]);
                    setIsOpen(false);
                },
            },
        );

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline">Add people</Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Add people to this event</DialogTitle>
                    <DialogDescription>
                        Judges are allowed to score as soon as you assign them
                        to an award.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                    {candidates.map((person) => (
                        <CheckboxField
                            key={person.id}
                            label={person.name}
                            hint={person.role_label}
                            checked={selected.includes(person.id)}
                            onChange={(checked) =>
                                setSelected((current) =>
                                    checked
                                        ? [...current, person.id]
                                        : current.filter(
                                              (id) => id !== person.id,
                                          ),
                                )
                            }
                        />
                    ))}
                </div>
                <DialogFooter>
                    <Button disabled={selected.length === 0} onClick={add}>
                        Add {selected.length} people
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
