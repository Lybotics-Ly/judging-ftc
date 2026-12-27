import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { AwardStatus, SheetStatus, Variance } from '@/types';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const tones: Record<Tone, string> = {
    neutral: 'bg-muted text-muted-foreground',
    info: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
    success:
        'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    warning:
        'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300',
    danger: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
};

export const awardStatusTone: Record<AwardStatus, Tone> = {
    Open: 'info',
    Locked: 'warning',
    Finalized: 'success',
};

export const sheetStatusTone: Record<SheetStatus, Tone> = {
    pending: 'neutral',
    draft: 'warning',
    submitted: 'success',
};

export const varianceTone: Record<Variance, Tone> = {
    low: 'success',
    medium: 'warning',
    high: 'danger',
};

const eventStatusTones: Record<string, Tone> = {
    registration: 'info',
    judging: 'warning',
    deliberation: 'warning',
    completed: 'success',
};

export function eventStatusTone(status: string): Tone {
    return eventStatusTones[status] ?? 'neutral';
}

export function ToneBadge({
    tone = 'neutral',
    className,
    children,
}: {
    tone?: Tone;
    className?: string;
    children: ReactNode;
}) {
    return (
        <Badge
            variant="outline"
            className={cn('border-transparent', tones[tone], className)}
        >
            {children}
        </Badge>
    );
}
