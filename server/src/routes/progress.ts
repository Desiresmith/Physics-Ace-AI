import { Router } from 'express';
import { prisma } from '../index';

const router = Router();

router.get('/', async (_, res) => {
  try {
    const progress = await prisma.progress.findFirst();
    const quizResults = await prisma.quizResult.findMany({ orderBy: { createdAt: 'desc' }, take: 10 });
    const flashcardCount = await prisma.flashcard.count();
    const documentCount = await prisma.document.count();

    const totalCorrect = quizResults.reduce((s, r) => s + r.score, 0);
    const totalQuestions = quizResults.reduce((s, r) => s + r.total, 0);
    const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    const topicScores: Record<string, { correct: number; total: number }> = {};
    for (const r of quizResults) {
      if (!topicScores[r.topic]) topicScores[r.topic] = { correct: 0, total: 0 };
      topicScores[r.topic].correct += r.score;
      topicScores[r.topic].total += r.total;
    }

    const weakTopics = Object.entries(topicScores)
      .filter(([, v]) => v.total > 0 && (v.correct / v.total) < 0.6)
      .map(([topic, v]) => ({ topic, accuracy: Math.round((v.correct / v.total) * 100) }));

    const strongTopics = Object.entries(topicScores)
      .filter(([, v]) => v.total > 0 && (v.correct / v.total) >= 0.8)
      .map(([topic, v]) => ({ topic, accuracy: Math.round((v.correct / v.total) * 100) }));

    res.json({
      progress,
      accuracy,
      flashcardCount,
      documentCount,
      quizResults,
      weakTopics,
      strongTopics,
      recentActivity: quizResults.slice(0, 5)
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/time', async (req, res) => {
  try {
    const { minutes } = req.body;
    await prisma.progress.updateMany({
      data: { studyTimeMinutes: { increment: minutes } }
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
