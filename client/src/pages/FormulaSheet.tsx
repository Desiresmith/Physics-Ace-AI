import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FlaskConical, Search, RefreshCw, Copy, Check } from 'lucide-react';
import { formulasAPI } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';

const CATEGORIES = ['All', 'Electrostatics', 'Electric Field', 'Electric Potential', 'Capacitance', 'Current Electricity', 'Magnetism', 'Electromagnetic Induction', 'AC Circuits', 'Photoelectric Effect', 'Modern Physics'];

export default function FormulaSheet() {
  const [formulas, setFormulas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await formulasAPI.get();
      setFormulas(res.data.formulas || []);
    } catch (e: any) { alert(e.response?.data?.error || 'Failed to load formulas'); }
    finally { setLoading(false); }
  };

  const filtered = formulas.filter(f => {
    const matchCat = category === 'All' || f.category === category;
    const matchSearch = !search || f.name?.toLowerCase().includes(search.toLowerCase()) || f.equation?.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const copy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const catColors: Record<string, string> = {
    'Electrostatics': 'from-blue-500 to-cyan-500',
    'Electric Field': 'from-indigo-500 to-blue-500',
    'Electric Potential': 'from-purple-500 to-indigo-500',
    'Capacitance': 'from-violet-500 to-purple-500',
    'Current Electricity': 'from-yellow-500 to-orange-500',
    'Magnetism': 'from-red-500 to-pink-500',
    'Electromagnetic Induction': 'from-pink-500 to-rose-500',
    'AC Circuits': 'from-teal-500 to-green-500',
    'Photoelectric Effect': 'from-amber-500 to-yellow-500',
    'Modern Physics': 'from-emerald-500 to-teal-500',
  };

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Formula Sheet</h1>
          <p className="text-gray-400 text-sm mt-0.5">All physics formulas extracted from your textbook</p>
        </div>
        <button onClick={load} disabled={loading}
          className="btn-primary flex items-center gap-2 text-sm py-2.5 px-5">
          {loading ? <><RefreshCw size={15} className="animate-spin" /> Extracting...</> : <><FlaskConical size={15} /> Load Formulas</>}
        </button>
      </div>

      {!loading && formulas.length === 0 && (
        <div className="text-center py-20 bg-gray-900 border border-white/10 rounded-2xl">
          <div className="text-5xl mb-4">⚗️</div>
          <h3 className="text-xl font-semibold text-white mb-2">No Formulas Loaded</h3>
          <p className="text-gray-400 mb-6">Click "Load Formulas" to extract all equations from your textbook</p>
          <button onClick={load} className="btn-primary">Extract Formulas</button>
        </div>
      )}

      {loading && <LoadingSpinner size="lg" text="Extracting formulas from textbook..." />}

      {formulas.length > 0 && (
        <>
          {/* Filters */}
          <div className="flex gap-3 flex-wrap">
            <div className="relative flex-1 min-w-48">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search formulas..."
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-gray-900 border border-white/10 text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
            </div>
          </div>

          {/* Category tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map(cat => (
              <button key={cat} onClick={() => setCategory(cat)}
                className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all border ${category === cat ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-gray-900 border-white/10 text-gray-400 hover:border-indigo-500/30'}`}>
                {cat}
              </button>
            ))}
          </div>

          <div className="text-sm text-gray-500">{filtered.length} formulas</div>

          {/* Formula grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map((f, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                className="bg-gray-900 border border-white/10 rounded-2xl overflow-hidden hover:border-indigo-500/30 transition-all">
                <div className={`h-1.5 bg-gradient-to-r ${catColors[f.category] || 'from-indigo-500 to-purple-500'}`} />
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <h3 className="font-semibold text-white">{f.name}</h3>
                      <span className="text-xs text-indigo-400">{f.category}</span>
                    </div>
                    <button onClick={() => copy(f.equation, `${i}`)}
                      className="p-2 rounded-lg bg-gray-800 hover:bg-indigo-600/20 transition-all flex-shrink-0">
                      {copied === `${i}` ? <Check size={14} className="text-green-400" /> : <Copy size={14} className="text-gray-400" />}
                    </button>
                  </div>

                  {/* Equation display */}
                  <div className="bg-gray-950 rounded-xl p-4 mb-3 text-center">
                    <code className="text-indigo-300 text-lg font-mono">{f.equation}</code>
                  </div>

                  <p className="text-sm text-gray-400 mb-3">{f.description}</p>

                  {f.variables?.length > 0 && (
                    <div className="space-y-1 mb-3">
                      <div className="text-xs text-gray-500 font-medium">Variables:</div>
                      {f.variables.map((v: any, j: number) => (
                        <div key={j} className="flex items-center gap-2 text-sm">
                          <code className="text-purple-300 font-mono text-xs w-8 flex-shrink-0">{v.symbol}</code>
                          <span className="text-gray-300">{v.meaning}</span>
                          <span className="text-gray-500 text-xs ml-auto">{v.unit}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <button onClick={() => setExpanded(expanded === `${i}` ? null : `${i}`)}
                    className="text-xs text-indigo-400 hover:text-indigo-300 transition">
                    {expanded === `${i}` ? '▲ Less' : '▼ More details'}
                  </button>

                  {expanded === `${i}` && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 space-y-2 border-t border-white/10 pt-3">
                      {f.example && (
                        <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3">
                          <div className="text-xs text-green-400 font-medium mb-1">Example</div>
                          <p className="text-sm text-gray-300">{f.example}</p>
                        </div>
                      )}
                      {f.commonMistakes && (
                        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3">
                          <div className="text-xs text-red-400 font-medium mb-1">Common Mistakes</div>
                          <p className="text-sm text-gray-300">{f.commonMistakes}</p>
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
