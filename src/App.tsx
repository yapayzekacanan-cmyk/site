import React, { useEffect, useState } from 'react';
import { Clock, Gamepad2, Lock, ShieldCheck } from 'lucide-react';
import {
  ActiveTab,
  AnnouncementItem,
  DailyTrackingRecord,
  GameItem,
  HomeworkItem,
  LessonPlanItem,
  PortalData,
  QuoteItem,
  ResourceItem,
  Student,
  ToastMessage,
  WeekDayKey,
} from './types/portal';
import { createSeedData } from './data/seedData';
import {
  generateId,
  loadAdminSession,
  loadPortalData,
  saveAdminSession,
  savePortalData,
} from './utils/storage';
import { GameSidebar } from './components/GameSidebar';
import { RightPanel } from './components/RightPanel';
import { AdminModal } from './components/AdminModal';
import { OverviewView } from './components/OverviewView';
import { WeeklyTracker } from './components/WeeklyTracker';
import { HomeworkView } from './components/HomeworkView';
import { ParticipationView } from './components/ParticipationView';
import { PlansAndResourcesView } from './components/PlansAndResourcesView';

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'ozet', label: 'Özet' },
  { id: 'takip', label: 'Takip' },
  { id: 'odevler', label: 'Ödevler' },
  { id: 'soz-hakki', label: 'Söz Hakkı' },
  { id: 'plan-not', label: 'Plan & Not' },
];

function readTabFromHash(): ActiveTab {
  try {
    if (typeof window === 'undefined') return 'ozet';
    const hash = window.location.hash.replace('#', '').trim();
    const valid = NAV_ITEMS.some((item) => item.id === hash);
    return valid ? (hash as ActiveTab) : 'ozet';
  } catch {
    return 'ozet';
  }
}

export default function App() {
  const [data, setData] = useState<PortalData>(() => loadPortalData());
  const [isAdmin, setIsAdmin] = useState<boolean>(() => loadAdminSession());
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => readTabFromHash());
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [mobileGamesOpen, setMobileGamesOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = (text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = generateId('toast');
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  };

  useEffect(() => {
    const result = savePortalData(data);
    if (!result.ok && result.error) {
      notify(result.error, 'error');
    }
  }, [data]);

  useEffect(() => {
    const handleHashChange = () => {
      setActiveTab(readTabFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.location.hash = tab;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogin = () => {
    setIsAdmin(true);
    saveAdminSession(true);
  };

  const handleLogout = () => {
    setIsAdmin(false);
    saveAdminSession(false);
  };

  // Data mutation helpers (all UI triggers guarded by isAdmin)
  const handleAddGame = (game: GameItem) => {
    setData((prev) => ({ ...prev, games: [game, ...prev.games] }));
  };

  const handleDeleteGame = (id: string) => {
    setData((prev) => ({ ...prev, games: prev.games.filter((g) => g.id !== id) }));
  };

  const handleAddQuote = (quote: QuoteItem) => {
    setData((prev) => ({ ...prev, customQuotes: [quote, ...prev.customQuotes] }));
  };

  const handleDeleteQuote = (id: string) => {
    setData((prev) => ({
      ...prev,
      customQuotes: prev.customQuotes.filter((q) => q.id !== id),
    }));
  };

  const handleChangeWeek = (week: number) => {
    setData((prev) => ({ ...prev, currentWeek: Math.max(1, week) }));
  };

  const handleUpdateTrackingEntry = (
    week: number,
    studentId: string,
    day: WeekDayKey,
    next: DailyTrackingRecord
  ) => {
    const weekKey = `week-${week}`;
    setData((prev) => {
      const existing = prev.weeklyTracking[weekKey] ?? { entries: {}, note: '' };
      return {
        ...prev,
        weeklyTracking: {
          ...prev.weeklyTracking,
          [weekKey]: {
            ...existing,
            entries: {
              ...existing.entries,
              [`${studentId}_${day}`]: next,
            },
          },
        },
      };
    });
  };

  const handleUpdateWeekNote = (week: number, note: string) => {
    const weekKey = `week-${week}`;
    setData((prev) => {
      const existing = prev.weeklyTracking[weekKey] ?? { entries: {}, note: '' };
      return {
        ...prev,
        weeklyTracking: {
          ...prev.weeklyTracking,
          [weekKey]: {
            ...existing,
            note,
          },
        },
      };
    });
  };

  const handleAddStudent = (student: Student) => {
    setData((prev) => ({ ...prev, students: [...prev.students, student] }));
  };

  const handleDeleteStudent = (studentId: string) => {
    setData((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
    }));
  };

  const handleToggleHandRaised = (studentId: string) => {
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, handRaised: !s.handRaised } : s
      ),
    }));
  };

  const handleGrantFloor = (studentId: string) => {
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              spokenCount: s.spokenCount + 1,
              handRaised: false,
              lastSpokenAt: new Date().toISOString(),
            }
          : s
      ),
    }));
  };

  const handleResetSpoken = () => {
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) => ({ ...s, spokenCount: 0 })),
    }));
  };

  const handleClearAllHands = () => {
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) => ({ ...s, handRaised: false })),
    }));
  };

  const handleAddHomework = (hw: HomeworkItem) => {
    setData((prev) => ({ ...prev, homeworks: [hw, ...prev.homeworks] }));
  };

  const handleDeleteHomework = (id: string) => {
    setData((prev) => ({ ...prev, homeworks: prev.homeworks.filter((h) => h.id !== id) }));
  };

  const handleAddLessonPlan = (plan: LessonPlanItem) => {
    setData((prev) => ({ ...prev, lessonPlans: [...prev.lessonPlans, plan] }));
  };

  const handleToggleLessonPlan = (id: string) => {
    setData((prev) => ({
      ...prev,
      lessonPlans: prev.lessonPlans.map((p) =>
        p.id === id ? { ...p, completed: !p.completed } : p
      ),
    }));
  };

  const handleDeleteLessonPlan = (id: string) => {
    setData((prev) => ({
      ...prev,
      lessonPlans: prev.lessonPlans.filter((p) => p.id !== id),
    }));
  };

  const handleAddResource = (resource: ResourceItem) => {
    setData((prev) => ({ ...prev, resources: [resource, ...prev.resources] }));
  };

  const handleDeleteResource = (id: string) => {
    setData((prev) => ({
      ...prev,
      resources: prev.resources.filter((r) => r.id !== id),
    }));
  };

  const handleAddAnnouncement = (ann: AnnouncementItem) => {
    setData((prev) => ({
      ...prev,
      announcements: [ann, ...prev.announcements],
    }));
  };

  const handleTogglePinAnnouncement = (id: string) => {
    setData((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === id ? { ...a, pinned: !a.pinned } : a
      ),
    }));
  };

  const handleDeleteAnnouncement = (id: string) => {
    setData((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== id),
    }));
  };

  const handleImportData = (next: PortalData) => {
    setData(next);
  };

  const handleResetData = () => {
    setData(createSeedData());
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#111827]">
      {/* Strict 3-zone Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E6EC]">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#ozet"
            onClick={(e) => {
              e.preventDefault();
              navigate('ozet');
            }}
            className="font-display text-xl font-semibold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
          >
            Muallim Defteri
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Ana menü"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.id);
                  }}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#C8102E] text-[#111827]'
                      : 'border-transparent text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                isAdmin
                  ? 'bg-[#166534] hover:bg-[#14532D] text-white'
                  : 'bg-[#1E293B] hover:bg-[#0F172A] text-white'
              }`}
            >
              {isAdmin ? (
                <ShieldCheck className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              {isAdmin ? 'Yönetici Paneli' : 'Yönetici Girişi'}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile navigation & side drawer triggers (non-sticky to keep mobile sticky height minimal) */}
      <div className="xl:hidden border-b border-[#E2E6EC] bg-white">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 overflow-x-auto">
          <div className="flex items-center gap-1 md:hidden shrink-0">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    active
                      ? 'bg-[#1E293B] text-white'
                      : 'text-[#4B5563] hover:bg-[#F6F7F9]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <button
              type="button"
              onClick={() => setMobileGamesOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg whitespace-nowrap"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-[#C8102E]" />
              Oyun Alanım ({data.games.length})
            </button>
            <button
              type="button"
              onClick={() => setMobileRightOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5 text-[#C8102E]" />
              Saat & Söz
            </button>
          </div>
        </div>
      </div>

      {/* Main 3-Column Layout */}
      <main className="flex-1 w-full max-w-[1480px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex items-start gap-6">
          {/* Left Sidebar: Oyun Alanım (Desktop) */}
          <aside className="hidden xl:block w-[264px] shrink-0 sticky top-24">
            <GameSidebar
              games={data.games}
              isAdmin={isAdmin}
              onAddGame={handleAddGame}
              onDeleteGame={handleDeleteGame}
              onNotify={notify}
            />
          </aside>

          {/* Center Main Workspace */}
          <div className="flex-1 min-w-0">
            {activeTab === 'ozet' && (
              <OverviewView data={data} isAdmin={isAdmin} onNavigate={navigate} />
            )}

            {activeTab === 'takip' && (
              <WeeklyTracker
                currentWeek={data.currentWeek}
                students={data.students}
                weeklyTracking={data.weeklyTracking}
                isAdmin={isAdmin}
                onChangeWeek={handleChangeWeek}
                onUpdateEntry={handleUpdateTrackingEntry}
                onUpdateWeekNote={handleUpdateWeekNote}
                onAddStudent={handleAddStudent}
                onDeleteStudent={handleDeleteStudent}
                onNotify={notify}
              />
            )}

            {activeTab === 'odevler' && (
              <HomeworkView
                homeworks={data.homeworks}
                currentWeek={data.currentWeek}
                isAdmin={isAdmin}
                onAddHomework={handleAddHomework}
                onDeleteHomework={handleDeleteHomework}
                onNotify={notify}
              />
            )}

            {activeTab === 'soz-hakki' && (
              <ParticipationView
                students={data.students}
                isAdmin={isAdmin}
                onToggleHandRaised={handleToggleHandRaised}
                onGrantFloor={handleGrantFloor}
                onResetSpoken={handleResetSpoken}
                onClearAllHands={handleClearAllHands}
                onAddStudent={handleAddStudent}
                onDeleteStudent={handleDeleteStudent}
                onNotify={notify}
              />
            )}

            {activeTab === 'plan-not' && (
              <PlansAndResourcesView
                currentWeek={data.currentWeek}
                lessonPlans={data.lessonPlans}
                resources={data.resources}
                announcements={data.announcements}
                isAdmin={isAdmin}
                onAddLessonPlan={handleAddLessonPlan}
                onToggleLessonPlan={handleToggleLessonPlan}
                onDeleteLessonPlan={handleDeleteLessonPlan}
                onAddResource={handleAddResource}
                onDeleteResource={handleDeleteResource}
                onAddAnnouncement={handleAddAnnouncement}
                onTogglePinAnnouncement={handleTogglePinAnnouncement}
                onDeleteAnnouncement={handleDeleteAnnouncement}
                onNotify={notify}
              />
            )}
          </div>

          {/* Right Sidebar: Live Clock + Turkish Literary Quotes (Desktop) */}
          <aside className="hidden xl:block w-[280px] shrink-0 sticky top-24">
            <RightPanel
              customQuotes={data.customQuotes}
              isAdmin={isAdmin}
              onAddQuote={handleAddQuote}
              onDeleteQuote={handleDeleteQuote}
              onNotify={notify}
            />
          </aside>
        </div>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E2E6EC] bg-white mt-auto">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>
            Muallim Defteri · Burak Turgut & Canan Yakut Sınıf Portalı
          </span>
          <button
            type="button"
            onClick={() => setAdminModalOpen(true)}
            className="text-[#4B5563] hover:text-[#111827] hover:underline transition-colors"
          >
            {isAdmin ? 'Yönetici Paneli ve Yedekleme' : 'Öğretmen Yönetici Girişi'}
          </button>
        </div>
      </footer>

      {/* Mobile / Tablet Slide-over: Oyun Alanım */}
      {mobileGamesOpen && (
        <div
          className="fixed inset-0 z-50 xl:hidden bg-black/40 backdrop-blur-[2px] flex justify-start"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileGamesOpen(false);
          }}
        >
          <div className="w-full max-w-xs bg-[#F6F7F9] h-full overflow-y-auto p-4">
            <GameSidebar
              games={data.games}
              isAdmin={isAdmin}
              onAddGame={handleAddGame}
              onDeleteGame={handleDeleteGame}
              onNotify={notify}
              onCloseMobile={() => setMobileGamesOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Mobile / Tablet Slide-over: Saat & Günün Sözü */}
      {mobileRightOpen && (
        <div
          className="fixed inset-0 z-50 xl:hidden bg-black/40 backdrop-blur-[2px] flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileRightOpen(false);
          }}
        >
          <div className="w-full max-w-xs bg-[#F6F7F9] h-full overflow-y-auto p-4">
            <RightPanel
              customQuotes={data.customQuotes}
              isAdmin={isAdmin}
              onAddQuote={handleAddQuote}
              onDeleteQuote={handleDeleteQuote}
              onNotify={notify}
              onCloseMobile={() => setMobileRightOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Separate Admin Login & Backup Modal */}
      <AdminModal
        isOpen={adminModalOpen}
        isAdmin={isAdmin}
        data={data}
        onClose={() => setAdminModalOpen(false)}
        onLogin={handleLogin}
        onLogout={handleLogout}
        onImportData={handleImportData}
        onResetData={handleResetData}
        onNotify={notify}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg text-xs font-medium shadow-lg border transition-all max-w-[90vw] ${
            toast.tone === 'error'
              ? 'bg-[#991B1B] text-white border-[#7F1D1D]'
              : toast.tone === 'success'
              ? 'bg-[#166534] text-white border-[#14532D]'
              : 'bg-[#1E293B] text-white border-[#0F172A]'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
