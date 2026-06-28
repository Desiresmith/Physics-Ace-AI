import { keywordSimilarity } from './ai';

interface ChunkEntry {
  id: string;
  content: string;
  documentId: string;
  page: number;
}

class VectorStore {
  private chunks: ChunkEntry[] = [];

  addChunk(id: string, content: string, _embedding: number[], documentId: string, page: number) {
    this.chunks.push({ id, content, documentId, page });
  }

  search(query: string | number[], topK: number = 6): { content: string; page: number; score: number }[] {
    if (this.chunks.length === 0) return [];

    const queryStr = typeof query === 'string' ? query : '';
    if (!queryStr) return this.chunks.slice(0, topK).map(c => ({ content: c.content, page: c.page, score: 1 }));

    const scored = this.chunks.map(chunk => ({
      content: chunk.content,
      page: chunk.page,
      score: keywordSimilarity(queryStr, chunk.content)
    }));

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK).filter(s => s.score > 0);
  }

  searchByText(query: string, topK: number = 6): { content: string; page: number; score: number }[] {
    return this.search(query, topK);
  }

  getAll(): { content: string; page: number }[] {
    return this.chunks.map(c => ({ content: c.content, page: c.page }));
  }

  count(): number {
    return this.chunks.length;
  }

  clear() {
    this.chunks = [];
  }
}

export const vectorStore = new VectorStore();
