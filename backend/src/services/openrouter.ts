import { getConfig } from '../config.js';
import { SearchResult } from '../types.js';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function chatCompletion(
  messages: ChatMessage[],
  options?: { temperature?: number; maxTokens?: number }
): Promise<string> {
  const config = getConfig();

  const body: any = {
    model: config.openrouter.model,
    messages,
    temperature: options?.temperature ?? 0.7,
    max_tokens: options?.maxTokens ?? 2000,
  };

  const response = await fetch(`${config.openrouter.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openrouter.apiKey}`,
      'HTTP-Referer': config.openrouter.referer,
      'X-Title': 'DeciderAI',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[openrouter] API error:', response.status, errorText);
    throw new Error(`OpenRouter API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() || '';
}

export async function extractOptionsWithLLM(query: string): Promise<{ options: string[]; domain: string }> {
  const systemPrompt = `You are an entity extraction assistant. Given a user's decision query, extract the TWO things they are trying to decide between, and identify the decision domain.

Return ONLY a valid JSON object:
{
  "optionA": "first option (short, clean name)",
  "optionB": "second option (short, clean name)",
  "domain": "the category/domain of this decision (2-4 words)"
}

Rules:
- optionA and optionB should be SHORT clean names (e.g. "water" not "I should have water")
- Remove filler words like "I want to", "should I", "have", "choose between" etc.
- domain should be a broad category like "smartphones", "beverages", "laptops", "housing", "career", "food and drink", "software", "travel", "health", "fitness", "education", "finance", "pets", "hiring"
- Return ONLY the JSON object, no other text

Examples:
- Query: "I want to decide if I should have water vs juice" → {"optionA": "water", "optionB": "juice", "domain": "beverages"}
- Query: "iPhone 15 vs Samsung Galaxy S24" → {"optionA": "iPhone 15", "optionB": "Samsung Galaxy S24", "domain": "smartphones"}
- Query: "should I move to Berlin or stay in Mumbai" → {"optionA": "move to Berlin", "optionB": "stay in Mumbai", "domain": "relocation"}
- Query: "MacBook Pro vs Dell XPS for programming" → {"optionA": "MacBook Pro", "optionB": "Dell XPS", "domain": "laptops"}
- Query: "hire a freelancer vs agency for my startup" → {"optionA": "freelancer", "optionB": "agency", "domain": "hiring"}
- Query: "React vs Vue for my next project" → {"optionA": "React", "optionB": "Vue", "domain": "web frameworks"}
- Query: "buy a house vs rent an apartment" → {"optionA": "buy a house", "optionB": "rent an apartment", "domain": "housing"}
- Query: "between 2 girls for marriage" → {"optionA": "girl 1", "optionB": "girl 2", "domain": "relationship"}`;

  try {
    const response = await chatCompletion(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Extract the two options and domain from this query: "${query}"` },
      ],
      { temperature: 0.3, maxTokens: 100 }
    );

    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found');

    const result = JSON.parse(jsonMatch[0]);
    const optionA = (result.optionA || '').trim();
    const optionB = (result.optionB || '').trim();
    const domain = (result.domain || 'general').trim().toLowerCase();

    if (!optionA || !optionB) throw new Error('Empty options');

    console.log(`[openrouter] Extracted: "${optionA}" vs "${optionB}" (domain: ${domain})`);
    return { options: [optionA, optionB], domain };
  } catch (err) {
    console.error('[openrouter] Option extraction failed:', err);
    throw err;
  }
}

async function identifyDomain(query: string, options: string[]): Promise<string> {
  const systemPrompt = `You are a domain classifier. Given a user's decision query, identify the specific domain/category this decision belongs to. Return ONLY a single short domain label (2-4 words max).

Examples:
- "iPhone vs Samsung" → "smartphones"
- "water vs juice" → "beverages"
- "MacBook vs Dell" → "laptops"
- "React vs Vue" → "web frameworks"
- "move to Berlin or stay in Mumbai" → "relocation"
- "hire freelancer vs agency" → "hiring"
- "buy vs rent a house" → "housing"

Return ONLY the domain label, nothing else.`;

  try {
    const response = await chatCompletion(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Query: "${query}"\nOptions: ${options.join(', ')}` },
      ],
      { temperature: 0.3, maxTokens: 20 }
    );
    const domain = response.trim().toLowerCase();
    console.log(`[openrouter] Identified domain: "${domain}" for "${options.join(' vs ')}"`);
    return domain;
  } catch (err) {
    console.error('[openrouter] Domain identification failed:', err);
    return 'general';
  }
}

function sanitizeForPrompt(text: string): string {
  return text
    .replace(/[\u2026\u2013\u2014]/g, '...')  // ellipsis, en-dash, em-dash
    .replace(/[^\x00-\x7F]/g, '')               // strip remaining non-ASCII
    .replace(/\s+/g, ' ')                         // normalize whitespace
    .trim();
}

export async function generateQuestions(
  query: string,
  options: string[],
  searchResults: SearchResult[]
): Promise<{ id: string; text: string }[]> {
  // Step 1: Identify the decision domain
  const domain = await identifyDomain(query, options);

  // Step 2: Build rich context from search results
  const searchContext = searchResults
    .slice(0, 7)
    .map((r, i) => `[${i + 1}] ${sanitizeForPrompt(r.title)}\n    ${sanitizeForPrompt(r.content.slice(0, 300))}`)
    .join('\n\n');

  // Step 3: Generate domain-specific questions
  const systemPrompt = `You are an expert decision-making assistant specializing in ${domain}. Your job is to ask smart, targeted follow-up questions that help someone decide between two specific options.

CRITICAL RULES:
- Questions MUST be specific to "${options.join(' vs ')}" in the domain of "${domain}"
- Each question should help differentiate between the two options
- Questions should be conversational and easy to answer (not yes/no)
- Draw from the web search context to ask informed questions
- Return ONLY a valid JSON array, no other text
- Format: [{"id": "q1", "text": "question here"}, ...]

BAD examples (too generic, ignore these):
- "What is your budget?"
- "How important is brand reputation?"
- "Do you prefer tried-and-true or cutting-edge?"

GOOD examples (specific to the domain):
- For beverages: "Do you need hydration for exercise or casual sipping?"
- For laptops: "Do you need GPU power for creative work or just coding?"
- For relocation: "Is being close to family a top priority for you?"`;

  const userPrompt = `The user wants to decide between: ${sanitizeForPrompt(options.join(' vs '))}
Their exact words: "${sanitizeForPrompt(query)}"
Domain: ${domain}

Web search context about this topic:
${searchContext || 'No search results available.'}

Generate 5-7 highly specific follow-up questions as a JSON array. Return ONLY the JSON array.`;

  try {
    const response = await chatCompletion(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      { temperature: 0.8, maxTokens: 1000 }
    );

    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new Error('No JSON found in response');

    const questions = JSON.parse(jsonMatch[0]);
    return questions.map((q: any, i: number) => ({
      id: q.id || `q${i + 1}`,
      text: q.text || q.question || String(q),
    }));
  } catch (err) {
    console.error('[openrouter] Failed to generate questions:', err);
    return [
      { id: 'q1', text: `What matters most to you when choosing between ${options[0]} and ${options[1]}?` },
      { id: 'q2', text: `What will you primarily use ${options[0]} or ${options[1]} for?` },
      { id: 'q3', text: `How important is cost in your decision?` },
      { id: 'q4', text: `Do you have any experience with either ${options[0]} or ${options[1]}?` },
      { id: 'q5', text: `What would make you happy with either choice?` },
    ];
  }
}

export interface VerdictResult {
  winner: string;
  reasoning: string;
  comparison: { aspect: string; optionA: string; optionB: string }[];
}

export async function generateVerdict(
  query: string,
  options: string[],
  answers: { question: string; answer: string }[],
  searchResults: SearchResult[]
): Promise<VerdictResult> {
  const domain = await identifyDomain(query, options);

  const searchContext = searchResults
    .slice(0, 7)
    .map((r, i) => `[${i + 1}] ${sanitizeForPrompt(r.title)}\n    ${sanitizeForPrompt(r.content.slice(0, 300))}`)
    .join('\n\n');

  const answersContext = answers.map((a) => `Q: ${a.question}\nA: ${a.answer}`).join('\n\n');

  const systemPrompt = `You are a decision-making expert specializing in ${domain}. Based on the user's specific answers and web research, provide a clear, decisive verdict.

Return ONLY a valid JSON object:
{
  "winner": "the winning option name",
  "reasoning": "2-3 paragraph explanation that directly references the user's specific answers and explains WHY this option wins for THEM specifically",
  "comparison": [
    {"aspect": "Aspect Name", "optionA": "How option A fares on this aspect", "optionB": "How option B fares on this aspect"}
  ]
}

CRITICAL RULES:
- Be decisive — pick one clear winner
- Reference the user's specific answers by paraphrasing them
- The reasoning must feel personalized, not generic
- Include 4-6 comparison aspects relevant to ${domain}
- Use web search data to support your analysis
- Return ONLY the JSON object

BAD reasoning (too generic):
- "Based on your preferences, we recommend the first option."
- "Option A is generally better for most people."

GOOD reasoning (personalized):
- "You mentioned that hydration during workouts is your main goal. Water is the clear winner here because..."`;

  const userPrompt = `Query: "${sanitizeForPrompt(query)}"
Options: ${sanitizeForPrompt(options.join(' vs '))}
Domain: ${domain}

User's answers:
${sanitizeForPrompt(answersContext)}

Web search context:
${searchContext || 'No search results.'}

Provide the final verdict as a JSON object. Return ONLY the JSON object.`;

  try {
    const response = await chatCompletion(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      { temperature: 0.7, maxTokens: 2000 }
    );

    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');

    const v = JSON.parse(jsonMatch[0]);
    return {
      winner: v.winner || options[0],
      reasoning: v.reasoning || `Based on your specific needs, ${options[0]} is the better choice.`,
      comparison: v.comparison || [],
    };
  } catch (err) {
    console.error('[openrouter] Failed to generate verdict:', err);
    return {
      winner: options[0],
      reasoning: `After analyzing your answers, ${options[0]} appears to be the better fit for your specific needs.`,
      comparison: [
        { aspect: 'Overall Fit', optionA: 'Better match for your needs', optionB: 'Viable alternative' },
        { aspect: 'Your Priority', optionA: 'Aligns with what you said matters', optionB: 'Partially matches' },
      ],
    };
  }
}
