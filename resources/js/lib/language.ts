import { toast } from 'sonner';
import { locale, t } from '@/lib/i18n';
import { hasOfflinePage, saveOfflinePage } from '@/lib/offline-page';

const YEAR = 365 * 24 * 60 * 60;

export const languages = [
    { value: 'en', label: 'English' },
    { value: 'ar', label: 'العربية' },
] as const;

export type Language = (typeof languages)[number]['value'];

/** The page is reloaded because the server renders the language and direction. */
export async function changeLanguage(language: Language): Promise<void> {
    if (language === locale) {
        return;
    }

    if (!navigator.onLine) {
        toast.error(t('Connect to the internet to change the language.'));

        return;
    }

    document.cookie = `locale=${language};path=/;max-age=${YEAR};SameSite=Lax`;

    if (await hasOfflinePage()) {
        await saveOfflinePage();
    }

    window.location.reload();
}
