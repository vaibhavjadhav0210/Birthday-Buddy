'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  Cake,
  CalendarDays,
  Clock,
  Gift,
  LayoutDashboard,
  Menu,
  MessageSquareHeart,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
  Database,
  Cloud,
} from 'lucide-react';
import { useBirthdayBuddy } from '@/context/birthday-context';
import { cn } from '@/lib/utils';
import { Avatar, Input } from '@/components/ui/primitives';
import { calculateBirthdayDetails } from '@/lib/age-calculator';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/people', label: 'All People', icon: Users },
  { href: '/upcoming', label: 'Upcoming Birthdays', icon: Clock },
  { href: '/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/gifts', label: 'Gift Planner', icon: Gift },
  { href: '/wishes', label: 'Wishes', icon: MessageSquareHeart },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    mode,
    user,
    loading,
    people,
    settings,
    unreadNotificationCount,
    toasts,
    dismissToast,
  } = useBirthdayBuddy();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    return people
      .filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.relationship.toLowerCase().includes(q) ||
          (p.city && p.city.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [globalQuery, people]);

  const isAuthPage = pathname?.startsWith('/auth');

  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#faf8ff] via-[#fdf2f8] to-[#f3e8ff] dark:from-[#110d1b] dark:via-[#191129] dark:to-[#110d1b]">
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-gradient-to-br from-[#faf8ff] via-[#fef7fb] to-[#f4eeff] dark:from-[#110d1b] dark:via-[#161024] dark:to-[#110d1b]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-68 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-[#e9e2fb] dark:border-[#2e2447] bg-white/80 dark:bg-[#171126]/85 backdrop-blur-md p-5">
        <Link href="/" className="flex items-center gap-3 px-2 py-1.5 mb-6 group">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 flex items-center justify-center text-white shadow-md shadow-violet-500/25 group-hover:scale-105 transition-transform">
            <Cake className="h-5 w-5" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-violet-700 to-pink-600 dark:from-violet-300 dark:to-pink-300 bg-clip-text text-transparent">
              Birthday Buddy
            </span>
            <p className="text-[11px] text-[#6b5f85] dark:text-violet-300/75">
              Personal Birthday Assistant
            </p>
          </div>
        </Link>

        <nav className="flex-1 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname?.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all',
                  active
                    ? 'bg-gradient-to-r from-violet-600/12 to-pink-500/12 text-violet-800 dark:text-violet-100 border border-violet-200/80 dark:border-violet-700/60 shadow-xs'
                    : 'text-[#5b4f75] dark:text-violet-300/80 hover:bg-violet-100/60 dark:hover:bg-violet-950/50 hover:text-violet-900 dark:hover:text-white'
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      'h-4 w-4',
                      active ? 'text-violet-600 dark:text-violet-300' : ''
                    )}
                  />
                  {item.label}
                </span>
                {item.href === '/notifications' && unreadNotificationCount > 0 && (
                  <span className="min-w-5 h-5 px-1.5 rounded-full bg-pink-500 text-white text-[11px] font-semibold flex items-center justify-center">
                    {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-4 pt-4 border-t border-[#efe9fc] dark:border-[#2e2447] space-y-2.5">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-violet-50/90 dark:bg-violet-950/50 border border-violet-100 dark:border-violet-800/40 text-xs">
            {mode === 'supabase' ? (
              <>
                <Cloud className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-violet-950 dark:text-violet-100 truncate">
                    Supabase Cloud
                  </p>
                  <p className="text-[11px] text-[#6b5f85] dark:text-violet-300/70 truncate">
                    {user?.email ?? 'Signed in'}
                  </p>
                </div>
              </>
            ) : (
              <>
                <Database className="h-3.5 w-3.5 text-violet-600 shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-violet-950 dark:text-violet-100">
                    Local Storage Mode
                  </p>
                  <p className="text-[11px] text-[#6b5f85] dark:text-violet-300/70">
                    Saved persistently in browser
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Bar with Global Search */}
        <header className="sticky top-0 z-30 border-b border-[#e9e2fb]/80 dark:border-[#2e2447] bg-white/75 dark:bg-[#171126]/80 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            {/* Mobile Brand + Menu Button */}
            <div className="flex items-center gap-2.5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="p-2 rounded-xl border border-[#e9e2fb] dark:border-[#2e2447] bg-white dark:bg-[#1a1428] text-[#1e1633] dark:text-violet-100"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link href="/" className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 flex items-center justify-center text-white">
                  <Cake className="h-4 w-4" />
                </div>
                <span className="font-bold text-base bg-gradient-to-r from-violet-700 to-pink-600 dark:from-violet-300 dark:to-pink-300 bg-clip-text text-transparent">
                  Birthday Buddy
                </span>
              </Link>
            </div>

            {/* Global Search */}
            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="h-4 w-4 text-[#8c7ea8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="search"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                placeholder="Search people by name, relationship, or city..."
                className="pl-10 bg-white/90 dark:bg-[#140f21]/90"
                aria-label="Global search"
              />
              {searchFocused && globalQuery.trim() && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] bg-white dark:bg-[#1a1428] shadow-xl overflow-hidden z-40">
                  {searchResults.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-[#6b5f85] dark:text-violet-300/75">
                      No matching people found.
                    </div>
                  ) : (
                    searchResults.map((p) => {
                      const calc = calculateBirthdayDetails(p, settings.timezone);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onMouseDown={() => {
                            setGlobalQuery('');
                            router.push(`/people/${p.id}`);
                          }}
                          className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-violet-50 dark:hover:bg-violet-950/50 transition cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar name={p.fullName} photoUrl={p.photoUrl} size="sm" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#1e1633] dark:text-violet-50 truncate">
                                {p.fullName}
                              </p>
                              <p className="text-xs text-[#6b5f85] dark:text-violet-300/75 truncate">
                                {p.relationship}
                                {p.city ? ` • ${p.city}` : ''}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-medium text-violet-600 dark:text-violet-300 shrink-0">
                            {calc.isBirthdayToday
                              ? 'Today! 🎂'
                              : `${calc.daysRemaining}d`}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Right Header Actions */}
            <div className="flex items-center gap-2">
              <Link
                href="/notifications"
                className="relative p-2.5 rounded-xl border border-[#e9e2fb] dark:border-[#2e2447] bg-white/90 dark:bg-[#1a1428] hover:bg-violet-50 dark:hover:bg-violet-950/50 transition"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4 text-[#4c3f6e] dark:text-violet-200" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-pink-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadNotificationCount}
                  </span>
                )}
              </Link>
              {mode === 'supabase' && !user && !loading && (
                <Link
                  href="/auth"
                  className="px-3.5 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* Main Page Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {mode === 'supabase' && !user && !loading ? (
            <div className="max-w-md mx-auto my-12 rounded-2xl border border-[#e9e2fb] dark:border-[#2e2447] bg-white dark:bg-[#1a1428] p-8 text-center shadow-lg">
              <div className="h-14 w-14 mx-auto rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 flex items-center justify-center text-white mb-4">
                <Sparkles className="h-7 w-7" />
              </div>
              <h1 className="text-xl font-bold mb-2">Sign in to Birthday Buddy</h1>
              <p className="text-sm text-[#6b5f85] dark:text-violet-300/80 mb-6">
                Supabase cloud sync is enabled. Sign in to access your private birthdays, gifts, and wishes.
              </p>
              <Link
                href="/auth"
                className="inline-flex items-center justify-center w-full h-11 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 text-white font-semibold text-sm shadow-sm"
              >
                Continue to Sign In
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#171126] h-full p-5 flex flex-col shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 flex items-center justify-center text-white">
                  <Cake className="h-4 w-4" />
                </div>
                <span className="font-bold text-base">Birthday Buddy</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-xl hover:bg-violet-100 dark:hover:bg-violet-900/40"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname?.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition',
                      active
                        ? 'bg-violet-100 dark:bg-violet-900/50 text-violet-900 dark:text-white'
                        : 'text-[#5b4f75] dark:text-violet-300/80 hover:bg-violet-50 dark:hover:bg-violet-950/40'
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.href === '/notifications' &&
                      unreadNotificationCount > 0 && (
                        <span className="min-w-5 h-5 px-1.5 rounded-full bg-pink-500 text-white text-[11px] font-semibold flex items-center justify-center">
                          {unreadNotificationCount}
                        </span>
                      )}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Mobile Bottom Quick Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#e9e2fb] dark:border-[#2e2447] bg-white/95 dark:bg-[#171126]/95 backdrop-blur-md flex items-center justify-around py-2 px-1"
      >
        {[
          { href: '/', label: 'Home', icon: LayoutDashboard },
          { href: '/people', label: 'People', icon: Users },
          { href: '/calendar', label: 'Calendar', icon: CalendarDays },
          { href: '/gifts', label: 'Gifts', icon: Gift },
          { href: '/wishes', label: 'Wishes', icon: MessageSquareHeart },
        ].map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname?.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-medium transition',
                active
                  ? 'text-violet-700 dark:text-violet-200'
                  : 'text-[#6b5f85] dark:text-violet-300/70'
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Toast Stack */}
      <div className="fixed bottom-20 lg:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-md animate-pop-in flex items-start justify-between gap-3',
              t.variant === 'error'
                ? 'bg-rose-50/95 border-rose-200 text-rose-900 dark:bg-rose-950/95 dark:border-rose-800 dark:text-rose-100'
                : t.variant === 'success'
                ? 'bg-emerald-50/95 border-emerald-200 text-emerald-900 dark:bg-emerald-950/95 dark:border-emerald-800 dark:text-emerald-100'
                : 'bg-white/95 border-[#e9e2fb] text-[#1e1633] dark:bg-[#1a1428]/95 dark:border-[#2e2447] dark:text-violet-50'
            )}
          >
            <div>
              <p className="text-sm font-semibold">{t.title}</p>
              {t.description && (
                <p className="text-xs opacity-80 mt-0.5">{t.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-xs opacity-60 hover:opacity-100 cursor-pointer"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
