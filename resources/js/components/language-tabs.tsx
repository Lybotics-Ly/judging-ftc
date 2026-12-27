import { changeLanguage, languages } from '@/lib/language';
import { locale, t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export default function LanguageTabs({ className }: { className?: string }) {
    return (
        <div
            role="group"
            aria-label={t('Language')}
            className={cn(
                'inline-flex w-fit gap-1 rounded-lg bg-muted p-1',
                className,
            )}
        >
            {languages.map(({ value, label }) => (
                <button
                    key={value}
                    type="button"
                    lang={value}
                    aria-pressed={locale === value}
                    onClick={() => void changeLanguage(value)}
                    className={cn(
                        'rounded-md px-3.5 py-1.5 text-sm transition-colors pointer-coarse:min-h-11',
                        locale === value
                            ? 'bg-background text-foreground shadow-xs dark:bg-input'
                            : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    {label}
                </button>
            ))}
        </div>
    );
}
