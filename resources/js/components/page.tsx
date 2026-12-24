import { Head } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Page({
    title,
    description,
    actions,
    children,
    narrow = false,
}: {
    title: string;
    description?: ReactNode;
    actions?: ReactNode;
    children: ReactNode;
    narrow?: boolean;
}) {
    return (
        <>
            <Head title={title} />
            <div
                className={cn(
                    'flex w-full flex-1 flex-col gap-6 p-4 md:p-6',
                    narrow && 'max-w-4xl',
                )}
            >
                <header className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                        <h1
                            className="text-xl font-semibold tracking-tight"
                            dir="auto"
                        >
                            {title}
                        </h1>
                        {description && (
                            <div className="text-sm text-muted-foreground">
                                {description}
                            </div>
                        )}
                    </div>
                    {actions && (
                        <div className="flex flex-wrap gap-2">{actions}</div>
                    )}
                </header>
                {children}
            </div>
        </>
    );
}

export function EmptyState({
    title,
    children,
}: {
    title: string;
    children?: ReactNode;
}) {
    return (
        <div className="rounded-xl border border-dashed px-6 py-12 text-center">
            <p className="font-medium">{title}</p>
            {children && (
                <div className="mt-1 text-sm text-muted-foreground">
                    {children}
                </div>
            )}
        </div>
    );
}

export function Stat({
    label,
    value,
}: {
    label: string;
    value: string | number;
}) {
    return (
        <div className="rounded-xl border px-4 py-3">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="text-2xl font-semibold tabular-nums">
                <bdi dir="ltr">{value}</bdi>
            </div>
        </div>
    );
}
