import React, { useRef, useState } from 'react';
import { Download, Lock, LogOut, RotateCcw, ShieldCheck, Upload, X } from 'lucide-react';
import { PortalData } from '../types/portal';
import { downloadTextFile } from '../utils/storage';

interface AdminModalProps {
  isOpen: boolean;
  isAdmin: boolean;
  data: PortalData;
  onClose: () => void;
  onLogin: () => void;
  onLogout: () => void;
  onImportData: (next: PortalData) => void;
  onResetData: () => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const ADMIN_USER = 'burak';
const ADMIN_PASS = '123456';

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  isAdmin,
  data,
  onClose,
  onLogin,
  onLogout,
  onImportData,
  onResetData,
  onNotify,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (username.trim().toLowerCase() === ADMIN_USER && password === ADMIN_PASS) {
      setUsername('');
      setPassword('');
      onLogin();
      onNotify('Yönetici girişi başarılı. Artık tüm alanları düzenleyebilirsiniz.', 'success');
      onClose();
    } else {
      setError('Kullanıcı adı veya şifre hatalı. Lütfen tekrar deneyin.');
    }
  };

  const handleExportJson = () => {
    const filename = `muallim-defteri-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    downloadTextFile(filename, JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
    onNotify('Portal yedeği indirildi.', 'success');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PortalData;
        if (!parsed || !Array.isArray(parsed.students)) {
          onNotify('Geçersiz yedek dosyası biçimi.', 'error');
          return;
        }
        onImportData(parsed);
        onNotify('Yedek veriler başarıyla yüklendi.', 'success');
        onClose();
      } catch {
        onNotify('JSON dosyası okunamadı.', 'error');
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isAdmin ? 'Yönetici Paneli' : 'Yönetici Girişi'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-[#E2E6EC] rounded-2xl w-full max-w-md p-6 shadow-xl">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E2E6EC]">
          <div className="flex items-center gap-2">
            {isAdmin ? (
              <ShieldCheck className="w-5 h-5 text-[#16A34A]" />
            ) : (
              <Lock className="w-5 h-5 text-[#C8102E]" />
            )}
            <h2 className="font-display text-xl font-semibold text-[#111827]">
              {isAdmin ? 'Yönetici Paneli' : 'Yönetici Girişi'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#64748B] hover:text-[#111827] rounded-lg"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isAdmin ? (
          <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
            <p className="text-sm text-[#4B5563] leading-relaxed">
              Öğrenci takibi, ödev, ders planı, oyun bağlantısı ve kaynak ekleme işlemleri
              yalnızca öğretmen yönetici girişiyle yapılır.
            </p>

            <div>
              <label
                htmlFor="admin-username"
                className="block text-xs font-medium text-[#374151] mb-1.5"
              >
                Kullanıcı Adı
              </label>
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Kullanıcı adınızı girin"
                className="w-full px-3.5 py-2.5 text-sm text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E293B]/20 focus:border-[#1E293B]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-[#374151] mb-1.5"
              >
                Şifre
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E293B]/20 focus:border-[#1E293B]"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-[#C8102E]" role="alert">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[#374151] hover:bg-[#F6F7F9] rounded-lg transition-colors"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-lg transition-colors"
              >
                Giriş Yap
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="bg-[#F6F7F9] border border-[#E2E6EC] rounded-xl p-4 text-sm">
              <p className="font-semibold text-[#111827]">Aktif Oturum: burak</p>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                {data.students.length} kayıtlı öğrenci · {data.homeworks.length} ödev ·{' '}
                {data.lessonPlans.length} ders planı · {data.games.length} oyun ·{' '}
                {data.resources.length} kaynak
              </p>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-[#374151]">
                Yedekleme ve Taşıma
              </h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Tüm kayıtlar tarayıcınızda saklanır. GitHub veya başka bir bilgisayara taşımak
                için JSON yedeğini indirip yeniden yükleyebilirsiniz.
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E2E6EC] hover:bg-[#F6F7F9] rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Yedeği İndir
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E2E6EC] hover:bg-[#F6F7F9] rounded-lg transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Yedeği Yükle
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#E2E6EC]">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#C8102E] transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Başlangıç verilerine sıfırla
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2 bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3">
                  <span className="text-xs text-[#991B1B] font-medium">
                    Tüm değişiklikler sıfırlansın mı?
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-2.5 py-1 text-xs font-medium text-[#374151] bg-white border border-[#E2E6EC] rounded-md"
                    >
                      İptal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetData();
                        setConfirmReset(false);
                        onClose();
                        onNotify('Portal başlangıç verilerine sıfırlandı.', 'info');
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-white bg-[#C8102E] rounded-md"
                    >
                      Sıfırla
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#E2E6EC]">
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                  onNotify('Yönetici oturumu kapatıldı. Görünüm salt okunur moda geçti.', 'info');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#C8102E] hover:bg-[#FEF2F2] rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Çıkış Yap
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-lg transition-colors"
              >
                Tamam
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
