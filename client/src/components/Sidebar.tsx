import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, MessageSquare, CreditCard, Brain, FileText,
  BookOpen, Calendar, Upload, Settings, Zap, FlaskConical, X,
  GraduationCap, Moon, Sun
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/tutor', icon: MessageSquare, label: 'AI Tutor' },
  { to: '/quiz', icon: Brain, label: 'Quiz Generator' },
  { to: '/exam', icon: GraduationCap, label: 'Exam Mode' },
  { to: '/flashcards', icon: CreditCard, label: 'Flashcards' },
  { to: '/formulas', icon: FlaskConical, label: 'Formula Sheet' },
  { to: '/notes', icon: BookOpen, label: 'Smart Notes' },
  { to: '/planner', icon: Calendar, label: 'Study Planner' },
  { to: '/documents', icon: Upload, label: 'Documents' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar({ onClose }: { onClose?: () => void }) {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="h-full bg-gray-900 border-r border-white/10 flex flex-col">
      {/* Logo */}
      <div className="p-5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-lg shadow-lg shadow-indigo-500/30">
            ⚡
          </div>
          <div>
            <div className="font-bold text-white text-sm">PhysicsAce AI</div>
            <div className="text-xs text-indigo-400">Your Personal Tutor</div>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="lg:hidden p-1.5 rounded-lg hover:bg-white/10">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600/80 to-purple-600/80 text-white shadow-lg shadow-indigo-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/8'
              }`
            }
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="p-4 border-t border-white/10 space-y-2">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-gray-400 hover:text-white hover:bg-white/8 transition-all"
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        </button>
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-indigo-950/50 border border-indigo-500/20">
          <Zap size={14} className="text-indigo-400" />
          <div>
            <div className="text-xs text-indigo-300 font-medium">PHY 132 Loaded</div>
            <div className="text-xs text-gray-500">Electricity & Magnetism</div>
          </div>
        </div>
      </div>
    </div>
  );
}
