import { router } from '@inertiajs/react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { toastErrors } from '@/lib/feedback';
import { t } from '@/lib/i18n';
import { assign, unassign } from '@/routes/deliberation';
import type { DeliberationAward, Level, Ranking } from '@/types';

const visitOptions = { preserveScroll: true, onError: toastErrors };

type Props = { award: DeliberationAward; ranking: Ranking };

export function WinnerButtons({ award, ranking }: Props) {
    const [isSaving, setIsSaving] = useState(false);
    const winner = award.winners.find(
        (candidate) => candidate.team_id === ranking.team_id,
    );

    if (award.is_locked || award.is_finalized) {
        return (
            <div className="text-end font-medium">
                {award.levels.find((level) => level.level === winner?.level)
                    ?.label ?? '–'}
            </div>
        );
    }

    return (
        <div className="flex justify-end gap-1">
            {award.levels
                .filter(
                    ({ level, is_available }) =>
                        is_available || level === winner?.level,
                )
                .map((level) => (
                    <PlaceButton
                        key={level.level}
                        {...{ award, ranking, level, isSaving, setIsSaving }}
                    />
                ))}
        </div>
    );
}

function PlaceButton({
    award,
    ranking,
    level: { level, label },
    isSaving,
    setIsSaving,
}: Props & {
    level: Level;
    isSaving: boolean;
    setIsSaving: (isSaving: boolean) => void;
}) {
    const current = award.winners.find((winner) => winner.level === level);
    const isAssigned = current?.team_id === ranking.team_id;

    function change() {
        if (isSaving) {
            return;
        }

        const options = {
            ...visitOptions,
            onStart: () => setIsSaving(true),
            onFinish: () => setIsSaving(false),
        };

        if (isAssigned) {
            router.delete(unassign({ award: award.id, level }), options);
        } else {
            router.post(
                assign(award.id),
                { team_id: ranking.team_id, level },
                options,
            );
        }
    }

    const button = (
        <Button
            size="sm"
            variant={isAssigned ? 'default' : 'outline'}
            className="aria-disabled:opacity-50"
            aria-disabled={isSaving || undefined}
            aria-pressed={isAssigned}
            aria-label={t(':place, team :number', {
                place: label,
                number: ranking.team_number,
            })}
            onClick={current?.comment ? undefined : change}
        >
            {label}
        </Button>
    );

    return current?.comment ? (
        <ConfirmDialog
            trigger={button}
            title={t('Remove team :number as :place?', {
                number: current.team_number,
                place: label,
            })}
            description={t("Its Judges' Comment will be deleted.")}
            confirmLabel={t('Remove team')}
            destructive
            onConfirm={change}
        />
    ) : (
        button
    );
}
