interface ChunkEntry {
  id: string;
  content: string;
  embedding: number[];
  documentId: string;
  page: number;
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

class VectorStore {
  private chunks: ChunkEntry[] = [];

  addChunk(id: string, content: string, embedding: number[], documentId: string, page: number) {
    this.chunks.push({ id, content, embedding, documentId, page });
  }

  search(queryEmbedding: number[], topK: number = 5): { content: string; page: number; score: number }[] {
    if (this.chunks.length === 0) return [];

    const scored = this.chunks.map(chunk => ({
      content: chunk.content,
      page: chunk.page,
      score: cosineSimilarity(queryEmbedding, chunk.embedding)
    }));

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK).filter(s => s.score > 0.3);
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
