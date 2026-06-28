import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function embedText(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text.slice(0, 8000),
  });
  return response.data[0].embedding;
}

export async function embedChunks(chunks: { text: string; page: number }[]) {
  const results: { text: string; page: number; embedding: number[] }[] = [];
  const batchSize = 20;

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: batch.map(c => c.text.slice(0, 8000)),
    });
    for (let j = 0; j < batch.length; j++) {
      results.push({ text: batch[j].text, page: batch[j].page, embedding: response.data[j].embedding });
    }
    console.log(`Embedded ${Math.min(i + batchSize, chunks.length)}/${chunks.length} chunks`);
  }
  return results;
}

export async function chatWithContext(
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
  context: string
): Promise<string> {
  const systemPrompt = `You are PhysicsAce AI, an expert physics tutor specializing in Electricity, Magnetism, and Modern Physics for university students.

CONTEXT FROM TEXTBOOK:
${context}

INSTRUCTIONS:
- Always search the provided context first before answering
- If the answer is in the context, base your response on it and cite the source
- If not in context, use your general physics knowledge but mention it
- Use clear explanations with examples
- Format equations using LaTeX syntax wrapped in $ for inline and $$ for display math
- Be encouraging and educational
- Use bullet points, headers, and structured formatting for clarity
- When explaining laws or concepts, give the formula, explanation, and a real example`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages
    ],
    temperature: 0.7,
    max_tokens: 2000,
  });

  return response.choices[0].message.content || 'I could not generate a response.';
}

export async function generateQuiz(topic: string, difficulty: string, type: string, count: number, context: string): Promise<any[]> {
  const prompt = `Generate ${count} physics quiz questions about "${topic}" at ${difficulty} difficulty level.
Question type: ${type}

TEXTBOOK CONTEXT:
${context.slice(0, 3000)}

Return a JSON array with this exact structure:
[
  {
    "question": "question text",
    "options": ["A) option1", "B) option2", "C) option3", "D) option4"],
    "correct": "A",
    "explanation": "detailed explanation with the physics concept",
    "topic": "${topic}",
    "difficulty": "${difficulty}",
    "type": "${type}"
  }
]

For true/false, use options: ["A) True", "B) False"]
For fill-in-the-gap, mark the blank with ___
For calculation questions, show the solution steps in explanation
Make questions challenging, educational, and based on the textbook content.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.8,
    response_format: { type: 'json_object' },
    max_tokens: 3000,
  });

  try {
    const parsed = JSON.parse(response.choices[0].message.content || '{"questions":[]}');
    return parsed.questions || parsed || [];
  } catch {
    return [];
  }
}

export async function generateFlashcards(topic: string, count: number, context: string): Promise<any[]> {
  const prompt = `Generate ${count} flashcards about "${topic}" in Electricity, Magnetism and Modern Physics.

TEXTBOOK CONTEXT:
${context.slice(0, 3000)}

Return a JSON object with this structure:
{
  "flashcards": [
    {
      "front": "Question or term",
      "back": "Answer or definition with formula if applicable",
      "topic": "${topic}",
      "difficulty": "easy|medium|hard"
    }
  ]
}

Create diverse flashcards covering: definitions, formulas, laws, examples, and applications.
Make them educational and based on the textbook content.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    response_format: { type: 'json_object' },
    max_tokens: 3000,
  });

  try {
    const parsed = JSON.parse(response.choices[0].message.content || '{"flashcards":[]}');
    return parsed.flashcards || [];
  } catch {
    return [];
  }
}

export async function extractFormulas(context: string): Promise<any[]> {
  const prompt = `Extract and organize all physics formulas and equations from this textbook content.

TEXTBOOK CONTEXT:
${context.slice(0, 4000)}

Return a JSON object:
{
  "formulas": [
    {
      "name": "Formula name",
      "equation": "LaTeX equation e.g. F = kq_1q_2/r^2",
      "category": "Electrostatics|Electric Field|Magnetic Field|Electromagnetic Induction|AC Circuits|Modern Physics|etc",
      "variables": [{"symbol": "F", "meaning": "Force", "unit": "Newtons (N)"}],
      "description": "Brief description",
      "example": "Example application",
      "commonMistakes": "Common mistakes students make"
    }
  ]
}

Extract ALL formulas. Categories: Electrostatics, Electric Field, Electric Potential, Capacitance, Current Electricity, Magnetism, Electromagnetic Induction, AC Circuits, Photoelectric Effect, Modern Physics`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    response_format: { type: 'json_object' },
    max_tokens: 4000,
  });

  try {
    const parsed = JSON.parse(response.choices[0].message.content || '{"formulas":[]}');
    return parsed.formulas || [];
  } catch {
    return [];
  }
}

export async function generateSmartNotes(topic: string, context: string): Promise<any> {
  const prompt = `Generate comprehensive smart study notes for "${topic}" in Physics.

TEXTBOOK CONTEXT:
${context.slice(0, 3000)}

Return a JSON object:
{
  "title": "topic title",
  "summary": "2-3 sentence overview",
  "keyDefinitions": [{"term": "...", "definition": "..."}],
  "importantLaws": [{"name": "...", "statement": "...", "formula": "..."}],
  "examples": [{"problem": "...", "solution": "..."}],
  "examTips": ["tip1", "tip2"],
  "commonMistakes": ["mistake1", "mistake2"],
  "frequentlyAsked": [{"q": "...", "a": "..."}]
}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.5,
    response_format: { type: 'json_object' },
    max_tokens: 3000,
  });

  try {
    return JSON.parse(response.choices[0].message.content || '{}');
  } catch {
    return {};
  }
}

export async function generateStudyPlan(duration: string, weakTopics: string[], context: string): Promise<any> {
  const prompt = `Create a focused physics study plan for "${duration}" session.
Weak topics to prioritize: ${weakTopics.join(', ') || 'None specified'}

TEXTBOOK CONTEXT:
${context.slice(0, 2000)}

Return JSON:
{
  "title": "Study Plan Title",
  "duration": "${duration}",
  "sessions": [
    {
      "time": "0-15 min",
      "activity": "activity name",
      "topic": "topic",
      "description": "what to do",
      "type": "review|practice|formula|quiz"
    }
  ],
  "topicsToFocus": ["topic1", "topic2"],
  "formulasToRevise": ["formula1", "formula2"],
  "tips": ["tip1", "tip2"]
}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.6,
    response_format: { type: 'json_object' },
    max_tokens: 2000,
  });

  try {
    return JSON.parse(response.choices[0].message.content || '{}');
  } catch {
    return {};
  }
}

export { openai };
