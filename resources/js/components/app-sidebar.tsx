import { Link, usePage } from '@inertiajs/react';
import {
    CalendarDays,
    ChartNoAxesColumn,
    ClipboardCheck,
    Files,
    LayoutGrid,
    ListChecks,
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
import { index as scoring } from '@/routes/scoring';
import { index as teams } from '@/routes/teams';
import { index as users } from '@/routes/users';
import type { NavItem } from '@/types';

type NavGroup = { label: string; items: NavItem[] };

const judgeNavigation: NavGroup[] = [
    {
        label: 'Judging',
        items: [
            { title: 'Score teams', href: scoring(), icon: ClipboardCheck },
        ],
    },
];

const adminNavigation: NavGroup[] = [
    {
        label: 'Overview',
        items: [{ title: 'Dashboard', href: dashboard(), icon: LayoutGrid }],
    },
    {
        label: 'Deliberation',
        items: [
            {
                title: 'Rankings',
                href: deliberation(),
                icon: ChartNoAxesColumn,
                exact: true,
            },
            { title: 'All awards', href: overview(), icon: ListChecks },
        ],
    },
    {
        label: 'Event management',
        items: [
            { title: 'Events', href: events(), icon: CalendarDays },
            { title: 'Teams', href: teams(), icon: Users },
            { title: 'Awards', href: awards(), icon: Trophy },
        ],
    },
    {
        label: 'Configuration',
        items: [
            { title: 'Award templates', href: awardTemplates(), icon: Files },
            { title: 'Users', href: users(), icon: UserCog },
        ],
    },
];

export function AppSidebar() {
    const { auth } = usePage().props;
    const groups =
        auth.user.role === 'judge' ? judgeNavigation : adminNavigation;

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
