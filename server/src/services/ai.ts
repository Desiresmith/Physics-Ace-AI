import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

// Simple keyword-based similarity (no embedding API needed — free!)
export function keywordSimilarity(query: string, text: string): number {
  const qWords = query.toLowerCase().split(/\s+/).filter(w => w.length > 3);
  const tLower = text.toLowerCase();
  let matches = 0;
  for (const word of qWords) {
    if (tLower.includes(word)) matches++;
  }
  return qWords.length > 0 ? matches / qWords.length : 0;
}

// These are kept for compatibility with vectorStore interface but use keyword search
export async function embedText(text: string): Promise<number[]> {
  // Return a dummy embedding — real search uses keywordSimilarity
  return [];
}

export async function embedChunks(chunks: { text: string; page: number }[]) {
  // No embedding API calls needed — store text directly
  return chunks.map(c => ({ text: c.text, page: c.page, embedding: [] as number[] }));
}

export async function chatWithContext(
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
  context: string
): Promise<string> {
  const systemPrompt = `You are PhysicsAce AI, an expert physics tutor specializing in Electricity, Magnetism, and Modern Physics for university students studying PHY 132 at NOUN.

CONTEXT FROM TEXTBOOK:
${context || 'No specific context found — using general physics knowledge.'}

INSTRUCTIONS:
- Always use the provided textbook context first when answering
- Use clear explanations with real examples
- Format equations using LaTeX: $inline$ and $$display$$
- Use bullet points, headers, and structured formatting for clarity
- Be encouraging and educational
- For each law/concept: give the formula, plain explanation, and a real-world example`;

  const history = messages.slice(0, -1).map(m => ({
    role: (m.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
    parts: [{ text: m.content }],
  }));

  const lastMsg = messages[messages.length - 1];
  const chat = model.startChat({
    history: [
      { role: 'user', parts: [{ text: systemPrompt }] },
      { role: 'model', parts: [{ text: 'Understood! I am PhysicsAce AI, ready to teach PHY 132 from the textbook.' }] },
      ...history,
    ],
  });

  const result = await chat.sendMessage(lastMsg.content);
  return result.response.text();
}

export async function generateQuiz(topic: string, difficulty: string, type: string, count: number, context: string): Promise<any[]> {
  const prompt = `Generate ${count} physics quiz questions about "${topic}" at ${difficulty} difficulty.
Question type: ${type}

TEXTBOOK CONTEXT:
${context.slice(0, 2500)}

Return ONLY a valid JSON array (no markdown, no code blocks, no extra text):
[{"question":"...","options":["A) ...","B) ...","C) ...","D) ..."],"correct":"A","explanation":"...","topic":"${topic}","difficulty":"${difficulty}","type":"${type}"}]

Rules:
- For true/false: options must be ["A) True", "B) False"] only
- correct field is just the letter: "A", "B", "C", or "D"
- Make questions educational and based on physics principles
- Return ONLY the JSON array`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  try {
    const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(clean);
    return Array.isArray(parsed) ? parsed : parsed.questions || [];
  } catch {
    // Try to extract JSON array from response
    const match = text.match(/\[[\s\S]*\]/);
    if (match) {
      try { return JSON.parse(match[0]); } catch { }
    }
    return [];
  }
}

export async function generateFlashcards(topic: string, count: number, context: string): Promise<any[]> {
  const prompt = `Generate ${count} flashcards about "${topic}" in Electricity, Magnetism and Modern Physics.

TEXTBOOK CONTEXT:
${context.slice(0, 2000)}

Return ONLY valid JSON (no markdown, no extra text):
{"flashcards":[{"front":"Question or term","back":"Answer or definition","topic":"${topic}","difficulty":"easy"}]}

Create diverse flashcards covering: definitions, formulas, laws, examples, applications.
Return ONLY the JSON object.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  try {
    const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(clean);
    return parsed.flashcards || [];
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try { return JSON.parse(match[0]).flashcards || []; } catch { }
    }
    return [];
  }
}

export async function extractFormulas(context: string): Promise<any[]> {
  const prompt = `Extract and organize all physics formulas from this textbook content.

TEXTBOOK CONTENT:
${context.slice(0, 3000)}

Return ONLY valid JSON (no markdown):
{"formulas":[{"name":"Coulomb's Law","equation":"F = kq1q2/r²","category":"Electrostatics","variables":[{"symbol":"F","meaning":"Electrostatic force","unit":"Newtons (N)"}],"description":"Brief description","example":"Example application","commonMistakes":"Common mistakes"}]}

Categories: Electrostatics, Electric Field, Electric Potential, Capacitance, Current Electricity, Magnetism, Electromagnetic Induction, AC Circuits, Photoelectric Effect, Modern Physics
Return ONLY the JSON.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  try {
    const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(clean);
    return parsed.formulas || [];
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try { return JSON.parse(match[0]).formulas || []; } catch { }
    }
    return [];
  }
}

export async function generateSmartNotes(topic: string, context: string): Promise<any> {
  const prompt = `Generate comprehensive smart study notes for "${topic}" in Physics.

TEXTBOOK CONTEXT:
${context.slice(0, 2000)}

Return ONLY valid JSON (no markdown):
{"title":"${topic}","summary":"2-3 sentence overview","keyDefinitions":[{"term":"...","definition":"..."}],"importantLaws":[{"name":"...","statement":"...","formula":"..."}],"examples":[{"problem":"...","solution":"..."}],"examTips":["tip1"],"commonMistakes":["mistake1"],"frequentlyAsked":[{"q":"...","a":"..."}]}

Return ONLY the JSON object.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  try {
    const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(clean);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) { try { return JSON.parse(match[0]); } catch { } }
    return {};
  }
}

export async function generateStudyPlan(duration: string, weakTopics: string[], context: string): Promise<any> {
  const prompt = `Create a focused physics study plan for a "${duration}" session.
Weak topics to prioritize: ${weakTopics.join(', ') || 'None specified'}

Return ONLY valid JSON (no markdown):
{"title":"Study Plan","duration":"${duration}","sessions":[{"time":"0-15 min","activity":"activity name","topic":"topic","description":"what to do","type":"review"}],"topicsToFocus":["topic1"],"formulasToRevise":["formula1"],"tips":["tip1"]}

Session types: review, practice, formula, quiz
Return ONLY the JSON object.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  try {
    const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(clean);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) { try { return JSON.parse(match[0]); } catch { } }
    return {};
  }
}
