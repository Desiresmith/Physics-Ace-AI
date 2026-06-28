import pdfParse from 'pdf-parse';

export async function parsePDF(buffer: Buffer): Promise<{ text: string; chunks: { text: string; page: number }[] }> {
  const data = await pdfParse(buffer);
  const text = data.text;

  const chunks: { text: string; page: number }[] = [];
  const chunkSize = 800;
  const overlap = 100;

  const words = text.split(/\s+/);
  let i = 0;
  let pageEstimate = 1;

  while (i < words.length) {
    const chunkWords = words.slice(i, i + chunkSize);
    const chunkText = chunkWords.join(' ').trim();

    if (chunkText.length > 50) {
      pageEstimate = Math.floor(i / 300) + 1;
      chunks.push({ text: chunkText, page: pageEstimate });
    }

    i += chunkSize - overlap;
  }

  return { text, chunks };
}

export async function parseDOCX(buffer: Buffer): Promise<string> {
  const mammoth = await import('mammoth');
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

export function parseTXT(buffer: Buffer): string {
  return buffer.toString('utf-8');
}
