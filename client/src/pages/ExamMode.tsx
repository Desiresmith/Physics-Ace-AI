import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { GraduationCap, Clock, AlertCircle, CheckCircle, XCircle, RotateCcw } from 'lucide-react';
import { quizAPI } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';
import Confetti from '../components/Confetti';

const EXAM_SIZES = [20, 30, 50, 100];
const TOPICS = ['All Topics', 'Electricity', 'Magnetism', 'Modern Physics', 'Circuits'];

export default function ExamMode() {
  const [phase, setPhase] = useState<'setup' | 'exam' | 'result'>('setup');
  const [size, setSize] = useState(20);
  const [topic, setTopic] = useState('All Topics');
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [started, setStarted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const timerRef = useRef<any>(null);

  const start = async () => {
    setLoading(true);
    try {
      const res = await quizAPI.generate({
        topic: topic === 'All Topics' ? 'Electricity, Magnetism and Modern Physics' : topic,
        difficulty: 'exam',
        type: 'multiple-choice',
        count: Math.min(size, 20)
      });
      setQuestions(res.data.questions);
      setAnswers({});
      const duration = size * 2 * 60;
      setTimeLeft(duration);
      setPhase('exam');
      setStarted(true);
      timerRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) { clearInterval(timerRef.current); submit(); return 0; }
          return t - 1;
        });
      }, 1000);
    } catch (e: any) { alert(e.response?.data?.error || 'Failed to generate exam'); }
    finally { setLoading(false); }
  };

  const submit = () => {
    clearInterval(timerRef.current);
    setSubmitted(true);
    const score = questions.reduce((acc, q, i) => acc + (answers[i]?.startsWith(q.correct) ? 1 : 0), 0);
    const pct = (score / questions.length) * 100;
    if (pct >= 90) { setConfetti(true); setTimeout(() => setConfetti(false), 5000); }
    quizAPI.saveResult({ score, total: questions.length, topic, difficulty: 'exam', timeTaken: 0 });
    setPhase('result');
  };

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0 ? `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}` : `${m}:${String(sec).padStart(2,'0')}`;
  };

  const score = questions.reduce((acc, q, i) => acc + (answers[i]?.startsWith(q.correct) ? 1 : 0), 0);
  const answered = Object.keys(answers).length;

  if (loading) return <LoadingSpinner size="lg" text="Generating your exam..." />;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-in">
      <Confetti active={confetti} />

      {phase === 'setup' && (
        <div>
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center mb-4 shadow-xl">
              <GraduationCap size={28} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Exam Mode</h1>
            <p className="text-gray-400">Simulate real exam conditions with timed questions</p>
          </div>

          <div className="bg-gray-900 border border-white/10 rounded-2xl p-6 space-y-6">
            <div>
              <label className="text-sm text-gray-400 mb-3 block font-medium">Number of Questions</label>
              <div className="grid grid-cols-4 gap-3">
                {EXAM_SIZES.map(s => (
                  <button key={s} onClick={() => setSize(s)}
                    className={`py-3 rounded-xl text-sm font-bold border transition-all ${size === s ? 'bg-red-500/20 border-red-500 text-red-300' : 'bg-gray-800 border-white/10 text-gray-400 hover:border-red-500/30'}`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block font-medium">Topic Area</label>
              <select value={topic} onChange={e => setTopic(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-gray-800 border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-red-500/50">
                {TOPICS.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <AlertCircle size={16} className="text-red-400 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-red-300">
                  <p className="font-semibold mb-1">Exam Rules</p>
                  <ul className="space-y-1 text-red-300/80">
                    <li>• Time: {size * 2} minutes ({size} questions × 2 min each)</li>
                    <li>• All questions must be answered before submission</li>
                    <li>• Timer auto-submits when time runs out</li>
                    <li>• Instant marking and performance analysis provided</li>
                  </ul>
                </div>
              </div>
            </div>
            <button onClick={start}
              className="w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-red-500 to-orange-600 hover:from-red-600 hover:to-orange-700 text-white transition-all shadow-lg flex items-center justify-center gap-2">
              <GraduationCap size={18} /> Start Exam
            </button>
          </div>
        </div>
      )}

      {phase === 'exam' && (
        <div>
          {/* Sticky timer */}
          <div className="sticky top-0 z-10 bg-gray-950/90 backdrop-blur border-b border-white/10 py-3 px-1 mb-6 -mx-1 flex items-center justify-between">
            <div className="text-sm text-gray-400">{answered}/{questions.length} answered</div>
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono font-bold text-lg ${timeLeft < 300 ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-gray-900 text-white border border-white/20'}`}>
              <Clock size={16} /> {formatTime(timeLeft)}
            </div>
            <button onClick={submit} disabled={answered < questions.length}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${answered >= questions.length ? 'bg-gradient-to-r from-red-500 to-orange-600 text-white hover:shadow-lg' : 'bg-gray-800 text-gray-500 cursor-not-allowed'}`}>
              Submit Exam
            </button>
          </div>

          <div className="space-y-6">
            {questions.map((q, i) => (
              <div key={i} className={`bg-gray-900 border rounded-2xl p-5 transition-all ${answers[i] ? 'border-indigo-500/30' : 'border-white/10'}`}>
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-7 h-7 rounded-full bg-indigo-600/50 flex items-center justify-center text-xs font-bold text-white">{i + 1}</span>
                  <span className="text-xs text-gray-500 capitalize">{q.difficulty} • {q.topic}</span>
                  {answers[i] && <span className="ml-auto text-xs text-green-400">✓ Answered</span>}
                </div>
                <p className="text-white font-medium mb-4">{q.question}</p>
                <div className="space-y-2">
                  {(q.options || []).map((opt: string) => (
                    <button key={opt} onClick={() => setAnswers(prev => ({ ...prev, [i]: opt }))}
                      className={`w-full px-4 py-3 rounded-xl text-left text-sm border transition-all flex items-center gap-3 ${answers[i] === opt ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300' : 'bg-gray-800 border-white/10 text-gray-300 hover:border-indigo-500/30'}`}>
                      <span className="w-6 h-6 rounded-md border border-current flex items-center justify-center text-xs font-bold flex-shrink-0">{opt[0]}</span>
                      {opt.slice(3)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <button onClick={submit} disabled={answered < questions.length}
              className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${answered >= questions.length ? 'bg-gradient-to-r from-red-500 to-orange-600 text-white hover:shadow-xl' : 'bg-gray-800 text-gray-500 cursor-not-allowed'}`}>
              {answered < questions.length ? `Answer ${questions.length - answered} more question(s) to submit` : '📋 Submit Exam'}
            </button>
          </div>
        </div>
      )}

      {phase === 'result' && (
        <div className="text-center">
          <div className="bg-gray-900 border border-white/10 rounded-2xl p-8">
            <div className="text-6xl mb-4">{score / questions.length >= 0.9 ? '🏆' : score / questions.length >= 0.7 ? '🎉' : score / questions.length >= 0.5 ? '📚' : '💪'}</div>
            <h2 className="text-2xl font-bold text-white mb-2">Exam Complete</h2>
            <div className="text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-red-400 to-orange-400 mb-1">
              {Math.round((score / questions.length) * 100)}%
            </div>
            <p className="text-gray-400 mb-6">{score} / {questions.length} correct</p>

            <div className="grid grid-cols-3 gap-4 mb-8">
              {[
                { label: 'Score', value: `${score}/${questions.length}` },
                { label: 'Percentage', value: `${Math.round((score/questions.length)*100)}%` },
                { label: 'Grade', value: score/questions.length >= 0.7 ? 'Pass' : 'Fail' },
              ].map(s => (
                <div key={s.label} className="bg-gray-800 rounded-xl p-3">
                  <div className={`text-xl font-bold ${s.label === 'Grade' ? (score/questions.length >= 0.7 ? 'text-green-400' : 'text-red-400') : 'text-white'}`}>{s.value}</div>
                  <div className="text-xs text-gray-500">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="text-left space-y-2 mb-8 max-h-64 overflow-y-auto">
              {questions.map((q, i) => {
                const correct = answers[i]?.startsWith(q.correct);
                return (
                  <div key={i} className={`p-3 rounded-xl border flex items-start gap-2 ${correct ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                    {correct ? <CheckCircle size={15} className="text-green-400 mt-0.5 flex-shrink-0" /> : <XCircle size={15} className="text-red-400 mt-0.5 flex-shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{q.question}</p>
                      {!correct && <p className="text-xs text-gray-400 mt-0.5">Correct: {q.correct}</p>}
                    </div>
                  </div>
                );
              })}
            </div>

            <button onClick={() => setPhase('setup')} className="flex items-center gap-2 mx-auto px-6 py-3 rounded-xl bg-gradient-to-r from-red-500 to-orange-600 text-white font-semibold hover:shadow-xl transition-all">
              <RotateCcw size={16} /> Take Another Exam
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
