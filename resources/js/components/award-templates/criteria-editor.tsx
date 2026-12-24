import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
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
    onChange,
}: {
    criteria: CriterionDraft[];
    errors: Record<string, string | undefined>;
    onChange: (criteria: CriterionDraft[]) => void;
}) {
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

    return (
        <div className="space-y-4">
            {criteria.map((row, position) => (
                <fieldset
                    key={row.key}
                    className="grid gap-4 rounded-lg border p-4 md:grid-cols-[1fr_7rem_7rem_auto]"
                >
                    <legend className="sr-only">
                        {t('Criterion :number', { number: position + 1 })}
                    </legend>
                    <TextField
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
                    <div className="flex items-end">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={t('Move up')}
                            disabled={position === 0}
                            onClick={() => swap(position, position - 1)}
                        >
                            <ArrowUp />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={t('Move down')}
                            disabled={position === criteria.length - 1}
                            onClick={() => swap(position, position + 1)}
                        >
                            <ArrowDown />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={t('Remove criterion')}
                            disabled={criteria.length === 1}
                            onClick={() =>
                                onChange(
                                    criteria.filter(
                                        ({ key }) => key !== row.key,
                                    ),
                                )
                            }
                        >
                            <Trash2 />
                        </Button>
                    </div>
                    <TextareaField
                        className="md:col-span-4"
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
                    type="button"
                    variant="outline"
                    onClick={() => onChange([...criteria, emptyCriterion()])}
                >
                    {t('Add criterion')}
                </Button>
                <p
                    className={cn(
                        'text-sm font-medium tabular-nums',
                        total !== 100 && 'text-red-600 dark:text-red-400',
                    )}
                >
                    {total === 100
                        ? t('Total weight: :total%', { total })
                        : t('Total weight: :total% (must be 100%)', { total })}
                </p>
            </div>
            <InputError message={errors.criteria} />
        </div>
    );
}
