import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { getAllEnrichedBooks } from './db.ts';
import type { BookWithStats, DatabaseSchema } from './types.ts';

export interface BookWiseChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface BookWiseResponse {
  reply: string;
  recommendations: Array<{
    book: BookWithStats;
    note: string;
  }>;
  followUpSuggestions: string[];
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey) {
    throw new Error(
      'Ask BookWise requires a configured GEMINI_API_KEY on the server. Please check Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function askBookWiseAssistant(
  message: string,
  history: BookWiseChatMessage[],
  userId: string | undefined,
  db: DatabaseSchema
): Promise<BookWiseResponse> {
  const ai = getGeminiClient();
  const books = getAllEnrichedBooks(db);
  const bookMap = new Map(books.map((b) => [b.id, b]));

  // Serialize live database catalog concisely for strict grounding
  const catalogContext = books
    .map(
      (b) =>
        `ID: ${b.id} | Title: "${b.title}" | Author: ${b.author} | Genre: ${b.genre} (${b.subgenres.join(', ')}) | Year: ${b.publicationYear} | Pages: ${b.pages} | Lang: ${b.language} | Rating: ${b.averageRating.toFixed(1)} | Style: ${b.readingStyle} | Moods: ${b.moods.join(', ')} | Themes: ${b.keywords.join(', ')} | Blurb: ${b.description}`
    )
    .join('\n');

  let readerContext = 'Guest reader (no saved profile yet).';
  if (userId) {
    const prefs = db.userPreferences.find((p) => p.userId === userId);
    const favs = db.readingLists
      .filter((r) => r.userId === userId && r.isFavorite)
      .map((r) => bookMap.get(r.bookId)?.title)
      .filter(Boolean);
    const completed = db.readingLists
      .filter((r) => r.userId === userId && r.status === 'completed')
      .map((r) => bookMap.get(r.bookId)?.title)
      .filter(Boolean);

    readerContext = [
      prefs?.favoriteGenres.length ? `Favorite genres: ${prefs.favoriteGenres.join(', ')}` : '',
      prefs?.readingStyles.length ? `Reading styles: ${prefs.readingStyles.join(', ')}` : '',
      favs.length ? `Favorite books: ${favs.join(', ')}` : '',
      completed.length ? `Already completed: ${completed.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join(' | ') || 'Signed-in reader exploring the library.';
  }

  const recentHistory = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Reader' : 'BookWise'}: ${m.content}`)
    .join('\n');

  const systemInstruction = `You are BookWise, the warm, literary, insightful AI librarian for Everleaf AI.

CRITICAL GROUNDING RULES:
1. You MUST ONLY recommend books that exist in the EVERLEAF DATABASE CATALOG provided below.
2. NEVER invent, hallucinate, or recommend any book title or author not present in the catalog.
3. Always return the exact "ID" strings from the catalog in "recommendedBooks" (between 1 and 4 best matching books).
4. Write a warm, concise, editorial response (2 to 4 sentences) addressing the reader's exact mood, tropes, length, or comparisons, and provide a tailored 1-sentence reason ("note") for each recommended book explaining why it matches their request.
5. Also suggest 2 to 3 natural follow-up reading questions the user might enjoy asking next.`;

  const prompt = `READER PROFILE:
${readerContext}

EVERLEAF DATABASE CATALOG (strictly choose ONLY from these IDs):
${catalogContext}

${recentHistory ? `CONVERSATION SO FAR:\n${recentHistory}\n\n` : ''}READER'S CURRENT REQUEST:
"${message}"`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: {
            type: Type.STRING,
            description: 'Warm, concise librarian reply (2-4 sentences) grounded only in Everleaf catalog books.',
          },
          recommendedBooks: {
            type: Type.ARRAY,
            description: '1 to 4 recommended books strictly from the provided Everleaf catalog.',
            items: {
              type: Type.OBJECT,
              properties: {
                bookId: {
                  type: Type.STRING,
                  description: 'Exact book ID from the Everleaf catalog.',
                },
                note: {
                  type: Type.STRING,
                  description: 'Concise 1-sentence explanation of why this book matches the reader request.',
                },
              },
              required: ['bookId', 'note'],
            },
          },
          followUpSuggestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2-3 short follow-up prompts the reader can click next.',
          },
        },
        required: ['reply', 'recommendedBooks', 'followUpSuggestions'],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as {
    reply?: string;
    recommendedBooks?: Array<{ bookId: string; note: string }>;
    followUpSuggestions?: string[];
  };

  // Strictly verify every returned bookId exists in the live database
  const seen = new Set<string>();
  const verifiedRecs: Array<{ book: BookWithStats; note: string }> = [];
  for (const rec of parsed.recommendedBooks ?? []) {
    if (!rec || typeof rec.bookId !== 'string' || seen.has(rec.bookId)) continue;
    const found = bookMap.get(rec.bookId);
    if (found) {
      seen.add(rec.bookId);
      verifiedRecs.push({
        book: found,
        note: typeof rec.note === 'string' && rec.note.trim() ? rec.note.trim() : found.description,
      });
    }
  }

  return {
    reply:
      typeof parsed.reply === 'string' && parsed.reply.trim()
        ? parsed.reply.trim()
        : 'Here are the closest matches from our Everleaf collection.',
    recommendations: verifiedRecs,
    followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
      ? parsed.followUpSuggestions.filter((s): s is string => typeof s === 'string').slice(0, 3)
      : [],
  };
}
