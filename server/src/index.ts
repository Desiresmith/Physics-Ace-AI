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
    console.log('No textbook PDF found.');
    return;
  }

  // Load existing chunks from DB into memory (no API calls needed)
  const existing = await prisma.document.findFirst({
    where: { name: 'PHY 132 - Electricity, Magnetism and Modern Physics' }
  });

  if (existing) {
    const chunks = await prisma.chunk.findMany({ where: { documentId: existing.id } });
    if (chunks.length > 0) {
      for (const chunk of chunks) {
        vectorStore.addChunk(chunk.id, chunk.content, [], chunk.documentId, chunk.pageNumber || 0);
      }
      console.log(`✅ Loaded ${chunks.length} textbook chunks into memory.`);
      return;
    }
    await prisma.document.delete({ where: { id: existing.id } });
  }

  // First run: parse PDF and store chunks (no embedding API needed)
  console.log('📚 Indexing PHY 132 textbook (first run, no API calls needed)...');
  try {
    const fileBuffer = fs.readFileSync(textbookPath);
    const { text, chunks } = await parsePDF(fileBuffer);

    const doc = await prisma.document.create({
      data: { name: 'PHY 132 - Electricity, Magnetism and Modern Physics', content: text.slice(0, 5000) }
    });

    // Store ALL chunks — keyword search doesn't need embeddings
    let stored = 0;
    for (const chunk of chunks) {
      const saved = await prisma.chunk.create({
        data: {
          content: chunk.text,
          embedding: '[]',
          documentId: doc.id,
          pageNumber: chunk.page
        }
      });
      vectorStore.addChunk(saved.id, chunk.text, [], doc.id, chunk.page);
      stored++;
    }
    console.log(`✅ Textbook indexed: ${stored} chunks stored. No API calls used!`);
  } catch (err: any) {
    console.error('Error indexing textbook:', err?.message || err);
  }
}

async function main() {
  await prisma.$connect();

  const progress = await prisma.progress.findFirst();
  if (!progress) await prisma.progress.create({ data: {} });

  // Start server immediately, then index in background
  app.listen(PORT, 'localhost', () => {
    console.log(`🚀 PhysicsAce AI running on http://localhost:${PORT}`);
  });

  // Index textbook after server starts (non-blocking)
  preloadTextbook().catch(console.error);
}

main().catch(console.error);
