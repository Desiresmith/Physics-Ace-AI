import { Router } from 'express';
import { embedText, generateQuiz } from '../services/ai';
import { vectorStore } from '../services/vectorStore';
import { prisma } from '../index';

const router = Router();

const TOPICS = [
  'Electric Charge and Force', 'Gauss\'s Law', 'Electric Potential',
  'Capacitors and Dielectrics', 'Electric Current', 'DC Circuits',
  'Magnetic Field', 'Electromagnetic Induction', 'AC Circuits',
  'Modern Physics', 'Photoelectric Effect', 'Nuclear Physics'
];

router.get('/topics', (_, res) => res.json({ topics: TOPICS }));

router.post('/generate', async (req, res) => {
  try {
    const { topic = 'Electricity and Magnetism', difficulty = 'medium', type = 'multiple-choice', count = 10 } = req.body;

    let context = '';
    if (vectorStore.count() > 0) {
      const queryEmbedding = await embedText(`${topic} physics questions`);
      const results = vectorStore.search(queryEmbedding, 8);
      context = results.map(r => r.content).join('\n\n');
    }

    const questions = await generateQuiz(topic, difficulty, type, Math.min(count, 20), context);
    res.json({ questions, topic, difficulty });
  } catch (err: any) {
    console.error('Quiz gen error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/result', async (req, res) => {
  try {
    const { score, total, topic, difficulty, timeTaken } = req.body;
    const result = await prisma.quizResult.create({
      data: { score, total, topic, difficulty, timeTaken: timeTaken || 0 }
    });

    await prisma.progress.updateMany({
      data: {
        questionsAnswered: { increment: total },
        correctAnswers: { increment: score },
        xpPoints: { increment: Math.round(score * 10) },
      }
    });

    res.json({ result });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/history', async (_, res) => {
  try {
    const results = await prisma.quizResult.findMany({ orderBy: { createdAt: 'desc' }, take: 20 });
    res.json({ results });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
