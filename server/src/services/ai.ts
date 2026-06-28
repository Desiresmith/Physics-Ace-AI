import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

let geminiAvailable = true;
let geminiCooldownUntil = 0;

function getModel() {
  return genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
}

async function tryGemini(prompt: string): Promise<string | null> {
  if (!geminiAvailable || Date.now() < geminiCooldownUntil) return null;
  try {
    const result = await getModel().generateContent(prompt);
    return result.response.text();
  } catch (err: any) {
    if (err?.status === 429) {
      geminiCooldownUntil = Date.now() + 60 * 60 * 1000; // cooldown 1 hour
      console.warn('Gemini quota hit — using local engine for now.');
    }
    return null;
  }
}

// ── Keyword similarity (no API needed) ─────────────────────────────────────
export function keywordSimilarity(query: string, text: string): number {
  const stopWords = new Set(['the','a','an','is','are','was','were','be','been','being','have','has','had','do','does','did','will','would','shall','should','may','might','must','can','could','what','which','who','how','why','when','where','that','this','these','those','and','or','but','in','on','at','to','for','of','with','by','from']);
  const qWords = query.toLowerCase().split(/\W+/).filter(w => w.length > 2 && !stopWords.has(w));
  const tLower = text.toLowerCase();
  let matches = 0;
  for (const word of qWords) {
    if (tLower.includes(word)) matches++;
  }
  return qWords.length > 0 ? matches / qWords.length : 0;
}

export async function embedText(_text: string): Promise<number[]> { return []; }
export async function embedChunks(chunks: { text: string; page: number }[]) {
  return chunks.map(c => ({ text: c.text, page: c.page, embedding: [] as number[] }));
}

// ── Local answer engine built from textbook chunks ──────────────────────────
function buildLocalAnswer(question: string, chunks: { content: string; page: number; score: number }[]): string {
  if (chunks.length === 0) {
    return `I don't have specific information about "${question}" in the loaded textbook sections. Try asking about: Electric Charge, Gauss's Law, Coulomb's Law, Electric Potential, Capacitors, DC Circuits, Magnetic Fields, Electromagnetic Induction, AC Circuits, or Modern Physics.`;
  }
  const best = chunks.slice(0, 3);
  const combined = best.map(c => c.content).join('\n\n');
  const qLower = question.toLowerCase();

  // Build a structured response from textbook content
  let response = `## From PHY 132 Textbook\n\n`;

  if (qLower.includes('what is') || qLower.includes('define') || qLower.includes('explain') || qLower.includes('describe')) {
    response += `Based on your PHY 132 textbook:\n\n`;
    response += combined.slice(0, 800);
    response += `\n\n---\n*Retrieved from textbook page ~${best[0].page}*`;
  } else if (qLower.includes('formula') || qLower.includes('equation') || qLower.includes('law') || qLower.includes('calculate')) {
    response += combined.slice(0, 900);
    response += `\n\n> 💡 **Study Tip:** Make sure you understand what each variable represents and the units used.\n\n*Source: PHY 132 textbook, page ~${best[0].page}*`;
  } else {
    response += combined.slice(0, 800);
    response += `\n\n*Source: PHY 132 textbook, page ~${best[0].page}*`;
  }

  if (chunks.length > 1) {
    response += `\n\n**Additional context** (page ~${best[1]?.page || '?'}):\n${best[1]?.content?.slice(0, 300) || ''}...`;
  }
  return response;
}

// ── Hardcoded physics knowledge (no API) ────────────────────────────────────
const PHYSICS_FACTS: Record<string, string> = {
  "coulomb": `## Coulomb's Law\n\nCoulomb's Law states that the electrostatic force between two point charges is:\n\n$$F = k\\frac{q_1 q_2}{r^2}$$\n\nWhere:\n- **F** = Electrostatic force (Newtons, N)\n- **k** = Coulomb's constant = $8.99 \\times 10^9$ N·m²/C²\n- **q₁, q₂** = Magnitudes of the charges (Coulombs, C)\n- **r** = Distance between charges (metres, m)\n\n**Key points:**\n- Like charges **repel**, unlike charges **attract**\n- Force acts along the line joining the charges\n- It obeys the inverse square law (doubles distance → quarter force)\n\n**Example:** Two charges of 1μC and 2μC placed 10cm apart:\n$$F = 8.99\\times10^9 \\times \\frac{(1\\times10^{-6})(2\\times10^{-6})}{(0.1)^2} = 1.8 \\text{ N}$$`,

  "gauss": `## Gauss's Law\n\nGauss's Law relates the electric flux through a closed surface to the enclosed charge:\n\n$$\\Phi_E = \\oint \\vec{E} \\cdot d\\vec{A} = \\frac{Q_{enc}}{\\varepsilon_0}$$\n\nWhere:\n- **Φ_E** = Electric flux (N·m²/C)\n- **E** = Electric field (N/C)\n- **Q_enc** = Total charge enclosed (C)\n- **ε₀** = Permittivity of free space = $8.85 \\times 10^{-12}$ C²/N·m²\n\n**Uses:** Easily find E for symmetric charge distributions (spheres, cylinders, planes)\n\n**Example applications:**\n- Electric field of a uniformly charged sphere\n- Field between parallel plates of a capacitor`,

  "faraday": `## Faraday's Law of Electromagnetic Induction\n\n$$\\mathcal{E} = -\\frac{d\\Phi_B}{dt}$$\n\nWhere:\n- **ℰ** = Induced EMF (Volts, V)\n- **Φ_B** = Magnetic flux = B·A·cos(θ)\n- **t** = time (seconds)\n\nThe **negative sign** (Lenz's Law) means the induced current opposes the change that caused it.\n\n**Key Applications:**\n- Electric generators (convert mechanical → electrical energy)\n- Transformers\n- Induction cooktops\n\n**Flux:** $\\Phi_B = BA\\cos\\theta$ — changes when B, A, or θ changes`,

  "kirchhoff": `## Kirchhoff's Laws\n\n### KVL — Kirchhoff's Voltage Law\n> The sum of all voltages around any closed loop = 0\n$$\\sum V = 0$$\n\n### KCL — Kirchhoff's Current Law  \n> The sum of currents entering a node = sum leaving\n$$\\sum I_{in} = \\sum I_{out}$$\n\n**How to apply KVL:**\n1. Choose a loop direction\n2. Assign + or − to each element\n3. Write the equation: ΣV = 0\n\n**Used for:** Analyzing complex circuits with multiple loops and branches`,

  "electric field": `## Electric Field\n\nThe electric field **E** at a point is the force per unit positive charge:\n\n$$\\vec{E} = \\frac{\\vec{F}}{q} = k\\frac{Q}{r^2}\\hat{r}$$\n\nUnits: **N/C** or **V/m**\n\n**Field lines:**\n- Start on positive charges, end on negative\n- Closer lines = stronger field\n- Never cross each other\n\n**For a parallel plate capacitor:** $E = \\frac{\\sigma}{\\varepsilon_0} = \\frac{V}{d}$\n\n**Superposition:** Total field = vector sum of fields from all charges`,

  "photoelectric": `## Photoelectric Effect\n\nLight hitting a metal surface ejects electrons when frequency exceeds a threshold:\n\n$$E_k = hf - \\phi$$\n\nWhere:\n- **Eₖ** = Maximum kinetic energy of ejected electron\n- **h** = Planck's constant = $6.626 \\times 10^{-34}$ J·s\n- **f** = Frequency of incident light (Hz)\n- **φ** = Work function of metal (J)\n\n**Key facts:**\n- Below threshold frequency: **no electrons ejected** (regardless of intensity)\n- Above threshold: electrons ejected immediately\n- Explained by Einstein (1905) — proved light is quantized (photons)\n- Basis of solar cells and photodetectors`,

  "ohm": `## Ohm's Law\n\n$$V = IR$$\n\nWhere:\n- **V** = Voltage (Volts, V)\n- **I** = Current (Amperes, A)\n- **R** = Resistance (Ohms, Ω)\n\n**Power dissipated:**\n$$P = IV = I^2R = \\frac{V^2}{R}$$\n\n**Resistors in Series:** $R_{total} = R_1 + R_2 + R_3$\n\n**Resistors in Parallel:** $\\frac{1}{R_{total}} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\frac{1}{R_3}$`,

  "capacitor": `## Capacitors\n\nA capacitor stores electric charge. Capacitance:\n\n$$C = \\frac{Q}{V}$$\n\nFor a parallel plate capacitor:\n$$C = \\frac{\\varepsilon_0 A}{d}$$\n\n**Energy stored:**\n$$U = \\frac{1}{2}CV^2 = \\frac{Q^2}{2C}$$\n\n**In Series:** $\\frac{1}{C_{total}} = \\frac{1}{C_1} + \\frac{1}{C_2}$\n\n**In Parallel:** $C_{total} = C_1 + C_2 + C_3$\n\n**With dielectric:** $C = \\frac{\\kappa\\varepsilon_0 A}{d}$ where κ = dielectric constant`,

  "magnetic field": `## Magnetic Field\n\nMagnetic force on a moving charge:\n$$\\vec{F} = q\\vec{v} \\times \\vec{B}$$\n\n**Magnitude:** $F = qvB\\sin\\theta$\n\nFor a current-carrying conductor:\n$$\\vec{F} = I\\vec{L} \\times \\vec{B}$$\n\n**Biot-Savart Law** (field from a current element):\n$$d\\vec{B} = \\frac{\\mu_0}{4\\pi}\\frac{Id\\vec{L}\\times\\hat{r}}{r^2}$$\n\n**Ampere's Law:**\n$$\\oint \\vec{B}\\cdot d\\vec{l} = \\mu_0 I_{enc}$$\n\nUnits: **Tesla (T)** or **Wb/m²**`,

  "electric potential": `## Electric Potential\n\nElectric potential (voltage) at distance r from charge Q:\n\n$$V = k\\frac{Q}{r}$$\n\n**Potential difference (Voltage):**\n$$V_{AB} = V_A - V_B = -\\int_B^A \\vec{E}\\cdot d\\vec{l}$$\n\n**Relationship to field:** $E = -\\frac{dV}{dr}$\n\n**Potential energy:** $U = qV = k\\frac{q_1q_2}{r}$\n\n**Equipotential surfaces:** Surfaces where V is constant — always perpendicular to field lines\n\nUnits: **Volts (V)** = J/C`,
};

function getHardcodedAnswer(question: string): string | null {
  const q = question.toLowerCase();
  for (const [key, answer] of Object.entries(PHYSICS_FACTS)) {
    if (q.includes(key)) return answer;
  }
  return null;
}

// ── Main exported functions ──────────────────────────────────────────────────
export async function chatWithContext(
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
  context: string,
  contextChunks?: { content: string; page: number; score: number }[]
): Promise<string> {
  const lastUser = [...messages].reverse().find(m => m.role === 'user')?.content || '';

  // 1. Try Gemini first
  const systemPrompt = `You are PhysicsAce AI, an expert tutor for PHY 132 (Electricity, Magnetism & Modern Physics) at NOUN.
TEXTBOOK CONTEXT:\n${context || 'Use your general physics knowledge.'}\n
Answer clearly with LaTeX math ($inline$, $$display$$), bullet points, and examples. Be concise but thorough.`;

  const geminiReply = await tryGemini(`${systemPrompt}\n\nStudent question: ${lastUser}`);
  if (geminiReply) return geminiReply;

  // 2. Try hardcoded answers
  const hardcoded = getHardcodedAnswer(lastUser);
  if (hardcoded) return hardcoded;

  // 3. Build answer from textbook chunks
  if (contextChunks && contextChunks.length > 0) {
    return buildLocalAnswer(lastUser, contextChunks);
  }

  return `## PHY 132 — Physics Tutor\n\nI found relevant information in your textbook:\n\n${context.slice(0, 600) || 'No specific content matched your query.'}\n\n> 💡 **Tip:** Try asking about specific topics like "What is Coulomb's Law?", "Explain Gauss's Law", "What is electromagnetic induction?", or "Define electric potential".`;
}

function makeQuizFromContext(topic: string, difficulty: string, context: string, count: number): any[] {
  const questions: any[] = [];
  const sentences = context.split(/[.!?]+/).filter(s => s.trim().length > 40).slice(0, count * 3);

  const pools: Record<string, any[]> = {
    "Electric Charge and Force": [
      { question: "What is the SI unit of electric charge?", options: ["A) Coulomb", "B) Ampere", "C) Volt", "D) Farad"], correct: "A", explanation: "The SI unit of electric charge is the Coulomb (C), named after Charles-Augustin de Coulomb." },
      { question: "Like charges ___", options: ["A) Attract each other", "B) Repel each other", "C) Have no effect on each other", "D) Cancel out"], correct: "B", explanation: "Like charges (both positive or both negative) repel each other. Unlike charges attract." },
      { question: "Coulomb's Law states that the force between charges is proportional to:", options: ["A) The sum of charges divided by distance", "B) The product of charges divided by distance squared", "C) The product of charges multiplied by distance", "D) The difference of charges"], correct: "B", explanation: "F = kq₁q₂/r² — force is proportional to the product of the charges and inversely proportional to the square of the distance." },
    ],
    "Gauss's Law": [
      { question: "Gauss's Law relates electric flux to:", options: ["A) The surface area only", "B) The enclosed charge", "C) The electric field strength only", "D) The distance from the charge"], correct: "B", explanation: "Gauss's Law: Φ = Q_enc/ε₀. The flux through a closed surface equals the enclosed charge divided by permittivity." },
      { question: "What is electric flux?", options: ["A) The number of field lines per unit area", "B) The total electric field through a surface", "C) The product of E and A (area), adjusted for angle", "D) The charge per unit volume"], correct: "C", explanation: "Electric flux Φ = E·A·cos(θ), where θ is the angle between E and the surface normal." },
    ],
    "Magnetic Field": [
      { question: "The force on a charge moving in a magnetic field is given by:", options: ["A) F = qE", "B) F = qvB sin θ", "C) F = qv/B", "D) F = q/vB"], correct: "B", explanation: "The magnetic force F = qvB sinθ, where q is charge, v is velocity, B is field strength, and θ is the angle between v and B." },
      { question: "The SI unit of magnetic field (B) is:", options: ["A) Gauss", "B) Weber", "C) Tesla", "D) Henry"], correct: "C", explanation: "The SI unit of magnetic field strength is the Tesla (T). 1 T = 1 Wb/m² = 1 kg/(A·s²)." },
    ],
    "Modern Physics": [
      { question: "The photoelectric effect shows that light behaves as:", options: ["A) A wave only", "B) Particles called photons", "C) A continuous stream of energy", "D) A magnetic wave"], correct: "B", explanation: "The photoelectric effect demonstrated that light consists of discrete packets of energy called photons, with energy E = hf." },
      { question: "Planck's constant h has a value of approximately:", options: ["A) 6.626 × 10⁻³⁴ J·s", "B) 9.109 × 10⁻³¹ kg", "C) 1.602 × 10⁻¹⁹ C", "D) 3.00 × 10⁸ m/s"], correct: "A", explanation: "Planck's constant h = 6.626 × 10⁻³⁴ J·s. It relates photon energy to frequency: E = hf." },
    ],
  };

  const generalPool = [
    { question: "Which of the following is a vector quantity?", options: ["A) Electric potential", "B) Electric field", "C) Electric flux", "D) Capacitance"], correct: "B", explanation: "Electric field is a vector (has magnitude and direction). Potential, flux, and capacitance are scalar quantities." },
    { question: "The unit of capacitance is:", options: ["A) Ohm", "B) Henry", "C) Farad", "D) Weber"], correct: "C", explanation: "Capacitance is measured in Farads (F). 1 F = 1 C/V. Named after Michael Faraday." },
    { question: "Ohm's Law is expressed as:", options: ["A) V = IR", "B) V = I/R", "C) V = I²R", "D) V = R/I"], correct: "A", explanation: "Ohm's Law: V = IR, where V is voltage (V), I is current (A), and R is resistance (Ω)." },
    { question: "What does Lenz's Law state?", options: ["A) Induced EMF is zero", "B) Induced current opposes the change causing it", "C) Flux equals current times resistance", "D) Charges attract each other"], correct: "B", explanation: "Lenz's Law: The induced current flows in a direction to oppose the change in flux that produced it (conservation of energy)." },
    { question: "The relationship between electric field E and potential V is:", options: ["A) E = V × d", "B) E = -dV/dr", "C) E = V + r", "D) E = V/q"], correct: "B", explanation: "E = -dV/dr. The electric field points from high to low potential and equals the negative gradient of potential." },
    { question: "In a series circuit, the total resistance is:", options: ["A) Less than the smallest resistor", "B) Equal to the largest resistor", "C) The sum of all resistors", "D) The product of all resistors"], correct: "C", explanation: "In series: R_total = R₁ + R₂ + R₃ + ... The current is the same through all resistors." },
    { question: "Electromagnetic induction occurs when:", options: ["A) A charge is stationary", "B) Magnetic flux through a circuit changes", "C) Current is constant", "D) Temperature increases"], correct: "B", explanation: "Faraday's Law: EMF is induced when the magnetic flux through a circuit changes. EMF = -dΦ/dt." },
    { question: "The speed of light in a vacuum is approximately:", options: ["A) 3.0 × 10⁶ m/s", "B) 3.0 × 10⁸ m/s", "C) 3.0 × 10¹⁰ m/s", "D) 3.0 × 10⁴ m/s"], correct: "B", explanation: "The speed of light c = 3.0 × 10⁸ m/s (exactly 299,792,458 m/s). It's a fundamental constant used in E = mc²." },
    { question: "Which law states: 'The algebraic sum of currents at a junction is zero'?", options: ["A) Faraday's Law", "B) Ohm's Law", "C) KVL", "D) KCL (Kirchhoff's Current Law)"], correct: "D", explanation: "Kirchhoff's Current Law (KCL): The sum of currents entering a node equals the sum leaving. ΣI_in = ΣI_out." },
    { question: "A capacitor stores energy in:", options: ["A) A magnetic field", "B) An electric field", "C) Heat", "D) Gravitational field"], correct: "B", explanation: "A capacitor stores energy in its electric field. U = ½CV² = Q²/2C." },
  ];

  const topicPool = pools[topic] || [];
  const combined = [...topicPool, ...generalPool];
  const shuffled = combined.sort(() => Math.random() - 0.5);

  return shuffled.slice(0, count).map(q => ({
    ...q,
    topic,
    difficulty,
    type: 'multiple-choice',
  }));
}

export async function generateQuiz(topic: string, difficulty: string, type: string, count: number, context: string): Promise<any[]> {
  const prompt = `Generate ${count} physics quiz questions about "${topic}" at ${difficulty} difficulty.
Type: ${type}. Context: ${context.slice(0, 1500)}

Return ONLY a JSON array, no markdown:
[{"question":"...","options":["A) ...","B) ...","C) ...","D) ..."],"correct":"A","explanation":"...","topic":"${topic}","difficulty":"${difficulty}","type":"${type}"}]`;

  const geminiReply = await tryGemini(prompt);
  if (geminiReply) {
    try {
      const clean = geminiReply.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const arr = JSON.parse(clean.match(/\[[\s\S]*\]/)?.[0] || clean);
      if (Array.isArray(arr) && arr.length > 0) return arr;
    } catch { }
  }
  return makeQuizFromContext(topic, difficulty, context, count);
}

export async function generateFlashcards(topic: string, count: number, context: string): Promise<any[]> {
  const prompt = `Generate ${count} flashcards about "${topic}" physics topic.
Context: ${context.slice(0, 1200)}
Return ONLY JSON (no markdown): {"flashcards":[{"front":"Q?","back":"A","topic":"${topic}","difficulty":"medium"}]}`;

  const geminiReply = await tryGemini(prompt);
  if (geminiReply) {
    try {
      const clean = geminiReply.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const obj = JSON.parse(clean.match(/\{[\s\S]*\}/)?.[0] || clean);
      if (obj.flashcards?.length > 0) return obj.flashcards;
    } catch { }
  }

  // Local fallback flashcards
  const local: Record<string, any[]> = {
    default: [
      { front: "What is Coulomb's constant (k)?", back: "k = 8.99 × 10⁹ N·m²/C²", topic, difficulty: "easy" },
      { front: "State Gauss's Law", back: "The total electric flux through a closed surface equals the enclosed charge divided by ε₀: Φ = Q_enc/ε₀", topic, difficulty: "medium" },
      { front: "What is the unit of electric potential?", back: "Volt (V). 1 V = 1 J/C", topic, difficulty: "easy" },
      { front: "State Faraday's Law", back: "EMF = -dΦ_B/dt. The induced EMF equals the negative rate of change of magnetic flux.", topic, difficulty: "medium" },
      { front: "What is Ohm's Law?", back: "V = IR — Voltage equals current times resistance", topic, difficulty: "easy" },
      { front: "Formula for capacitance of a parallel plate capacitor", back: "C = ε₀A/d, where A = plate area and d = separation", topic, difficulty: "medium" },
      { front: "What is the SI unit of magnetic field?", back: "Tesla (T). 1 T = 1 Wb/m² = 1 kg/(A·s²)", topic, difficulty: "easy" },
      { front: "What is Lenz's Law?", back: "The induced current opposes the change in flux that caused it — a consequence of energy conservation", topic, difficulty: "medium" },
      { front: "Energy stored in a capacitor", back: "U = ½CV² = Q²/2C", topic, difficulty: "medium" },
      { front: "What is the photoelectric effect?", back: "When light above threshold frequency hits a metal surface, electrons are ejected. E_k = hf − φ", topic, difficulty: "hard" },
      { front: "Kirchhoff's Current Law (KCL)", back: "The sum of currents entering a node = sum leaving. ΣI_in = ΣI_out", topic, difficulty: "medium" },
      { front: "Kirchhoff's Voltage Law (KVL)", back: "The sum of all voltages around any closed loop = 0. ΣV = 0", topic, difficulty: "medium" },
      { front: "Magnetic force on a moving charge", back: "F = qvB sinθ, where θ is the angle between velocity and B field", topic, difficulty: "medium" },
      { front: "What is permittivity of free space (ε₀)?", back: "ε₀ = 8.85 × 10⁻¹² C²/(N·m²)", topic, difficulty: "hard" },
      { front: "Resistors in parallel — total resistance formula", back: "1/R_total = 1/R₁ + 1/R₂ + 1/R₃", topic, difficulty: "medium" },
    ]
  };
  const pool = local[topic] || local.default;
  return pool.slice(0, count);
}

export async function extractFormulas(context: string): Promise<any[]> {
  const prompt = `Extract physics formulas from this content: ${context.slice(0, 2000)}
Return ONLY JSON (no markdown): {"formulas":[{"name":"...","equation":"...","category":"...","variables":[{"symbol":"","meaning":"","unit":""}],"description":"","example":"","commonMistakes":""}]}`;

  const geminiReply = await tryGemini(prompt);
  if (geminiReply) {
    try {
      const clean = geminiReply.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const obj = JSON.parse(clean.match(/\{[\s\S]*\}/)?.[0] || clean);
      if (obj.formulas?.length > 0) return obj.formulas;
    } catch { }
  }

  // Comprehensive hardcoded formula sheet
  return [
    { name: "Coulomb's Law", equation: "F = kq₁q₂/r²", category: "Electrostatics", variables: [{ symbol: "F", meaning: "Electrostatic force", unit: "N" }, { symbol: "k", meaning: "Coulomb's constant (8.99×10⁹)", unit: "N·m²/C²" }, { symbol: "q₁,q₂", meaning: "Charges", unit: "C" }, { symbol: "r", meaning: "Distance", unit: "m" }], description: "Force between two point charges", example: "Two 1μC charges 1m apart: F = 8.99×10⁻³ N", commonMistakes: "Forgetting to square the distance; using diameter instead of radius" },
    { name: "Electric Field", equation: "E = kQ/r² = F/q", category: "Electric Field", variables: [{ symbol: "E", meaning: "Electric field", unit: "N/C or V/m" }, { symbol: "Q", meaning: "Source charge", unit: "C" }], description: "Electric field due to a point charge", example: "Field 1m from 1μC charge: E = 8990 N/C", commonMistakes: "Confusing source charge Q with test charge q" },
    { name: "Gauss's Law", equation: "Φ = Q_enc/ε₀", category: "Electric Field", variables: [{ symbol: "Φ", meaning: "Electric flux", unit: "N·m²/C" }, { symbol: "Q_enc", meaning: "Enclosed charge", unit: "C" }, { symbol: "ε₀", meaning: "Permittivity of free space", unit: "8.85×10⁻¹² C²/N·m²" }], description: "Relates electric flux to enclosed charge", example: "Flux through sphere containing 1μC: Φ = 1.13×10⁵ N·m²/C", commonMistakes: "Choosing a surface that is not closed" },
    { name: "Electric Potential", equation: "V = kQ/r", category: "Electric Potential", variables: [{ symbol: "V", meaning: "Electric potential", unit: "V (Volts)" }, { symbol: "Q", meaning: "Charge", unit: "C" }], description: "Potential at distance r from charge Q", example: "Potential 1m from 1μC: V = 8990 V", commonMistakes: "Confusing potential (scalar) with field (vector)" },
    { name: "Capacitance", equation: "C = Q/V = ε₀A/d", category: "Capacitance", variables: [{ symbol: "C", meaning: "Capacitance", unit: "F (Farads)" }, { symbol: "A", meaning: "Plate area", unit: "m²" }, { symbol: "d", meaning: "Plate separation", unit: "m" }], description: "Capacitance of a parallel plate capacitor", example: "Plates 1cm² area, 1mm apart: C = 88.5 pF", commonMistakes: "Using diameter instead of area; wrong unit conversion" },
    { name: "Energy in Capacitor", equation: "U = ½CV² = Q²/2C", category: "Capacitance", variables: [{ symbol: "U", meaning: "Stored energy", unit: "J" }, { symbol: "C", meaning: "Capacitance", unit: "F" }, { symbol: "V", meaning: "Voltage", unit: "V" }], description: "Energy stored in electric field of capacitor", example: "1μF capacitor at 12V: U = 72 μJ", commonMistakes: "Using Q²/C instead of Q²/2C" },
    { name: "Ohm's Law", equation: "V = IR", category: "Current Electricity", variables: [{ symbol: "V", meaning: "Voltage", unit: "V" }, { symbol: "I", meaning: "Current", unit: "A" }, { symbol: "R", meaning: "Resistance", unit: "Ω" }], description: "Relationship between voltage, current and resistance", example: "12V across 4Ω: I = 3A", commonMistakes: "Mixing up series and parallel rules" },
    { name: "Faraday's Law", equation: "ℰ = -dΦ_B/dt", category: "Electromagnetic Induction", variables: [{ symbol: "ℰ", meaning: "Induced EMF", unit: "V" }, { symbol: "Φ_B", meaning: "Magnetic flux = BA cosθ", unit: "Wb" }], description: "Induced EMF from changing magnetic flux", example: "Flux changing at 2 Wb/s induces 2V EMF", commonMistakes: "Forgetting the negative sign (Lenz's Law)" },
    { name: "Magnetic Force on Charge", equation: "F = qvB sinθ", category: "Magnetism", variables: [{ symbol: "F", meaning: "Magnetic force", unit: "N" }, { symbol: "q", meaning: "Charge", unit: "C" }, { symbol: "v", meaning: "Velocity", unit: "m/s" }, { symbol: "B", meaning: "Magnetic field", unit: "T" }], description: "Force on a moving charge in magnetic field", example: "Proton at 10⁶m/s in 1T field: F = 1.6×10⁻¹³ N", commonMistakes: "Ignoring the angle θ; forgetting force is perpendicular to both v and B" },
    { name: "Photoelectric Effect", equation: "E_k = hf - φ", category: "Photoelectric Effect", variables: [{ symbol: "E_k", meaning: "Max kinetic energy of electron", unit: "J or eV" }, { symbol: "h", meaning: "Planck's constant = 6.626×10⁻³⁴", unit: "J·s" }, { symbol: "f", meaning: "Frequency of light", unit: "Hz" }, { symbol: "φ", meaning: "Work function", unit: "J or eV" }], description: "Energy of ejected electrons when light hits a metal surface", example: "Light at 6×10¹⁴Hz on metal with φ=2eV: E_k = 0.48eV", commonMistakes: "Using wavelength instead of frequency; not converting eV to J" },
    { name: "Power (Electrical)", equation: "P = IV = I²R = V²/R", category: "Current Electricity", variables: [{ symbol: "P", meaning: "Power", unit: "W (Watts)" }, { symbol: "I", meaning: "Current", unit: "A" }, { symbol: "V", meaning: "Voltage", unit: "V" }, { symbol: "R", meaning: "Resistance", unit: "Ω" }], description: "Power dissipated in an electrical circuit", example: "3A through 4Ω: P = 36W", commonMistakes: "Using wrong form; check what quantities are given" },
    { name: "Ampere's Law", equation: "∮B·dl = μ₀I_enc", category: "Magnetism", variables: [{ symbol: "B", meaning: "Magnetic field", unit: "T" }, { symbol: "μ₀", meaning: "Permeability of free space = 4π×10⁻⁷", unit: "T·m/A" }, { symbol: "I_enc", meaning: "Enclosed current", unit: "A" }], description: "Relates magnetic field around a closed loop to enclosed current", example: "Field inside solenoid: B = μ₀nI", commonMistakes: "Choosing wrong Amperian loop; wrong direction of integration" },
  ];
}

export async function generateSmartNotes(topic: string, context: string): Promise<any> {
  const prompt = `Generate concise study notes for "${topic}" in PHY 132 physics.
Context: ${context.slice(0, 1500)}
Return ONLY JSON (no markdown):
{"title":"${topic}","summary":"2 sentence overview","keyDefinitions":[{"term":"...","definition":"..."}],"importantLaws":[{"name":"...","statement":"...","formula":"..."}],"examples":[{"problem":"...","solution":"..."}],"examTips":["tip1"],"commonMistakes":["mistake1"],"frequentlyAsked":[{"q":"...","a":"..."}]}`;

  const geminiReply = await tryGemini(prompt);
  if (geminiReply) {
    try {
      const clean = geminiReply.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const obj = JSON.parse(clean.match(/\{[\s\S]*\}/)?.[0] || clean);
      if (obj.title) return obj;
    } catch { }
  }

  // Local fallback notes
  return {
    title: topic,
    summary: `${topic} is a fundamental concept in PHY 132 covering Electricity, Magnetism and Modern Physics. Understanding this topic is essential for your university physics exams.`,
    keyDefinitions: [
      { term: "Electric Field", definition: "A region where a charged particle experiences a force. Measured in N/C or V/m." },
      { term: "Electric Potential", definition: "The work done per unit charge to move a test charge from infinity to a point. Measured in Volts (V)." },
      { term: "Magnetic Flux", definition: "The product of the magnetic field and the area it passes through: Φ = BA cosθ. Measured in Webers (Wb)." },
    ],
    importantLaws: [
      { name: "Coulomb's Law", statement: "The electrostatic force between two charges is proportional to the product of charges and inversely proportional to the square of the distance.", formula: "F = kq₁q₂/r²" },
      { name: "Faraday's Law", statement: "The induced EMF in a circuit is equal to the negative rate of change of magnetic flux through the circuit.", formula: "ℰ = -dΦ_B/dt" },
      { name: "Ohm's Law", statement: "The current through a conductor is proportional to the voltage across it.", formula: "V = IR" },
    ],
    examples: [
      { problem: "Two charges of +2μC and -3μC are 0.5m apart. Find the force between them.", solution: "F = kq₁q₂/r² = (8.99×10⁹)(2×10⁻⁶)(3×10⁻⁶)/(0.5)² = 0.216 N (attractive)" },
      { problem: "A 100μF capacitor is charged to 12V. Find the stored energy.", solution: "U = ½CV² = ½(100×10⁻⁶)(12)² = 7.2×10⁻³ J = 7.2 mJ" },
    ],
    examTips: [
      "Always draw a diagram before solving problems",
      "Check units at every step — SI units must be consistent",
      "For multi-charge problems, use superposition principle",
      "Remember: electric field points FROM positive TO negative charges",
      "Distinguish between scalar (potential) and vector (field) quantities",
    ],
    commonMistakes: [
      "Confusing electric field (vector) with electric potential (scalar)",
      "Forgetting to square the distance in Coulomb's Law",
      "Using diameter instead of radius in field calculations",
      "Ignoring the negative sign in Faraday's Law",
      "Mixing up series and parallel formulas for capacitors vs resistors",
    ],
    frequentlyAsked: [
      { q: "What is the difference between electric potential and potential difference?", a: "Electric potential is the absolute value at a point (V = kQ/r). Potential difference is the change between two points (ΔV = V_A - V_B). We can only measure potential differences." },
      { q: "Why does current flow from high to low potential?", a: "Conventional current flows from high to low potential (like water flowing downhill). Electrons actually move opposite, from low to high potential." },
      { q: "What is the right-hand rule?", a: "Used to find direction of magnetic force. Point fingers in direction of current (or velocity), curl toward B field — thumb points in direction of force." },
    ],
  };
}

export async function generateStudyPlan(duration: string, weakTopics: string[], _context: string): Promise<any> {
  const prompt = `Create a ${duration} physics study plan. Weak topics: ${weakTopics.join(', ') || 'general revision'}.
Return ONLY JSON: {"title":"...","duration":"${duration}","sessions":[{"time":"0-15 min","activity":"...","topic":"...","description":"...","type":"review"}],"topicsToFocus":[],"formulasToRevise":[],"tips":[]}`;

  const geminiReply = await tryGemini(prompt);
  if (geminiReply) {
    try {
      const clean = geminiReply.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const obj = JSON.parse(clean.match(/\{[\s\S]*\}/)?.[0] || clean);
      if (obj.sessions) return obj;
    } catch { }
  }

  const durationMap: Record<string, any> = {
    "1 Hour": {
      title: "1-Hour Power Revision",
      sessions: [
        { time: "0-10 min", activity: "Warm Up", topic: "Quick Review", description: "Review your formula sheet and key definitions", type: "review" },
        { time: "10-30 min", activity: "Core Concepts", topic: weakTopics[0] || "Electrostatics", description: "Study key laws, formulas, and worked examples", type: "review" },
        { time: "30-45 min", activity: "Practice Quiz", topic: weakTopics[0] || "Electrostatics", description: "Attempt 10 practice questions on the topic", type: "quiz" },
        { time: "45-55 min", activity: "Formula Drill", topic: "Key Formulas", description: "Write out and memorize the 5 most important formulas", type: "formula" },
        { time: "55-60 min", activity: "Summary", topic: "All Topics", description: "Write a 5-point summary of what you studied", type: "review" },
      ],
    },
    "5 Minute Quick Rev": {
      title: "5-Minute Lightning Revision",
      sessions: [
        { time: "0-2 min", activity: "Formula Scan", topic: "All Formulas", description: "Quickly scan your formula sheet — read each formula aloud", type: "formula" },
        { time: "2-4 min", activity: "Key Laws", topic: "Important Laws", description: "Recall: Coulomb's, Gauss's, Faraday's, Ohm's, Kirchhoff's Laws", type: "review" },
        { time: "4-5 min", activity: "Mental Quiz", topic: "Mixed", description: "Test yourself: 5 quick mental questions. Score yourself.", type: "quiz" },
      ],
    },
    "Night Before Exam": {
      title: "Night Before Exam Revision",
      sessions: [
        { time: "0-20 min", activity: "Formula Sheet", topic: "All Formulas", description: "Write out every formula from memory, check against sheet", type: "formula" },
        { time: "20-50 min", activity: "Weak Topics", topic: weakTopics[0] || "Review All", description: "Focus only on topics you find difficult", type: "review" },
        { time: "50-80 min", activity: "Past Questions", topic: "Exam Practice", description: "Attempt 15 exam-style questions under timed conditions", type: "quiz" },
        { time: "80-90 min", activity: "Final Review", topic: "Key Points", description: "Read over key definitions and common mistakes", type: "review" },
        { time: "90-100 min", activity: "Rest", topic: "Sleep", description: "Close your notes. Sleep is crucial for memory consolidation!", type: "review" },
      ],
    },
  };

  const plan = durationMap[duration] || durationMap["1 Hour"];
  return {
    ...plan,
    duration,
    topicsToFocus: weakTopics.length > 0 ? weakTopics : ["Electrostatics", "Electromagnetic Induction", "Modern Physics"],
    formulasToRevise: ["F = kq₁q₂/r²", "E = kQ/r²", "V = IR", "ℰ = -dΦ/dt", "E_k = hf - φ", "C = Q/V", "F = qvB sinθ"],
    tips: [
      "Draw diagrams for every problem — it helps visualise the setup",
      "Always write units alongside numbers",
      "Practice problems are more valuable than re-reading notes",
      weakTopics.length > 0 ? `Spend 60% of your time on: ${weakTopics.join(', ')}` : "Focus on understanding concepts, not just memorising formulas",
      "Get a good night's sleep before the exam — memory consolidates during sleep",
    ],
  };
}
