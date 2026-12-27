import { router } from '@inertiajs/react';
import { useId, useState } from 'react';
import { TextareaField } from '@/components/fields';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { isValidScore } from '@/hooks/use-score-sheets';
import { toastErrors } from '@/lib/feedback';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { sendBack, update } from '@/routes/deliberation/scores';
import type { DeliberationAward, JudgeSheet, Ranking } from '@/types';

type Props = { award: DeliberationAward; ranking: Ranking };

export function JudgeSheets({ award, ranking }: Props) {
    const canChange = !award.is_locked && !award.is_finalized;

    return (
        <div className="space-y-2">
            <Table stacked>
                <TableHeader>
                    <TableRow>
                        <TableHead>{t('Judge')}</TableHead>
                        {ranking.criteria.map((criterion) => (
                            <TableHead
                                key={criterion.id}
                                className="py-2 text-center text-xs whitespace-normal"
                            >
                                {t(criterion.name)}
                            </TableHead>
                        ))}
                        {canChange && (
                            <TableHead>
                                <span className="sr-only">{t('Actions')}</span>
                            </TableHead>
                        )}
                    </TableRow>
                </TableHeader>
                <TableBody className="tabular-nums">
                    {ranking.judges.map((judge) => (
                        <JudgeRow
                            key={judge.id}
                            {...{ award, ranking, judge, canChange }}
                        />
                    ))}
                </TableBody>
            </Table>
            {!canChange && !award.is_finalized && (
                <p className="text-sm text-muted-foreground">
                    {t('Unlock the award to change scores.')}
                </p>
            )}
        </div>
    );
}

function JudgeRow({
    award,
    ranking,
    judge,
    canChange,
}: Props & { judge: JudgeSheet; canChange: boolean }) {
    const [draft, setDraft] = useState<{
        values: Record<number, string>;
        known: Record<number, number>;
    } | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const target = {
        award: award.id,
        team: ranking.team_id,
        judge: judge.id,
    };
    const errorId = useId();
    const isEditing = draft !== null && canChange;
    const invalid = isEditing
        ? ranking.criteria.find(
              ({ id, max_score }) =>
                  !isValidScore(draft.values[id] ?? '', max_score),
          )
        : undefined;
    const isComplete =
        draft !== null &&
        ranking.criteria.every(({ id, max_score }) => {
            const value = draft.values[id] ?? '';

            return value !== '' && isValidScore(value, max_score);
        });
    const isChanged =
        draft !== null &&
        ranking.criteria.some(
            ({ id }) => draft.values[id] !== String(draft.known[id] ?? ''),
        );

    const save = () =>
        router.put(
            update(target),
            {
                scores: Object.fromEntries(
                    Object.entries(draft?.values ?? {}).map(([id, value]) => [
                        id,
                        Number(value),
                    ]),
                ),
                known: draft?.known ?? {},
            },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setIsSaving(true),
                onFinish: () => setIsSaving(false),
                onSuccess: () => setDraft(null),
                onError: toastErrors,
            },
        );

    return (
        <>
            <TableRow className={cn(invalid && 'border-b-0')}>
                <TableCell dir="auto" className="font-medium">
                    {judge.name}
                </TableCell>
                {ranking.criteria.map((criterion, position) => (
                    <TableCell
                        key={criterion.id}
                        label={t(criterion.name)}
                        className={cn(
                            'text-center max-lg:flex-nowrap!',
                            criterion.high_variance &&
                                'bg-red-50 max-lg:-mx-2 max-lg:rounded-sm max-lg:px-2! dark:bg-red-950/40',
                        )}
                    >
                        {isEditing ? (
                            <Input
                                type="number"
                                inputMode="numeric"
                                autoFocus={position === 0}
                                min={0}
                                max={criterion.max_score}
                                className="mx-auto w-18 shrink-0 text-center tabular-nums max-lg:mx-0"
                                aria-label={t(':criterion, judge :judge', {
                                    criterion: t(criterion.name),
                                    judge: judge.name,
                                })}
                                aria-describedby={
                                    invalid?.id === criterion.id
                                        ? errorId
                                        : undefined
                                }
                                aria-invalid={
                                    !isValidScore(
                                        draft.values[criterion.id] ?? '',
                                        criterion.max_score,
                                    ) || undefined
                                }
                                value={draft.values[criterion.id] ?? ''}
                                onChange={(event) =>
                                    setDraft({
                                        ...draft,
                                        values: {
                                            ...draft.values,
                                            [criterion.id]: event.target.value,
                                        },
                                    })
                                }
                                onWheel={(event) => event.currentTarget.blur()}
                            />
                        ) : (
                            (judge.scores[criterion.id] ?? '–')
                        )}
                    </TableCell>
                ))}
                {canChange && (
                    <TableCell>
                        {Object.keys(judge.scores).length > 0 && (
                            <div className="flex justify-end gap-1">
                                {isEditing ? (
                                    <>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => setDraft(null)}
                                        >
                                            {t('Cancel')}
                                        </Button>
                                        <Button
                                            size="sm"
                                            disabled={
                                                !isComplete ||
                                                !isChanged ||
                                                isSaving
                                            }
                                            onClick={save}
                                        >
                                            {t('Save')}
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            aria-label={t(
                                                'Edit scores of :name',
                                                {
                                                    name: judge.name,
                                                },
                                            )}
                                            onClick={() =>
                                                setDraft({
                                                    known: judge.scores,
                                                    values: Object.fromEntries(
                                                        ranking.criteria.map(
                                                            ({ id }) => [
                                                                id,
                                                                String(
                                                                    judge
                                                                        .scores[
                                                                        id
                                                                    ] ?? '',
                                                                ),
                                                            ],
                                                        ),
                                                    ),
                                                })
                                            }
                                        >
                                            {t('Edit')}
                                        </Button>
                                        <SendBackDialog
                                            judge={judge}
                                            ranking={ranking}
                                            onSend={(note) =>
                                                router.post(
                                                    sendBack(target),
                                                    { note },
                                                    {
                                                        preserveScroll: true,
                                                        preserveState: true,
                                                        onError: toastErrors,
                                                    },
                                                )
                                            }
                                        />
                                    </>
                                )}
                            </div>
                        )}
                    </TableCell>
                )}
            </TableRow>
            {invalid && (
                <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={ranking.criteria.length + 2}>
                        <InputError
                            id={errorId}
                            role="alert"
                            message={scoreError(
                                draft?.values[invalid.id] ?? '',
                                t(invalid.name),
                                invalid.max_score,
                            )}
                        />
                    </TableCell>
                </TableRow>
            )}
        </>
    );
}

function scoreError(value: string, criterion: string, max: number): string {
    return Number.isInteger(Number(value))
        ? t(':criterion must be between 0 and :max.', { criterion, max })
        : t('Scores must be whole numbers.');
}

function SendBackDialog({
    judge,
    ranking,
    onSend,
}: {
    judge: JudgeSheet;
    ranking: Ranking;
    onSend: (note: string) => void;
}) {
    const [note, setNote] = useState('');

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button
                    size="sm"
                    variant="ghost"
                    aria-label={t('Send back to :name', { name: judge.name })}
                >
                    {t('Send back')}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="px-6 leading-snug wrap-anywhere sm:ps-0">
                        {t('Send team #:number back to :name?', {
                            number: ranking.team_number,
                            name: judge.name,
                        })}
                    </DialogTitle>
                    <DialogDescription>
                        {t(
                            'The judge scores this team again. Until they submit, these scores are not in the ranking.',
                        )}
                    </DialogDescription>
                </DialogHeader>
                <TextareaField
                    label={t('Note for the judge (optional)')}
                    maxLength={1000}
                    value={note}
                    onChange={setNote}
                />
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">{t('Cancel')}</Button>
                    </DialogClose>
                    <DialogClose asChild>
                        <Button onClick={() => onSend(note)}>
                            {t('Send back')}
                        </Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
