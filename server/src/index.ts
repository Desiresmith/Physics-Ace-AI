import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import chatRouter from './routes/chat';
import documentsRouter from './routes/documents';
import quizRouter from './routes/quiz';
import flashcardsRouter from './routes/flashcards';
import formulasRouter from './routes/formulas';
import notesRouter from './routes/notes';
import progressRouter from './routes/progress';
import { vectorStore } from './services/vectorStore';
import { parsePDF } from './services/pdfParser';

dotenv.config();

export const prisma = new PrismaClient();
const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

app.use('/api/chat', chatRouter);
app.use('/api/documents', documentsRouter);
app.use('/api/quiz', quizRouter);
app.use('/api/flashcards', flashcardsRouter);
app.use('/api/formulas', formulasRouter);
app.use('/api/notes', notesRouter);
app.use('/api/progress', progressRouter);

app.get('/api/health', (_, res) => res.json({ status: 'ok', message: 'PhysicsAce AI Server Running' }));

async function preloadTextbook() {
  const textbookPath = path.join(__dirname, '../physics_textbook.pdf');
  if (!fs.existsSync(textbookPath)) {
    console.log('No textbook found to preload.');
    return;
  }

  const existing = await prisma.document.findFirst({ where: { name: 'PHY 132 - Electricity, Magnetism and Modern Physics' } });
  if (existing) {
    console.log('✅ Textbook already indexed in database, loading into vector store...');
    const chunks = await prisma.chunk.findMany({ where: { documentId: existing.id } });
    for (const chunk of chunks) {
      const embedding = JSON.parse(chunk.embedding) as number[];
      vectorStore.addChunk(chunk.id, chunk.content, embedding, chunk.documentId, chunk.pageNumber || 0);
    }
    console.log(`✅ Loaded ${chunks.length} chunks into vector store.`);
    return;
  }

  console.log('📚 Pre-loading physics textbook...');
  try {
    const fileBuffer = fs.readFileSync(textbookPath);
    const { text, chunks } = await parsePDF(fileBuffer);

    const doc = await prisma.document.create({
      data: { name: 'PHY 132 - Electricity, Magnetism and Modern Physics', content: text.slice(0, 5000) }
    });

    const { embedChunks } = await import('./services/ai');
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

    console.log(`✅ Textbook indexed: ${embedded.length} chunks created.`);
  } catch (err) {
    console.error('Error preloading textbook:', err);
  }
}

async function main() {
  await prisma.$connect();

  let progress = await prisma.progress.findFirst();
  if (!progress) {
    await prisma.progress.create({ data: {} });
  }

  await preloadTextbook();

  app.listen(PORT, 'localhost', () => {
    console.log(`🚀 PhysicsAce AI Server running on http://localhost:${PORT}`);
  });
}

main().catch(console.error);
