import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { prisma } from '../index';
import { embedChunks } from '../services/ai';
import { vectorStore } from '../services/vectorStore';
import { parsePDF, parseDOCX, parseTXT } from '../services/pdfParser';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

router.get('/', async (_, res) => {
  try {
    const docs = await prisma.document.findMany({ orderBy: { createdAt: 'desc' } });
    const count = vectorStore.count();
    res.json({ documents: docs, chunkCount: count });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const ext = path.extname(req.file.originalname).toLowerCase();
    let text = '';
    let chunks: { text: string; page: number }[] = [];

    if (ext === '.pdf') {
      const result = await parsePDF(req.file.buffer);
      text = result.text;
      chunks = result.chunks;
    } else if (ext === '.docx') {
      text = await parseDOCX(req.file.buffer);
      const words = text.split(/\s+/);
      for (let i = 0; i < words.length; i += 700) {
        chunks.push({ text: words.slice(i, i + 700).join(' '), page: Math.floor(i / 300) + 1 });
      }
    } else if (ext === '.txt') {
      text = parseTXT(req.file.buffer);
      const paragraphs = text.split(/\n\n+/).filter(p => p.trim().length > 50);
      chunks = paragraphs.map((p, i) => ({ text: p, page: i + 1 }));
    } else {
      return res.status(400).json({ error: 'Unsupported file type. Use PDF, DOCX, or TXT.' });
    }

    const doc = await prisma.document.create({
      data: { name: req.file.originalname, content: text.slice(0, 5000) }
    });

    const embedded = await embedChunks(chunks);
    for (const item of embedded) {
      const chunk = await prisma.chunk.create({
        data: {
          content: item.text,
          embedding: JSON.stringify(item.embedding),
          documentId: doc.id,
          pageNumber: item.page
        }
      });
      vectorStore.addChunk(chunk.id, item.text, item.embedding, doc.id, item.page);
    }

    res.json({ success: true, document: doc, chunksCreated: embedded.length });
  } catch (err: any) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.document.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
