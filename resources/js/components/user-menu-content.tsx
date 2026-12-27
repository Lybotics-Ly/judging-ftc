import { Link, router } from '@inertiajs/react';
import { Languages, LogOut, Settings } from 'lucide-react';
import {
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { UserInfo } from '@/components/user-info';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { changeLanguage, languages } from '@/lib/language';
import { forgetOfflinePage } from '@/lib/offline-page';
import { countUnsynced } from '@/lib/score-store';
import { logout } from '@/routes';
import { edit } from '@/routes/profile';
import type { User } from '@/types';
import { locale, t, tChoice } from '@/lib/i18n';

type Props = {
    user: User;
};

export function UserMenuContent({ user }: Props) {
    const cleanup = useMobileNavigation();

    const confirmLogout = () => {
        const unsynced = countUnsynced(user.id);

        return (
            unsynced === 0 ||
            window.confirm(
                tChoice(
                    ':count score sheet is not synced yet. It stays on this device and syncs when you sign in here again. Log out?|:count score sheets are not synced yet. They stay on this device and sync when you sign in here again. Log out?',
                    unsynced,
                ),
            )
        );
    };

    const handleLogout = () => {
        cleanup();
        router.flushAll();
        void forgetOfflinePage();
    };

    return (
        <>
            <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-start text-sm">
                    <UserInfo user={user} showEmail={true} />
                </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
                {languages
                    .filter(({ value }) => value !== locale)
                    .map(({ value, label }) => (
                        <DropdownMenuItem
                            key={value}
                            lang={value}
                            className="cursor-pointer"
                            onSelect={() => void changeLanguage(value)}
                        >
                            <Languages className="me-2" />
                            {label}
                        </DropdownMenuItem>
                    ))}
                <DropdownMenuItem asChild>
                    <Link
                        className="block w-full cursor-pointer"
                        href={edit()}
                        prefetch
                        onClick={cleanup}
                    >
                        <Settings className="me-2" />
                        {t('Settings')}
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
                <Link
                    className="block w-full cursor-pointer"
                    href={logout()}
                    as="button"
                    onBefore={confirmLogout}
                    onSuccess={handleLogout}
                    data-test="logout-button"
                >
                    <LogOut className="me-2" />
                    {t('Log out')}
                </Link>
            </DropdownMenuItem>
        </>
    );
}
