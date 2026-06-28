import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Moon, Sun, Bell, Download, Trash2, Volume2, Type, Info } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

export default function Settings() {
  const { theme, toggleTheme } = useTheme();
  const [fontSize, setFontSize] = useState('medium');
  const [notifications, setNotifications] = useState(true);
  const [sound, setSound] = useState(true);

  const Toggle = ({ checked, onChange }: { checked: boolean; onChange: () => void }) => (
    <button onClick={onChange}
      className={`relative w-11 h-6 rounded-full transition-colors ${checked ? 'bg-indigo-600' : 'bg-gray-700'}`}>
      <div className={`absolute w-4 h-4 bg-white rounded-full top-1 transition-all ${checked ? 'left-6' : 'left-1'}`} />
    </button>
  );

  const Section = ({ title, children }: any) => (
    <div className="bg-gray-900 border border-white/10 rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-white/10">
        <h3 className="font-semibold text-white">{title}</h3>
      </div>
      <div className="divide-y divide-white/5">{children}</div>
    </div>
  );

  const Row = ({ icon: Icon, label, desc, right }: any) => (
    <div className="flex items-center gap-4 px-6 py-4">
      <div className="w-8 h-8 rounded-lg bg-indigo-600/20 flex items-center justify-center flex-shrink-0">
        <Icon size={15} className="text-indigo-400" />
      </div>
      <div className="flex-1">
        <div className="text-sm font-medium text-white">{label}</div>
        {desc && <div className="text-xs text-gray-500 mt-0.5">{desc}</div>}
      </div>
      {right}
    </div>
  );

  return (
    <div className="space-y-6 animate-slide-in max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
          <SettingsIcon size={18} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Settings</h1>
          <p className="text-gray-400 text-sm">Customize your PhysicsAce AI experience</p>
        </div>
      </div>

      <Section title="Appearance">
        <Row icon={theme === 'dark' ? Moon : Sun} label="Theme" desc={`Currently using ${theme} mode`}
          right={
            <button onClick={toggleTheme}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-800 border border-white/10 text-sm text-white hover:border-indigo-500/40 transition">
              {theme === 'dark' ? <><Sun size={14} /> Light</> : <><Moon size={14} /> Dark</>}
            </button>
          }
        />
        <Row icon={Type} label="Font Size" desc="Adjust text size for comfortable reading"
          right={
            <div className="flex gap-1.5">
              {['small', 'medium', 'large'].map(s => (
                <button key={s} onClick={() => setFontSize(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all border ${fontSize === s ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-gray-800 border-white/10 text-gray-400 hover:border-indigo-500/40'}`}>
                  {s}
                </button>
              ))}
            </div>
          }
        />
      </Section>

      <Section title="Notifications">
        <Row icon={Bell} label="Study Reminders" desc="Get daily reminders to maintain your streak"
          right={<Toggle checked={notifications} onChange={() => setNotifications(!notifications)} />}
        />
        <Row icon={Volume2} label="Sound Effects" desc="Enable sounds for quiz answers and achievements"
          right={<Toggle checked={sound} onChange={() => setSound(!sound)} />}
        />
      </Section>

      <Section title="Export Data">
        <Row icon={Download} label="Export Notes" desc="Download all your smart notes as PDF"
          right={
            <button className="px-4 py-2 rounded-xl bg-gray-800 border border-white/10 text-sm text-white hover:border-indigo-500/40 transition">
              Export
            </button>
          }
        />
        <Row icon={Download} label="Export Flashcards" desc="Download flashcards in CSV format"
          right={
            <button className="px-4 py-2 rounded-xl bg-gray-800 border border-white/10 text-sm text-white hover:border-indigo-500/40 transition">
              Export
            </button>
          }
        />
        <Row icon={Download} label="Export Quiz Results" desc="Download your quiz history and performance"
          right={
            <button className="px-4 py-2 rounded-xl bg-gray-800 border border-white/10 text-sm text-white hover:border-indigo-500/40 transition">
              Export
            </button>
          }
        />
      </Section>

      <Section title="Danger Zone">
        <Row icon={Trash2} label="Clear All Data" desc="Delete all flashcards, quiz results, and progress"
          right={
            <button onClick={() => confirm('This will delete all your data. Are you sure?')}
              className="px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-400 hover:bg-red-500/20 transition">
              Clear Data
            </button>
          }
        />
      </Section>

      <div className="bg-gradient-to-br from-indigo-900/30 to-purple-900/30 border border-indigo-500/20 rounded-2xl p-5">
        <div className="flex items-center gap-3 mb-3">
          <Info size={16} className="text-indigo-400" />
          <h3 className="font-semibold text-white">About PhysicsAce AI</h3>
        </div>
        <div className="space-y-1 text-sm text-gray-400">
          <p>📚 Source: PHY 132 — Electricity, Magnetism & Modern Physics (NOUN)</p>
          <p>🤖 AI Model: OpenAI GPT-4o-mini + text-embedding-3-small</p>
          <p>⚡ Features: RAG, Flashcards, Quizzes, Exams, Smart Notes</p>
          <p>🎯 Built for university students mastering physics</p>
        </div>
      </div>
    </div>
  );
}
