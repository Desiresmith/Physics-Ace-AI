import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Sparkles, RefreshCw, Lightbulb, AlertTriangle, HelpCircle, ChevronDown } from 'lucide-react';
import { notesAPI } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';

const TOPICS = ['Electric Charge and Force', "Gauss's Law", 'Electric Potential', 'Capacitors and Dielectrics', 'Electric Current', 'DC Circuits and Kirchhoff\'s Laws', 'Magnetic Field', 'Motion of Charges in Fields', 'Electromagnetic Induction', 'AC Circuit Theory', 'Photoelectric Effect', 'Modern Physics', 'Nuclear Physics', 'Thermoelectric Effects'];

export default function SmartNotes() {
  const [topic, setTopic] = useState('Electric Charge and Force');
  const [notes, setNotes] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<string | null>('summary');

  const generate = async () => {
    setLoading(true);
    try {
      const res = await notesAPI.generate(topic);
      setNotes(res.data.notes);
      setExpanded('summary');
    } catch (e: any) { alert(e.response?.data?.error || 'Failed to generate notes'); }
    finally { setLoading(false); }
  };

  const Section = ({ id, icon: Icon, title, color, children }: any) => (
    <div className="bg-gray-900 border border-white/10 rounded-2xl overflow-hidden">
      <button onClick={() => setExpanded(expanded === id ? null : id)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${color} flex items-center justify-center`}>
            <Icon size={15} className="text-white" />
          </div>
          <span className="font-semibold text-white">{title}</span>
        </div>
        <ChevronDown size={16} className={`text-gray-400 transition-transform ${expanded === id ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {expanded === id && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            className="border-t border-white/10 overflow-hidden">
            <div className="p-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <div className="space-y-6 animate-slide-in max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Smart Notes</h1>
        <p className="text-gray-400 text-sm">AI-generated comprehensive notes from your textbook</p>
      </div>

      <div className="flex gap-3">
        <select value={topic} onChange={e => setTopic(e.target.value)}
          className="flex-1 px-4 py-3 rounded-xl bg-gray-900 border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm">
          {TOPICS.map(t => <option key={t}>{t}</option>)}
        </select>
        <button onClick={generate} disabled={loading}
          className="btn-primary flex items-center gap-2 px-5 py-3 whitespace-nowrap">
          {loading ? <><RefreshCw size={15} className="animate-spin" /> Generating...</> : <><Sparkles size={15} /> Generate</>}
        </button>
      </div>

      {loading && <LoadingSpinner size="lg" text="Generating smart notes from your textbook..." />}

      {!loading && !notes && (
        <div className="text-center py-20 bg-gray-900 border border-white/10 rounded-2xl">
          <div className="text-5xl mb-4">📝</div>
          <h3 className="text-xl font-semibold text-white mb-2">Generate Smart Notes</h3>
          <p className="text-gray-400">Select a topic and generate AI-powered notes from your PHY 132 textbook</p>
        </div>
      )}

      {notes && !loading && (
        <div className="space-y-4 animate-slide-in">
          <div className="bg-gradient-to-br from-indigo-900/50 to-purple-900/50 border border-indigo-500/30 rounded-2xl p-6">
            <h2 className="text-xl font-bold text-white mb-2">{notes.title || topic}</h2>
            <p className="text-gray-300 leading-relaxed">{notes.summary}</p>
          </div>

          {notes.keyDefinitions?.length > 0 && (
            <Section id="defs" icon={BookOpen} title="Key Definitions" color="from-blue-500 to-indigo-500">
              <div className="space-y-3">
                {notes.keyDefinitions.map((d: any, i: number) => (
                  <div key={i} className="border-l-2 border-indigo-500 pl-4">
                    <div className="font-semibold text-indigo-300 text-sm">{d.term}</div>
                    <div className="text-gray-300 text-sm mt-0.5">{d.definition}</div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {notes.importantLaws?.length > 0 && (
            <Section id="laws" icon={Sparkles} title="Important Laws & Principles" color="from-purple-500 to-pink-500">
              <div className="space-y-4">
                {notes.importantLaws.map((law: any, i: number) => (
                  <div key={i} className="bg-gray-800 rounded-xl p-4">
                    <div className="font-semibold text-purple-300 mb-1">{law.name}</div>
                    <p className="text-gray-300 text-sm mb-2">{law.statement}</p>
                    {law.formula && (
                      <div className="bg-gray-950 rounded-lg px-3 py-2 inline-block">
                        <code className="text-indigo-300 font-mono text-sm">{law.formula}</code>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {notes.examples?.length > 0 && (
            <Section id="examples" icon={Lightbulb} title="Worked Examples" color="from-green-500 to-emerald-500">
              <div className="space-y-4">
                {notes.examples.map((ex: any, i: number) => (
                  <div key={i} className="space-y-2">
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3">
                      <div className="text-xs text-blue-400 font-medium mb-1">Problem</div>
                      <p className="text-sm text-gray-300">{ex.problem}</p>
                    </div>
                    <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3">
                      <div className="text-xs text-green-400 font-medium mb-1">Solution</div>
                      <p className="text-sm text-gray-300">{ex.solution}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {notes.examTips?.length > 0 && (
            <Section id="tips" icon={Lightbulb} title="Exam Tips" color="from-yellow-500 to-amber-500">
              <ul className="space-y-2">
                {notes.examTips.map((tip: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                    <span className="text-yellow-400 mt-0.5 flex-shrink-0">💡</span> {tip}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {notes.commonMistakes?.length > 0 && (
            <Section id="mistakes" icon={AlertTriangle} title="Common Mistakes" color="from-red-500 to-orange-500">
              <ul className="space-y-2">
                {notes.commonMistakes.map((m: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                    <span className="text-red-400 mt-0.5 flex-shrink-0">⚠️</span> {m}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {notes.frequentlyAsked?.length > 0 && (
            <Section id="faq" icon={HelpCircle} title="Frequently Asked Questions" color="from-teal-500 to-cyan-500">
              <div className="space-y-4">
                {notes.frequentlyAsked.map((faq: any, i: number) => (
                  <div key={i}>
                    <div className="font-medium text-teal-300 text-sm mb-1">Q: {faq.q}</div>
                    <div className="text-gray-300 text-sm pl-4 border-l-2 border-teal-500/30">A: {faq.a}</div>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
      )}
    </div>
  );
}
