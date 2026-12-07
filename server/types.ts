export type ReadingStatus = 'want_to_read' | 'currently_reading' | 'completed';

export type CoverMotif =
  | 'botanical'
  | 'celestial'
  | 'lighthouse'
  | 'archway'
  | 'compass'
  | 'feather'
  | 'bookshop'
  | 'waves'
  | 'hourglass'
  | 'sunburst';

export interface CoverPalette {
  bg: string;
  accent: string;
  text: string;
  foil: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: 'reader' | 'admin';
  avatarTone: string;
  onboarded: boolean;
  createdAt: string;
  lastActiveAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: 'reader' | 'admin';
  avatarTone: string;
  onboarded: boolean;
  createdAt: string;
  lastActiveAt: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  genre: string;
  subgenres: string[];
  language: string;
  publicationYear: number;
  pages: number;
  description: string;
  summary: string;
  keywords: string[];
  moods: string[];
  readingStyle: string;
  coverImage?: string;
  coverPalette: CoverPalette;
  coverMotif: CoverMotif;
  featured: boolean;
  trendingRank?: number;
  createdAt: string;
}

export interface BookWithStats extends Book {
  averageRating: number;
  ratingsCount: number;
  reviewsCount: number;
  popularityScore: number;
}

export interface UserPreferences {
  userId: string;
  favoriteGenres: string[];
  favoriteAuthors: string[];
  preferredLanguages: string[];
  favoriteBookIds: string[];
  readingStyles: string[];
  updatedAt: string;
}

export interface Rating {
  id: string;
  userId: string;
  bookId: string;
  score: number; // 1 to 5
  updatedAt: string;
}

export interface Review {
  id: string;
  userId: string;
  userName: string;
  bookId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ReadingListItem {
  id: string;
  userId: string;
  bookId: string;
  status: ReadingStatus | null;
  isFavorite: boolean;
  progressPercent: number;
  updatedAt: string;
}

export interface ReadingHistoryEntry {
  id: string;
  userId: string;
  bookId: string;
  action: 'viewed' | 'started' | 'completed' | 'favorited' | 'rated' | 'reviewed';
  timestamp: string;
}

export interface RecommendationItem {
  book: BookWithStats;
  score: number; // 0..100 percentage
  contentScore: number; // 0..100
  collaborativeScore: number; // 0..100
  method: 'content' | 'collaborative' | 'hybrid';
  reason: string;
  matchedTerms?: string[];
  similarReadersCount?: number;
}

export interface AdminCredential {
  passwordHash: string;
  salt: string;
  claimedAt: string;
}

export interface DatabaseSchema {
  users: User[];
  books: Book[];
  userPreferences: UserPreferences[];
  ratings: Rating[];
  reviews: Review[];
  readingLists: ReadingListItem[];
  readingHistory: ReadingHistoryEntry[];
  adminCredential: AdminCredential | null;
}
