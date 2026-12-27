import { Link, usePage } from '@inertiajs/react';
import {
    CalendarDays,
    ChartNoAxesColumn,
    ClipboardCheck,
    Files,
    LayoutGrid,
    ListChecks,
    ListOrdered,
    Trophy,
    UserCog,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import { index as awards } from '@/routes/awards';
import { index as awardTemplates } from '@/routes/award-templates';
import { index as deliberation, overview } from '@/routes/deliberation';
import { index as events } from '@/routes/events';
import { index as queue } from '@/routes/queue';
import { index as scoring } from '@/routes/scoring';
import { index as teams } from '@/routes/teams';
import { index as users } from '@/routes/users';
import type { NavItem } from '@/types';
import { t } from '@/lib/i18n';

type NavGroup = { label: string; items: NavItem[] };

const queueItem: NavItem = {
    title: t('Judging queue'),
    href: queue(),
    icon: ListOrdered,
};

const assistantNavigation: NavGroup[] = [
    { label: t('Judging'), items: [queueItem] },
];

const judgeNavigation: NavGroup[] = [
    {
        label: t('Judging'),
        items: [
            { title: t('Score teams'), href: scoring(), icon: ClipboardCheck },
        ],
    },
];

const adminNavigation: NavGroup[] = [
    {
        label: t('Overview'),
        items: [{ title: t('Dashboard'), href: dashboard(), icon: LayoutGrid }],
    },
    {
        label: t('Judging'),
        items: [queueItem],
    },
    {
        label: t('Deliberation'),
        items: [
            {
                title: t('Rankings'),
                href: deliberation(),
                icon: ChartNoAxesColumn,
                exact: true,
            },
            { title: t('All awards'), href: overview(), icon: ListChecks },
        ],
    },
    {
        label: t('Event management'),
        items: [
            { title: t('Events'), href: events(), icon: CalendarDays },
            { title: t('Teams'), href: teams(), icon: Users },
            { title: t('Awards'), href: awards(), icon: Trophy },
        ],
    },
    {
        label: t('Configuration'),
        items: [
            {
                title: t('Award templates'),
                href: awardTemplates(),
                icon: Files,
            },
            { title: t('Users'), href: users(), icon: UserCog },
        ],
    },
];

export function AppSidebar() {
    const { auth } = usePage().props;
    const groups = {
        judge: judgeNavigation,
        assistant: assistantNavigation,
        admin: adminNavigation,
        super_admin: adminNavigation,
    }[auth.user.role];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()}>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {groups.map((group) => (
                    <NavMain key={group.label} {...group} />
                ))}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
