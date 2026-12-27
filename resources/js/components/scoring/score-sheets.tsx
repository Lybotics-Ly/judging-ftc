import { MessageSquareWarning, Pencil } from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { sheetStatusTone, ToneBadge } from '@/components/tone-badge';
import { Button } from '@/components/ui/button';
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
import type { ScoreSheets } from '@/hooks/use-score-sheets';
import { cn } from '@/lib/utils';
import type { ScoreSheet, SheetCriterion } from '@/types';
import { t } from '@/lib/i18n';

type SheetProps = { sheet: ScoreSheet; scoring: ScoreSheets };

const statusLabels = {
    pending: t('Pending'),
    draft: t('Draft'),
    submitted: t('Submitted'),
};

export function ScoreTable({
    sheets,
    scoring,
}: {
    sheets: ScoreSheet[];
    scoring: ScoreSheets;
}) {
    return (
        <div className="overflow-hidden rounded-xl border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="sticky start-0 z-10 bg-background">
                            {t('Team')}
                        </TableHead>
                        {sheets[0]?.criteria.map((criterion) => (
                            <TableHead
                                key={criterion.id}
                                className="min-w-32 py-2 text-center whitespace-normal"
                                title={
                                    criterion.description
                                        ? t(criterion.description)
                                        : undefined
                                }
                            >
                                {t(criterion.name)}
                                <span className="block text-xs font-normal">
                                    {t(':weight%, max :max', {
                                        weight: criterion.weight,
                                        max: criterion.max_score,
                                    })}
                                </span>
                            </TableHead>
                        ))}
                        <TableHead>{t('Status')}</TableHead>
                        <TableHead className="text-end">
                            {t('Actions')}
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {sheets.map((sheet) => (
                        <TableRow key={sheet.key}>
                            <TableCell className="sticky start-0 z-10 max-w-52 bg-background">
                                <TeamName sheet={sheet} />
                                <SheetNoticeText sheet={sheet} />
                            </TableCell>
                            {sheet.criteria.map((criterion) => (
                                <TableCell
                                    key={criterion.id}
                                    className="text-center"
                                >
                                    <ScoreInput
                                        {...{ sheet, criterion, scoring }}
                                    />
                                </TableCell>
                            ))}
                            <TableCell>
                                <SheetStatusBadge {...{ sheet, scoring }} />
                            </TableCell>
                            <TableCell>
                                <SheetActions {...{ sheet, scoring }} />
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

export function ScoreCard({
    sheet,
    scoring,
    title,
}: SheetProps & { title: 'award' | 'team' }) {
    return (
        <article className="rounded-xl border">
            <header className="flex items-start justify-between gap-3 border-b p-4">
                {title === 'team' ? (
                    <TeamName sheet={sheet} />
                ) : (
                    <div>
                        <h2 className="font-medium" dir="auto">
                            {t(sheet.award.name)}
                        </h2>
                        {sheet.award.description && (
                            <p
                                className="text-sm text-muted-foreground"
                                dir="auto"
                            >
                                {t(sheet.award.description)}
                            </p>
                        )}
                    </div>
                )}
                <SheetStatusBadge {...{ sheet, scoring }} />
            </header>
            <SheetNoticeText sheet={sheet} className="px-4 pt-3" />
            <ul className="divide-y px-4">
                {sheet.criteria.map((criterion) => (
                    <li
                        key={criterion.id}
                        className="flex items-center justify-between gap-4 py-3"
                    >
                        <div className="text-sm">
                            <div className="font-medium" dir="auto">
                                {t(criterion.name)}
                            </div>
                            <div className="text-muted-foreground">
                                {criterion.weight}%
                                {criterion.description &&
                                    ` · ${t(criterion.description)}`}
                            </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
                            <ScoreInput {...{ sheet, criterion, scoring }} />/{' '}
                            {criterion.max_score}
                        </div>
                    </li>
                ))}
            </ul>
            <footer className="border-t p-4">
                <SheetActions {...{ sheet, scoring }} />
            </footer>
        </article>
    );
}

function SheetNoticeText({
    sheet: { notice, status },
    className,
}: {
    sheet: ScoreSheet;
    className?: string;
}) {
    if (notice === null) {
        return null;
    }

    if (notice.type === 'changed' || status === 'submitted') {
        return (
            <p className={cn('text-xs text-muted-foreground', className)}>
                {t('An admin changed these scores.')}
            </p>
        );
    }

    return (
        <div
            className={cn(
                'flex items-start gap-2 text-sm whitespace-normal text-amber-900 dark:text-amber-300',
                className,
            )}
        >
            <MessageSquareWarning className="mt-0.5 size-4 shrink-0" />
            <div>
                {t('Sent back to you. Check the scores and submit again.')}
                {notice.note && (
                    <p className="break-words" dir="auto">
                        {notice.note}
                    </p>
                )}
            </div>
        </div>
    );
}

function TeamName({ sheet }: { sheet: ScoreSheet }) {
    return (
        <div>
            <div className="font-semibold tabular-nums">
                #{sheet.team.team_number}
            </div>
            <div className="truncate text-sm text-muted-foreground" dir="auto">
                {sheet.team.team_name}
            </div>
            {sheet.team.is_rookie && (
                <ToneBadge tone="info" className="mt-1">
                    {t('Rookie')}
                </ToneBadge>
            )}
        </div>
    );
}

function ScoreInput({
    sheet,
    criterion,
    scoring,
}: SheetProps & { criterion: SheetCriterion }) {
    const value = scoring.valueOf(sheet, criterion);

    if (criterion.is_submitted && !scoring.isEditing(sheet)) {
        return (
            <span className="font-semibold text-foreground tabular-nums">
                {value}
            </span>
        );
    }

    return (
        <Input
            type="number"
            inputMode="numeric"
            min={0}
            max={criterion.max_score}
            step={1}
            className="mx-auto w-20 text-center tabular-nums"
            aria-label={t(':criterion, team :number, :award', {
                criterion: t(criterion.name),
                number: sheet.team.team_number,
                award: t(sheet.award.name),
            })}
            aria-invalid={
                !isValidScore(value, criterion.max_score) || undefined
            }
            value={value}
            onChange={(event) =>
                scoring.change(sheet, criterion, event.target.value)
            }
            onWheel={(event) => event.currentTarget.blur()}
        />
    );
}

function SheetStatusBadge({ sheet, scoring }: SheetProps) {
    if (scoring.isDirty(sheet)) {
        return <ToneBadge tone="danger">{t('Not saved')}</ToneBadge>;
    }

    if (scoring.isEditing(sheet)) {
        return <ToneBadge tone="warning">{t('Editing')}</ToneBadge>;
    }

    return (
        <div className="flex flex-col items-start gap-1">
            <ToneBadge tone={sheetStatusTone[sheet.status]}>
                {statusLabels[sheet.status]}
            </ToneBadge>
            {sheet.is_waiting && (
                <span className="text-xs whitespace-nowrap text-muted-foreground">
                    {t('Waiting to sync')}
                </span>
            )}
        </div>
    );
}

function SheetActions({ sheet, scoring }: SheetProps) {
    if (scoring.isEditing(sheet)) {
        return (
            <div className="flex justify-end gap-2">
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => scoring.cancelEdit(sheet)}
                >
                    {t('Cancel')}
                </Button>
                <Button
                    size="sm"
                    disabled={!scoring.canSaveEdit(sheet)}
                    onClick={() => scoring.save([sheet], true)}
                >
                    {t('Save changes')}
                </Button>
            </div>
        );
    }

    if (sheet.status === 'submitted') {
        return (
            <div className="flex justify-end">
                <Button
                    size="sm"
                    variant="outline"
                    aria-label={t('Edit :award scores for team #:number', {
                        award: t(sheet.award.name),
                        number: sheet.team.team_number,
                    })}
                    onClick={() => scoring.startEdit(sheet)}
                >
                    <Pencil />
                    {t('Edit')}
                </Button>
            </div>
        );
    }

    return (
        <div className="flex justify-end gap-2">
            <Button
                size="sm"
                variant="outline"
                disabled={!scoring.isDirty(sheet) || !scoring.isValid(sheet)}
                onClick={() => scoring.save([sheet], false)}
            >
                {t('Save draft')}
            </Button>
            <ConfirmDialog
                trigger={
                    <Button size="sm" disabled={!scoring.isComplete(sheet)}>
                        {t('Submit')}
                    </Button>
                }
                title={t('Submit :award scores for team #:number?', {
                    award: t(sheet.award.name),
                    number: sheet.team.team_number,
                })}
                description={t(
                    'You can still edit them until the award is locked. Every change is recorded.',
                )}
                confirmLabel={t('Submit scores')}
                onConfirm={() => scoring.save([sheet], true)}
            />
        </div>
    );
}
