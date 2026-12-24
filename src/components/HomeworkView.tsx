import React, { useMemo, useState } from 'react';
import { CalendarPlus, Download, Plus, Trash2, X } from 'lucide-react';
import { HomeworkItem } from '../types/portal';
import { SUBJECT_OPTIONS } from '../data/seedData';
import {
  buildGoogleCalendarUrl,
  downloadIcsFile,
  formatShortTurkishDate,
  generateId,
} from '../utils/storage';

interface HomeworkViewProps {
  homeworks: HomeworkItem[];
  currentWeek: number;
  isAdmin: boolean;
  onAddHomework: (hw: HomeworkItem) => void;
  onDeleteHomework: (id: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export const HomeworkView: React.FC<HomeworkViewProps> = ({
  homeworks,
  currentWeek,
  isAdmin,
  onAddHomework,
  onDeleteHomework,
  onNotify,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<string>('Tümü');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Matematik');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().slice(0, 10);
  });
  const [dueTime, setDueTime] = useState('18:00');
  const [weekNumber, setWeekNumber] = useState(currentWeek);
  const [description, setDescription] = useState('');
  const [reminderNote, setReminderNote] = useState('');

  const subjectsInUse = useMemo(() => {
    const set = new Set(homeworks.map((h) => h.subject));
    return ['Tümü', ...Array.from(set)];
  }, [homeworks]);

  const filteredHomeworks = useMemo(() => {
    return [...homeworks]
      .filter((hw) => selectedSubject === 'Tümü' || hw.subject === selectedSubject)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [homeworks, selectedSubject]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    if (!trimmedTitle || !trimmedDesc) {
      onNotify('Ödev başlığı ve açıklaması gereklidir.', 'error');
      return;
    }

    onAddHomework({
      id: generateId('hw'),
      title: trimmedTitle,
      subject,
      dueDate,
      dueTime,
      weekNumber: Number(weekNumber) || currentWeek,
      description: trimmedDesc,
      reminderNote: reminderNote.trim() || undefined,
      createdAt: new Date().toISOString(),
    });

    setTitle('');
    setDescription('');
    setReminderNote('');
    setShowForm(false);
    onNotify('Ödev eklendi. Öğrenciler artık Google Takvime ekleyebilir.', 'success');
  };

  return (
    <div className="bg-white border border-[#E2E6EC] rounded-2xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E2E6EC]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111827]">
            Haftalık Ödevler
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            “Google Takvime Ekle” düğmesiyle ödevleri kendi takviminize ekleyip bildirim
            alabilirsiniz.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showForm ? 'Formu Kapat' : 'Yeni Ödev Ekle'}
          </button>
        )}
      </div>

      {isAdmin && showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-5 pb-6 border-b border-[#E2E6EC] space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Ödev Başlığı
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Problemler Çalışma Yaprağı"
                className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">Ders</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B]"
              >
                {SUBJECT_OPTIONS.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Son Teslim Tarihi
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Hatırlatma Saati
              </label>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">Hafta</label>
              <input
                type="number"
                min={1}
                max={40}
                value={weekNumber}
                onChange={(e) => setWeekNumber(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1">
              Ödev Açıklaması
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Sayfa numaraları, yapılacak çalışma ve teslim detaylarını yazın..."
              className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1">
              Hatırlatma Notu (İsteğe bağlı)
            </label>
            <input
              type="text"
              value={reminderNote}
              onChange={(e) => setReminderNote(e.target.value)}
              placeholder="Örn: Renkli kalemlerinizi getirmeyi unutmayın."
              className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-[#C8102E] hover:bg-[#A00C24] rounded-lg transition-colors"
            >
              Ödevi Yayınla
            </button>
          </div>
        </form>
      )}

      {/* Subject filter bar */}
      {subjectsInUse.length > 1 && (
        <div className="mt-5 flex flex-wrap items-center gap-1.5">
          {subjectsInUse.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSelectedSubject(subj)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                selectedSubject === subj
                  ? 'bg-[#1E293B] text-white'
                  : 'bg-[#F6F7F9] text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>
      )}

      {/* Homework list */}
      {filteredHomeworks.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-medium text-[#374151]">Ödev bulunamadı</p>
          <p className="text-xs text-[#64748B] mt-1">
            {isAdmin
              ? 'Yukarıdaki "Yeni Ödev Ekle" düğmesinden ilk ödevi paylaşabilirsiniz.'
              : 'Bu filtrede kayıtlı ödev yer almıyor.'}
          </p>
        </div>
      ) : (
        <div className="mt-4 divide-y divide-[#E2E6EC]">
          {filteredHomeworks.map((hw) => (
            <article key={hw.id} className="py-5 first:pt-2 last:pb-0">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B]">
                    <span className="font-semibold text-[#C8102E]">{hw.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{hw.weekNumber}. Hafta</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Teslim: {formatShortTurkishDate(hw.dueDate)} saat {hw.dueTime}
                    </span>
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-semibold text-[#111827]">
                    {hw.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#4B5563] leading-relaxed whitespace-pre-line">
                    {hw.description}
                  </p>
                  {hw.reminderNote && (
                    <p className="mt-2 text-xs text-[#64748B]">
                      Not: {hw.reminderNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
                  <a
                    href={buildGoogleCalendarUrl(hw)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    Google Takvime Ekle
                  </a>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => downloadIcsFile(hw)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#374151] bg-[#F6F7F9] hover:bg-[#ECEFF3] border border-[#E2E6EC] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      .ics İndir
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteHomework(hw.id);
                          onNotify('Ödev silindi.', 'info');
                        }}
                        className="p-1.5 text-[#64748B] hover:text-[#C8102E] rounded-lg transition-colors"
                        title="Ödevi Sil"
                        aria-label={`${hw.title} ödevini sil`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
