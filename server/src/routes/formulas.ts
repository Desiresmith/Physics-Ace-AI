import { Router } from 'express';
import { extractFormulas } from '../services/ai';
import { vectorStore } from '../services/vectorStore';

const router = Router();

router.get('/', async (_, res) => {
  try {
    const allChunks = vectorStore.getAll();
    const context = allChunks.slice(0, 30).map(c => c.content).join('\n\n');

    const formulas = await extractFormulas(context);
    res.json({ formulas });
  } catch (err: any) {
    console.error('Formula extraction error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
