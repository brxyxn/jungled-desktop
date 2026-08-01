import { useState } from 'react';
import type { ReactElement } from 'react';
import { PlantsProvider, usePlants } from './state/PlantsContext';
import { ToastProvider } from './components/Toast';
import PlantsPage from './pages/PlantsPage';
import CalendarPage from './pages/CalendarPage';
import GalleryPage from './pages/GalleryPage';
import SettingsPage from './pages/SettingsPage';
import { todayISO } from './lib/dates';
import { isDueOn } from './lib/watering';

type Page = 'plants' | 'calendar' | 'gallery' | 'settings';

const NAV: { page: Page; label: string; icon: ReactElement }[] = [
  {
    page: 'plants',
    label: 'Plants',
    icon: (
      <svg width="17" height="17" viewBox="0 0 17 17" fill="none" aria-hidden="true">
        <path
          d="M8.5 14.5c4-1.3 6-4.4 6-8.7V4.3h-1.3c-4.4 0-7.5 2.2-8.4 6.1-.3 1.2-.3 2.4 0 3.6"
          stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
        />
        <path d="M8.5 14.5c0-4.3 1.8-7.7 4.8-9.9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    page: 'calendar',
    label: 'Calendar',
    icon: (
      <svg width="17" height="17" viewBox="0 0 17 17" fill="none" aria-hidden="true">
        <rect x="2" y="3.5" width="13" height="11.5" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M2 7h13M5.5 2v3M11.5 2v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    page: 'gallery',
    label: 'Gallery',
    icon: (
      <svg width="17" height="17" viewBox="0 0 17 17" fill="none" aria-hidden="true">
        <rect x="2" y="2.5" width="13" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="6" cy="6.5" r="1.3" stroke="currentColor" strokeWidth="1.3" />
        <path d="M2.5 12.5l3.5-3 2.5 2 3-3.5 3 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    page: 'settings',
    label: 'Settings',
    icon: (
      <svg width="17" height="17" viewBox="0 0 17 17" fill="none" aria-hidden="true">
        <circle cx="8.5" cy="8.5" r="2.4" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M8.5 1.8v2M8.5 13.2v2M1.8 8.5h2M13.2 8.5h2M3.8 3.8l1.4 1.4M11.8 11.8l1.4 1.4M13.2 3.8l-1.4 1.4M5.2 11.8l-1.4 1.4"
          stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
        />
      </svg>
    ),
  },
];

function Shell() {
  const [page, setPage] = useState<Page>('plants');
  const { plants } = usePlants();
  const dueCount = plants.filter((p) => isDueOn(p, todayISO())).length;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="wordmark">
          jungled<span className="wordmark-dot">.</span>
        </div>
        <nav>
          {NAV.map(({ page: p, label, icon }) => (
            <button
              key={p}
              className={page === p ? 'nav-item nav-active' : 'nav-item'}
              onClick={() => setPage(p)}
            >
              {icon}
              {label}
              {p === 'calendar' && dueCount > 0 && <span className="nav-badge">{dueCount}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">Your plants, watered on time.</div>
      </aside>
      <main className="content">
        {page === 'plants' && <PlantsPage />}
        {page === 'calendar' && <CalendarPage />}
        {page === 'gallery' && <GalleryPage />}
        {page === 'settings' && <SettingsPage />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <PlantsProvider>
        <Shell />
      </PlantsProvider>
    </ToastProvider>
  );
}
