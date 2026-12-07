import fs from 'fs';
import path from 'path';
import { createInitialDatabase } from './seedData.ts';
import type { Book, BookWithStats, DatabaseSchema, PublicUser, User } from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'everleaf-db.json');

let dbCache: DatabaseSchema | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDatabase(): DatabaseSchema {
  if (dbCache) return dbCache;

  ensureDataDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      if (
        parsed &&
        Array.isArray(parsed.books) &&
        Array.isArray(parsed.users) &&
        Array.isArray(parsed.ratings)
      ) {
        dbCache = {
          users: parsed.users ?? [],
          books: parsed.books ?? [],
          userPreferences: parsed.userPreferences ?? [],
          ratings: parsed.ratings ?? [],
          reviews: parsed.reviews ?? [],
          readingLists: parsed.readingLists ?? [],
          readingHistory: parsed.readingHistory ?? [],
          adminCredential: parsed.adminCredential ?? null,
        };
        return dbCache;
      }
    } catch {
      // Fall through to fresh seeded DB if file is unreadable
    }
  }

  dbCache = createInitialDatabase();
  saveDatabase(dbCache);
  return dbCache;
}

export function saveDatabase(db: DatabaseSchema): void {
  ensureDataDir();
  dbCache = db;
  const tempPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_FILE);
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarTone: user.avatarTone,
    onboarded: user.onboarded,
    createdAt: user.createdAt,
    lastActiveAt: user.lastActiveAt,
  };
}

export function enrichBook(book: Book, db: DatabaseSchema): BookWithStats {
  const bookRatings = db.ratings.filter((r) => r.bookId === book.id);
  const bookReviews = db.reviews.filter((r) => r.bookId === book.id);
  const listCount = db.readingLists.filter((l) => l.bookId === book.id).length;
  const favCount = db.readingLists.filter((l) => l.bookId === book.id && l.isFavorite).length;

  const avg =
    bookRatings.length > 0
      ? Number((bookRatings.reduce((sum, r) => sum + r.score, 0) / bookRatings.length).toFixed(2))
      : 4.5;

  // Bayesian-weighted popularity score combining ratings volume, average quality, shelves, and favorites
  const popularityScore = Number(
    (avg * 14 + bookRatings.length * 4.5 + listCount * 2.5 + favCount * 3.5 + (book.featured ? 8 : 0)).toFixed(2)
  );

  return {
    ...book,
    averageRating: avg,
    ratingsCount: bookRatings.length,
    reviewsCount: bookReviews.length,
    popularityScore,
  };
}

export function getAllEnrichedBooks(db: DatabaseSchema): BookWithStats[] {
  return db.books.map((book) => enrichBook(book, db));
}
