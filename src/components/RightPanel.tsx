import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { QuoteItem } from '../types/portal';
import { BUILTIN_QUOTES } from '../data/seedData';
import { generateId, getLastQuoteId, saveLastQuoteId } from '../utils/storage';

interface RightPanelProps {
  customQuotes: QuoteItem[];
  isAdmin: boolean;
  onAddQuote: (quote: QuoteItem) => void;
  onDeleteQuote: (id: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
  onCloseMobile?: () => void;
}

const AnalogClock: React.FC<{ now: Date }> = ({ now }) => {
  const seconds = now.getSeconds();
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;

  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6;
  const hourAngle = hours * 30;

  return (
    <svg viewBox="0 0 160 160" className="w-36 h-36 mx-auto" aria-hidden="true">
      {/* Subtle face */}
      <circle cx="80" cy="80" r="74" fill="#FFFFFF" stroke="#E2E6EC" strokeWidth="1.5" />
      <circle cx="80" cy="80" r="68" fill="#F8F9FB" stroke="#ECEFF3" strokeWidth="1" />

      {/* 12 hour markers */}
      {Array.from({ length: 12 }).map((_, idx) => {
        const angleRad = ((idx * 30 - 90) * Math.PI) / 180;
        const isMajor = idx % 3 === 0;
        const rInner = isMajor ? 53 : 58;
        const rOuter = 64;
        const x1 = 80 + rInner * Math.cos(angleRad);
        const y1 = 80 + rInner * Math.sin(angleRad);
        const x2 = 80 + rOuter * Math.cos(angleRad);
        const y2 = 80 + rOuter * Math.sin(angleRad);
        return (
          <line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={isMajor ? '#111827' : '#94A3B8'}
            strokeWidth={isMajor ? 2.4 : 1.3}
            strokeLinecap="round"
          />
        );
      })}

      {/* Hour hand */}
      <line
        x1="80"
        y1="80"
        x2="80"
        y2="42"
        stroke="#111827"
        strokeWidth="4"
        strokeLinecap="round"
        transform={`rotate(${hourAngle} 80 80)`}
      />

      {/* Minute hand */}
      <line
        x1="80"
        y1="80"
        x2="80"
        y2="29"
        stroke="#374151"
        strokeWidth="2.8"
        strokeLinecap="round"
        transform={`rotate(${minuteAngle} 80 80)`}
      />

      {/* Second hand */}
      <line
        x1="80"
        y1="92"
        x2="80"
        y2="24"
        stroke="#C8102E"
        strokeWidth="1.5"
        strokeLinecap="round"
        transform={`rotate(${secondAngle} 80 80)`}
      />

      {/* Center cap */}
      <circle cx="80" cy="80" r="4" fill="#111827" />
      <circle cx="80" cy="80" r="1.8" fill="#C8102E" />
    </svg>
  );
};

export const RightPanel: React.FC<RightPanelProps> = ({
  customQuotes,
  isAdmin,
  onAddQuote,
  onDeleteQuote,
  onNotify,
  onCloseMobile,
}) => {
  const [now, setNow] = useState(() => new Date());
  const allQuotes = useMemo(() => [...customQuotes, ...BUILTIN_QUOTES], [customQuotes]);

  const [quoteId, setQuoteId] = useState<string>(() => {
    const pool = [...customQuotes, ...BUILTIN_QUOTES];
    const lastId = getLastQuoteId();
    const candidates = pool.length > 1 ? pool.filter((q) => q.id !== lastId) : pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? BUILTIN_QUOTES[0];
    saveLastQuoteId(picked.id);
    return picked.id;
  });

  const [showAddQuote, setShowAddQuote] = useState(false);
  const [newQuoteText, setNewQuoteText] = useState('');
  const [newQuoteAuthor, setNewQuoteAuthor] = useState('');
  const [newQuoteSource, setNewQuoteSource] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const currentQuote =
    allQuotes.find((q) => q.id === quoteId) ?? allQuotes[0] ?? BUILTIN_QUOTES[0];

  const handleNextQuote = () => {
    const candidates =
      allQuotes.length > 1 ? allQuotes.filter((q) => q.id !== currentQuote.id) : allQuotes;
    const next = candidates[Math.floor(Math.random() * candidates.length)] ?? allQuotes[0];
    setQuoteId(next.id);
    saveLastQuoteId(next.id);
  };

  const handleCreateQuote = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newQuoteText.trim();
    const author = newQuoteAuthor.trim();
    if (!text || !author) {
      onNotify('Alıntı metni ve yazar adı gereklidir.', 'error');
      return;
    }
    const created: QuoteItem = {
      id: generateId('quote'),
      text,
      author,
      source: newQuoteSource.trim() || undefined,
      isCustom: true,
    };
    onAddQuote(created);
    setQuoteId(created.id);
    saveLastQuoteId(created.id);
    setNewQuoteText('');
    setNewQuoteAuthor('');
    setNewQuoteSource('');
    setShowAddQuote(false);
    onNotify('Yeni söz alıntı listesine eklendi.', 'success');
  };

  const formattedTime = now.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const formattedDate = now.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const formattedWeekday = now.toLocaleDateString('tr-TR', {
    weekday: 'long',
  });

  return (
    <div className="space-y-5">
      {/* Live Clock Card */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 text-center">
        {onCloseMobile && (
          <div className="flex justify-end mb-1">
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1.5 text-[#64748B] hover:text-[#111827] rounded-lg"
              aria-label="Saat ve söz panelini kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <AnalogClock now={now} />

        <div className="mt-4 font-mono tabular-nums text-3xl font-semibold tracking-tight text-[#111827]">
          {formattedTime}
        </div>
        <p className="mt-1 text-sm font-medium text-[#374151] capitalize">{formattedWeekday}</p>
        <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">{formattedDate}</p>
      </div>

      {/* Rotating Turkish Literary Quotes */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E6EC]">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-[#C8102E] shrink-0" />
            <h2 className="font-display text-base font-semibold text-[#111827] truncate">
              Günün Sözü
            </h2>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleNextQuote}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#374151] hover:text-[#111827] hover:bg-[#F6F7F9] rounded-md transition-colors whitespace-nowrap"
              title="Başka bir söz göster"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Yeni
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowAddQuote((prev) => !prev)}
                className="p-1 text-[#374151] hover:text-[#C8102E] rounded-md transition-colors"
                title="Özel Söz Ekle"
                aria-label="Özel söz ekle"
              >
                {showAddQuote ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        </div>

        <blockquote className="mt-4">
          <p className="font-display italic text-[17px] leading-relaxed text-[#111827]">
            “{currentQuote.text}”
          </p>
          <footer className="mt-3 pt-3 border-t border-[#ECEFF3] flex items-start justify-between gap-2">
            <div>
              <cite className="not-italic text-sm font-semibold text-[#111827] block">
                {currentQuote.author}
              </cite>
              {currentQuote.source && (
                <span className="text-xs text-[#64748B] block mt-0.5">{currentQuote.source}</span>
              )}
            </div>
            {isAdmin && currentQuote.isCustom && (
              <button
                type="button"
                onClick={() => {
                  onDeleteQuote(currentQuote.id);
                  handleNextQuote();
                  onNotify('Özel söz silindi.', 'info');
                }}
                className="p-1 text-[#64748B] hover:text-[#C8102E] rounded"
                title="Bu özel sözü sil"
                aria-label="Özel sözü sil"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </footer>
        </blockquote>

        <p className="mt-3 text-[11px] text-[#64748B]">
          Türk edebiyatından ve düşünce dünyasından seçki · Her yenilemede değişir
        </p>

        {isAdmin && showAddQuote && (
          <form onSubmit={handleCreateQuote} className="mt-4 pt-4 border-t border-[#E2E6EC] space-y-2.5">
            <textarea
              value={newQuoteText}
              onChange={(e) => setNewQuoteText(e.target.value)}
              rows={2}
              placeholder="Alıntı sözü yazın..."
              className="w-full px-3 py-2 text-xs text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B]"
            />
            <input
              type="text"
              value={newQuoteAuthor}
              onChange={(e) => setNewQuoteAuthor(e.target.value)}
              placeholder="Yazar / Düşünür adı"
              className="w-full px-3 py-1.5 text-xs text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B]"
            />
            <input
              type="text"
              value={newQuoteSource}
              onChange={(e) => setNewQuoteSource(e.target.value)}
              placeholder="Kitap veya kaynak (isteğe bağlı)"
              className="w-full px-3 py-1.5 text-xs text-[#111827] bg-[#F6F7F9] border border-[#E2E6EC] rounded-lg focus:outline-none focus:border-[#1E293B]"
            />
            <button
              type="submit"
              className="w-full px-3 py-1.5 text-xs font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-lg transition-colors"
            >
              Sözü Ekle
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
