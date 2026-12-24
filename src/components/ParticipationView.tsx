import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Hand, Plus, RotateCcw, Shuffle, Trash2, X } from 'lucide-react';
import { Student } from '../types/portal';
import { generateId, maskSurnameInput } from '../utils/storage';

interface ParticipationViewProps {
  students: Student[];
  isAdmin: boolean;
  onToggleHandRaised: (studentId: string) => void;
  onGrantFloor: (studentId: string) => void;
  onResetSpoken: () => void;
  onClearAllHands: () => void;
  onAddStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

type PoolFilter = 'all' | 'hands' | 'unspoken';

export const ParticipationView: React.FC<ParticipationViewProps> = ({
  students,
  isAdmin,
  onToggleHandRaised,
  onGrantFloor,
  onResetSpoken,
  onClearAllHands,
  onAddStudent,
  onDeleteStudent,
  onNotify,
}) => {
  const [poolFilter, setPoolFilter] = useState<PoolFilter>('hands');
  const [isSpinning, setIsSpinning] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSurname, setNewSurname] = useState('');
  const spinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
    };
  }, []);

  const raisedStudents = useMemo(
    () => students.filter((s) => s.handRaised),
    [students]
  );

  const unspokenStudents = useMemo(
    () => students.filter((s) => s.spokenCount === 0),
    [students]
  );

  const activePool = useMemo(() => {
    if (poolFilter === 'hands') return raisedStudents;
    if (poolFilter === 'unspoken') return unspokenStudents;
    return students;
  }, [poolFilter, raisedStudents, unspokenStudents, students]);

  const selectedStudent = students.find((s) => s.id === selectedId) ?? null;

  const handlePickRandom = () => {
    const pool = activePool.length > 0 ? activePool : students;
    if (pool.length === 0) {
      onNotify('Havuzda öğrenci bulunmuyor.', 'error');
      return;
    }

    if (poolFilter === 'hands' && raisedStudents.length === 0) {
      onNotify(
        'Parmak kaldıran öğrenci işaretli olmadığı için tüm sınıftan seçim yapılıyor.',
        'info'
      );
    }

    setIsSpinning(true);
    setSelectedId(null);

    let steps = 0;
    const totalSteps = 14;

    const runStep = () => {
      const randomCandidate = pool[Math.floor(Math.random() * pool.length)];
      setHighlightedId(randomCandidate.id);
      steps += 1;

      if (steps < totalSteps) {
        const delay = 55 + steps * 14;
        spinTimerRef.current = window.setTimeout(runStep, delay);
      } else {
        setSelectedId(randomCandidate.id);
        setHighlightedId(randomCandidate.id);
        setIsSpinning(false);
        onNotify(
          `Seçilen öğrenci: ${randomCandidate.firstName} ${randomCandidate.maskedSurname}`,
          'success'
        );
      }
    };

    runStep();
  };

  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fn = newName.trim();
    if (!fn) {
      onNotify('Lütfen öğrenci adını yazın.', 'error');
      return;
    }
    const nextNum = students.reduce((max, s) => Math.max(max, s.number), 100) + 1;
    onAddStudent({
      id: generateId('stu'),
      firstName: fn,
      maskedSurname: maskSurnameInput(newSurname),
      number: nextNum,
      grade: '6-A',
      trackedWeekly: false,
      handRaised: false,
      spokenCount: 0,
    });
    setNewName('');
    setNewSurname('');
    setShowAddForm(false);
    onNotify(`${fn} söz hakkı havuzuna eklendi.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E6EC] rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E2E6EC]">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111827]">
              Söz Hakkı Seçici
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              {students.length} öğrenci · {raisedStudents.length} parmak kaldıran ·{' '}
              {unspokenStudents.length} henüz söz almayan
            </p>
          </div>
          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-lg transition-colors whitespace-nowrap"
              >
                {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                Öğrenci Ekle
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetSpoken();
                  setSelectedId(null);
                  onNotify('Söz alma sayıları sıfırlandı.', 'info');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#374151] bg-white border border-[#E2E6EC] hover:bg-[#F6F7F9] rounded-lg transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Sayıları Sıfırla
              </button>
            </div>
          )}
        </div>

        {isAdmin && showAddForm && (
          <form
            onSubmit={handleAddStudentSubmit}
            className="mt-5 pb-5 border-b border-[#E2E6EC] grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">Ad</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Örn: Selin"
                className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Soyad (Gizlenir)
              </label>
              <input
                type="text"
                value={newSurname}
                onChange={(e) => setNewSurname(e.target.value)}
                placeholder="Örn: Yılmaz"
                className="w-full px-3 py-2 text-sm bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#C8102E] hover:bg-[#A00C24] rounded-lg transition-colors"
            >
              Havuza Ekle
            </button>
          </form>
        )}

        {/* Spotlight Picker Area */}
        <div className="mt-6 bg-[#F8F9FB] border border-[#E2E6EC] rounded-2xl p-6 text-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1 bg-white border border-[#E2E6EC] rounded-lg mb-5">
            <button
              type="button"
              onClick={() => setPoolFilter('hands')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                poolFilter === 'hands'
                  ? 'bg-[#1E293B] text-white'
                  : 'text-[#64748B] hover:text-[#111827]'
              }`}
            >
              Parmak Kaldıranlar ({raisedStudents.length})
            </button>
            <button
              type="button"
              onClick={() => setPoolFilter('unspoken')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                poolFilter === 'unspoken'
                  ? 'bg-[#1E293B] text-white'
                  : 'text-[#64748B] hover:text-[#111827]'
              }`}
            >
              Söz Almayanlar ({unspokenStudents.length})
            </button>
            <button
              type="button"
              onClick={() => setPoolFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                poolFilter === 'all'
                  ? 'bg-[#1E293B] text-white'
                  : 'text-[#64748B] hover:text-[#111827]'
              }`}
            >
              Tüm Sınıf ({students.length})
            </button>
          </div>

          <div
            className={`min-h-[88px] flex flex-col items-center justify-center ${
              selectedStudent && !isSpinning ? 'picker-selected' : ''
            }`}
          >
            {highlightedId ? (
              (() => {
                const candidate = students.find((s) => s.id === highlightedId);
                if (!candidate) return null;
                return (
                  <>
                    <p className="text-xs font-medium text-[#64748B] tabular-nums">
                      Okul No {candidate.number} · {candidate.grade}
                    </p>
                    <p className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#111827]">
                      {candidate.firstName} {candidate.maskedSurname}
                    </p>
                    <p className="mt-1.5 text-xs text-[#4B5563]">
                      {candidate.handRaised
                        ? 'Parmak kaldırıyor — söz hakkı verilebilir'
                        : 'Şu an parmak kaldırmıyor'}
                    </p>
                  </>
                );
              })()
            ) : (
              <p className="text-sm text-[#64748B] max-w-sm">
                Rastgele bir öğrenci belirlemek için aşağıdaki düğmeye tıklayın.
              </p>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={isSpinning || students.length === 0}
              onClick={handlePickRandom}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#C8102E] hover:bg-[#A00C24] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Shuffle className="w-4 h-4" />
              {isSpinning ? 'Seçiliyor...' : 'Rastgele Seç'}
            </button>

            {isAdmin && selectedStudent && !isSpinning && (
              <button
                type="button"
                onClick={() => {
                  onGrantFloor(selectedStudent.id);
                  onNotify(
                    `${selectedStudent.firstName} ${selectedStudent.maskedSurname} öğrencisine söz hakkı verildi.`,
                    'success'
                  );
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-lg transition-colors whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                Söz Hakkı Ver
              </button>
            )}
          </div>
        </div>

        {/* 20 Student Roster Grid */}
        <div className="mt-6 flex items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-[#111827]">
            Sınıf Listesi ({students.length} Öğrenci)
          </h2>
          {isAdmin && raisedStudents.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onClearAllHands();
                onNotify('Tüm parmak kaldırma işaretleri temizlendi.', 'info');
              }}
              className="text-xs font-medium text-[#64748B] hover:text-[#C8102E] transition-colors"
            >
              Tüm Elleri İndir
            </button>
          )}
        </div>

        <p className="text-xs text-[#64748B] mb-4">
          {isAdmin
            ? 'Bir öğrencinin parmak kaldırma durumunu açıp kapatmak için ismine tıklayın.'
            : 'Parmak kaldıran öğrenciler listede vurgulu olarak gösterilir.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {students.map((stu) => {
            const isSelected = selectedId === stu.id;
            const isHighlighted = highlightedId === stu.id && isSpinning;

            return (
              <div
                key={stu.id}
                className={`relative rounded-xl border p-3 transition-all ${
                  isSelected
                    ? 'border-[#C8102E] bg-[#FEF2F2]'
                    : isHighlighted
                    ? 'border-[#1E293B] bg-[#F1F5F9]'
                    : stu.handRaised
                    ? 'border-[#1E293B]/35 bg-[#F8FAFC]'
                    : 'border-[#E2E6EC] bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAdmin) {
                        onNotify('Parmak durumunu değiştirmek için yönetici girişi yapın.', 'info');
                        return;
                      }
                      onToggleHandRaised(stu.id);
                    }}
                    className="text-left min-w-0 flex-1"
                  >
                    <p className="text-xs font-mono tabular-nums text-[#64748B]">
                      No {stu.number}
                    </p>
                    <p className="text-sm font-semibold text-[#111827] truncate mt-0.5">
                      {stu.firstName} {stu.maskedSurname}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
                      {stu.handRaised ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[#C8102E]">
                          <Hand className="w-3 h-3" />
                          Parmak kaldırdı
                        </span>
                      ) : (
                        <span className="text-[#64748B]">Bekliyor</span>
                      )}
                      <span aria-hidden="true" className="text-[#CBD5E1]">
                        ·
                      </span>
                      <span className="text-[#64748B] tabular-nums">
                        {stu.spokenCount} kez
                      </span>
                    </div>
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteStudent(stu.id);
                        if (selectedId === stu.id) setSelectedId(null);
                        onNotify(`${stu.firstName} havuzdan kaldırıldı.`, 'info');
                      }}
                      className="p-1 text-[#94A3B8] hover:text-[#C8102E] rounded"
                      title="Öğrenciyi Sil"
                      aria-label={`${stu.firstName} öğrencisini sil`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
