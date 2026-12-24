import React, { useState } from 'react';
import { ExternalLink, Gamepad2, Plus, Trash2, X } from 'lucide-react';
import { GameItem } from '../types/portal';
import { generateId, sanitizeExternalUrl } from '../utils/storage';

interface GameSidebarProps {
  games: GameItem[];
  isAdmin: boolean;
  onAddGame: (game: GameItem) => void;
  onDeleteGame: (id: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
  onCloseMobile?: () => void;
}

const GAME_CATEGORIES = [
  'Matematik',
  'Türkçe',
  'Zekâ & Mantık',
  'Fen Bilimleri',
  'İngilizce',
  'Genel Kültür',
];

export const GameSidebar: React.FC<GameSidebarProps> = ({
  games,
  isAdmin,
  onAddGame,
  onDeleteGame,
  onNotify,
  onCloseMobile,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('Matematik');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Lütfen oyun adını yazın.');
      return;
    }

    const safeUrl = sanitizeExternalUrl(url);
    if (!safeUrl) {
      setFormError('Geçerli bir bağlantı girin (örnek: https://ornekoyun.com).');
      return;
    }

    onAddGame({
      id: generateId('game'),
      title: trimmedTitle,
      url: safeUrl,
      category,
      description: description.trim() || undefined,
      createdAt: new Date().toISOString(),
    });

    setTitle('');
    setUrl('');
    setDescription('');
    setShowForm(false);
    onNotify(`"${trimmedTitle}" oyun alanına eklendi.`, 'success');
  };

  return (
    <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E2E6EC]">
        <div className="flex items-center gap-2 min-w-0">
          <Gamepad2 className="w-4 h-4 text-[#C8102E] shrink-0" />
          <h2 className="font-display text-lg font-semibold text-[#111827] truncate">
            Oyun Alanım
          </h2>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setShowForm((prev) => !prev);
                setFormError('');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-lg transition-colors whitespace-nowrap"
              title="Yeni Oyun Ekle"
            >
              {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {showForm ? 'Kapat' : 'Ekle'}
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1.5 text-[#64748B] hover:text-[#111827] rounded-lg"
              aria-label="Oyun alanını kapat"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-[#64748B] mt-3 leading-relaxed">
        Öğrencilerin güvenle açıp oynayabileceği eğitsel oyun bağlantıları.
      </p>

      {/* Admin add game form */}
      {isAdmin && showForm && (
        <form onSubmit={handleSubmit} className="mt-4 pb-4 border-b border-[#E2E6EC] space-y-3">
          <div>
            <label htmlFor="game-title" className="block text-xs font-medium text-[#374151] mb-1">
              Oyun Adı
            </label>
            <input
              id="game-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Kesir Yarışı"
              className="w-full px-3 py-2 text-sm text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E293B]/20 focus:border-[#1E293B]"
            />
          </div>

          <div>
            <label htmlFor="game-url" className="block text-xs font-medium text-[#374151] mb-1">
              Oyun Bağlantısı (URL)
            </label>
            <input
              id="game-url"
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E293B]/20 focus:border-[#1E293B]"
            />
          </div>

          <div>
            <label htmlFor="game-cat" className="block text-xs font-medium text-[#374151] mb-1">
              Kategori
            </label>
            <select
              id="game-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E293B]/20"
            >
              {GAME_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="game-desc" className="block text-xs font-medium text-[#374151] mb-1">
              Kısa Açıklama (İsteğe bağlı)
            </label>
            <input
              id="game-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nasıl oynanır?"
              className="w-full px-3 py-2 text-sm text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E293B]/20"
            />
          </div>

          {formError && (
            <p className="text-xs text-[#C8102E] font-medium" role="alert">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="w-full px-3 py-2 text-sm font-medium text-white bg-[#C8102E] hover:bg-[#A00C24] rounded-lg transition-colors"
          >
            Oyunu Kaydet
          </button>
        </form>
      )}

      {/* Games list */}
      {games.length === 0 ? (
        <div className="mt-5 py-6 text-center">
          <p className="text-sm font-medium text-[#374151]">Henüz oyun eklenmedi</p>
          <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">
            {isAdmin
              ? 'Yukarıdaki "Ekle" düğmesinden oyun adı ve bağlantısını paylaşabilirsiniz.'
              : 'Öğretmenimiz yeni oyunlar eklediğinde burada görünecektir.'}
          </p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-[#E2E6EC]">
          {games.map((game) => (
            <li key={game.id} className="py-3 first:pt-1 last:pb-0 group">
              <div className="flex items-start justify-between gap-2">
                <a
                  href={game.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-0 flex-1 block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8102E] rounded"
                >
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#111827] group-hover:text-[#C8102E] transition-colors">
                    <span className="truncate">{game.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#64748B] group-hover:text-[#C8102E]" />
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5">{game.category}</p>
                  {game.description && (
                    <p className="text-xs text-[#4B5563] mt-1 leading-relaxed line-clamp-2">
                      {game.description}
                    </p>
                  )}
                </a>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteGame(game.id);
                      onNotify(`"${game.title}" kaldırıldı.`, 'info');
                    }}
                    className="p-1.5 text-[#64748B] hover:text-[#C8102E] rounded-lg transition-colors shrink-0"
                    title="Oyunu Kaldır"
                    aria-label={`${game.title} oyununu kaldır`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
