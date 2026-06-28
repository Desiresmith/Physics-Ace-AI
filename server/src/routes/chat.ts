import { Router } from 'express';
import { chatWithContext } from '../services/ai';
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
    let contextChunks: { content: string; page: number; score: number }[] = [];

    if (lastUserMsg && vectorStore.count() > 0) {
      contextChunks = vectorStore.searchByText(lastUserMsg.content, 6);
      context = contextChunks.map((r, i) => `[Source ${i + 1}, Page ~${r.page}]:\n${r.content}`).join('\n\n');
    }

    const reply = await chatWithContext(messages, context, contextChunks);
    res.json({ reply, contextUsed: context.length > 0 });
  } catch (err: any) {
    console.error('Chat error:', err?.message);
    res.status(500).json({ error: err.message || 'Chat failed' });
  }
});

export default router;
