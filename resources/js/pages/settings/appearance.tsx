import { Head } from '@inertiajs/react';
import AppearanceTabs from '@/components/appearance-tabs';
import LanguageTabs from '@/components/language-tabs';
import Heading from '@/components/heading';
import { edit as editAppearance } from '@/routes/appearance';
import { t } from '@/lib/i18n';

export default function Appearance() {
    return (
        <>
            <Head title={t('Appearance settings')} />

            <h1 className="sr-only">{t('Appearance settings')}</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title={t('Appearance settings')}
                    description={t(
                        'Choose the theme and language for this device',
                    )}
                />
                <AppearanceTabs />
            </div>

            <div className="space-y-6">
                <Heading variant="small" title={t('Language')} />
                <LanguageTabs />
            </div>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: t('Appearance settings'),
            href: editAppearance(),
        },
    ],
};
