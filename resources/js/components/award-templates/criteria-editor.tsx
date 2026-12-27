import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import type { MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { TextareaField, TextField } from '@/components/fields';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';

export type CriterionDraft = {
    key: string;
    id: number | null;
    name: string;
    description: string;
    weight: string;
    max_score: string;
};

export function emptyCriterion(): CriterionDraft {
    return {
        key: `new-${Date.now()}-${Math.random()}`,
        id: null,
        name: '',
        description: '',
        weight: '',
        max_score: '10',
    };
}

export function CriteriaEditor({
    criteria,
    errors,
    canBeEmpty,
    onChange,
}: {
    criteria: CriterionDraft[];
    errors: Record<string, string | undefined>;
    canBeEmpty: boolean;
    onChange: (criteria: CriterionDraft[]) => void;
}) {
    const rows = useRef<HTMLDivElement>(null);
    const addButton = useRef<HTMLButtonElement>(null);

    const total =
        Math.round(
            criteria.reduce((sum, row) => sum + (Number(row.weight) || 0), 0) *
                100,
        ) / 100;

    const change = (position: number, changes: Partial<CriterionDraft>) =>
        onChange(
            criteria.map((row, index) =>
                index === position ? { ...row, ...changes } : row,
            ),
        );

    const swap = (first: number, second: number) =>
        onChange(
            criteria.map((row, index) =>
                index === first
                    ? criteria[second]
                    : index === second
                      ? criteria[first]
                      : row,
            ),
        );

    const move = (
        event: MouseEvent<HTMLButtonElement>,
        position: number,
        step: 1 | -1,
    ) => {
        const button = event.currentTarget;
        const opposite =
            step === 1
                ? button.previousElementSibling
                : button.nextElementSibling;

        flushSync(() => swap(position, position + step));

        const target = button.disabled ? opposite : button;

        if (target instanceof HTMLElement) {
            target.focus();
        }
    };

    const remove = (position: number) => {
        flushSync(() =>
            onChange(criteria.filter((_, index) => index !== position)),
        );

        const remaining = rows.current?.querySelectorAll('fieldset') ?? [];
        const neighbour = remaining[Math.min(position, remaining.length - 1)];

        (neighbour ?? addButton.current)?.focus();
    };

    return (
        <div ref={rows} className="@container space-y-4">
            {criteria.map((row, position) => (
                <fieldset
                    key={row.key}
                    tabIndex={-1}
                    className="grid grid-cols-2 gap-4 rounded-lg border p-4 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/70 @md:grid-cols-[7rem_7rem_minmax(0,1fr)] @2xl:grid-cols-[minmax(0,1fr)_7rem_7rem_auto]"
                >
                    <legend className="sr-only">
                        {t('Criterion :number', { number: position + 1 })}
                    </legend>
                    <TextField
                        className="col-span-full @2xl:col-span-1"
                        label={t('Criterion')}
                        required
                        value={row.name}
                        error={errors[`criteria.${position}.name`]}
                        onChange={(name) => change(position, { name })}
                    />
                    <TextField
                        label={t('Weight %')}
                        type="number"
                        required
                        min={0.01}
                        max={100}
                        step={0.01}
                        value={row.weight}
                        error={errors[`criteria.${position}.weight`]}
                        onChange={(weight) => change(position, { weight })}
                    />
                    <TextField
                        label={t('Max score')}
                        type="number"
                        required
                        min={1}
                        max={100}
                        value={row.max_score}
                        error={errors[`criteria.${position}.max_score`]}
                        onChange={(max_score) =>
                            change(position, { max_score })
                        }
                    />
                    <div className="order-last col-span-full flex items-start justify-end @md:order-none @md:col-span-1 @md:pt-5.5">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={t('Move up')}
                            disabled={position === 0}
                            onClick={(event) => move(event, position, -1)}
                        >
                            <ArrowUp />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={t('Move down')}
                            disabled={position === criteria.length - 1}
                            onClick={(event) => move(event, position, 1)}
                        >
                            <ArrowDown />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={t('Remove criterion')}
                            disabled={criteria.length === 1 && !canBeEmpty}
                            onClick={() => remove(position)}
                        >
                            <Trash2 />
                        </Button>
                    </div>
                    <TextareaField
                        className="col-span-full"
                        label={t('Description')}
                        value={row.description}
                        error={errors[`criteria.${position}.description`]}
                        onChange={(description) =>
                            change(position, { description })
                        }
                    />
                </fieldset>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <Button
                    ref={addButton}
                    type="button"
                    variant="outline"
                    onClick={() => onChange([...criteria, emptyCriterion()])}
                >
                    {t('Add criterion')}
                </Button>
                {criteria.length > 0 && (
                    <p
                        role="status"
                        className={cn(
                            'text-sm font-medium tabular-nums',
                            total !== 100 && 'text-destructive-foreground',
                        )}
                    >
                        {total === 100
                            ? t('Total weight: :total%', { total })
                            : t('Total weight: :total% (must be 100%)', {
                                  total,
                              })}
                    </p>
                )}
            </div>
            <InputError role="alert" message={errors.criteria} />
        </div>
    );
}
