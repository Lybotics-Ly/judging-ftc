import { Link } from '@inertiajs/react';
import { ArrowDown, ArrowUp, ChevronsUpDown, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TableHead } from '@/components/ui/table';
import type { Paginated, Sorting } from '@/types';
import { t } from '@/lib/i18n';

export function SearchBox({
    value,
    placeholder,
    onSearch,
}: {
    value: string;
    placeholder: string;
    onSearch: (value: string) => void;
}) {
    const [text, setText] = useState(value);

    return (
        <form
            role="search"
            className="flex min-w-56 flex-1 gap-2 self-end"
            onSubmit={(event) => {
                event.preventDefault();
                onSearch(text);
            }}
        >
            <Input
                type="search"
                dir={text === '' ? undefined : 'auto'}
                aria-label={placeholder}
                placeholder={placeholder}
                value={text}
                onChange={(event) => {
                    setText(event.target.value);

                    if (event.target.value === '') {
                        onSearch('');
                    }
                }}
            />
            <Button type="submit" variant="outline" size="icon">
                <Search />
                <span className="sr-only">{t('Search')}</span>
            </Button>
        </form>
    );
}

export function SortableHead({
    column,
    sorting,
    onSort,
    children,
}: {
    column: string;
    sorting: Sorting;
    onSort: (sorting: Sorting) => void;
    children: ReactNode;
}) {
    const isActive = sorting.sort === column;
    const Arrow = sorting.direction === 'asc' ? ArrowUp : ArrowDown;

    return (
        <TableHead
            aria-sort={
                isActive
                    ? sorting.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                    : undefined
            }
        >
            <button
                type="button"
                className="inline-flex min-h-6 items-center gap-1 hover:text-foreground pointer-coarse:min-h-11"
                onClick={() =>
                    onSort({
                        sort: column,
                        direction:
                            isActive && sorting.direction === 'asc'
                                ? 'desc'
                                : 'asc',
                    })
                }
            >
                {children}
                {isActive ? (
                    <Arrow className="size-3.5" />
                ) : (
                    <ChevronsUpDown className="size-3.5 opacity-60" />
                )}
            </button>
        </TableHead>
    );
}

export function PaginationLinks({ page }: { page: Paginated<unknown> }) {
    if (page.total === 0) {
        return null;
    }

    return (
        <nav
            aria-label={t('Pages')}
            className="flex items-center justify-between gap-4 text-sm text-muted-foreground"
        >
            <span className="tabular-nums">
                {t(':from–:to of :total', {
                    from: page.from ?? 0,
                    to: page.to ?? 0,
                    total: page.total,
                })}
            </span>
            <div className="flex gap-2">
                {page.prev_page_url && (
                    <Button variant="outline" asChild>
                        <Link
                            href={page.prev_page_url}
                            preserveScroll
                            preserveState
                        >
                            {t('Previous')}
                        </Link>
                    </Button>
                )}
                {page.next_page_url && (
                    <Button variant="outline" asChild>
                        <Link
                            href={page.next_page_url}
                            preserveScroll
                            preserveState
                        >
                            {t('Next')}
                        </Link>
                    </Button>
                )}
            </div>
        </nav>
    );
}
