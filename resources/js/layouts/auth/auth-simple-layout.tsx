import { Link } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import LanguageTabs from '@/components/language-tabs';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';
import { t } from '@/lib/i18n';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-8 bg-linear-to-b from-brand-light to-brand-dark p-6 md:p-10">
            <Link
                href={home()}
                className="flex flex-col items-center gap-3 text-white"
            >
                <AppLogoIcon className="size-24" />
                <span className="text-center">
                    <span className="block text-2xl font-semibold tracking-widest">
                        LYBOTICS
                    </span>
                    <span className="text-sm text-white/80">
                        {t('FTC Judging')}
                    </span>
                </span>
            </Link>
            <div className="flex w-full max-w-md flex-col gap-8 rounded-xl bg-card p-6 text-card-foreground shadow-lg sm:p-8">
                <div className="space-y-2 text-center">
                    <h1 className="text-xl font-medium">{title}</h1>
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                </div>
                <div>{children}</div>
            </div>
            <LanguageTabs />
        </div>
    );
}
