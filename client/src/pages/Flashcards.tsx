import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shuffle, ChevronLeft, ChevronRight, Bookmark, Check, X, Volume2, Search, Sparkles, RefreshCw, Trash2 } from 'lucide-react';
import { flashcardsAPI } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';

const TOPICS = ['Electric Charge', 'Gauss\'s Law', 'Electric Potential', 'Capacitors', 'Electric Current', 'DC Circuits', 'Magnetic Field', 'Electromagnetic Induction', 'AC Circuits', 'Modern Physics'];

export default function Flashcards() {
  const [cards, setCards] = useState<any[]>([]);
  const [filteredCards, setFilteredCards] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [count, setCount] = useState(10);
  const [showGenPanel, setShowGenPanel] = useState(false);

  useEffect(() => { loadCards(); }, []);

  useEffect(() => {
    let filtered = cards;
    if (search) filtered = filtered.filter(c => c.front.toLowerCase().includes(search.toLowerCase()) || c.back.toLowerCase().includes(search.toLowerCase()));
    if (selectedTopic) filtered = filtered.filter(c => c.topic?.toLowerCase().includes(selectedTopic.toLowerCase()));
    setFilteredCards(filtered);
    setCurrentIndex(0);
    setFlipped(false);
  }, [cards, search, selectedTopic]);

  const loadCards = async () => {
    try {
      const res = await flashcardsAPI.list();
      setCards(res.data.flashcards);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const generate = async () => {
    setGenerating(true);
    try {
      const res = await flashcardsAPI.generate({ topic: selectedTopic || 'Electricity and Magnetism', count });
      setCards(prev => [...res.data.flashcards, ...prev]);
    } catch (e: any) { alert(e.response?.data?.error || 'Generation failed'); }
    finally { setGenerating(false); setShowGenPanel(false); }
  };

  const shuffle = () => {
    setFilteredCards(prev => [...prev].sort(() => Math.random() - 0.5));
    setCurrentIndex(0); setFlipped(false);
  };

  const navigate = (dir: 'prev' | 'next') => {
    setFlipped(false);
    setTimeout(() => {
      if (dir === 'next') setCurrentIndex(i => Math.min(i + 1, filteredCards.length - 1));
      else setCurrentIndex(i => Math.max(i - 1, 0));
    }, 150);
  };

  const updateCard = async (id: string, data: any) => {
    await flashcardsAPI.update(id, data);
    setCards(prev => prev.map(c => c.id === id ? { ...c, ...data } : c));
  };

  const speak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
  };

  const current = filteredCards[currentIndex];

  if (loading) return <LoadingSpinner size="lg" text="Loading flashcards..." />;

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Flashcards</h1>
          <p className="text-gray-400 text-sm mt-0.5">{filteredCards.length} cards loaded</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setShowGenPanel(!showGenPanel)} className="btn-primary flex items-center gap-2 text-sm py-2 px-4">
            <Sparkles size={15} /> Generate Cards
          </button>
          {cards.length > 0 && (
            <button onClick={async () => { if(confirm('Delete all flashcards?')) { await flashcardsAPI.deleteAll(); setCards([]); } }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm hover:bg-red-500/20 transition">
              <Trash2 size={15} /> Clear All
            </button>
          )}
        </div>
      </div>

      {/* Generate Panel */}
      <AnimatePresence>
        {showGenPanel && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="bg-gray-900 border border-indigo-500/30 rounded-2xl p-5">
            <h3 className="text-white font-semibold mb-4">Generate Flashcards</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Topic</label>
                <select value={selectedTopic} onChange={e => setSelectedTopic(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-gray-800 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50">
                  <option value="">All Topics</option>
                  {TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Number of cards</label>
                <select value={count} onChange={e => setCount(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-gray-800 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50">
                  {[5,10,15,20].map(n => <option key={n} value={n}>{n} cards</option>)}
                </select>
              </div>
              <div className="flex items-end">
                <button onClick={generate} disabled={generating}
                  className="w-full btn-primary text-sm py-2.5 flex items-center justify-center gap-2">
                  {generating ? <><RefreshCw size={14} className="animate-spin" /> Generating...</> : <><Sparkles size={14} /> Generate</>}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search & Filter */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search flashcards..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-gray-900 border border-white/10 text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
        </div>
        <button onClick={shuffle} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 border border-white/10 text-gray-400 hover:text-white text-sm transition">
          <Shuffle size={15} /> Shuffle
        </button>
      </div>

      {filteredCards.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-5xl mb-4">🃏</div>
          <h3 className="text-xl font-semibold text-white mb-2">No Flashcards Yet</h3>
          <p className="text-gray-400 mb-6">Generate AI-powered flashcards from your physics textbook</p>
          <button onClick={() => setShowGenPanel(true)} className="btn-primary">Generate Flashcards</button>
        </div>
      ) : (
        <>
          {/* Card */}
          <div className="flex flex-col items-center gap-6">
            <div className="text-sm text-gray-500">{currentIndex + 1} / {filteredCards.length}</div>

            <div className="w-full max-w-2xl">
              <div
                className={`flip-card w-full cursor-pointer ${flipped ? 'flipped' : ''}`}
                style={{ height: '280px' }}
                onClick={() => setFlipped(!flipped)}
              >
                <div className="flip-card-inner relative w-full h-full">
                  {/* Front */}
                  <div className="flip-card-front absolute inset-0 bg-gradient-to-br from-indigo-900/80 to-purple-900/80 border border-indigo-500/30 rounded-2xl flex flex-col items-center justify-center p-8 text-center">
                    <div className="text-xs text-indigo-400 mb-4 uppercase tracking-widest">Question</div>
                    <p className="text-xl font-semibold text-white leading-relaxed">{current?.front}</p>
                    <div className="mt-6 text-sm text-indigo-400 animate-pulse">Click to reveal answer</div>
                  </div>
                  {/* Back */}
                  <div className="flip-card-back absolute inset-0 bg-gradient-to-br from-green-900/60 to-emerald-900/60 border border-green-500/30 rounded-2xl flex flex-col items-center justify-center p-8 text-center">
                    <div className="text-xs text-green-400 mb-4 uppercase tracking-widest">Answer</div>
                    <p className="text-lg text-white leading-relaxed">{current?.back}</p>
                    {current?.topic && <div className="mt-4 px-3 py-1 rounded-full bg-green-500/20 text-green-400 text-xs">{current.topic}</div>}
                  </div>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-4 flex-wrap justify-center">
              <button onClick={() => navigate('prev')} disabled={currentIndex === 0}
                className="p-3 rounded-xl bg-gray-900 border border-white/10 disabled:opacity-30 hover:border-indigo-500/40 transition">
                <ChevronLeft size={20} className="text-white" />
              </button>

              <div className="flex gap-3">
                <button onClick={() => updateCard(current.id, { known: !current.known })}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm transition-all ${current?.known ? 'bg-green-500/20 border-green-500/40 text-green-400' : 'bg-gray-900 border-white/10 text-gray-400 hover:border-green-500/40'}`}>
                  <Check size={15} /> Known
                </button>
                <button onClick={() => updateCard(current.id, { bookmarked: !current.bookmarked })}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm transition-all ${current?.bookmarked ? 'bg-yellow-500/20 border-yellow-500/40 text-yellow-400' : 'bg-gray-900 border-white/10 text-gray-400 hover:border-yellow-500/40'}`}>
                  <Bookmark size={15} /> Save
                </button>
                <button onClick={() => speak(flipped ? current?.back : current?.front)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-900 border border-white/10 text-gray-400 hover:border-indigo-500/40 text-sm transition">
                  <Volume2 size={15} /> Read
                </button>
              </div>

              <button onClick={() => navigate('next')} disabled={currentIndex === filteredCards.length - 1}
                className="p-3 rounded-xl bg-gray-900 border border-white/10 disabled:opacity-30 hover:border-indigo-500/40 transition">
                <ChevronRight size={20} className="text-white" />
              </button>
            </div>

            {/* Progress bar */}
            <div className="w-full max-w-2xl h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-300"
                style={{ width: `${((currentIndex + 1) / filteredCards.length) * 100}%` }} />
            </div>
          </div>

          {/* Card list preview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredCards.slice(0, 9).map((card, i) => (
              <button key={card.id} onClick={() => { setCurrentIndex(i); setFlipped(false); }}
                className={`p-4 rounded-xl text-left border transition-all ${i === currentIndex ? 'bg-indigo-950/50 border-indigo-500/40' : 'bg-gray-900 border-white/10 hover:border-indigo-500/20'}`}>
                <div className="text-sm text-white font-medium line-clamp-2">{card.front}</div>
                <div className="flex items-center gap-2 mt-2">
                  {card.known && <span className="text-xs text-green-400">✓ Known</span>}
                  {card.bookmarked && <span className="text-xs text-yellow-400">★ Saved</span>}
                  <span className="text-xs text-gray-600 ml-auto">{card.topic}</span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
