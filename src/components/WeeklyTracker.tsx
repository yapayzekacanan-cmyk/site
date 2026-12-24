import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  AttendanceStatus,
  DailyTrackingRecord,
  HomeworkCheckStatus,
  Student,
  WeekDayKey,
  WeeklyRecord,
} from '../types/portal';
import { WEEK_DAYS } from '../data/seedData';
import { downloadTextFile, generateId, maskSurnameInput } from '../utils/storage';

interface WeeklyTrackerProps {
  currentWeek: number;
  students: Student[];
  weeklyTracking: Record<string, WeeklyRecord>;
  isAdmin: boolean;
  onChangeWeek: (week: number) => void;
  onUpdateEntry: (
    week: number,
    studentId: string,
    day: WeekDayKey,
    next: DailyTrackingRecord
  ) => void;
  onUpdateWeekNote: (week: number, note: string) => void;
  onAddStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const ATTENDANCE_CYCLE: AttendanceStatus[] = ['bos', 'var', 'yok', 'izinli', 'gec'];
const HOMEWORK_CYCLE: HomeworkCheckStatus[] = ['bos', 'yapildi', 'eksik', 'yapilmadi'];

const ATTENDANCE_META: Record<
  AttendanceStatus,
  { label: string; short: string; className: string }
> = {
  bos: { label: 'Girilmedi', short: '—', className: 'text-[#94A3B8] bg-[#F8F9FB]' },
  var: { label: 'Var', short: 'Var', className: 'text-[#166534] bg-[#ECFDF5]' },
  yok: { label: 'Yok', short: 'Yok', className: 'text-[#991B1B] bg-[#FEF2F2]' },
  izinli: { label: 'İzinli', short: 'İzin', className: 'text-[#92400E] bg-[#FFFBEB]' },
  gec: { label: 'Geç', short: 'Geç', className: 'text-[#1E40AF] bg-[#EFF6FF]' },
};

const HOMEWORK_META: Record<
  HomeworkCheckStatus,
  { label: string; short: string; className: string }
> = {
  bos: { label: 'Girilmedi', short: '—', className: 'text-[#94A3B8] bg-[#F8F9FB]' },
  yapildi: { label: 'Yapıldı', short: 'Tam', className: 'text-[#166534] bg-[#ECFDF5]' },
  eksik: { label: 'Eksik', short: 'Eksik', className: 'text-[#92400E] bg-[#FFFBEB]' },
  yapilmadi: { label: 'Yapılmadı', short: 'Yok', className: 'text-[#991B1B] bg-[#FEF2F2]' },
};

export const WeeklyTracker: React.FC<WeeklyTrackerProps> = ({
  currentWeek,
  students,
  weeklyTracking,
  isAdmin,
  onChangeWeek,
  onUpdateEntry,
  onUpdateWeekNote,
  onAddStudent,
  onDeleteStudent,
  onNotify,
}) => {
  const [mode, setMode] = useState<'odev' | 'devamsizlik'>('odev');
  const [showAddForm, setShowAddForm] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [surname, setSurname] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [grade, setGrade] = useState('6-A');

  const trackedStudents = useMemo(
    () => students.filter((s) => s.trackedWeekly),
    [students]
  );

  const weekKey = `week-${currentWeek}`;
  const weekRecord: WeeklyRecord = weeklyTracking[weekKey] ?? { entries: {}, note: '' };

  const getEntry = (studentId: string, day: WeekDayKey): DailyTrackingRecord => {
    return (
      weekRecord.entries[`${studentId}_${day}`] ?? {
        attendance: 'bos',
        homework: 'bos',
      }
    );
  };

  const handleCellClick = (studentId: string, day: WeekDayKey) => {
    if (!isAdmin) {
      onNotify('Değişiklik yapmak için yönetici girişi yapın.', 'info');
      return;
    }
    const current = getEntry(studentId, day);
    if (mode === 'devamsizlik') {
      const nextIdx = (ATTENDANCE_CYCLE.indexOf(current.attendance) + 1) % ATTENDANCE_CYCLE.length;
      onUpdateEntry(currentWeek, studentId, day, {
        ...current,
        attendance: ATTENDANCE_CYCLE[nextIdx],
      });
    } else {
      const nextIdx = (HOMEWORK_CYCLE.indexOf(current.homework) + 1) % HOMEWORK_CYCLE.length;
      onUpdateEntry(currentWeek, studentId, day, {
        ...current,
        homework: HOMEWORK_CYCLE[nextIdx],
      });
    }
  };

  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fn = firstName.trim();
    if (!fn) {
      onNotify('Lütfen öğrenci adını yazın.', 'error');
      return;
    }
    const nextNum =
      Number(studentNumber) ||
      (students.reduce((max, s) => Math.max(max, s.number), 100) + 1);

    onAddStudent({
      id: generateId('stu'),
      firstName: fn,
      maskedSurname: maskSurnameInput(surname),
      number: nextNum,
      grade: grade.trim() || '6-A',
      trackedWeekly: true,
      handRaised: false,
      spokenCount: 0,
    });

    setFirstName('');
    setSurname('');
    setStudentNumber('');
    setShowAddForm(false);
    onNotify(`${fn} ${maskSurnameInput(surname)} listeye eklendi.`, 'success');
  };

  const handleExportCsv = () => {
    const headers = [
      'No',
      'Öğrenci',
      'Sınıf',
      ...WEEK_DAYS.map((d) => `${d.label} (${mode === 'odev' ? 'Ödev' : 'Devamsızlık'})`),
      'Özet',
    ];
    const rows = trackedStudents.map((stu) => {
      const cells = WEEK_DAYS.map((d) => {
        const entry = getEntry(stu.id, d.key);
        return mode === 'odev'
          ? HOMEWORK_META[entry.homework].label
          : ATTENDANCE_META[entry.attendance].label;
      });
      const summary =
        mode === 'odev'
          ? `${WEEK_DAYS.filter((d) => getEntry(stu.id, d.key).homework === 'yapildi').length}/5 Tam`
          : `${WEEK_DAYS.filter((d) => getEntry(stu.id, d.key).attendance === 'var').length} Var, ${
              WEEK_DAYS.filter((d) => getEntry(stu.id, d.key).attendance === 'yok').length
            } Yok`;
      return [stu.number, `${stu.firstName} ${stu.maskedSurname}`, stu.grade, ...cells, summary];
    });
    const csv =
      '\uFEFF' +
      [headers, ...rows].map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n');
    downloadTextFile(
      `hafta-${currentWeek}-${mode}-takip.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    onNotify('Haftalık çizelge CSV olarak indirildi.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E6EC] rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E2E6EC]">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111827]">
              Haftalık Öğrenci Takibi
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Öğrenci soyadları gizlilik için maskelenmiştir ({trackedStudents.length} öğrenci).
              {isAdmin
                ? ' Durumu değiştirmek için hücrelere tıklayın.'
                : ' Salt okunur öğrenci görünümü.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#374151] bg-white border border-[#E2E6EC] hover:bg-[#F6F7F9] rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              CSV İndir
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-lg transition-colors whitespace-nowrap"
              >
                {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                Öğrenci Ekle
              </button>
            )}
          </div>
        </div>

        {/* Add student form (admin only) */}
        {isAdmin && showAddForm && (
          <form
            onSubmit={handleAddStudentSubmit}
            className="mt-5 pb-5 border-b border-[#E2E6EC] grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">Ad</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Örn: Deniz"
                className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Soyad (Otomatik gizlenir)
              </label>
              <input
                type="text"
                value={surname}
                onChange={(e) => setSurname(e.target.value)}
                placeholder="Örn: Kaya → K***"
                className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">No</label>
                <input
                  type="number"
                  value={studentNumber}
                  onChange={(e) => setStudentNumber(e.target.value)}
                  placeholder="121"
                  className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">Sınıf</label>
                <input
                  type="text"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#C8102E] hover:bg-[#A00C24] rounded-lg transition-colors whitespace-nowrap"
            >
              Listeye Ekle
            </button>
          </form>
        )}

        {/* Controls row: Mode segmented toggle + Week navigation */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg self-start">
            <button
              type="button"
              onClick={() => setMode('odev')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'odev'
                  ? 'bg-white text-[#111827] shadow-sm'
                  : 'text-[#64748B] hover:text-[#111827]'
              }`}
            >
              Ödev Takibi
            </button>
            <button
              type="button"
              onClick={() => setMode('devamsizlik')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'devamsizlik'
                  ? 'bg-white text-[#111827] shadow-sm'
                  : 'text-[#64748B] hover:text-[#111827]'
              }`}
            >
              Devamsızlık Takibi
            </button>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              disabled={currentWeek <= 1}
              onClick={() => onChangeWeek(Math.max(1, currentWeek - 1))}
              className="p-2 text-[#374151] bg-white border border-[#E2E6EC] hover:bg-[#F6F7F9] disabled:opacity-40 rounded-lg transition-colors"
              aria-label="Önceki hafta"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-sm font-semibold text-[#111827] tabular-nums whitespace-nowrap">
              {currentWeek}. Hafta
            </span>
            <button
              type="button"
              onClick={() => onChangeWeek(currentWeek + 1)}
              className="p-2 text-[#374151] bg-white border border-[#E2E6EC] hover:bg-[#F6F7F9] rounded-lg transition-colors"
              aria-label="Sonraki hafta"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tracking Table */}
        <div className="mt-5 overflow-x-auto -mx-6 px-6 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr className="border-b border-[#E2E6EC] text-left">
                <th className="py-3 pr-3 text-xs font-semibold text-[#64748B] w-14">No</th>
                <th className="py-3 pr-3 text-xs font-semibold text-[#64748B]">Öğrenci</th>
                {WEEK_DAYS.map((day) => (
                  <th
                    key={day.key}
                    className="py-3 px-2 text-xs font-semibold text-[#64748B] text-center"
                  >
                    <span className="hidden sm:inline">{day.label}</span>
                    <span className="sm:hidden">{day.short}</span>
                  </th>
                ))}
                <th className="py-3 pl-3 text-xs font-semibold text-[#64748B] text-right">
                  Haftalık Özet
                </th>
                {isAdmin && <th className="py-3 pl-2 w-10" aria-label="İşlem" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFF3]">
              {trackedStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 9 : 8}
                    className="py-8 text-center text-sm text-[#64748B]"
                  >
                    Haftalık takip listesinde öğrenci bulunmuyor.
                  </td>
                </tr>
              ) : (
                trackedStudents.map((stu) => {
                  const summaryText =
                    mode === 'odev'
                      ? `${WEEK_DAYS.filter((d) => getEntry(stu.id, d.key).homework === 'yapildi').length} Tam · ${
                          WEEK_DAYS.filter((d) => getEntry(stu.id, d.key).homework === 'eksik').length
                        } Eksik`
                      : `${WEEK_DAYS.filter((d) => getEntry(stu.id, d.key).attendance === 'var').length} Var · ${
                          WEEK_DAYS.filter((d) => getEntry(stu.id, d.key).attendance === 'yok').length
                        } Yok`;

                  return (
                    <tr key={stu.id} className="hover:bg-[#F8F9FB] transition-colors">
                      <td className="py-3 pr-3 text-xs font-mono tabular-nums text-[#64748B]">
                        {stu.number}
                      </td>
                      <td className="py-3 pr-3">
                        <span className="text-sm font-medium text-[#111827] whitespace-nowrap">
                          {stu.firstName} {stu.maskedSurname}
                        </span>
                        <span className="ml-2 text-xs text-[#64748B]">{stu.grade}</span>
                      </td>
                      {WEEK_DAYS.map((day) => {
                        const entry = getEntry(stu.id, day.key);
                        const meta =
                          mode === 'odev'
                            ? HOMEWORK_META[entry.homework]
                            : ATTENDANCE_META[entry.attendance];

                        return (
                          <td key={day.key} className="py-2 px-1.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleCellClick(stu.id, day.key)}
                              title={`${stu.firstName} ${stu.maskedSurname} — ${day.label}: ${meta.label}${
                                isAdmin ? ' (Değiştirmek için tıklayın)' : ''
                              }`}
                              className={`w-full min-w-[58px] py-1.5 px-2 text-xs font-medium rounded-md transition-colors ${meta.className} ${
                                isAdmin
                                  ? 'hover:ring-1 hover:ring-[#1E293B]/30 cursor-pointer'
                                  : 'cursor-default'
                              }`}
                            >
                              {meta.short}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-3 pl-3 text-xs text-[#4B5563] text-right tabular-nums whitespace-nowrap">
                        {summaryText}
                      </td>
                      {isAdmin && (
                        <td className="py-3 pl-2 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteStudent(stu.id);
                              onNotify(
                                `${stu.firstName} ${stu.maskedSurname} listeden çıkarıldı.`,
                                'info'
                              );
                            }}
                            className="p-1.5 text-[#64748B] hover:text-[#C8102E] rounded-md transition-colors"
                            title="Öğrenciyi Sil"
                            aria-label={`${stu.firstName} öğrencisini sil`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Clean Legend */}
        <div className="mt-4 pt-4 border-t border-[#E2E6EC] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#64748B]">
          <span className="font-medium text-[#374151]">Açıklama:</span>
          {mode === 'odev' ? (
            <>
              <span>Tam = Ödev yapıldı</span>
              <span aria-hidden="true">·</span>
              <span>Eksik = Kısmen yapıldı</span>
              <span aria-hidden="true">·</span>
              <span>Yok = Yapılmadı</span>
              <span aria-hidden="true">·</span>
              <span>— = Henüz girilmedi</span>
            </>
          ) : (
            <>
              <span>Var = Derste</span>
              <span aria-hidden="true">·</span>
              <span>Yok = Devamsız</span>
              <span aria-hidden="true">·</span>
              <span>İzin = İzinli</span>
              <span aria-hidden="true">·</span>
              <span>Geç = Geç kaldı</span>
            </>
          )}
        </div>

        {/* Weekly teacher evaluation note */}
        <div className="mt-5 pt-4 border-t border-[#E2E6EC]">
          <label
            htmlFor="week-note"
            className="block text-xs font-semibold text-[#374151] mb-1.5"
          >
            {currentWeek}. Hafta Genel Notu
          </label>
          {isAdmin ? (
            <textarea
              id="week-note"
              rows={2}
              value={weekRecord.note ?? ''}
              onChange={(e) => onUpdateWeekNote(currentWeek, e.target.value)}
              placeholder="Bu haftaya dair genel gözlem veya hatırlatmanızı yazın..."
              className="w-full px-3 py-2 text-sm text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B]"
            />
          ) : (
            <p className="text-sm text-[#4B5563] leading-relaxed">
              {weekRecord.note || 'Bu hafta için henüz genel değerlendirme notu eklenmedi.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
