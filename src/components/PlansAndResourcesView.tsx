import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  FileText,
  Pin,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AnnouncementItem,
  LessonPlanItem,
  ResourceItem,
  WeekDayKey,
} from '../types/portal';
import { SUBJECT_OPTIONS, WEEK_DAYS } from '../data/seedData';
import {
  downloadDataUrl,
  downloadTextFile,
  formatTurkishDate,
  generateId,
  sanitizeExternalUrl,
} from '../utils/storage';

interface PlansAndResourcesViewProps {
  currentWeek: number;
  lessonPlans: LessonPlanItem[];
  resources: ResourceItem[];
  announcements: AnnouncementItem[];
  isAdmin: boolean;
  onAddLessonPlan: (plan: LessonPlanItem) => void;
  onToggleLessonPlan: (id: string) => void;
  onDeleteLessonPlan: (id: string) => void;
  onAddResource: (resource: ResourceItem) => void;
  onDeleteResource: (id: string) => void;
  onAddAnnouncement: (ann: AnnouncementItem) => void;
  onTogglePinAnnouncement: (id: string) => void;
  onDeleteAnnouncement: (id: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

type SubTab = 'planlar' | 'kaynaklar' | 'mesajlar';

const MAX_ATTACHMENT_BYTES = 1.5 * 1024 * 1024; // 1.5 MB safe localStorage cap

export const PlansAndResourcesView: React.FC<PlansAndResourcesViewProps> = ({
  currentWeek,
  lessonPlans,
  resources,
  announcements,
  isAdmin,
  onAddLessonPlan,
  onToggleLessonPlan,
  onDeleteLessonPlan,
  onAddResource,
  onDeleteResource,
  onAddAnnouncement,
  onTogglePinAnnouncement,
  onDeleteAnnouncement,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('planlar');
  const [showForm, setShowForm] = useState(false);

  // Lesson plan form state
  const [planWeek, setPlanWeek] = useState(currentWeek);
  const [planDay, setPlanDay] = useState<WeekDayKey>('pazartesi');
  const [planHour, setPlanHour] = useState('1. Ders');
  const [planSubject, setPlanSubject] = useState('Matematik');
  const [planTopic, setPlanTopic] = useState('');
  const [planObjectives, setPlanObjectives] = useState('');
  const [planNotes, setPlanNotes] = useState('');
  const [planAttachment, setPlanAttachment] = useState<{
    name: string;
    type: string;
    content: string;
  } | null>(null);
  const [weekFilter, setWeekFilter] = useState<number | 'all'>('all');
  const planFileRef = useRef<HTMLInputElement>(null);

  // Resource form state
  const [resTitle, setResTitle] = useState('');
  const [resSubject, setResSubject] = useState('Genel');
  const [resKind, setResKind] = useState<'baglanti' | 'dosya' | 'not'>('baglanti');
  const [resUrl, setResUrl] = useState('');
  const [resDesc, setResDesc] = useState('');
  const [resAttachment, setResAttachment] = useState<{
    name: string;
    type: string;
    content: string;
  } | null>(null);
  const resFileRef = useRef<HTMLInputElement>(null);

  // Announcement form state
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annAuthor, setAnnAuthor] = useState('Burak Turgut');
  const [annPinned, setAnnPinned] = useState(true);

  const [previewPlanId, setPreviewPlanId] = useState<string | null>(null);

  const handleFilePick = (
    file: File | undefined,
    onLoaded: (att: { name: string; type: string; content: string }) => void
  ) => {
    if (!file) return;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      onNotify('Dosya çok büyük. Lütfen 1,5 MB altında bir dosya seçin.', 'error');
      return;
    }
    const isText =
      file.type.startsWith('text/') ||
      /\.(txt|md|csv|json)$/i.test(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      onLoaded({
        name: file.name,
        type: isText ? 'text/plain' : file.type || 'application/octet-stream',
        content: String(reader.result || ''),
      });
      onNotify(`"${file.name}" eklendi.`, 'success');
    };
    if (isText) {
      reader.readAsText(file, 'utf-8');
    } else {
      reader.readAsDataURL(file);
    }
  };

  const handleAddPlanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTopic.trim()) {
      onNotify('Lütfen ders konusunu yazın.', 'error');
      return;
    }
    onAddLessonPlan({
      id: generateId('lp'),
      weekNumber: Number(planWeek) || currentWeek,
      day: planDay,
      lessonHour: planHour.trim() || '1. Ders',
      subject: planSubject,
      topic: planTopic.trim(),
      objectives: planObjectives.trim() || 'Belirtilmedi',
      notes: planNotes.trim() || undefined,
      completed: false,
      attachmentName: planAttachment?.name,
      attachmentType: planAttachment?.type,
      attachmentContent: planAttachment?.content,
      createdAt: new Date().toISOString(),
    });
    setPlanTopic('');
    setPlanObjectives('');
    setPlanNotes('');
    setPlanAttachment(null);
    setShowForm(false);
    onNotify('Ders planı eklendi.', 'success');
  };

  const handleAddResourceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim()) {
      onNotify('Lütfen kaynak başlığını yazın.', 'error');
      return;
    }
    let safeUrl: string | undefined;
    if (resKind === 'baglanti') {
      const checked = sanitizeExternalUrl(resUrl);
      if (!checked) {
        onNotify('Geçerli bir bağlantı adresi girin.', 'error');
        return;
      }
      safeUrl = checked;
    }
    onAddResource({
      id: generateId('res'),
      title: resTitle.trim(),
      subject: resSubject,
      kind: resKind,
      url: safeUrl,
      description: resDesc.trim(),
      attachmentName: resAttachment?.name,
      attachmentType: resAttachment?.type,
      attachmentContent: resAttachment?.content,
      createdAt: new Date().toISOString(),
    });
    setResTitle('');
    setResUrl('');
    setResDesc('');
    setResAttachment(null);
    setShowForm(false);
    onNotify('Kaynak eklendi.', 'success');
  };

  const handleAddAnnouncementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) {
      onNotify('Başlık ve mesaj içeriği gereklidir.', 'error');
      return;
    }
    onAddAnnouncement({
      id: generateId('ann'),
      title: annTitle.trim(),
      content: annContent.trim(),
      author: annAuthor.trim() || 'Burak Turgut',
      pinned: annPinned,
      createdAt: new Date().toISOString(),
    });
    setAnnTitle('');
    setAnnContent('');
    setShowForm(false);
    onNotify('Mesaj / duyuru yayınlandı.', 'success');
  };

  const availableWeeks = useMemo(() => {
    const s = new Set(lessonPlans.map((p) => p.weekNumber));
    return Array.from(s).sort((a, b) => a - b);
  }, [lessonPlans]);

  const filteredPlans = useMemo(() => {
    const dayOrder = Object.fromEntries(WEEK_DAYS.map((d, i) => [d.key, i]));
    return lessonPlans
      .filter((p) => weekFilter === 'all' || p.weekNumber === weekFilter)
      .sort(
        (a, b) =>
          a.weekNumber - b.weekNumber ||
          (dayOrder[a.day] ?? 0) - (dayOrder[b.day] ?? 0)
      );
  }, [lessonPlans, weekFilter]);

  const sortedAnnouncements = useMemo(
    () =>
      [...announcements].sort(
        (a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt)
      ),
    [announcements]
  );

  const downloadAttachment = (name: string, type?: string, content?: string) => {
    if (!content) return;
    if (content.startsWith('data:')) {
      downloadDataUrl(name, content);
    } else {
      downloadTextFile(name, content, type || 'text/plain;charset=utf-8');
    }
  };

  return (
    <div className="bg-white border border-[#E2E6EC] rounded-2xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E2E6EC]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111827]">
            Ders Planları, Kaynak & Notlar
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Haftalık ders planları, paylaşılan çalışma kaynakları ve öğretmen mesajları.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showForm
              ? 'Formu Kapat'
              : subTab === 'planlar'
              ? 'Plan Ekle / Yükle'
              : subTab === 'kaynaklar'
              ? 'Kaynak Ekle'
              : 'Mesaj / Duyuru Ekle'}
          </button>
        )}
      </div>

      {/* Sub-navigation segmented bar */}
      <div className="mt-5 inline-flex flex-wrap items-center gap-1 p-1 bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg">
        <button
          type="button"
          onClick={() => {
            setSubTab('planlar');
            setShowForm(false);
          }}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            subTab === 'planlar'
              ? 'bg-white text-[#111827] shadow-sm'
              : 'text-[#64748B] hover:text-[#111827]'
          }`}
        >
          Ders Planları ({lessonPlans.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setSubTab('kaynaklar');
            setShowForm(false);
          }}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            subTab === 'kaynaklar'
              ? 'bg-white text-[#111827] shadow-sm'
              : 'text-[#64748B] hover:text-[#111827]'
          }`}
        >
          Kaynak & Notlar ({resources.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setSubTab('mesajlar');
            setShowForm(false);
          }}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            subTab === 'mesajlar'
              ? 'bg-white text-[#111827] shadow-sm'
              : 'text-[#64748B] hover:text-[#111827]'
          }`}
        >
          Mesaj & Duyurular ({announcements.length})
        </button>
      </div>

      {/* TAB 1: DERS PLANLARI */}
      {subTab === 'planlar' && (
        <div className="mt-5">
          {isAdmin && showForm && (
            <form
              onSubmit={handleAddPlanSubmit}
              className="mb-6 pb-6 border-b border-[#E2E6EC] space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Hafta</label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={planWeek}
                    onChange={(e) => setPlanWeek(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Gün</label>
                  <select
                    value={planDay}
                    onChange={(e) => setPlanDay(e.target.value as WeekDayKey)}
                    className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg"
                  >
                    {WEEK_DAYS.map((d) => (
                      <option key={d.key} value={d.key}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Ders Saati
                  </label>
                  <input
                    type="text"
                    value={planHour}
                    onChange={(e) => setPlanHour(e.target.value)}
                    placeholder="1. Ders"
                    className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Ders</label>
                  <select
                    value={planSubject}
                    onChange={(e) => setPlanSubject(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg"
                  >
                    {SUBJECT_OPTIONS.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">Konu</label>
                <input
                  type="text"
                  value={planTopic}
                  onChange={(e) => setPlanTopic(e.target.value)}
                  placeholder="Dersin konusu"
                  className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Kazanım / Hedef
                </label>
                <textarea
                  rows={2}
                  value={planObjectives}
                  onChange={(e) => setPlanObjectives(e.target.value)}
                  placeholder="Bu derste hedeflenen kazanımlar..."
                  className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => planFileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#374151] bg-white border border-[#E2E6EC] hover:bg-[#F6F7F9] rounded-lg"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Dosya Yükle (.txt, .pdf, .csv, görsel)
                  </button>
                  <input
                    ref={planFileRef}
                    type="file"
                    accept=".txt,.md,.csv,.json,.pdf,image/*"
                    onChange={(e) => {
                      handleFilePick(e.target.files?.[0], setPlanAttachment);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  {planAttachment && (
                    <span className="text-xs text-[#166534] font-medium truncate max-w-[180px]">
                      {planAttachment.name}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium text-white bg-[#C8102E] hover:bg-[#A00C24] rounded-lg transition-colors"
                >
                  Planı Kaydet
                </button>
              </div>
            </form>
          )}

          {availableWeeks.length > 1 && (
            <div className="mb-4 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setWeekFilter('all')}
                className={`px-3 py-1 text-xs font-medium rounded-md ${
                  weekFilter === 'all'
                    ? 'bg-[#1E293B] text-white'
                    : 'bg-[#F6F7F9] text-[#4B5563]'
                }`}
              >
                Tüm Haftalar
              </button>
              {availableWeeks.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWeekFilter(w)}
                  className={`px-3 py-1 text-xs font-medium rounded-md tabular-nums ${
                    weekFilter === w
                      ? 'bg-[#1E293B] text-white'
                      : 'bg-[#F6F7F9] text-[#4B5563]'
                  }`}
                >
                  {w}. Hafta
                </button>
              ))}
            </div>
          )}

          {filteredPlans.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#64748B]">
              Henüz ders planı eklenmedi.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E6EC]">
              {filteredPlans.map((plan) => {
                const dayLabel = WEEK_DAYS.find((d) => d.key === plan.day)?.label ?? plan.day;
                const isTextPreview =
                  plan.attachmentContent && !plan.attachmentContent.startsWith('data:');

                return (
                  <article key={plan.id} className="py-4 first:pt-1 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (!isAdmin) return;
                            onToggleLessonPlan(plan.id);
                          }}
                          className={`mt-0.5 shrink-0 ${
                            isAdmin ? 'cursor-pointer' : 'cursor-default'
                          }`}
                          title={plan.completed ? 'Tamamlandı' : 'Bekliyor'}
                          aria-label={plan.completed ? 'Plan tamamlandı' : 'Plan bekliyor'}
                        >
                          {plan.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
                          ) : (
                            <Circle className="w-5 h-5 text-[#CBD5E1]" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B]">
                            <span className="font-semibold text-[#C8102E]">{plan.subject}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{plan.weekNumber}. Hafta</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {dayLabel}, {plan.lessonHour}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{plan.completed ? 'Tamamlandı' : 'Planlandı'}</span>
                          </div>
                          <h3 className="mt-1 text-base font-semibold text-[#111827]">
                            {plan.topic}
                          </h3>
                          <p className="mt-1 text-sm text-[#4B5563] leading-relaxed">
                            {plan.objectives}
                          </p>
                          {plan.notes && (
                            <p className="mt-1 text-xs text-[#64748B]">Not: {plan.notes}</p>
                          )}

                          {plan.attachmentName && plan.attachmentContent && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  downloadAttachment(
                                    plan.attachmentName!,
                                    plan.attachmentType,
                                    plan.attachmentContent
                                  )
                                }
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] hover:bg-[#ECEFF3] rounded-md"
                              >
                                <Download className="w-3.5 h-3.5" />
                                {plan.attachmentName}
                              </button>
                              {isTextPreview && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewPlanId(previewPlanId === plan.id ? null : plan.id)
                                  }
                                  className="text-xs font-medium text-[#C8102E] hover:underline"
                                >
                                  {previewPlanId === plan.id ? 'Önizlemeyi Gizle' : 'Önizle'}
                                </button>
                              )}
                            </div>
                          )}

                          {previewPlanId === plan.id && isTextPreview && (
                            <pre className="mt-3 p-3 text-xs text-[#374151] bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg overflow-x-auto whitespace-pre-wrap leading-relaxed">
                              {plan.attachmentContent}
                            </pre>
                          )}
                        </div>
                      </div>

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteLessonPlan(plan.id);
                            onNotify('Ders planı silindi.', 'info');
                          }}
                          className="p-1.5 text-[#64748B] hover:text-[#C8102E] rounded-lg shrink-0"
                          title="Planı Sil"
                          aria-label={`${plan.topic} planını sil`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: KAYNAK & NOTLAR */}
      {subTab === 'kaynaklar' && (
        <div className="mt-5">
          {isAdmin && showForm && (
            <form
              onSubmit={handleAddResourceSubmit}
              className="mb-6 pb-6 border-b border-[#E2E6EC] space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Başlık
                  </label>
                  <input
                    type="text"
                    value={resTitle}
                    onChange={(e) => setResTitle(e.target.value)}
                    placeholder="Örn: Kesirler Konu Özeti"
                    className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Ders</label>
                  <select
                    value={resSubject}
                    onChange={(e) => setResSubject(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg"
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
                  <label className="block text-xs font-medium text-[#374151] mb-1">Tür</label>
                  <select
                    value={resKind}
                    onChange={(e) =>
                      setResKind(e.target.value as 'baglanti' | 'dosya' | 'not')
                    }
                    className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg"
                  >
                    <option value="baglanti">Web Bağlantısı</option>
                    <option value="not">Ders Notu</option>
                    <option value="dosya">Dosya Eki</option>
                  </select>
                </div>
                {resKind === 'baglanti' && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      Bağlantı (URL)
                    </label>
                    <input
                      type="text"
                      value={resUrl}
                      onChange={(e) => setResUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg"
                    />
                  </div>
                )}
                {resKind === 'dosya' && (
                  <div className="sm:col-span-2 flex items-end gap-2">
                    <button
                      type="button"
                      onClick={() => resFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#374151] bg-white border border-[#E2E6EC] hover:bg-[#F6F7F9] rounded-lg"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Dosya Seç
                    </button>
                    <input
                      ref={resFileRef}
                      type="file"
                      accept=".txt,.md,.csv,.json,.pdf,image/*"
                      onChange={(e) => {
                        handleFilePick(e.target.files?.[0], setResAttachment);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    {resAttachment && (
                      <span className="text-xs text-[#166534] font-medium truncate">
                        {resAttachment.name}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  İçerik / Açıklama
                </label>
                <textarea
                  rows={3}
                  value={resDesc}
                  onChange={(e) => setResDesc(e.target.value)}
                  placeholder="Öğrenciler için kısa not veya kaynak içeriği..."
                  className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium text-white bg-[#C8102E] hover:bg-[#A00C24] rounded-lg transition-colors"
                >
                  Kaynağı Paylaş
                </button>
              </div>
            </form>
          )}

          {resources.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#64748B]">
              Henüz kaynak veya not paylaşılmadı.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E6EC]">
              {resources.map((res) => (
                <article key={res.id} className="py-4 first:pt-1 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B]">
                        <span className="font-semibold text-[#C8102E]">{res.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {res.kind === 'baglanti'
                            ? 'Web Bağlantısı'
                            : res.kind === 'dosya'
                            ? 'Dosya'
                            : 'Ders Notu'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatTurkishDate(res.createdAt)}</span>
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-[#111827] flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-[#64748B] shrink-0" />
                        <span>{res.title}</span>
                      </h3>
                      {res.description && (
                        <p className="mt-1.5 text-sm text-[#4B5563] leading-relaxed whitespace-pre-line">
                          {res.description}
                        </p>
                      )}
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        {res.url && (
                          <a
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-md"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Kaynağı Aç
                          </a>
                        )}
                        {res.attachmentName && res.attachmentContent && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadAttachment(
                                res.attachmentName!,
                                res.attachmentType,
                                res.attachmentContent
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] hover:bg-[#ECEFF3] rounded-md"
                          >
                            <Download className="w-3.5 h-3.5" />
                            {res.attachmentName}
                          </button>
                        )}
                      </div>
                    </div>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteResource(res.id);
                          onNotify('Kaynak kaldırıldı.', 'info');
                        }}
                        className="p-1.5 text-[#64748B] hover:text-[#C8102E] rounded-lg shrink-0"
                        title="Kaynağı Sil"
                        aria-label={`${res.title} kaynağını sil`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MESAJ & DUYURULAR */}
      {subTab === 'mesajlar' && (
        <div className="mt-5">
          {isAdmin && showForm && (
            <form
              onSubmit={handleAddAnnouncementSubmit}
              className="mb-6 pb-6 border-b border-[#E2E6EC] space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Mesaj / Duyuru Başlığı
                  </label>
                  <input
                    type="text"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="Örn: Cuma Günü Kitap Okuma Saati"
                    className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Gönderen
                  </label>
                  <select
                    value={annAuthor}
                    onChange={(e) => setAnnAuthor(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg"
                  >
                    <option value="Burak Turgut">Burak Turgut</option>
                    <option value="Canan Yakut">Canan Yakut</option>
                    <option value="Burak Turgut & Canan Yakut">Burak Turgut & Canan Yakut</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Mesaj Metni
                </label>
                <textarea
                  rows={3}
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  placeholder="Öğrencilere ve velilere iletmek istediğiniz mesaj..."
                  className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-[#374151] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={annPinned}
                    onChange={(e) => setAnnPinned(e.target.checked)}
                    className="rounded border-[#CBD5E1]"
                  />
                  Özet sayfasında üstte sabitle
                </label>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium text-white bg-[#C8102E] hover:bg-[#A00C24] rounded-lg transition-colors"
                >
                  Mesajı Yayınla
                </button>
              </div>
            </form>
          )}

          {sortedAnnouncements.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#64748B]">
              Henüz duyuru veya mesaj eklenmedi.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E6EC]">
              {sortedAnnouncements.map((ann) => (
                <article key={ann.id} className="py-4 first:pt-1 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B]">
                        {ann.pinned && (
                          <>
                            <span className="inline-flex items-center gap-1 font-medium text-[#C8102E]">
                              <Pin className="w-3 h-3" />
                              Sabitlenmiş
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span>{ann.author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatTurkishDate(ann.createdAt)}</span>
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-[#111827]">
                        {ann.title}
                      </h3>
                      <p className="mt-1 text-sm text-[#4B5563] leading-relaxed whitespace-pre-line">
                        {ann.content}
                      </p>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onTogglePinAnnouncement(ann.id)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            ann.pinned
                              ? 'text-[#C8102E] bg-[#FEF2F2]'
                              : 'text-[#64748B] hover:text-[#111827]'
                          }`}
                          title={ann.pinned ? 'Sabitlemeyi Kaldır' : 'Üste Sabitle'}
                          aria-label={ann.pinned ? 'Sabitlemeyi kaldır' : 'Üste sabitle'}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteAnnouncement(ann.id);
                            onNotify('Mesaj silindi.', 'info');
                          }}
                          className="p-1.5 text-[#64748B] hover:text-[#C8102E] rounded-lg"
                          title="Mesajı Sil"
                          aria-label={`${ann.title} mesajını sil`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
