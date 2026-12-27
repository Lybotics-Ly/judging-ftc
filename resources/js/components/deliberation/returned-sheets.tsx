import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { t } from '@/lib/i18n';
import type { ReturnedSheet } from '@/types';

export function ReturnedSheets({ sheets }: { sheets: ReturnedSheet[] }) {
    if (sheets.length === 0) {
        return null;
    }

    return (
        <Alert role="status">
            <AlertTitle>{t('Sent back, waiting for the judge')}</AlertTitle>
            <AlertDescription>
                <p>
                    {t(
                        'These scores are not in the ranking until the judge submits again.',
                    )}
                </p>
                <ul className="min-w-0 space-y-1 wrap-anywhere">
                    {sheets.map((sheet) => (
                        <li key={sheet.id}>
                            <bdi>#{sheet.team_number}</bdi> ·{' '}
                            <bdi>{sheet.judge}</bdi>
                            {sheet.note && (
                                <>
                                    {' '}
                                    · <bdi>{sheet.note}</bdi>
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            </AlertDescription>
        </Alert>
    );
}
