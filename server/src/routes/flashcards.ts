import { Router } from 'express';
import { embedText, generateFlashcards } from '../services/ai';
import { vectorStore } from '../services/vectorStore';
import { prisma } from '../index';

const router = Router();

router.get('/', async (_, res) => {
  try {
    const flashcards = await prisma.flashcard.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ flashcards });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/generate', async (req, res) => {
  try {
    const { topic = 'Electricity and Magnetism', count = 15 } = req.body;

    let context = '';
    if (vectorStore.count() > 0) {
      const queryEmbedding = await embedText(topic);
      const results = vectorStore.search(queryEmbedding, 8);
      context = results.map(r => r.content).join('\n\n');
    }

    const cards = await generateFlashcards(topic, Math.min(count, 20), context);

    const saved = await Promise.all(
      cards.map(card =>
        prisma.flashcard.create({
          data: {
            front: card.front,
            back: card.back,
            topic: card.topic || topic,
            difficulty: card.difficulty || 'medium',
          }
        })
      )
    );

    res.json({ flashcards: saved });
  } catch (err: any) {
    console.error('Flashcard gen error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const updated = await prisma.flashcard.update({
      where: { id: req.params.id },
      data: req.body
    });
    res.json({ flashcard: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.flashcard.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/', async (_, res) => {
  try {
    await prisma.flashcard.deleteMany();
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
