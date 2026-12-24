import { router } from '@inertiajs/react';

type FilterValue = string | number | boolean | null | undefined;

export function useFilters(url: string, filters: Record<string, FilterValue>) {
    return (changes: Record<string, FilterValue>) => {
        const query = Object.fromEntries(
            Object.entries({ ...filters, ...changes })
                .filter(
                    ([, value]) =>
                        value !== null &&
                        value !== undefined &&
                        value !== '' &&
                        value !== false &&
                        value !== 'all',
                )
                .map(([key, value]) => [key, value === true ? 1 : value]),
        );

        router.get(url, query as Record<string, string | number>, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };
}
