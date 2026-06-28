import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, Target, BookOpen, Brain, FlaskConical, Sparkles, RefreshCw } from 'lucide-react';
import { notesAPI } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';

const DURATIONS = ['1 Hour', '3 Hours', 'Tonight (4 Hours)', 'Tomorrow Morning (2 Hours)', '5 Minute Quick Rev', '15 Minute Revision', '30 Minute Revision', 'Night Before Exam'];
const WEAK_TOPIC_OPTIONS = ['Electric Charge', "Gauss's Law", 'Electric Potential', 'Capacitors', 'DC Circuits', 'Magnetic Field', 'Electromagnetic Induction', 'AC Circuits', 'Modern Physics', 'Photoelectric Effect'];

const typeIcons: Record<string, any> = { review: BookOpen, practice: Brain, formula: FlaskConical, quiz: Target };
const typeColors: Record<string, string> = { review: 'bg-blue-500/20 border-blue-500/30 text-blue-400', practice: 'bg-purple-500/20 border-purple-500/30 text-purple-400', formula: 'bg-green-500/20 border-green-500/30 text-green-400', quiz: 'bg-orange-500/20 border-orange-500/30 text-orange-400' };

export default function StudyPlanner() {
  const [duration, setDuration] = useState('1 Hour');
  const [weakTopics, setWeakTopics] = useState<string[]>([]);
  const [plan, setPlan] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const toggleTopic = (t: string) => {
    setWeakTopics(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]);
  };

  const generate = async () => {
    setLoading(true);
    try {
      const res = await notesAPI.studyPlan(duration, weakTopics);
      setPlan(res.data.plan);
    } catch (e: any) { alert(e.response?.data?.error || 'Failed to generate plan'); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-6 animate-slide-in max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Study Planner</h1>
        <p className="text-gray-400 text-sm">AI-generated personalized study plans prioritizing your weak areas</p>
      </div>

      <div className="bg-gray-900 border border-white/10 rounded-2xl p-6 space-y-5">
        <div>
          <label className="text-sm text-gray-400 mb-2 block font-medium">Study Duration</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {DURATIONS.map(d => (
              <button key={d} onClick={() => setDuration(d)}
                className={`px-3 py-2.5 rounded-xl text-xs font-medium border transition-all text-center ${duration === d ? 'bg-indigo-600/30 border-indigo-500 text-indigo-300' : 'bg-gray-800 border-white/10 text-gray-400 hover:border-indigo-500/30'}`}>
                {d}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-sm text-gray-400 mb-2 block font-medium">Weak Topics (optional — select to prioritize)</label>
          <div className="flex flex-wrap gap-2">
            {WEAK_TOPIC_OPTIONS.map(t => (
              <button key={t} onClick={() => toggleTopic(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${weakTopics.includes(t) ? 'bg-red-500/20 border-red-500/40 text-red-300' : 'bg-gray-800 border-white/10 text-gray-400 hover:border-red-500/30'}`}>
                {weakTopics.includes(t) ? '⚠️ ' : ''}{t}
              </button>
            ))}
          </div>
        </div>

        <button onClick={generate} disabled={loading}
          className="w-full btn-primary flex items-center justify-center gap-2 py-3.5">
          {loading ? <><RefreshCw size={16} className="animate-spin" /> Generating Plan...</> : <><Calendar size={16} /> Generate Study Plan</>}
        </button>
      </div>

      {loading && <LoadingSpinner size="lg" text="Creating your personalized study plan..." />}

      {plan && !loading && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
          {/* Plan header */}
          <div className="bg-gradient-to-br from-indigo-900/60 to-purple-900/60 border border-indigo-500/30 rounded-2xl p-6">
            <h2 className="text-xl font-bold text-white mb-1">{plan.title}</h2>
            <div className="flex items-center gap-2 text-indigo-300 text-sm">
              <Clock size={14} /> {plan.duration}
            </div>
          </div>

          {/* Sessions timeline */}
          {plan.sessions?.length > 0 && (
            <div className="bg-gray-900 border border-white/10 rounded-2xl p-6">
              <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Clock size={16} className="text-indigo-400" /> Study Schedule
              </h3>
              <div className="space-y-3">
                {plan.sessions.map((s: any, i: number) => {
                  const Icon = typeIcons[s.type] || BookOpen;
                  const colorCls = typeColors[s.type] || typeColors.review;
                  return (
                    <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                      className={`flex gap-4 p-4 rounded-xl border ${colorCls}`}>
                      <div className="flex-shrink-0">
                        <div className="text-xs font-mono font-bold">{s.time}</div>
                        <Icon size={14} className="mt-1 mx-auto" />
                      </div>
                      <div>
                        <div className="font-semibold text-white text-sm">{s.activity}</div>
                        <div className="text-xs opacity-80 mt-0.5">{s.topic}</div>
                        <div className="text-xs text-gray-400 mt-1">{s.description}</div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {plan.topicsToFocus?.length > 0 && (
              <div className="bg-gray-900 border border-white/10 rounded-2xl p-5">
                <h3 className="font-semibold text-white mb-3 flex items-center gap-2 text-sm">
                  <Target size={14} className="text-red-400" /> Focus Topics
                </h3>
                <ul className="space-y-1.5">
                  {plan.topicsToFocus.map((t: string, i: number) => (
                    <li key={i} className="text-sm text-gray-300 flex items-center gap-2">
                      <span className="text-red-400">▶</span> {t}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {plan.formulasToRevise?.length > 0 && (
              <div className="bg-gray-900 border border-white/10 rounded-2xl p-5">
                <h3 className="font-semibold text-white mb-3 flex items-center gap-2 text-sm">
                  <FlaskConical size={14} className="text-green-400" /> Key Formulas
                </h3>
                <ul className="space-y-1.5">
                  {plan.formulasToRevise.map((f: string, i: number) => (
                    <li key={i} className="text-sm font-mono text-green-300 flex items-center gap-2">
                      <span className="text-green-600">⚗</span> {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {plan.tips?.length > 0 && (
            <div className="bg-gray-900 border border-white/10 rounded-2xl p-5">
              <h3 className="font-semibold text-white mb-3 flex items-center gap-2 text-sm">
                <Sparkles size={14} className="text-yellow-400" /> Study Tips
              </h3>
              <ul className="space-y-2">
                {plan.tips.map((tip: string, i: number) => (
                  <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                    <span className="text-yellow-400 mt-0.5">💡</span> {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
