import { Router } from 'express';
import { embedText, chatWithContext } from '../services/ai';
import { vectorStore } from '../services/vectorStore';

const router = Router();

router.post('/', async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'messages array required' });
    }

    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    let context = '';

    if (lastUserMsg && vectorStore.count() > 0) {
      const queryEmbedding = await embedText(lastUserMsg.content);
      const results = vectorStore.search(queryEmbedding, 6);
      context = results.map((r, i) => `[Source ${i + 1}, Page ${r.page}]:\n${r.content}`).join('\n\n');
    }

    const reply = await chatWithContext(messages, context);
    res.json({ reply, contextUsed: context.length > 0 });
  } catch (err: any) {
    console.error('Chat error:', err);
    res.status(500).json({ error: err.message || 'Chat failed' });
  }
});

export default router;
