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
import { t, tChoice } from '@/lib/i18n';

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
    const setAccess = (
        personId: number,
        access: Partial<Pick<EventPerson, 'can_score' | 'can_deliberate'>>,
    ) =>
        router
            .optimistic<{ people: EventPerson[] }>((props) => ({
                people: props.people.map((person) =>
                    person.id === personId ? { ...person, ...access } : person,
                ),
            }))
            .patch(
                update({ event: eventId, person: personId }),
                access,
                visitOptions,
            );

    return (
        <FormSection
            title={t('People')}
            description={t(
                'Judges must be here before you can assign them to awards. Admins and judging assistants only see the events they are added to.',
            )}
        >
            {people.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    {t('This event has no people yet.')}
                </p>
            ) : (
                <ul className="divide-y">
                    {people.map((person) => (
                        <li
                            key={person.id}
                            className="flex flex-col gap-2 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                        >
                            <div className="min-w-0 wrap-anywhere">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                                    <bdi dir="auto">{person.name}</bdi>
                                    <ToneBadge>{person.role_label}</ToneBadge>
                                </div>
                                <div className="text-muted-foreground">
                                    <bdi>{person.email}</bdi>
                                </div>
                            </div>
                            <div
                                role="group"
                                aria-label={person.name}
                                className="flex shrink-0 items-center gap-4"
                            >
                                {person.role === 'judge' && (
                                    <CheckboxField
                                        label={t('Can score')}
                                        checked={person.can_score}
                                        onChange={(can_score) =>
                                            setAccess(person.id, { can_score })
                                        }
                                    />
                                )}
                                {(person.role === 'admin' ||
                                    person.role === 'super_admin') && (
                                    <CheckboxField
                                        label={t('Can deliberate')}
                                        checked={
                                            person.role === 'super_admin' ||
                                            person.can_deliberate
                                        }
                                        disabled={
                                            !canGrantDeliberation ||
                                            person.role === 'super_admin'
                                        }
                                        onChange={(can_deliberate) =>
                                            setAccess(person.id, {
                                                can_deliberate,
                                            })
                                        }
                                    />
                                )}
                                <ConfirmDialog
                                    destructive
                                    trigger={
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="ms-auto"
                                        >
                                            {t('Remove')}
                                        </Button>
                                    }
                                    title={t('Remove :name from this event?', {
                                        name: person.name,
                                    })}
                                    description={
                                        person.role === 'assistant'
                                            ? t(
                                                  'They can no longer open the judging queue. Their notes are kept.',
                                              )
                                            : t(
                                                  'They lose their award assignments here. Scores they already submitted are kept.',
                                              )
                                    }
                                    confirmLabel={t('Remove')}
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
            )}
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
    const [isAdding, setIsAdding] = useState(false);
    const [selected, setSelected] = useState<number[]>([]);

    const add = () =>
        router.post(
            store(eventId),
            { user_ids: selected },
            {
                ...visitOptions,
                onStart: () => setIsAdding(true),
                onSuccess: () => {
                    setSelected([]);
                    setIsOpen(false);
                },
                onFinish: () => setIsAdding(false),
            },
        );

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline">{t('Add people')}</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('Add people to this event')}</DialogTitle>
                    <DialogDescription>
                        {t(
                            'Judges are allowed to score as soon as you assign them to an award.',
                        )}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                    {candidates.map((person) => (
                        <CheckboxField
                            key={person.id}
                            className="wrap-anywhere"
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
                    <Button
                        disabled={selected.length === 0 || isAdding}
                        onClick={add}
                    >
                        {tChoice(
                            'Add :count person|Add :count people',
                            selected.length,
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
