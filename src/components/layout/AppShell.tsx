import { type ReactNode, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  BookOpenText,
  Flame,
  GearSix,
  House,
  ListChecks,
  Metronome,
  Moon,
  MusicNotes,
  Playlist,
  SidebarSimple,
  Sun,
  Timer,
  Waveform,
  Wrench,
} from '@phosphor-icons/react';
import { LESSONS } from '../../data/curriculum';
import { calculateStreakStats } from '../../domain/analytics';
import { useAppStore } from '../../state/useAppStore';
import { OnboardingModal } from './OnboardingModal';
import { QuickToolDrawer } from './QuickToolDrawer';
import { RoutineTimerBar } from './RoutineTimerBar';

const NAV_ITEMS = [
  { to: '/', label: 'Hôm nay', icon: House, end: true },
  { to: '/learn', label: 'Lộ trình', icon: BookOpenText, end: false },
  { to: '/songs', label: 'Bài hát', icon: MusicNotes, end: false },
  { to: '/song', label: 'Song', icon: Playlist, end: false },
  { to: '/routines', label: 'Lịch tập', icon: ListChecks, end: false },
  { to: '/practice', label: 'Luyện tập', icon: Timer, end: false },
  { to: '/tools', label: 'Công cụ', icon: Wrench, end: false },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const knownChordCount = useAppStore((s) => s.profile.knownChordIds.length);
  const completedLessonCount = useAppStore((s) => s.profile.completedLessonIds.length);
  const theme = useAppStore((s) => s.profile.theme);
  const practiceLogs = useAppStore((s) => s.practiceLogs);
  const loadError = useAppStore((s) => s.loadError);
  const setTheme = useAppStore((s) => s.setTheme);

  // Auto-collapse sidebar on full-focus Play-Along player route for maximum music-stand width
  const isSongPlayerRoute = /^\/(songs|song)\/[^/]+/.test(location.pathname);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [quickTool, setQuickTool] = useState<'tuner' | 'metronome' | null>(null);

  const effectiveCollapsed = sidebarCollapsed || isSongPlayerRoute;
  const streak = useMemo(() => calculateStreakStats(practiceLogs), [practiceLogs]);

  return (
    <div className="flex min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop / Tablet Landscape Left Sidebar (sticky full viewport height) */}
      <aside
        aria-label="Điều hướng chính"
        className={`hidden shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] md:sticky md:top-0 md:flex md:h-dvh md:flex-col ${
          effectiveCollapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-3.5">
          <Link
            to="/"
            className="flex min-h-11 items-center gap-2.5 rounded-lg px-1 text-[var(--text-primary)] no-underline"
          >
            <img src="/icon.svg" alt="" width={30} height={30} className="shrink-0 rounded-md" />
            {!effectiveCollapsed && (
              <span className="text-lg font-extrabold tracking-tight">Stringbound</span>
            )}
          </Link>
          {!isSongPlayerRoute && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={sidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <SidebarSimple size={18} aria-hidden="true" />
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-1 p-2.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={effectiveCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold no-underline transition-colors ${
                    effectiveCollapsed ? 'justify-center px-0' : ''
                  } ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={20} weight={isActive ? 'fill' : 'regular'} aria-hidden="true" />
                    {!effectiveCollapsed && <span>{item.label}</span>}
                  </>
                )}
              </NavLink>
            );
          })}

          {!effectiveCollapsed && (
            <div className="mt-3 space-y-0.5 border-t border-[var(--border-subtle)] pt-3">
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Thư viện công cụ
              </p>
              {[
                { to: '/tools?tab=strumming', label: 'Strumming Patterns' },
                { to: '/tools?tab=time-signatures', label: 'Time Signatures' },
                { to: '/tools?tab=collections', label: 'Chord Collections' },
              ].map((sub) => (
                <Link
                  key={sub.to}
                  to={sub.to}
                  className="flex min-h-9 items-center rounded-lg px-3 text-xs font-semibold text-[var(--text-secondary)] no-underline transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  {sub.label}
                </Link>
              ))}
            </div>
          )}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-2.5">
          <NavLink
            to="/settings"
            title={effectiveCollapsed ? 'Cài đặt' : undefined}
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold no-underline transition-colors ${
                effectiveCollapsed ? 'justify-center px-0' : ''
              } ${
                isActive
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <GearSix size={20} weight={isActive ? 'fill' : 'regular'} aria-hidden="true" />
                {!effectiveCollapsed && <span>Cài đặt</span>}
              </>
            )}
          </NavLink>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Combined Sticky Top Stack: Routine Timer Bar + Header never overlap on scroll */}
        <div className="sticky top-0 z-30">
          <RoutineTimerBar />

          {/* Slim Top Header with Instant Guitar Utilities */}
          <header className="flex h-14 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3 sm:px-4 backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-2 md:hidden">
            <Link to="/" className="flex min-h-10 min-w-0 items-center gap-2 text-[var(--text-primary)] no-underline">
              <img src="/icon.svg" alt="" width={26} height={26} className="shrink-0 rounded" />
              <span className="truncate text-[15px] font-extrabold tracking-tight">Stringbound</span>
            </Link>
          </div>

          <div className="hidden items-center gap-2 text-xs font-medium text-[var(--text-secondary)] md:flex">
            <span>{knownChordCount} hợp âm đã biết</span>
            <span aria-hidden="true">·</span>
            <span>
              {completedLessonCount}/{LESSONS.length} bài hoàn thành
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Streak indicator */}
            <Link
              to="/practice?tab=log"
              aria-label={`Chuỗi luyện tập hiện tại: ${streak.currentStreak} ngày`}
              className="font-mono-num inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-bold text-[var(--text-primary)] no-underline transition-colors hover:border-[var(--accent-primary)]"
            >
              <Flame
                size={16}
                weight={streak.practicedToday ? 'fill' : 'regular'}
                className={streak.practicedToday ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'}
                aria-hidden="true"
              />
              <span>{streak.currentStreak}</span>
            </Link>

            {/* Quick Tuner */}
            <button
              type="button"
              onClick={() => setQuickTool('tuner')}
              aria-label="Mở nhanh Máy lên dây Tuner"
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
            >
              <Waveform size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Tuner</span>
            </button>

            {/* Quick Metronome (visible on >= sm; mobile reaches Metronome in Tools tab to keep 375px header airy) */}
            <button
              type="button"
              onClick={() => setQuickTool('metronome')}
              aria-label="Mở nhanh Metronome"
              className="hidden min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] sm:inline-flex"
            >
              <Metronome size={16} aria-hidden="true" />
              <span>Metronome</span>
            </button>

            {/* Warm Light / Dark Stage Mode Toggle */}
            <button
              type="button"
              onClick={() => void setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng ấm' : 'Bật chế độ Dark Stage Mode'}
              title={theme === 'dark' ? 'Chế độ Sáng ấm' : 'Chế độ Dark Stage cho giá nhạc'}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
            >
              {theme === 'dark' ? (
                <Sun size={18} aria-hidden="true" />
              ) : (
                <Moon size={18} aria-hidden="true" />
              )}
            </button>

            {/* Mobile Settings Link */}
            <Link
              to="/settings"
              aria-label="Cài đặt"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] md:hidden"
            >
              <GearSix size={18} aria-hidden="true" />
            </Link>
          </div>
        </header>
        </div>

        {loadError && (
          <div
            role="alert"
            className="border-b border-[var(--status-warn)] bg-[var(--status-warn-soft)] px-4 py-2.5 text-sm text-[var(--text-primary)]"
          >
            {loadError}
          </div>
        )}

        {/* Main Content Area (capped and centered at 1920px, safe bottom inset for mobile nav) */}
        <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 overflow-x-clip px-4 py-6 pb-24 md:px-6 md:pb-10 lg:px-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (7 top destinations, >=44px touch targets) */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-7 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 px-0.5 text-center text-[10px] font-semibold leading-tight no-underline transition-colors sm:text-[11px] ${
                  isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={20} weight={isActive ? 'fill' : 'regular'} aria-hidden="true" />
                  <span className="w-full truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <QuickToolDrawer tool={quickTool} onClose={() => setQuickTool(null)} />
      <OnboardingModal />
    </div>
  );
}
