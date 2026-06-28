import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import AiTutor from './pages/AiTutor';
import Flashcards from './pages/Flashcards';
import Quiz from './pages/Quiz';
import FormulaSheet from './pages/FormulaSheet';
import ExamMode from './pages/ExamMode';
import SmartNotes from './pages/SmartNotes';
import StudyPlanner from './pages/StudyPlanner';
import Documents from './pages/Documents';
import Settings from './pages/Settings';
import { ThemeProvider } from './hooks/useTheme';

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="tutor" element={<AiTutor />} />
            <Route path="flashcards" element={<Flashcards />} />
            <Route path="quiz" element={<Quiz />} />
            <Route path="exam" element={<ExamMode />} />
            <Route path="formulas" element={<FormulaSheet />} />
            <Route path="notes" element={<SmartNotes />} />
            <Route path="planner" element={<StudyPlanner />} />
            <Route path="documents" element={<Documents />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
