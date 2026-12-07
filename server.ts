import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  attachOptionalAuth,
  claimInitialAdminPasscode,
  getAdminSetupStatus,
  hashPassword,
  requireAdmin,
  requireAuth,
  signToken,
  verifyAdminPasscode,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { askBookWiseAssistant, type BookWiseChatMessage } from './server/bookwise.ts';
import { enrichBook, getAllEnrichedBooks, loadDatabase, saveDatabase, toPublicUser } from './server/db.ts';
import { generateRecommendations, getSimilarBooks } from './server/mlEngine.ts';
import type { Book, CoverMotif, ReadingStatus } from './server/types.ts';

const PORT = 3000;
const AVATAR_TONES = ['#B9674B', '#74866A', '#722F43', '#9B7A43', '#5E343A', '#4E6154'];
const VALID_MOTIFS: CoverMotif[] = [
  'botanical',
  'celestial',
  'lighthouse',
  'archway',
  'compass',
  'feather',
  'bookshop',
  'waves',
  'hourglass',
  'sunburst',
];

function isSafeCoverUrl(url: string | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function recordHistory(
  userId: string,
  bookId: string,
  action: 'viewed' | 'started' | 'completed' | 'favorited' | 'rated' | 'reviewed'
): void {
  const db = loadDatabase();
  // Avoid spamming duplicate consecutive 'viewed' logs within 5 minutes
  if (action === 'viewed') {
    const recent = db.readingHistory.find(
      (h) =>
        h.userId === userId &&
        h.bookId === bookId &&
        h.action === 'viewed' &&
        Date.now() - new Date(h.timestamp).getTime() < 5 * 60 * 1000
    );
    if (recent) return;
  }
  db.readingHistory.unshift({
    id: `hist-${crypto.randomUUID()}`,
    userId,
    bookId,
    action,
    timestamp: new Date().toISOString(),
  });
  if (db.readingHistory.length > 600) {
    db.readingHistory = db.readingHistory.slice(0, 600);
  }
  const user = db.users.find((u) => u.id === userId);
  if (user) user.lastActiveAt = new Date().toISOString();
  saveDatabase(db);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Initialize database on startup
  loadDatabase();

  // ========================
  // AUTH ROUTES
  // ========================
  app.post('/api/auth/register', (req, res) => {
    const { name, email, password } = req.body ?? {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPassword = typeof password === 'string' ? password : '';

    if (cleanName.length < 2 || cleanName.length > 80) {
      res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (cleanPassword.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    const db = loadDatabase();
    if (db.users.some((u) => u.email === cleanEmail)) {
      res.status(409).json({ error: 'An account with this email already exists. Try signing in.' });
      return;
    }

    const { hash, salt } = hashPassword(cleanPassword);
    const now = new Date().toISOString();
    const newUser = {
      id: `user-${crypto.randomUUID()}`,
      name: cleanName,
      email: cleanEmail,
      passwordHash: hash,
      salt,
      role: 'reader' as const,
      avatarTone: AVATAR_TONES[db.users.length % AVATAR_TONES.length],
      onboarded: false,
      createdAt: now,
      lastActiveAt: now,
    };

    db.users.push(newUser);
    saveDatabase(db);

    const token = signToken({ sub: newUser.id, role: newUser.role, email: newUser.email });
    res.status(201).json({
      token,
      user: toPublicUser(newUser),
      preferences: null,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPassword = typeof password === 'string' ? password : '';

    if (!cleanEmail || !cleanPassword) {
      res.status(400).json({ error: 'Please enter both your email and password.' });
      return;
    }

    const db = loadDatabase();
    const user = db.users.find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(cleanPassword, user.salt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    user.lastActiveAt = new Date().toISOString();
    saveDatabase(db);

    const prefs = db.userPreferences.find((p) => p.userId === user.id) ?? null;
    const token = signToken({ sub: user.id, role: user.role, email: user.email });
    res.json({
      token,
      user: toPublicUser(user),
      preferences: prefs,
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    if (req.user) {
      const prefs = db.userPreferences.find((p) => p.userId === req.user!.id) ?? null;
      res.json({ user: toPublicUser(req.user), preferences: prefs });
      return;
    }
    if (req.auth?.role === 'admin') {
      res.json({
        user: {
          id: req.auth.sub,
          name: 'Everleaf Curator',
          email: req.auth.email,
          role: 'admin',
          avatarTone: '#722F43',
          onboarded: true,
          createdAt: new Date().toISOString(),
          lastActiveAt: new Date().toISOString(),
        },
        preferences: null,
      });
      return;
    }
    res.status(401).json({ error: 'Not authenticated.' });
  });

  // ========================
  // BOOKS, SEARCH, GENRES & AUTHORS
  // ========================
  app.get('/api/books', (req, res) => {
    const db = loadDatabase();
    let books = getAllEnrichedBooks(db);

    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const genre = typeof req.query.genre === 'string' ? req.query.genre.trim() : '';
    const language = typeof req.query.language === 'string' ? req.query.language.trim() : '';
    const author = typeof req.query.author === 'string' ? req.query.author.trim().toLowerCase() : '';
    const minRating = Number(req.query.minRating ?? 0);
    const yearFrom = Number(req.query.yearFrom ?? 0);
    const yearTo = Number(req.query.yearTo ?? 0);
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'popularity';

    if (q) {
      books = books.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.genre.toLowerCase().includes(q) ||
          b.subgenres.some((sg) => sg.toLowerCase().includes(q)) ||
          b.keywords.some((kw) => kw.toLowerCase().includes(q)) ||
          b.description.toLowerCase().includes(q)
      );
    }

    if (genre && genre !== 'All') {
      books = books.filter(
        (b) =>
          b.genre.toLowerCase() === genre.toLowerCase() ||
          b.subgenres.some((sg) => sg.toLowerCase() === genre.toLowerCase())
      );
    }

    if (language && language !== 'All') {
      books = books.filter((b) => b.language.toLowerCase() === language.toLowerCase());
    }

    if (author) {
      books = books.filter((b) => b.author.toLowerCase().includes(author));
    }

    if (!Number.isNaN(minRating) && minRating > 0) {
      books = books.filter((b) => b.averageRating >= minRating);
    }

    if (!Number.isNaN(yearFrom) && yearFrom > 0) {
      books = books.filter((b) => b.publicationYear >= yearFrom);
    }

    if (!Number.isNaN(yearTo) && yearTo > 0) {
      books = books.filter((b) => b.publicationYear <= yearTo);
    }

    if (sort === 'rating') {
      books.sort((a, b) => b.averageRating - a.averageRating || b.ratingsCount - a.ratingsCount);
    } else if (sort === 'newest') {
      books.sort((a, b) => b.publicationYear - a.publicationYear || b.averageRating - a.averageRating);
    } else if (sort === 'recent') {
      books.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      books.sort((a, b) => b.popularityScore - a.popularityScore);
    }

    res.json({ books, total: books.length });
  });

  app.get('/api/books/meta', (_req, res) => {
    const db = loadDatabase();
    const books = getAllEnrichedBooks(db);

    const genreMap = new Map<string, { name: string; count: number; topBook: typeof books[number] }>();
    for (const b of books) {
      const existing = genreMap.get(b.genre);
      if (!existing) {
        genreMap.set(b.genre, { name: b.genre, count: 1, topBook: b });
      } else {
        existing.count++;
        if (b.popularityScore > existing.topBook.popularityScore) {
          existing.topBook = b;
        }
      }
    }

    const authorMap = new Map<
      string,
      { name: string; booksCount: number; avgRating: number; primaryGenre: string; sampleTitle: string }
    >();
    for (const b of books) {
      const existing = authorMap.get(b.author);
      if (!existing) {
        authorMap.set(b.author, {
          name: b.author,
          booksCount: 1,
          avgRating: b.averageRating,
          primaryGenre: b.genre,
          sampleTitle: b.title,
        });
      } else {
        existing.avgRating = Number(
          ((existing.avgRating * existing.booksCount + b.averageRating) / (existing.booksCount + 1)).toFixed(2)
        );
        existing.booksCount++;
      }
    }

    const languages = Array.from(new Set(books.map((b) => b.language))).sort();

    res.json({
      genres: Array.from(genreMap.values()).sort((a, b) => b.count - a.count),
      authors: Array.from(authorMap.values()).sort((a, b) => b.avgRating - a.avgRating || b.booksCount - a.booksCount),
      languages,
      readingStyles: [
        'Cozy & Heartwarming',
        'Atmospheric & Lyrical',
        'Fast-Paced & Gripping',
        'Character-Driven',
        'Epic Worldbuilding',
        'Thought-Provoking',
      ],
    });
  });

  app.get('/api/books/:id', attachOptionalAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const book = db.books.find((b) => b.id === req.params.id);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }

    if (req.user) {
      recordHistory(req.user.id, book.id, 'viewed');
    }

    const enriched = enrichBook(book, db);
    const reviews = db.reviews
      .filter((r) => r.bookId === book.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const similar = getSimilarBooks(book.id, db, 4);

    let userLibraryEntry = null;
    let userRating = null;
    if (req.user) {
      userLibraryEntry =
        db.readingLists.find((l) => l.userId === req.user!.id && l.bookId === book.id) ?? null;
      userRating =
        db.ratings.find((r) => r.userId === req.user!.id && r.bookId === book.id)?.score ?? null;
    }

    res.json({
      book: enriched,
      reviews,
      similar,
      userLibraryEntry,
      userRating,
    });
  });

  app.get('/api/books/:id/similar', (req, res) => {
    const db = loadDatabase();
    const exists = db.books.some((b) => b.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }
    const limit = Math.min(8, Math.max(1, Number(req.query.limit ?? 4)));
    res.json({ similar: getSimilarBooks(req.params.id, db, limit) });
  });

  // ========================
  // ML RECOMMENDATIONS
  // ========================
  app.get('/api/recommendations', attachOptionalAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const rawMethod = typeof req.query.method === 'string' ? req.query.method : 'hybrid';
    const method: 'content' | 'collaborative' | 'hybrid' =
      rawMethod === 'content' || rawMethod === 'collaborative' ? rawMethod : 'hybrid';
    const limit = Math.min(16, Math.max(1, Number(req.query.limit ?? 8)));

    const result = generateRecommendations(req.user?.id, db, method, limit);
    res.json({
      method,
      ...result,
    });
  });

  // ========================
  // USER PREFERENCES (ONBOARDING)
  // ========================
  app.get('/api/preferences', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.json({ preferences: null });
      return;
    }
    const db = loadDatabase();
    const prefs = db.userPreferences.find((p) => p.userId === req.user!.id) ?? null;
    res.json({ preferences: prefs });
  });

  app.put('/api/preferences', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.status(403).json({ error: 'Reader account required.' });
      return;
    }
    const {
      favoriteGenres = [],
      favoriteAuthors = [],
      preferredLanguages = [],
      favoriteBookIds = [],
      readingStyles = [],
    } = req.body ?? {};

    const toStringArr = (v: unknown) =>
      Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 20) : [];

    const db = loadDatabase();
    const now = new Date().toISOString();
    const validBookIds = toStringArr(favoriteBookIds).filter((id) => db.books.some((b) => b.id === id));

    const newPrefs = {
      userId: req.user.id,
      favoriteGenres: toStringArr(favoriteGenres),
      favoriteAuthors: toStringArr(favoriteAuthors),
      preferredLanguages: toStringArr(preferredLanguages),
      favoriteBookIds: validBookIds,
      readingStyles: toStringArr(readingStyles),
      updatedAt: now,
    };

    const existingIdx = db.userPreferences.findIndex((p) => p.userId === req.user!.id);
    if (existingIdx >= 0) {
      db.userPreferences[existingIdx] = newPrefs;
    } else {
      db.userPreferences.push(newPrefs);
    }

    // Also sync selected favorite books into the user's Favourites shelf
    for (const bookId of validBookIds) {
      const existingItem = db.readingLists.find((l) => l.userId === req.user!.id && l.bookId === bookId);
      if (existingItem) {
        existingItem.isFavorite = true;
        existingItem.updatedAt = now;
      } else {
        db.readingLists.push({
          id: `rl-${crypto.randomUUID()}`,
          userId: req.user.id,
          bookId,
          status: 'completed',
          isFavorite: true,
          progressPercent: 100,
          updatedAt: now,
        });
      }
    }

    const user = db.users.find((u) => u.id === req.user!.id);
    if (user) {
      user.onboarded = true;
      user.lastActiveAt = now;
    }

    saveDatabase(db);
    res.json({
      preferences: newPrefs,
      user: user ? toPublicUser(user) : null,
    });
  });

  // ========================
  // MY LIBRARY (READING LISTS, RATINGS, REVIEWS, HISTORY)
  // ========================
  app.get('/api/library', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.json({ items: [], ratings: [], history: [] });
      return;
    }
    const db = loadDatabase();
    const enrichedMap = new Map(getAllEnrichedBooks(db).map((b) => [b.id, b]));
    const ratingsMap = new Map(
      db.ratings.filter((r) => r.userId === req.user!.id).map((r) => [r.bookId, r.score])
    );

    const items = db.readingLists
      .filter((l) => l.userId === req.user!.id)
      .map((l) => ({
        ...l,
        book: enrichedMap.get(l.bookId),
        userRating: ratingsMap.get(l.bookId) ?? null,
      }))
      .filter((item) => Boolean(item.book))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

    const history = db.readingHistory
      .filter((h) => h.userId === req.user!.id)
      .slice(0, 30)
      .map((h) => ({
        ...h,
        book: enrichedMap.get(h.bookId),
      }))
      .filter((h) => Boolean(h.book));

    res.json({ items, history });
  });

  app.put('/api/library/:bookId', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.status(403).json({ error: 'Reader account required.' });
      return;
    }
    const db = loadDatabase();
    const book = db.books.find((b) => b.id === req.params.bookId);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }

    const { status, isFavorite, progressPercent } = req.body ?? {};
    const validStatuses: Array<ReadingStatus | null> = [
      'want_to_read',
      'currently_reading',
      'completed',
      null,
    ];

    const now = new Date().toISOString();
    let entry = db.readingLists.find(
      (l) => l.userId === req.user!.id && l.bookId === book.id
    );

    if (!entry) {
      entry = {
        id: `rl-${crypto.randomUUID()}`,
        userId: req.user.id,
        bookId: book.id,
        status: null,
        isFavorite: false,
        progressPercent: 0,
        updatedAt: now,
      };
      db.readingLists.push(entry);
    }

    if (status !== undefined) {
      if (!validStatuses.includes(status)) {
        res.status(400).json({ error: 'Invalid reading status.' });
        return;
      }
      entry.status = status;
      if (status === 'completed') entry.progressPercent = 100;
      if (status === 'want_to_read') entry.progressPercent = 0;
      if (status === 'currently_reading' && entry.progressPercent === 0) entry.progressPercent = 15;
    }

    if (typeof isFavorite === 'boolean') {
      entry.isFavorite = isFavorite;
    }

    if (typeof progressPercent === 'number' && !Number.isNaN(progressPercent)) {
      entry.progressPercent = Math.max(0, Math.min(100, Math.round(progressPercent)));
      if (entry.progressPercent === 100 && entry.status === 'currently_reading') {
        entry.status = 'completed';
      }
    }

    entry.updatedAt = now;

    // Remove row if both status is null and not favorite
    if (entry.status === null && !entry.isFavorite) {
      db.readingLists = db.readingLists.filter((l) => l.id !== entry!.id);
      saveDatabase(db);
      res.json({ entry: null });
      return;
    }

    saveDatabase(db);

    if (status === 'currently_reading') recordHistory(req.user.id, book.id, 'started');
    if (status === 'completed') recordHistory(req.user.id, book.id, 'completed');
    if (isFavorite === true) recordHistory(req.user.id, book.id, 'favorited');

    res.json({ entry });
  });

  app.delete('/api/library/:bookId', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.status(403).json({ error: 'Reader account required.' });
      return;
    }
    const db = loadDatabase();
    db.readingLists = db.readingLists.filter(
      (l) => !(l.userId === req.user!.id && l.bookId === req.params.bookId)
    );
    saveDatabase(db);
    res.json({ ok: true });
  });

  app.post('/api/ratings', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.status(403).json({ error: 'Reader account required.' });
      return;
    }
    const { bookId, score } = req.body ?? {};
    const numScore = Number(score);
    if (typeof bookId !== 'string' || Number.isNaN(numScore) || numScore < 1 || numScore > 5) {
      res.status(400).json({ error: 'Please choose a rating between 1 and 5 stars.' });
      return;
    }

    const db = loadDatabase();
    const book = db.books.find((b) => b.id === bookId);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }

    const now = new Date().toISOString();
    const existing = db.ratings.find((r) => r.userId === req.user!.id && r.bookId === bookId);
    if (existing) {
      existing.score = Math.round(numScore);
      existing.updatedAt = now;
    } else {
      db.ratings.push({
        id: `rating-${crypto.randomUUID()}`,
        userId: req.user.id,
        bookId,
        score: Math.round(numScore),
        updatedAt: now,
      });
    }
    saveDatabase(db);
    recordHistory(req.user.id, bookId, 'rated');

    res.json({ book: enrichBook(book, db), userRating: Math.round(numScore) });
  });

  app.post('/api/reviews', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.status(403).json({ error: 'Reader account required.' });
      return;
    }
    const { bookId, rating, comment } = req.body ?? {};
    const cleanComment = typeof comment === 'string' ? comment.trim() : '';
    const numRating = Number(rating);

    if (typeof bookId !== 'string' || cleanComment.length < 4 || cleanComment.length > 1200) {
      res.status(400).json({ error: 'Please write a review between 4 and 1200 characters.' });
      return;
    }
    if (Number.isNaN(numRating) || numRating < 1 || numRating > 5) {
      res.status(400).json({ error: 'Please include a 1–5 star rating with your review.' });
      return;
    }

    const db = loadDatabase();
    const book = db.books.find((b) => b.id === bookId);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }

    const now = new Date().toISOString();
    const review = {
      id: `rev-${crypto.randomUUID()}`,
      userId: req.user.id,
      userName: req.user.name,
      bookId,
      rating: Math.round(numRating),
      comment: cleanComment,
      createdAt: now,
    };
    db.reviews.unshift(review);

    // Sync rating too
    const existingRating = db.ratings.find((r) => r.userId === req.user!.id && r.bookId === bookId);
    if (existingRating) {
      existingRating.score = Math.round(numRating);
      existingRating.updatedAt = now;
    } else {
      db.ratings.push({
        id: `rating-${crypto.randomUUID()}`,
        userId: req.user.id,
        bookId,
        score: Math.round(numRating),
        updatedAt: now,
      });
    }

    saveDatabase(db);
    recordHistory(req.user.id, bookId, 'reviewed');

    res.status(201).json({ review, book: enrichBook(book, db) });
  });

  // ========================
  // USER DASHBOARD ANALYTICS
  // ========================
  app.get('/api/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.status(403).json({ error: 'Reader account required.' });
      return;
    }
    const db = loadDatabase();
    const enrichedMap = new Map(getAllEnrichedBooks(db).map((b) => [b.id, b]));
    const userLists = db.readingLists.filter((l) => l.userId === req.user!.id);
    const userRatings = db.ratings.filter((r) => r.userId === req.user!.id);
    const userReviews = db.reviews.filter((r) => r.userId === req.user!.id);
    const prefs = db.userPreferences.find((p) => p.userId === req.user!.id) ?? null;

    const completed = userLists.filter((l) => l.status === 'completed');
    const currentlyReading = userLists
      .filter((l) => l.status === 'currently_reading')
      .map((l) => ({ ...l, book: enrichedMap.get(l.bookId) }))
      .filter((l) => Boolean(l.book));
    const wantToRead = userLists.filter((l) => l.status === 'want_to_read');
    const favorites = userLists.filter((l) => l.isFavorite);

    const totalPagesRead = completed.reduce(
      (sum, item) => sum + (enrichedMap.get(item.bookId)?.pages ?? 0),
      0
    );

    const avgRatingGiven =
      userRatings.length > 0
        ? Number((userRatings.reduce((s, r) => s + r.score, 0) / userRatings.length).toFixed(2))
        : 0;

    // Genre breakdown from shelves + preferences
    const genreCounts = new Map<string, number>();
    for (const item of userLists) {
      const b = enrichedMap.get(item.bookId);
      if (b) genreCounts.set(b.genre, (genreCounts.get(b.genre) ?? 0) + 1);
    }
    if (genreCounts.size === 0 && prefs) {
      for (const g of prefs.favoriteGenres) genreCounts.set(g, 1);
    }
    const genreBreakdown = Array.from(genreCounts.entries())
      .map(([genre, count]) => ({ genre, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    // Recently viewed books (unique)
    const seenRecent = new Set<string>();
    const recentlyViewed = [];
    for (const h of db.readingHistory) {
      if (h.userId !== req.user.id) continue;
      if (seenRecent.has(h.bookId)) continue;
      const b = enrichedMap.get(h.bookId);
      if (b) {
        seenRecent.add(h.bookId);
        recentlyViewed.push(b);
      }
      if (recentlyViewed.length >= 4) break;
    }

    // Build 6-month reading activity series (combining actual user history + baseline progression)
    const monthLabels = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
    const activitySeries = monthLabels.map((month, idx) => {
      const isCurrent = idx === monthLabels.length - 1;
      return {
        month,
        books: isCurrent ? Math.max(completed.length, 1) : 0,
        interactions: isCurrent
          ? db.readingHistory.filter((h) => h.userId === req.user!.id).length
          : 0,
      };
    });

    // Populate actual timestamps into months if present
    for (const h of db.readingHistory.filter((entry) => entry.userId === req.user!.id)) {
      const d = new Date(h.timestamp);
      const mName = d.toLocaleString('en-US', { month: 'short' });
      const slot = activitySeries.find((s) => s.month === mName);
      if (slot) {
        slot.interactions = Math.max(slot.interactions, 1);
        if (h.action === 'completed') slot.books++;
      }
    }

    // Personalized reading insights
    const insights: string[] = [];
    if (genreBreakdown.length > 0) {
      insights.push(
        `Your library gravitates most toward ${genreBreakdown[0].genre}${genreBreakdown[1] ? ` and ${genreBreakdown[1].genre}` : ''}.`
      );
    }
    if (prefs?.readingStyles.length) {
      insights.push(
        `You favor ${prefs.readingStyles.slice(0, 2).join(' & ').toLowerCase()} storytelling.`
      );
    }
    if (totalPagesRead > 0) {
      insights.push(
        `You have journeyed through ${totalPagesRead.toLocaleString()} pages across ${completed.length} completed ${completed.length === 1 ? 'volume' : 'volumes'}.`
      );
    } else {
      insights.push(
        'Rate 3 or more titles to sharpen Everleaf AI’s collaborative reader matching.'
      );
    }

    const recommendations = generateRecommendations(req.user.id, db, 'hybrid', 4);

    res.json({
      user: toPublicUser(req.user),
      stats: {
        totalCompleted: completed.length,
        currentlyReadingCount: currentlyReading.length,
        wantToReadCount: wantToRead.length,
        favoritesCount: favorites.length,
        ratingsCount: userRatings.length,
        reviewsCount: userReviews.length,
        totalPagesRead,
        avgRatingGiven,
      },
      currentlyReading,
      genreBreakdown,
      recentlyViewed,
      activitySeries,
      insights,
      recommendations: recommendations.items,
      profileSummary: recommendations.profileSummary,
    });
  });

  // ========================
  // ASK BOOKWISE (GEMINI AI ASSISTANT)
  // ========================
  app.post('/api/bookwise', attachOptionalAuth, async (req: AuthenticatedRequest, res) => {
    const { message, history = [] } = req.body ?? {};
    const cleanMessage = typeof message === 'string' ? message.trim() : '';
    if (!cleanMessage || cleanMessage.length > 800) {
      res.status(400).json({ error: 'Please ask a question (up to 800 characters).' });
      return;
    }

    const safeHistory: BookWiseChatMessage[] = Array.isArray(history)
      ? history
          .filter(
            (m): m is BookWiseChatMessage =>
              Boolean(m) &&
              (m.role === 'user' || m.role === 'assistant') &&
              typeof m.content === 'string'
          )
          .slice(-8)
      : [];

    try {
      const db = loadDatabase();
      const answer = await askBookWiseAssistant(cleanMessage, safeHistory, req.user?.id, db);
      res.json(answer);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Ask BookWise right now.';
      const status = msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID') ? 403 : 500;
      res.status(status).json({ error: msg });
    }
  });

  // ========================
  // ADMIN PANEL & SECURE CLAIM ROUTES
  // ========================
  app.get('/api/admin/status', (_req, res) => {
    res.json(getAdminSetupStatus());
  });

  app.post('/api/admin/claim', (req, res) => {
    const { passcode } = req.body ?? {};
    const result = claimInitialAdminPasscode(typeof passcode === 'string' ? passcode : '');
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    const token = signToken({
      sub: 'admin-operator',
      role: 'admin',
      email: 'curator@everleaf.ai',
    });
    res.status(201).json({ token, role: 'admin' });
  });

  app.post('/api/admin/login', (req, res) => {
    const { passcode } = req.body ?? {};
    if (typeof passcode !== 'string' || !verifyAdminPasscode(passcode)) {
      res.status(401).json({ error: 'Invalid administrator passcode.' });
      return;
    }
    const token = signToken({
      sub: 'admin-operator',
      role: 'admin',
      email: 'curator@everleaf.ai',
    });
    res.json({ token, role: 'admin' });
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    const books = getAllEnrichedBooks(db);
    const popularBooks = [...books].sort((a, b) => b.popularityScore - a.popularityScore).slice(0, 6);
    const avgRating =
      db.ratings.length > 0
        ? Number((db.ratings.reduce((s, r) => s + r.score, 0) / db.ratings.length).toFixed(2))
        : 0;

    // Activity chart by action type
    const actionCounts: Record<string, number> = {
      viewed: 0,
      started: 0,
      completed: 0,
      favorited: 0,
      rated: 0,
      reviewed: 0,
    };
    for (const h of db.readingHistory) {
      actionCounts[h.action] = (actionCounts[h.action] ?? 0) + 1;
    }

    const genreStats = new Map<string, { genre: string; books: number; ratings: number }>();
    for (const b of books) {
      const curr = genreStats.get(b.genre) ?? { genre: b.genre, books: 0, ratings: 0 };
      curr.books += 1;
      curr.ratings += b.ratingsCount;
      genreStats.set(b.genre, curr);
    }

    const bookTitleMap = new Map(books.map((b) => [b.id, b.title]));

    res.json({
      totals: {
        users: db.users.length,
        books: books.length,
        ratings: db.ratings.length,
        reviews: db.reviews.length,
        averageRating: avgRating,
        readingListItems: db.readingLists.length,
      },
      popularBooks,
      genreStats: Array.from(genreStats.values()).sort((a, b) => b.books - a.books),
      activityBreakdown: Object.entries(actionCounts).map(([action, count]) => ({
        action: action.charAt(0).toUpperCase() + action.slice(1),
        count,
      })),
      books,
      users: db.users.map((u) => ({
        ...toPublicUser(u),
        ratingsCount: db.ratings.filter((r) => r.userId === u.id).length,
        booksShelved: db.readingLists.filter((l) => l.userId === u.id).length,
      })),
      reviews: db.reviews.map((r) => ({
        ...r,
        bookTitle: bookTitleMap.get(r.bookId) ?? 'Unknown Book',
      })),
    });
  });

  app.post('/api/admin/books', requireAdmin, (req, res) => {
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const author = typeof body.author === 'string' ? body.author.trim() : '';
    const genre = typeof body.genre === 'string' ? body.genre.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';

    if (!title || !author || !genre || !description) {
      res.status(400).json({ error: 'Title, author, genre, and description are required.' });
      return;
    }
    if (!isSafeCoverUrl(body.coverImage)) {
      res.status(400).json({ error: 'Cover image URL must use https:// or a valid local asset path.' });
      return;
    }

    const toList = (val: unknown) =>
      Array.isArray(val)
        ? val.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map((s) => s.trim())
        : typeof val === 'string'
        ? val
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    const db = loadDatabase();
    const palettes = [
      { bg: '#2C4238', accent: '#D5B77A', text: '#F7F0E6', foil: '#D5B77A' },
      { bg: '#722F43', accent: '#E7BFC0', text: '#F7F0E6', foil: '#D5B77A' },
      { bg: '#6E3B2E', accent: '#D5B77A', text: '#F7F0E6', foil: '#F7F0E6' },
      { bg: '#485A4B', accent: '#E7BFC0', text: '#F7F0E6', foil: '#D5B77A' },
    ];
    const motif = VALID_MOTIFS.includes(body.coverMotif) ? body.coverMotif : VALID_MOTIFS[db.books.length % VALID_MOTIFS.length];

    const newBook: Book = {
      id: `book-${crypto.randomUUID().slice(0, 8)}`,
      title,
      author,
      genre,
      subgenres: toList(body.subgenres).length ? toList(body.subgenres) : [genre],
      language: typeof body.language === 'string' && body.language.trim() ? body.language.trim() : 'English',
      publicationYear: Number(body.publicationYear) || new Date().getFullYear(),
      pages: Math.max(40, Number(body.pages) || 320),
      description,
      summary:
        typeof body.summary === 'string' && body.summary.trim() ? body.summary.trim() : description,
      keywords: toList(body.keywords),
      moods: toList(body.moods).length ? toList(body.moods) : ['Engaging', 'Memorable'],
      readingStyle:
        typeof body.readingStyle === 'string' && body.readingStyle.trim()
          ? body.readingStyle.trim()
          : 'Character-Driven',
      coverImage: typeof body.coverImage === 'string' && body.coverImage.trim() ? body.coverImage.trim() : undefined,
      coverPalette: palettes[db.books.length % palettes.length],
      coverMotif: motif,
      featured: Boolean(body.featured),
      createdAt: new Date().toISOString(),
    };

    db.books.unshift(newBook);
    saveDatabase(db);
    res.status(201).json({ book: enrichBook(newBook, db) });
  });

  app.put('/api/admin/books/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const book = db.books.find((b) => b.id === req.params.id);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }

    const body = req.body ?? {};
    if (body.coverImage !== undefined && !isSafeCoverUrl(body.coverImage)) {
      res.status(400).json({ error: 'Cover image URL must use https:// or a valid local asset path.' });
      return;
    }

    const toList = (val: unknown) =>
      Array.isArray(val)
        ? val.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map((s) => s.trim())
        : typeof val === 'string'
        ? val
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : null;

    if (typeof body.title === 'string' && body.title.trim()) book.title = body.title.trim();
    if (typeof body.author === 'string' && body.author.trim()) book.author = body.author.trim();
    if (typeof body.genre === 'string' && body.genre.trim()) book.genre = body.genre.trim();
    if (typeof body.language === 'string' && body.language.trim()) book.language = body.language.trim();
    if (typeof body.description === 'string' && body.description.trim()) book.description = body.description.trim();
    if (typeof body.summary === 'string' && body.summary.trim()) book.summary = body.summary.trim();
    if (typeof body.readingStyle === 'string' && body.readingStyle.trim()) book.readingStyle = body.readingStyle.trim();
    if (body.publicationYear !== undefined && Number(body.publicationYear) > 0) {
      book.publicationYear = Number(body.publicationYear);
    }
    if (body.pages !== undefined && Number(body.pages) >= 20) {
      book.pages = Number(body.pages);
    }
    if (typeof body.featured === 'boolean') book.featured = body.featured;
    if (body.coverImage !== undefined) {
      book.coverImage = typeof body.coverImage === 'string' && body.coverImage.trim() ? body.coverImage.trim() : undefined;
    }
    const kw = toList(body.keywords);
    if (kw) book.keywords = kw;
    const moods = toList(body.moods);
    if (moods && moods.length > 0) book.moods = moods;
    const subgenres = toList(body.subgenres);
    if (subgenres && subgenres.length > 0) book.subgenres = subgenres;

    saveDatabase(db);
    res.json({ book: enrichBook(book, db) });
  });

  app.delete('/api/admin/books/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const before = db.books.length;
    db.books = db.books.filter((b) => b.id !== req.params.id);
    if (db.books.length === before) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }
    db.ratings = db.ratings.filter((r) => r.bookId !== req.params.id);
    db.reviews = db.reviews.filter((r) => r.bookId !== req.params.id);
    db.readingLists = db.readingLists.filter((l) => l.bookId !== req.params.id);
    db.readingHistory = db.readingHistory.filter((h) => h.bookId !== req.params.id);
    saveDatabase(db);
    res.json({ ok: true });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const before = db.reviews.length;
    db.reviews = db.reviews.filter((r) => r.id !== req.params.id);
    if (db.reviews.length === before) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    saveDatabase(db);
    res.json({ ok: true });
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const before = db.users.length;
    db.users = db.users.filter((u) => u.id !== req.params.id);
    if (db.users.length === before) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    db.userPreferences = db.userPreferences.filter((p) => p.userId !== req.params.id);
    db.ratings = db.ratings.filter((r) => r.userId !== req.params.id);
    db.reviews = db.reviews.filter((r) => r.userId !== req.params.id);
    db.readingLists = db.readingLists.filter((l) => l.userId !== req.params.id);
    db.readingHistory = db.readingHistory.filter((h) => h.userId !== req.params.id);
    saveDatabase(db);
    res.json({ ok: true });
  });

  // ========================
  // VITE / STATIC SERVING
  // ========================
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Everleaf AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
