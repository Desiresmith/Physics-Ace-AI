import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Clock, CheckCircle, XCircle, ChevronRight, RotateCcw, Trophy, Sparkles } from 'lucide-react';
import { quizAPI } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';
import Confetti from '../components/Confetti';

const TOPICS = ['Electric Charge and Force', "Gauss's Law", 'Electric Potential', 'Capacitors and Dielectrics', 'Electric Current', 'DC Circuits', 'Magnetic Field', 'Electromagnetic Induction', 'AC Circuits', 'Modern Physics', 'Photoelectric Effect'];
const DIFFICULTIES = ['easy', 'medium', 'hard', 'exam'];
const TYPES = ['multiple-choice', 'true-false', 'fill-in-gap', 'calculation', 'theory'];

export default function Quiz() {
  const [phase, setPhase] = useState<'setup' | 'quiz' | 'result'>('setup');
  const [topic, setTopic] = useState('Electric Charge and Force');
  const [difficulty, setDifficulty] = useState('medium');
  const [type, setType] = useState('multiple-choice');
  const [count, setCount] = useState(10);
  const [questions, setQuestions] = useState<any[]>([]);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [showExplanation, setShowExplanation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [confetti, setConfetti] = useState(false);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (phase !== 'quiz') return;
    const secs = count * 60;
    setTimeLeft(secs); setTotalTime(secs);
    timerRef.current = setInterval(() => {
      setTimeLeft(t => { if (t <= 1) { clearInterval(timerRef.current); finish(); return 0; } return t - 1; });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [phase]);

  const start = async () => {
    setLoading(true);
    try {
      const res = await quizAPI.generate({ topic, difficulty, type, count });
      setQuestions(res.data.questions);
      setAnswers([]); setCurrent(0); setSelected(null); setShowExplanation(false);
      setPhase('quiz');
    } catch (e: any) { alert(e.response?.data?.error || 'Failed to generate quiz'); }
    finally { setLoading(false); }
  };

  const selectAnswer = (opt: string) => {
    if (selected) return;
    setSelected(opt);
    setShowExplanation(true);
    setAnswers(prev => [...prev, opt]);
  };

  const next = () => {
    setSelected(null); setShowExplanation(false);
    if (current + 1 >= questions.length) { clearInterval(timerRef.current); finish(); }
    else setCurrent(c => c + 1);
  };

  const finish = () => {
    const score = answers.reduce((acc, a, i) => acc + (a?.startsWith(questions[i]?.correct) ? 1 : 0), 0);
    const pct = (score / questions.length) * 100;
    if (pct >= 90) { setConfetti(true); setTimeout(() => setConfetti(false), 5000); }
    quizAPI.saveResult({ score, total: questions.length, topic, difficulty, timeTaken: totalTime - timeLeft });
    setPhase('result');
  };

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const score = answers.reduce((acc, a, i) => acc + (a?.startsWith(questions[i]?.correct) ? 1 : 0), 0);
  const q = questions[current];
  const isCorrect = selected?.startsWith(q?.correct);

  return (
    <div className="space-y-6 animate-slide-in max-w-3xl mx-auto">
      <Confetti active={confetti} />

      <AnimatePresence mode="wait">
        {phase === 'setup' && (
          <motion.div key="setup" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="text-center mb-8">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mb-4 shadow-xl shadow-indigo-500/30">
                <Brain size={28} className="text-white" />
              </div>
              <h1 className="text-2xl font-bold text-white mb-2">AI Quiz Generator</h1>
              <p className="text-gray-400">Generate unlimited questions from your physics textbook</p>
            </div>

            <div className="bg-gray-900 border border-white/10 rounded-2xl p-6 space-y-5">
              <div>
                <label className="text-sm text-gray-400 mb-2 block font-medium">Topic</label>
                <select value={topic} onChange={e => setTopic(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-gray-800 border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50">
                  {TOPICS.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-400 mb-2 block font-medium">Difficulty</label>
                  <div className="grid grid-cols-2 gap-2">
                    {DIFFICULTIES.map(d => (
                      <button key={d} onClick={() => setDifficulty(d)}
                        className={`px-3 py-2 rounded-xl text-sm font-medium capitalize transition-all border ${difficulty === d ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-gray-800 border-white/10 text-gray-400 hover:border-indigo-500/40'}`}>
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-2 block font-medium">Question Type</label>
                  <select value={type} onChange={e => setType(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-gray-800 border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50">
                    {TYPES.map(t => <option key={t} value={t}>{t.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-2 block font-medium">Number of Questions: {count}</label>
                <input type="range" min="5" max="20" value={count} onChange={e => setCount(Number(e.target.value))}
                  className="w-full accent-indigo-500" />
                <div className="flex justify-between text-xs text-gray-600 mt-1"><span>5</span><span>20</span></div>
              </div>
              <button onClick={start} disabled={loading}
                className="w-full btn-primary flex items-center justify-center gap-2 py-3.5">
                {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Generating...</> : <><Sparkles size={18} /> Generate Quiz</>}
              </button>
            </div>
          </motion.div>
        )}

        {phase === 'quiz' && q && (
          <motion.div key="quiz" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm text-gray-400">{current + 1} / {questions.length}</div>
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-mono font-bold ${timeLeft < 60 ? 'bg-red-500/20 text-red-400' : 'bg-gray-900 text-white border border-white/10'}`}>
                <Clock size={14} /> {formatTime(timeLeft)}
              </div>
              <div className="text-sm text-indigo-400">Score: {score}/{answers.length}</div>
            </div>

            {/* Progress */}
            <div className="h-2 bg-gray-800 rounded-full overflow-hidden mb-6">
              <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-300"
                style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
            </div>

            <div className="bg-gray-900 border border-white/10 rounded-2xl p-6">
              <div className="flex items-start gap-3 mb-2">
                <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${q.difficulty === 'easy' ? 'bg-green-500/20 text-green-400' : q.difficulty === 'medium' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-red-500/20 text-red-400'}`}>
                  {q.difficulty}
                </span>
                <span className="text-xs text-gray-500">{q.topic}</span>
              </div>
              <h2 className="text-lg font-semibold text-white mb-6 leading-relaxed">{q.question}</h2>

              <div className="space-y-3">
                {(q.options || []).map((opt: string) => {
                  const isSelected = selected === opt;
                  const correct = opt.startsWith(q.correct);
                  let cls = 'bg-gray-800 border-white/10 text-gray-200 hover:border-indigo-500/40';
                  if (selected) {
                    if (correct) cls = 'bg-green-500/20 border-green-500 text-green-300';
                    else if (isSelected) cls = 'bg-red-500/20 border-red-500 text-red-300';
                    else cls = 'bg-gray-800 border-white/10 text-gray-500';
                  }
                  return (
                    <button key={opt} onClick={() => selectAnswer(opt)}
                      className={`w-full px-4 py-3.5 rounded-xl border text-left text-sm transition-all flex items-center gap-3 ${cls}`}>
                      <span className="w-7 h-7 rounded-lg border border-current flex items-center justify-center flex-shrink-0 text-xs font-bold">{opt[0]}</span>
                      <span>{opt.slice(3)}</span>
                      {selected && correct && <CheckCircle size={16} className="text-green-400 ml-auto" />}
                      {selected && isSelected && !correct && <XCircle size={16} className="text-red-400 ml-auto" />}
                    </button>
                  );
                })}
              </div>

              {showExplanation && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                  className={`mt-4 p-4 rounded-xl border ${isCorrect ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
                  <div className={`text-sm font-semibold mb-2 ${isCorrect ? 'text-green-400' : 'text-red-400'}`}>
                    {isCorrect ? '✅ Correct!' : `❌ Incorrect. Answer: ${q.correct}`}
                  </div>
                  <p className="text-sm text-gray-300">{q.explanation}</p>
                </motion.div>
              )}

              {selected && (
                <button onClick={next} className="w-full mt-4 btn-primary flex items-center justify-center gap-2">
                  {current + 1 >= questions.length ? 'See Results' : 'Next Question'} <ChevronRight size={16} />
                </button>
              )}
            </div>
          </motion.div>
        )}

        {phase === 'result' && (
          <motion.div key="result" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="text-center">
            <div className="bg-gray-900 border border-white/10 rounded-2xl p-8">
              <div className="text-6xl mb-4">{score / questions.length >= 0.9 ? '🏆' : score / questions.length >= 0.7 ? '🎉' : '📚'}</div>
              <h2 className="text-2xl font-bold text-white mb-2">Quiz Complete!</h2>
              <div className="text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400 mb-2">
                {Math.round((score / questions.length) * 100)}%
              </div>
              <p className="text-gray-400 mb-6">{score} out of {questions.length} correct</p>

              <div className="grid grid-cols-3 gap-4 mb-8">
                {[
                  { label: 'Score', value: `${score}/${questions.length}` },
                  { label: 'Topic', value: topic.split(' ').slice(0,2).join(' ') },
                  { label: 'Difficulty', value: difficulty.charAt(0).toUpperCase() + difficulty.slice(1) },
                ].map(s => (
                  <div key={s.label} className="bg-gray-800 rounded-xl p-3">
                    <div className="text-lg font-bold text-white">{s.value}</div>
                    <div className="text-xs text-gray-500">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Question review */}
              <div className="text-left space-y-3 mb-8 max-h-60 overflow-y-auto">
                {questions.map((q, i) => {
                  const correct = answers[i]?.startsWith(q.correct);
                  return (
                    <div key={i} className={`p-3 rounded-xl border ${correct ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                      <div className="flex items-start gap-2">
                        <span className="text-sm mt-0.5">{correct ? '✅' : '❌'}</span>
                        <div>
                          <p className="text-sm text-white">{q.question}</p>
                          {!correct && <p className="text-xs text-gray-400 mt-1">Correct: {q.correct}</p>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button onClick={() => setPhase('setup')} className="btn-primary flex items-center gap-2 mx-auto">
                <RotateCcw size={16} /> Try Another Quiz
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
