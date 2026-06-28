import { Router } from 'express';
import { generateSmartNotes, generateStudyPlan } from '../services/ai';
import { vectorStore } from '../services/vectorStore';

const router = Router();

router.post('/generate', async (req, res) => {
  try {
    const { topic = 'Electricity and Magnetism' } = req.body;

    let context = '';
    if (vectorStore.count() > 0) {
      const results = vectorStore.searchByText(topic, 8);
      context = results.map(r => r.content).join('\n\n');
    }

    const notes = await generateSmartNotes(topic, context);
    res.json({ notes });
  } catch (err: any) {
    console.error('Notes gen error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/study-plan', async (req, res) => {
  try {
    const { duration = '1 Hour', weakTopics = [] } = req.body;

    let context = '';
    if (vectorStore.count() > 0) {
      const all = vectorStore.getAll();
      context = all.slice(0, 10).map(c => c.content).join('\n\n');
    }

    const plan = await generateStudyPlan(duration, weakTopics, context);
    res.json({ plan });
  } catch (err: any) {
    console.error('Study plan error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
