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
                    <div className="min-w-0 space-y-1">
                        <h1
                            className="text-xl font-semibold tracking-tight wrap-anywhere"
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
                <div className="mx-auto mt-1 max-w-prose text-sm text-balance text-muted-foreground">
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
        <div className="flex flex-col justify-between rounded-xl border px-4 py-3">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className="text-xl font-semibold whitespace-nowrap tabular-nums sm:text-2xl">
                <bdi dir="ltr">{value}</bdi>
            </div>
        </div>
    );
}
