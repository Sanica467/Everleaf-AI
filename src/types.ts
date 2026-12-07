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

export interface Review {
  id: string;
  userId: string;
  userName: string;
  bookId: string;
  rating: number;
  comment: string;
  createdAt: string;
  bookTitle?: string;
}

export interface LibraryEntry {
  id: string;
  userId: string;
  bookId: string;
  status: ReadingStatus | null;
  isFavorite: boolean;
  progressPercent: number;
  updatedAt: string;
  book?: Book;
  userRating?: number | null;
}

export interface HistoryItem {
  id: string;
  userId: string;
  bookId: string;
  action: 'viewed' | 'started' | 'completed' | 'favorited' | 'rated' | 'reviewed';
  timestamp: string;
  book?: Book;
}

export interface RecommendationItem {
  book: Book;
  score: number;
  contentScore: number;
  collaborativeScore: number;
  method: 'content' | 'collaborative' | 'hybrid';
  reason: string;
  matchedTerms?: string[];
  similarReadersCount?: number;
}

export interface RecommendationProfileSummary {
  basedOnBooksCount: number;
  matchedPeersCount: number;
  topGenres: string[];
  contentWeight: number;
  collaborativeWeight: number;
}

export interface BooksMeta {
  genres: Array<{ name: string; count: number; topBook: Book }>;
  authors: Array<{
    name: string;
    booksCount: number;
    avgRating: number;
    primaryGenre: string;
    sampleTitle: string;
  }>;
  languages: string[];
  readingStyles: string[];
}

export interface DashboardData {
  user: PublicUser;
  stats: {
    totalCompleted: number;
    currentlyReadingCount: number;
    wantToReadCount: number;
    favoritesCount: number;
    ratingsCount: number;
    reviewsCount: number;
    totalPagesRead: number;
    avgRatingGiven: number;
  };
  currentlyReading: LibraryEntry[];
  genreBreakdown: Array<{ genre: string; count: number }>;
  recentlyViewed: Book[];
  activitySeries: Array<{ month: string; books: number; interactions: number }>;
  insights: string[];
  recommendations: RecommendationItem[];
  profileSummary: RecommendationProfileSummary;
}

export interface AdminOverview {
  totals: {
    users: number;
    books: number;
    ratings: number;
    reviews: number;
    averageRating: number;
    readingListItems: number;
  };
  popularBooks: Book[];
  genreStats: Array<{ genre: string; books: number; ratings: number }>;
  activityBreakdown: Array<{ action: string; count: number }>;
  books: Book[];
  users: Array<PublicUser & { ratingsCount: number; booksShelved: number }>;
  reviews: Review[];
}

export interface BookWiseRecommendation {
  book: Book;
  note: string;
}

export interface BookWiseMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  recommendations?: BookWiseRecommendation[];
  followUpSuggestions?: string[];
  error?: boolean;
}

export type PageRoute =
  | 'home'
  | 'discover'
  | 'genres'
  | 'recommendations'
  | 'library'
  | 'dashboard'
  | 'book'
  | 'admin';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'success' | 'info' | 'error';
}
