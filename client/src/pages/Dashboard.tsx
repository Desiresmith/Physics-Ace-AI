import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, Zap, Target, Clock, TrendingUp, TrendingDown, Award, Flame, Star, BookOpen } from 'lucide-react';
import { progressAPI } from '../lib/api';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar } from 'recharts';
import LoadingSpinner from '../components/LoadingSpinner';

const ACHIEVEMENTS = [
  { id: 1, icon: '⚡', title: 'First Quiz', desc: 'Completed your first quiz', xp: 50 },
  { id: 2, icon: '🔥', title: 'On Fire', desc: '3-day streak', xp: 100 },
  { id: 3, icon: '🎯', title: 'Sharpshooter', desc: '90%+ accuracy', xp: 200 },
  { id: 4, icon: '📚', title: 'Scholar', desc: 'Studied 10+ hours', xp: 300 },
  { id: 5, icon: '⚛️', title: 'Physicist', desc: 'Mastered Modern Physics', xp: 500 },
];

const TOPIC_DATA = [
  { topic: 'Electrostatics', score: 85 },
  { topic: 'Circuits', score: 72 },
  { topic: 'Magnetism', score: 68 },
  { topic: 'Induction', score: 55 },
  { topic: 'AC Theory', score: 78 },
  { topic: 'Modern Physics', score: 61 },
];

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    progressAPI.get().then(r => setData(r.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner size="lg" text="Loading dashboard..." />;

  const p = data?.progress;
  const level = p?.level || 1;
  const xp = p?.xpPoints || 0;
  const xpToNext = level * 500;
  const accuracy = data?.accuracy || 0;
  const questionsAnswered = p?.questionsAnswered || 0;
  const studyHours = Math.round((p?.studyTimeMinutes || 0) / 60);
  const streak = p?.streak || 0;

  const stats = [
    { label: 'Questions Answered', value: questionsAnswered, icon: Brain, color: 'from-indigo-500 to-indigo-600', sub: 'Total attempted' },
    { label: 'Accuracy', value: `${accuracy}%`, icon: Target, color: 'from-green-500 to-emerald-600', sub: accuracy >= 70 ? 'Great work!' : 'Keep practicing' },
    { label: 'Study Hours', value: studyHours, icon: Clock, color: 'from-blue-500 to-cyan-600', sub: 'Total time studied' },
    { label: 'Daily Streak', value: `${streak} days`, icon: Flame, color: 'from-orange-500 to-red-600', sub: 'Keep it up!' },
    { label: 'XP Points', value: xp.toLocaleString(), icon: Zap, color: 'from-yellow-500 to-amber-600', sub: `Level ${level}` },
    { label: 'Documents', value: data?.documentCount || 1, icon: BookOpen, color: 'from-purple-500 to-violet-600', sub: 'Loaded materials' },
  ];

  const radarData = TOPIC_DATA.map(t => ({ ...t, fullMark: 100 }));

  return (
    <div className="space-y-8 animate-slide-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Welcome back! 👋</h1>
          <p className="text-gray-400">Ready to master Electricity & Magnetism today?</p>
        </div>
        <div className="hidden sm:flex flex-col items-end gap-1">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600/20 to-purple-600/20 border border-indigo-500/30">
            <Star size={16} className="text-yellow-400" />
            <span className="text-sm font-semibold text-white">Level {level} Physicist</span>
          </div>
          <div className="text-xs text-gray-500">{xp}/{xpToNext} XP</div>
          <div className="w-32 h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full" style={{ width: `${Math.min((xp / xpToNext) * 100, 100)}%` }} />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            className="bg-gray-900 border border-white/10 rounded-2xl p-5 hover:border-indigo-500/30 transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                <stat.icon size={18} className="text-white" />
              </div>
            </div>
            <div className="text-2xl font-bold text-white mb-0.5">{stat.value}</div>
            <div className="text-sm font-medium text-gray-400">{stat.label}</div>
            <div className="text-xs text-gray-600 mt-0.5">{stat.sub}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Topic Performance Radar */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
          className="bg-gray-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Target size={18} className="text-indigo-400" /> Topic Performance
          </h2>
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#374151" />
              <PolarAngleAxis dataKey="topic" tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <Radar name="Score" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
            </RadarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Weak vs Strong Topics */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
          className="bg-gray-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-green-400" /> Topics Overview
          </h2>
          <div className="space-y-3">
            {TOPIC_DATA.map(t => (
              <div key={t.topic}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-300">{t.topic}</span>
                  <span className={t.score >= 75 ? 'text-green-400' : t.score >= 60 ? 'text-yellow-400' : 'text-red-400'}>
                    {t.score}%
                  </span>
                </div>
                <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${t.score >= 75 ? 'bg-green-500' : t.score >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
                    style={{ width: `${t.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Achievements */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
        className="bg-gray-900 border border-white/10 rounded-2xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Award size={18} className="text-yellow-400" /> Achievements
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {ACHIEVEMENTS.map((a, i) => (
            <div key={a.id} className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${i === 0 ? 'bg-indigo-950/50 border-indigo-500/40' : 'bg-gray-800/50 border-white/5 opacity-50'}`}>
              <div className="text-2xl">{a.icon}</div>
              <div className="text-center">
                <div className="text-xs font-semibold text-white">{a.title}</div>
                <div className="text-xs text-gray-500 mt-0.5">{a.desc}</div>
                <div className="text-xs text-indigo-400 mt-1">+{a.xp} XP</div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Recent Activity */}
      {data?.recentActivity?.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}
          className="bg-gray-900 border border-white/10 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Recent Quiz Activity</h2>
          <div className="space-y-2">
            {data.recentActivity.map((r: any) => (
              <div key={r.id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                <div>
                  <div className="text-sm text-white font-medium">{r.topic}</div>
                  <div className="text-xs text-gray-500">{r.difficulty} • {new Date(r.createdAt).toLocaleDateString()}</div>
                </div>
                <div className={`text-sm font-bold px-3 py-1 rounded-lg ${(r.score / r.total) >= 0.8 ? 'bg-green-500/20 text-green-400' : (r.score / r.total) >= 0.6 ? 'bg-yellow-500/20 text-yellow-400' : 'bg-red-500/20 text-red-400'}`}>
                  {r.score}/{r.total}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
