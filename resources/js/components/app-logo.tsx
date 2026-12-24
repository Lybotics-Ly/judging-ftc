import AppLogoIcon from '@/components/app-logo-icon';
import { t } from '@/lib/i18n';

export default function AppLogo() {
    return (
        <>
            <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-brand text-white">
                <AppLogoIcon className="size-7" />
            </div>
            <div className="ms-1 grid flex-1 text-start text-sm leading-tight">
                <span className="truncate font-semibold tracking-wide">
                    LYBOTICS
                </span>
                <span className="truncate text-xs text-muted-foreground">
                    {t('FTC Judging')}
                </span>
            </div>
        </>
    );
}
