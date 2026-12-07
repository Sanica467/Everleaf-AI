import { getAllEnrichedBooks } from './db.ts';
import type { BookWithStats, DatabaseSchema, RecommendationItem } from './types.ts';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'about', 'over', 'after',
  'their', 'there', 'where', 'which', 'while', 'when', 'what', 'whose', 'been', 'being',
  'have', 'has', 'had', 'were', 'was', 'are', 'but', 'not', 'you', 'your', 'our', 'her',
  'his', 'she', 'him', 'they', 'them', 'who', 'all', 'one', 'two', 'more', 'most', 'very',
  'only', 'just', 'than', 'then', 'also', 'each', 'some', 'such', 'through', 'between',
  'under', 'until', 'during', 'before', 'against', 'within', 'without', 'along', 'across',
  'book', 'novel', 'story', 'stories', 'read', 'reader', 'readers', 'life', 'world',
]);

type SparseVector = Map<string, number>;

interface TfidfIndex {
  vectors: Map<string, SparseVector>;
  idf: Map<string, number>;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
}

/**
 * Constructs a weighted document representation for TF-IDF vectorization:
 * Genres, subgenres, authors, moods, reading style, and curated keywords receive
 * stronger feature weight alongside description and summary prose.
 */
function buildBookTokens(book: BookWithStats): string[] {
  const genreTokens = tokenize(book.genre);
  const subgenreTokens = tokenize(book.subgenres.join(' '));
  const authorTokens = tokenize(book.author);
  const keywordTokens = tokenize(book.keywords.join(' '));
  const moodTokens = tokenize(book.moods.join(' '));
  const styleTokens = tokenize(book.readingStyle);
  const bodyTokens = tokenize(`${book.title} ${book.description} ${book.summary}`);

  return [
    ...genreTokens, ...genreTokens, ...genreTokens,
    ...subgenreTokens, ...subgenreTokens,
    ...authorTokens, ...authorTokens,
    ...keywordTokens, ...keywordTokens,
    ...moodTokens, ...moodTokens,
    ...styleTokens, ...styleTokens,
    ...bodyTokens,
  ];
}

function buildTfidfIndex(books: BookWithStats[]): TfidfIndex {
  const docCount = Math.max(books.length, 1);
  const tokenizedDocs = new Map<string, string[]>();
  const df = new Map<string, number>();

  for (const book of books) {
    const tokens = buildBookTokens(book);
    tokenizedDocs.set(book.id, tokens);
    const unique = new Set(tokens);
    for (const term of unique) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  // Smooth IDF identical to scikit-learn TfidfVectorizer(smooth_idf=True)
  const idf = new Map<string, number>();
  for (const [term, count] of df.entries()) {
    idf.set(term, Math.log((1 + docCount) / (1 + count)) + 1);
  }

  const vectors = new Map<string, SparseVector>();
  for (const [bookId, tokens] of tokenizedDocs.entries()) {
    const tf = new Map<string, number>();
    for (const token of tokens) {
      tf.set(token, (tf.get(token) ?? 0) + 1);
    }
    const rawVec: SparseVector = new Map();
    let normSq = 0;
    for (const [term, count] of tf.entries()) {
      // Sublinear TF scaling: 1 + log(tf)
      const weight = (1 + Math.log(count)) * (idf.get(term) ?? 1);
      rawVec.set(term, weight);
      normSq += weight * weight;
    }
    const norm = Math.sqrt(normSq) || 1;
    const normalized: SparseVector = new Map();
    for (const [term, val] of rawVec.entries()) {
      normalized.set(term, val / norm);
    }
    vectors.set(bookId, normalized);
  }

  return { vectors, idf };
}

function cosineSimilarity(vecA: SparseVector, vecB: SparseVector): number {
  if (vecA.size === 0 || vecB.size === 0) return 0;
  const [smaller, larger] = vecA.size <= vecB.size ? [vecA, vecB] : [vecB, vecA];
  let dot = 0;
  for (const [term, weightA] of smaller.entries()) {
    const weightB = larger.get(term);
    if (weightB !== undefined) {
      dot += weightA * weightB;
    }
  }
  return Math.max(0, Math.min(1, dot));
}

function getSharedTopTerms(vecA: SparseVector, vecB: SparseVector, limit = 3): string[] {
  const contributions: Array<{ term: string; score: number }> = [];
  for (const [term, wA] of vecA.entries()) {
    const wB = vecB.get(term);
    if (wB !== undefined) {
      contributions.push({ term, score: wA * wB });
    }
  }
  contributions.sort((a, b) => b.score - a.score);
  return contributions.slice(0, limit).map((c) => c.term);
}

function buildQueryVector(tokens: string[], idf: Map<string, number>): SparseVector {
  const tf = new Map<string, number>();
  for (const t of tokens) {
    tf.set(t, (tf.get(t) ?? 0) + 1);
  }
  const vec: SparseVector = new Map();
  let normSq = 0;
  for (const [term, count] of tf.entries()) {
    const weight = (1 + Math.log(count)) * (idf.get(term) ?? 1.4);
    vec.set(term, weight);
    normSq += weight * weight;
  }
  const norm = Math.sqrt(normSq) || 1;
  for (const [term, val] of vec.entries()) {
    vec.set(term, val / norm);
  }
  return vec;
}

function normalizeVector(vec: SparseVector): SparseVector {
  let normSq = 0;
  for (const val of vec.values()) {
    normSq += val * val;
  }
  const norm = Math.sqrt(normSq) || 1;
  const out: SparseVector = new Map();
  for (const [term, val] of vec.entries()) {
    out.set(term, val / norm);
  }
  return out;
}

/**
 * Returns books most similar to a given book using exact TF-IDF Cosine Similarity.
 */
export function getSimilarBooks(
  bookId: string,
  db: DatabaseSchema,
  limit = 4
): RecommendationItem[] {
  const books = getAllEnrichedBooks(db);
  const target = books.find((b) => b.id === bookId);
  if (!target) return [];

  const { vectors } = buildTfidfIndex(books);
  const targetVec = vectors.get(bookId);
  if (!targetVec) return [];

  const scored: RecommendationItem[] = [];
  for (const candidate of books) {
    if (candidate.id === bookId) continue;
    const candVec = vectors.get(candidate.id);
    if (!candVec) continue;

    const sim = cosineSimilarity(targetVec, candVec);
    const shared = getSharedTopTerms(targetVec, candVec, 3);
    // Calibrate cosine similarity to intuitive editorial display score (55% - 98%)
    const displayScore = Math.min(98, Math.max(54, Math.round(52 + sim * 82)));

    let reason = `Similar themes to "${target.title}"`;
    if (candidate.author === target.author) {
      reason = `Also written by ${target.author}, sharing a kindred voice.`;
    } else if (shared.length >= 2) {
      reason = `Shares ${shared.slice(0, 2).join(' & ')} themes with "${target.title}".`;
    } else if (candidate.genre === target.genre) {
      reason = `Kindred ${candidate.genre.toLowerCase()} atmosphere to "${target.title}".`;
    }

    scored.push({
      book: candidate,
      score: displayScore,
      contentScore: displayScore,
      collaborativeScore: 0,
      method: 'content',
      reason,
      matchedTerms: shared,
    });
  }

  scored.sort((a, b) => b.score - a.score || b.book.averageRating - a.book.averageRating);
  return scored.slice(0, limit);
}

interface UserInteractionProfile {
  ratedMap: Map<string, number>;
  favoriteIds: Set<string>;
  seenIds: Set<string>;
  preferredGenres: string[];
  preferredAuthors: string[];
  preferredLanguages: string[];
  readingStyles: string[];
}

function getUserProfile(userId: string | undefined, db: DatabaseSchema): UserInteractionProfile {
  const ratedMap = new Map<string, number>();
  const favoriteIds = new Set<string>();
  const seenIds = new Set<string>();

  if (!userId) {
    return {
      ratedMap,
      favoriteIds,
      seenIds,
      preferredGenres: [],
      preferredAuthors: [],
      preferredLanguages: [],
      readingStyles: [],
    };
  }

  const prefs = db.userPreferences.find((p) => p.userId === userId);
  for (const r of db.ratings) {
    if (r.userId === userId) {
      ratedMap.set(r.bookId, r.score);
      seenIds.add(r.bookId);
      if (r.score >= 4) favoriteIds.add(r.bookId);
    }
  }
  for (const item of db.readingLists) {
    if (item.userId === userId) {
      if (item.status === 'completed') seenIds.add(item.bookId);
      if (item.isFavorite) {
        favoriteIds.add(item.bookId);
        if (!ratedMap.has(item.bookId)) ratedMap.set(item.bookId, 5);
      } else if (item.status === 'currently_reading' || item.status === 'want_to_read') {
        if (!ratedMap.has(item.bookId)) ratedMap.set(item.bookId, 4.2);
      }
    }
  }
  if (prefs) {
    for (const id of prefs.favoriteBookIds) {
      favoriteIds.add(id);
      if (!ratedMap.has(id)) ratedMap.set(id, 5);
    }
  }

  return {
    ratedMap,
    favoriteIds,
    seenIds,
    preferredGenres: prefs?.favoriteGenres ?? [],
    preferredAuthors: prefs?.favoriteAuthors ?? [],
    preferredLanguages: prefs?.preferredLanguages ?? [],
    readingStyles: prefs?.readingStyles ?? [],
  };
}

/**
 * Generates Content-Based, Collaborative, and Hybrid recommendations for a user (or guest).
 */
export function generateRecommendations(
  userId: string | undefined,
  db: DatabaseSchema,
  method: 'content' | 'collaborative' | 'hybrid' = 'hybrid',
  limit = 8
): {
  items: RecommendationItem[];
  profileSummary: {
    basedOnBooksCount: number;
    matchedPeersCount: number;
    topGenres: string[];
    contentWeight: number;
    collaborativeWeight: number;
  };
} {
  const books = getAllEnrichedBooks(db);
  const bookById = new Map(books.map((b) => [b.id, b]));
  const { vectors, idf } = buildTfidfIndex(books);
  const profile = getUserProfile(userId, db);

  // 1. Build User Content-Based Taste Vector (TF-IDF weighted centroid of liked books + onboarding preferences)
  const userContentVec: SparseVector = new Map();

  for (const [bId, score] of profile.ratedMap.entries()) {
    const vec = vectors.get(bId);
    if (!vec) continue;
    // Positive ratings pull taste profile strongly; low ratings (<=2) don't add affinity
    const weight = score >= 4 ? (score - 2.5) : score >= 3 ? 0.3 : 0;
    if (weight <= 0) continue;
    for (const [term, val] of vec.entries()) {
      userContentVec.set(term, (userContentVec.get(term) ?? 0) + val * weight);
    }
  }

  if (
    profile.preferredGenres.length > 0 ||
    profile.preferredAuthors.length > 0 ||
    profile.readingStyles.length > 0
  ) {
    const prefText = [
      ...profile.preferredGenres,
      ...profile.preferredGenres,
      ...profile.preferredAuthors,
      ...profile.readingStyles,
      ...profile.readingStyles,
    ].join(' ');
    const prefVec = buildQueryVector(tokenize(prefText), idf);
    for (const [term, val] of prefVec.entries()) {
      userContentVec.set(term, (userContentVec.get(term) ?? 0) + val * 1.8);
    }
  }

  // If guest or brand-new user without preferences yet, seed centroid from highest-rated editorial classics
  const hasExplicitTaste = userContentVec.size > 0;
  if (!hasExplicitTaste) {
    const featuredSeeds = books.filter((b) => b.featured).slice(0, 5);
    for (const b of featuredSeeds) {
      const vec = vectors.get(b.id);
      if (!vec) continue;
      for (const [term, val] of vec.entries()) {
        userContentVec.set(term, (userContentVec.get(term) ?? 0) + val);
      }
    }
  }
  const normalizedUserVec = normalizeVector(userContentVec);

  // 2. Build User-User Collaborative Filtering Matrix (mean-centered cosine / Pearson similarity)
  const peerRatingsByUser = new Map<string, Map<string, number>>();
  for (const r of db.ratings) {
    if (r.userId === userId) continue;
    if (!peerRatingsByUser.has(r.userId)) peerRatingsByUser.set(r.userId, new Map());
    peerRatingsByUser.get(r.userId)!.set(r.bookId, r.score);
  }
  // Include implicit 4.8 ratings from peers' favorite shelves
  for (const item of db.readingLists) {
    if (item.userId === userId || !item.isFavorite) continue;
    if (!peerRatingsByUser.has(item.userId)) peerRatingsByUser.set(item.userId, new Map());
    const map = peerRatingsByUser.get(item.userId)!;
    if (!map.has(item.bookId)) map.set(item.bookId, 4.8);
  }

  // Compute active user's mean rating
  const activeValues = Array.from(profile.ratedMap.values());
  const activeMean =
    activeValues.length > 0
      ? activeValues.reduce((a, b) => a + b, 0) / activeValues.length
      : 4.2;

  const peerSimilarities: Array<{
    peerId: string;
    similarity: number;
    peerMean: number;
    ratings: Map<string, number>;
  }> = [];

  for (const [peerId, pRatings] of peerRatingsByUser.entries()) {
    const pVals = Array.from(pRatings.values());
    if (pVals.length === 0) continue;
    const pMean = pVals.reduce((a, b) => a + b, 0) / pVals.length;

    let dot = 0;
    let normA = 0;
    let normB = 0;
    let overlapCount = 0;

    for (const [bId, uScore] of profile.ratedMap.entries()) {
      const pScore = pRatings.get(bId);
      if (pScore !== undefined) {
        overlapCount++;
        // Adjusted centered cosine (adds small baseline offset so two 5-star lovers still match strongly)
        const devU = uScore - Math.min(activeMean, 3.5);
        const devP = pScore - Math.min(pMean, 3.5);
        dot += devU * devP;
        normA += devU * devU;
        normB += devP * devP;
      }
    }

    let sim = 0;
    if (overlapCount > 0 && normA > 0 && normB > 0) {
      const rawCos = dot / (Math.sqrt(normA) * Math.sqrt(normB));
      // Shrinkage confidence factor so peers with more shared books carry more weight
      const confidence = overlapCount / (overlapCount + 1.5);
      sim = Math.max(0, rawCos * confidence);
    } else if (profile.preferredGenres.length > 0) {
      // Genre-bridge peer similarity for newly onboarded readers before they've rated overlapping titles
      let genreHits = 0;
      for (const [bId, pScore] of pRatings.entries()) {
        if (pScore >= 4) {
          const b = bookById.get(bId);
          if (b && profile.preferredGenres.includes(b.genre)) genreHits++;
        }
      }
      if (genreHits > 0) {
        sim = Math.min(0.65, genreHits * 0.16);
      }
    } else if (!userId) {
      // Guest community consensus weight
      sim = 0.45;
    }

    if (sim > 0.05) {
      peerSimilarities.push({ peerId, similarity: sim, peerMean: pMean, ratings: pRatings });
    }
  }

  peerSimilarities.sort((a, b) => b.similarity - a.similarity);
  const topPeers = peerSimilarities.slice(0, 6);

  // Determine dynamic hybrid weights (cold-start relies more on Content TF-IDF; rated history unlocks full Collaborative balance)
  const hasRichRatings = profile.ratedMap.size >= 3 && topPeers.length >= 2;
  const contentWeight = hasRichRatings ? 0.55 : 0.7;
  const collaborativeWeight = Number((1 - contentWeight).toFixed(2));

  // Derive top genres for profile summary
  const genreCounter = new Map<string, number>();
  for (const g of profile.preferredGenres) genreCounter.set(g, (genreCounter.get(g) ?? 0) + 3);
  for (const bId of profile.favoriteIds) {
    const b = bookById.get(bId);
    if (b) genreCounter.set(b.genre, (genreCounter.get(b.genre) ?? 0) + 2);
  }
  const topGenres = Array.from(genreCounter.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([g]) => g);

  const favoriteBooksList = Array.from(profile.favoriteIds)
    .map((id) => bookById.get(id))
    .filter((b): b is BookWithStats => Boolean(b));

  // Score every candidate book not already completed/favorited by the user
  const results: RecommendationItem[] = [];

  for (const book of books) {
    if (profile.seenIds.has(book.id) || profile.favoriteIds.has(book.id)) continue;

    // A. Content-Based Score (TF-IDF Cosine Similarity + preference boosts)
    const bookVec = vectors.get(book.id) ?? new Map();
    const rawContentSim = cosineSimilarity(normalizedUserVec, bookVec);
    let contentNorm = rawContentSim;

    if (profile.preferredGenres.includes(book.genre)) contentNorm += 0.16;
    if (profile.preferredAuthors.includes(book.author)) contentNorm += 0.22;
    if (profile.preferredLanguages.length > 0 && profile.preferredLanguages.includes(book.language)) {
      contentNorm += 0.05;
    }
    if (profile.readingStyles.includes(book.readingStyle)) contentNorm += 0.1;

    const contentPct = Math.min(99, Math.max(48, Math.round(48 + Math.min(1, contentNorm) * 50)));
    const matchedTerms = getSharedTopTerms(normalizedUserVec, bookVec, 3);

    // Find closest single favorite book for concrete content explanation
    let closestFav: { title: string; sim: number } | null = null;
    for (const fav of favoriteBooksList) {
      const fVec = vectors.get(fav.id);
      if (!fVec) continue;
      const sim = cosineSimilarity(fVec, bookVec);
      if (!closestFav || sim > closestFav.sim) {
        closestFav = { title: fav.title, sim };
      }
    }

    // B. Collaborative Filtering Score (Weighted Peer Rating Prediction)
    let weightedSum = 0;
    let simTotal = 0;
    let supportingPeers = 0;
    let peerScoreSum = 0;

    for (const peer of topPeers) {
      const pScore = peer.ratings.get(book.id);
      if (pScore !== undefined) {
        weightedSum += peer.similarity * (pScore - peer.peerMean);
        simTotal += peer.similarity;
        if (pScore >= 4) {
          supportingPeers++;
          peerScoreSum += pScore;
        }
      }
    }

    let collabPct: number;
    if (simTotal > 0) {
      const predictedRating = Math.max(1, Math.min(5, activeMean + weightedSum / simTotal));
      // Blend predicted rating (1..5) with peer support bonus
      collabPct = Math.min(99, Math.max(50, Math.round((predictedRating / 5) * 90 + Math.min(supportingPeers, 3) * 3)));
    } else {
      // Gentle community prior when no matched neighbor has rated this specific title
      collabPct = Math.min(82, Math.max(45, Math.round((book.averageRating / 5) * 76)));
    }

    // C. Hybrid Score
    const qualityCalibration = ((book.averageRating - 4) * 3);
    const hybridPct = Math.min(
      99,
      Math.max(52, Math.round(contentPct * contentWeight + collabPct * collaborativeWeight + qualityCalibration))
    );

    const activeScore =
      method === 'content' ? contentPct : method === 'collaborative' ? collabPct : hybridPct;

    // Craft authentic, specific editorial explanation
    let reason = `Curated for your ${book.genre.toLowerCase()} reading palette.`;
    if (method === 'collaborative') {
      if (supportingPeers > 0) {
        const peerAvg = (peerScoreSum / supportingPeers).toFixed(1);
        reason = `Readers with similar tastes enjoyed this book (${peerAvg}★ from ${supportingPeers} matched ${supportingPeers === 1 ? 'reader' : 'readers'}).`;
      } else {
        reason = `Highly rated (${book.averageRating.toFixed(1)}★) across the Everleaf community.`;
      }
    } else if (method === 'content') {
      if (profile.preferredAuthors.includes(book.author)) {
        reason = `Because you follow ${book.author}'s storytelling.`;
      } else if (closestFav && closestFav.sim >= 0.14) {
        reason = `Similar themes to "${closestFav.title}"${matchedTerms.length ? ` — ${matchedTerms.slice(0, 2).join(', ')}` : ''}.`;
      } else if (profile.preferredGenres.includes(book.genre)) {
        reason = `Because you love ${book.genre.toLowerCase()} stories with ${book.moods[0]?.toLowerCase() ?? 'rich'} atmosphere.`;
      } else if (matchedTerms.length >= 2) {
        reason = `Matches your taste for ${matchedTerms.slice(0, 2).join(' and ')} themes.`;
      }
    } else {
      // Hybrid explanation
      if (supportingPeers > 0 && closestFav && closestFav.sim >= 0.14) {
        reason = `Similar themes to "${closestFav.title}", and readers with kindred tastes loved it.`;
      } else if (supportingPeers >= 2) {
        reason = `Readers with similar tastes enjoyed this book — strong match for your ${book.genre.toLowerCase()} shelf.`;
      } else if (profile.preferredGenres.includes(book.genre)) {
        reason = `Because you love ${book.genre.toLowerCase()} adventures with ${book.readingStyle.toLowerCase()} pacing.`;
      } else if (closestFav && closestFav.sim >= 0.12) {
        reason = `Similar themes to your favourite book "${closestFav.title}".`;
      } else {
        reason = `Editorial hybrid match combining ${book.moods.slice(0, 2).join(' & ').toLowerCase()} appeal with ${book.averageRating.toFixed(1)}★ reader acclaim.`;
      }
    }

    results.push({
      book,
      score: activeScore,
      contentScore: contentPct,
      collaborativeScore: collabPct,
      method,
      reason,
      matchedTerms,
      similarReadersCount: supportingPeers,
    });
  }

  results.sort((a, b) => b.score - a.score || b.book.averageRating - a.book.averageRating);

  return {
    items: results.slice(0, limit),
    profileSummary: {
      basedOnBooksCount: profile.ratedMap.size + profile.favoriteIds.size,
      matchedPeersCount: topPeers.length,
      topGenres: topGenres.length > 0 ? topGenres : ['Fantasy', 'Mystery', 'Literary Fiction'],
      contentWeight: Math.round(contentWeight * 100),
      collaborativeWeight: Math.round(collaborativeWeight * 100),
    },
  };
}
