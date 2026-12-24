import React from 'react';
import {
  ArrowRight,
  CalendarPlus,
  Download,
  Pin,
} from 'lucide-react';
import { ActiveTab, PortalData } from '../types/portal';
import { TurkishFlag } from './TurkishFlag';
import {
  buildGoogleCalendarUrl,
  downloadIcsFile,
  formatShortTurkishDate,
  formatTurkishDate,
} from '../utils/storage';

interface OverviewViewProps {
  data: PortalData;
  isAdmin: boolean;
  onNavigate: (tab: ActiveTab) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  data,
  isAdmin,
  onNavigate,
}) => {
  const trackedStudents = data.students.filter((s) => s.trackedWeekly);
  const handRaisedCount = data.students.filter((s) => s.handRaised).length;

  const pinnedAnnouncements = [...data.announcements]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 2);

  const upcomingHomeworks = [...data.homeworks]
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 3);

  const weekPlans = data.lessonPlans.filter((p) => p.weekNumber === data.currentWeek);
  const completedPlans = weekPlans.filter((p) => p.completed).length;

  return (
    <div className="space-y-6">
      {/* Top-center waving Turkish Flag masthead */}
      <section className="bg-white border border-[#E2E6EC] rounded-2xl px-6 py-8 sm:px-10 sm:py-10 text-center">
        <div className="flex justify-center mb-6">
          <TurkishFlag />
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111827]">
          Burak Turgut & Canan Yakut
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#4B5563] max-w-xl mx-auto leading-relaxed">
          Haftalık öğrenci ödev ve devamsızlık takibi, ders planları, kaynak paylaşımları ve
          sınıf içi söz hakkı portalı.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
          <span className="tabular-nums">{data.currentWeek}. Hafta Aktif</span>
          <span aria-hidden="true">·</span>
          <span>{isAdmin ? 'Yönetici Modu (Düzenleme Açık)' : 'Öğrenci Görüntüleme Modu'}</span>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('odevler')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-lg transition-colors whitespace-nowrap"
          >
            Ödevleri Gör
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('soz-hakki')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#111827] bg-[#F6F7F9] hover:bg-[#ECEFF3] border border-[#E2E6EC] rounded-lg transition-colors whitespace-nowrap"
          >
            Söz Hakkı Seçici
          </button>
        </div>
      </section>

      {/* Clean factual summary row (no nested cards, hairline dividers) */}
      <section className="bg-white border border-[#E2E6EC] rounded-2xl grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E6EC]">
        <button
          type="button"
          onClick={() => onNavigate('takip')}
          className="p-5 text-left hover:bg-[#F8F9FB] transition-colors rounded-tl-2xl sm:rounded-l-2xl"
        >
          <p className="text-xs font-medium text-[#64748B]">Takipli Öğrenci</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-[#111827]">
            {trackedStudents.length}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">Haftalık çizelge</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('odevler')}
          className="p-5 text-left hover:bg-[#F8F9FB] transition-colors rounded-tr-2xl sm:rounded-none"
        >
          <p className="text-xs font-medium text-[#64748B]">Aktif Ödev</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-[#111827]">
            {data.homeworks.length}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">Google Takvim destekli</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('soz-hakki')}
          className="p-5 text-left hover:bg-[#F8F9FB] transition-colors rounded-bl-2xl sm:rounded-none"
        >
          <p className="text-xs font-medium text-[#64748B]">Söz Hakkı Havuzu</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-[#111827]">
            {data.students.length}
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {handRaisedCount} parmak kaldıran
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('plan-not')}
          className="p-5 text-left hover:bg-[#F8F9FB] transition-colors rounded-br-2xl sm:rounded-r-2xl"
        >
          <p className="text-xs font-medium text-[#64748B]">Ders Planı</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-[#111827]">
            {completedPlans}/{weekPlans.length}
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {data.currentWeek}. hafta tamamlandı
          </p>
        </button>
      </section>

      {/* Pinned teacher announcements */}
      {pinnedAnnouncements.length > 0 && (
        <section className="bg-white border border-[#E2E6EC] rounded-2xl p-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E2E6EC]">
            <h2 className="font-display text-xl font-semibold text-[#111827]">
              Öğretmen Duyuruları
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('plan-not')}
              className="text-xs font-medium text-[#C8102E] hover:underline whitespace-nowrap shrink-0"
            >
              Tümünü Gör
            </button>
          </div>
          <div className="divide-y divide-[#E2E6EC]">
            {pinnedAnnouncements.map((item) => (
              <article key={item.id} className="py-4 first:pt-4 last:pb-0">
                <div className="flex items-center gap-2 text-xs text-[#64748B]">
                  {item.pinned && (
                    <span className="inline-flex items-center gap-1 font-medium text-[#C8102E]">
                      <Pin className="w-3 h-3" />
                      Sabitlenmiş
                    </span>
                  )}
                  {item.pinned && <span aria-hidden="true">·</span>}
                  <span>{item.author}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatTurkishDate(item.createdAt)}</span>
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-[#111827]">{item.title}</h3>
                <p className="mt-1 text-sm text-[#4B5563] leading-relaxed">{item.content}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Homeworks with Google Calendar buttons */}
      <section className="bg-white border border-[#E2E6EC] rounded-2xl p-6">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E2E6EC]">
          <h2 className="font-display text-xl font-semibold text-[#111827]">
            Yaklaşan Haftalık Ödevler
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('odevler')}
            className="text-xs font-medium text-[#C8102E] hover:underline whitespace-nowrap shrink-0"
          >
            Ödev Sayfası
          </button>
        </div>

        {upcomingHomeworks.length === 0 ? (
          <p className="py-6 text-sm text-[#64748B] text-center">
            Şu an için kayıtlı ödev bulunmuyor.
          </p>
        ) : (
          <div className="divide-y divide-[#E2E6EC]">
            {upcomingHomeworks.map((hw) => (
              <article
                key={hw.id}
                className="py-4 first:pt-4 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B]">
                    <span className="font-medium text-[#111827]">{hw.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Son teslim: {formatShortTurkishDate(hw.dueDate)} {hw.dueTime}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-[#111827]">{hw.title}</h3>
                  <p className="mt-1 text-sm text-[#4B5563] leading-relaxed line-clamp-2">
                    {hw.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={buildGoogleCalendarUrl(hw)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    Google Takvime Ekle
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadIcsFile(hw)}
                    className="inline-flex items-center gap-1 p-2 text-[#4B5563] hover:text-[#111827] bg-[#F6F7F9] hover:bg-[#ECEFF3] border border-[#E2E6EC] rounded-lg transition-colors"
                    title="Takvim dosyası (.ics) indir"
                    aria-label={`${hw.title} için takvim dosyası indir`}
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
