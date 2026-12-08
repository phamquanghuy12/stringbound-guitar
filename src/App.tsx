import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { HomePage } from './pages/HomePage';
import { useAppStore } from './state/useAppStore';

const LearnPage = lazy(() => import('./pages/LearnPage').then((m) => ({ default: m.LearnPage })));
const StrummingCoursePage = lazy(() =>
  import('./pages/StrummingCoursePage').then((m) => ({ default: m.StrummingCoursePage })),
);
const LessonDetailPage = lazy(() =>
  import('./pages/LessonDetailPage').then((m) => ({ default: m.LessonDetailPage })),
);
const SongsPage = lazy(() => import('./pages/SongsPage').then((m) => ({ default: m.SongsPage })));
const JustinSongsPage = lazy(() =>
  import('./pages/JustinSongsPage').then((m) => ({ default: m.JustinSongsPage })),
);
const SongPlayerPage = lazy(() =>
  import('./pages/SongPlayerPage').then((m) => ({ default: m.SongPlayerPage })),
);
const RiffPlayerPage = lazy(() =>
  import('./pages/RiffPlayerPage').then((m) => ({ default: m.RiffPlayerPage })),
);
const PracticePage = lazy(() =>
  import('./pages/PracticePage').then((m) => ({ default: m.PracticePage })),
);
const PracticeRoutinesPage = lazy(() =>
  import('./pages/PracticeRoutinesPage').then((m) => ({ default: m.PracticeRoutinesPage })),
);
const ToolsPage = lazy(() => import('./pages/ToolsPage').then((m) => ({ default: m.ToolsPage })));
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-48 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-sm font-semibold text-[var(--text-secondary)]"
    >
      Đang tải nội dung bài tập...
    </div>
  );
}

export function App() {
  const hydrate = useAppStore((s) => s.hydrate);
  const theme = useAppStore((s) => s.profile.theme);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#12100E' : '#FAF6F0');
    }
  }, [theme]);

  return (
    <BrowserRouter>
      <AppShell>
        <ErrorBoundary>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/learn/strumming-foundations" element={<StrummingCoursePage />} />
              <Route path="/learn/:lessonId" element={<LessonDetailPage />} />
              <Route path="/songs" element={<SongsPage />} />
              <Route path="/songs/:songId" element={<SongPlayerPage />} />
              <Route path="/song" element={<JustinSongsPage />} />
              <Route path="/song/:songId" element={<SongPlayerPage />} />
              <Route path="/riffs/:riffId" element={<RiffPlayerPage />} />
              <Route path="/routines" element={<PracticeRoutinesPage />} />
              <Route path="/practice" element={<PracticePage />} />
              <Route path="/tools" element={<ToolsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </AppShell>
    </BrowserRouter>
  );
}

export default App;
