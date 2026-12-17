'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Bell,
  Bot,
  Building2,
  CalendarClock,
  CreditCard,
  HelpCircle,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Plug,
  Search,
  Settings,
  Sparkles,
  Sun,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal, Skeleton } from '@/components/ui/Feedback';
import { useLogoutMutation } from '@/features/auth/authApi';
import { useGetNotificationsQuery } from '@/features/notifications/notificationsApi';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { api } from '@/services/api';
import { connectSocket, disconnectSocket } from '@/services/socket';
import { clearAuth } from '@/store/authSlice';
import { addToast, setGlobalSearch, toggleDarkMode } from '@/store/uiSlice';

const sidebarItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/leads', label: 'Leads', icon: Users },
  { href: '/dashboard/pipeline', label: 'Sales Pipeline', icon: Kanban },
  { href: '/dashboard/tasks', label: 'Tasks & Follow-ups', icon: CalendarClock },
  { href: '/dashboard/employees', label: 'Employees', icon: UserCheck },
  { href: '/dashboard/conversations', label: 'Conversations', icon: MessageSquare },
  { href: '/dashboard/ai-assistant', label: 'AI Assistant', icon: Bot },
  { href: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/dashboard/integrations', label: 'Integrations', icon: Plug },
  { href: '/dashboard/billing', label: 'Billing', icon: CreditCard },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, organization, accessToken, initialized } = useAppSelector(
    (s) => s.auth
  );
  const { darkMode, globalSearch } = useAppSelector((s) => s.ui);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [logout] = useLogoutMutation();

  const { data: notifData } = useGetNotificationsQuery(15, {
    skip: !user,
  });

  useEffect(() => {
    if (initialized && !user) {
      router.replace('/login');
    }
  }, [initialized, user, router]);

  useEffect(() => {
    if (!user || !accessToken) return;
    const socket = connectSocket(accessToken);

    socket.on('notification:new', (notif: { title?: string; message?: string }) => {
      dispatch(api.util.invalidateTags(['Notifications']));
      if (notif?.title) {
        dispatch(
          addToast({
            title: notif.title,
            description: notif.message,
            variant: 'info',
          })
        );
      }
    });

    socket.on('chat:message', () => {
      dispatch(api.util.invalidateTags(['Chat']));
    });

    return () => {
      socket.off('notification:new');
      socket.off('chat:message');
    };
  }, [user, accessToken, dispatch]);

  const handleLogout = async () => {
    try {
      await logout().unwrap();
    } catch {
      // Proceed with local logout
    }
    disconnectSocket();
    dispatch(clearAuth());
    router.push('/login');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pathname !== '/dashboard/leads') {
      router.push('/dashboard/leads');
    }
  };

  if (!initialized || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-8 dark:bg-slate-950">
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  const unreadCount = notifData?.data?.unreadCount || 0;

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex dark:border-slate-800 dark:bg-slate-900">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
              LeadFlow AI
            </p>
            <p className="truncate text-xs text-slate-500">
              {organization?.name || 'Workspace'}
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {sidebarItems.map((item) => {
            const active =
              item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4 dark:border-slate-800">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-indigo-600">
                {organization?.planCode || 'free'} plan
              </span>
              <Link
                href="/dashboard/billing"
                className="text-xs font-medium text-slate-500 hover:text-indigo-600"
              >
                Upgrade
              </Link>
            </div>
            <p className="mt-1 truncate text-xs text-slate-500">
              Role: {user.role.replace('_', ' ')}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white dark:bg-slate-900">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4 dark:border-slate-800">
              <span className="font-bold text-slate-900 dark:text-white">
                LeadFlow AI
              </span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {sidebarItems.map((item) => {
                const active =
                  item.href === '/dashboard'
                    ? pathname === '/dashboard'
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form onSubmit={handleSearchSubmit} className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => dispatch(setGlobalSearch(e.target.value))}
                placeholder="Search leads by name, email, company..."
                className="h-9 w-64 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none md:w-80 dark:border-slate-700 dark:bg-slate-950"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 md:flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <Building2 className="h-3.5 w-3.5 text-indigo-600" />
              <span className="max-w-[140px] truncate">
                {organization?.name || 'Organization'}
              </span>
            </div>

            <Link
              href="/dashboard/notifications"
              className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => dispatch(toggleDarkMode())}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Help"
            >
              <HelpCircle className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 border-l border-slate-200 pl-3 dark:border-slate-800">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  {user.name}
                </p>
                <p className="text-[11px] text-slate-500">{user.email}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="LeadFlow AI Quick Help"
      >
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
          <p>
            <strong>Local AI (Ollama):</strong> Run <code>ollama serve</code> and pull{' '}
            <code>qwen2.5:7b</code>, then manage your model on the AI Assistant or
            Integrations page.
          </p>
          <p>
            <strong>Local Email Testing:</strong> When using Docker Compose, open
            Mailpit at <code>http://localhost:8025</code> to inspect all outgoing
            emails safely.
          </p>
          <p>
            <strong>Demo Billing:</strong> Upgrade or downgrade plans anytime on the
            Billing page using server-verified Demo mode.
          </p>
        </div>
      </Modal>
    </div>
  );
}
