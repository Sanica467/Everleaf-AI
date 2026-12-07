import type {
  AdminOverview,
  Book,
  BooksMeta,
  BookWiseRecommendation,
  DashboardData,
  HistoryItem,
  LibraryEntry,
  PublicUser,
  ReadingStatus,
  RecommendationItem,
  RecommendationProfileSummary,
  Review,
  UserPreferences,
} from './types.ts';

// Hold Bearer tokens strictly in JS memory (never localStorage or sessionStorage)
let readerToken: string | null = null;
let adminToken: string | null = null;

export function setReaderToken(token: string | null): void {
  readerToken = token;
}

export function getReaderToken(): string | null {
  return readerToken;
}

export function setAdminToken(token: string | null): void {
  adminToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

async function apiFetch<T>(
  url: string,
  options: RequestInit = {},
  useAdmin = false
): Promise<T> {
  const token = useAdmin ? adminToken : readerToken;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Auth
  register: (payload: { name: string; email: string; password: string }) =>
    apiFetch<{ token: string; user: PublicUser; preferences: UserPreferences | null }>(
      '/api/auth/register',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  login: (payload: { email: string; password: string }) =>
    apiFetch<{ token: string; user: PublicUser; preferences: UserPreferences | null }>(
      '/api/auth/login',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  getMe: () => apiFetch<{ user: PublicUser; preferences: UserPreferences | null }>('/api/auth/me'),

  // Books & Discovery
  getBooks: (params?: {
    q?: string;
    genre?: string;
    language?: string;
    author?: string;
    minRating?: number;
    yearFrom?: number;
    yearTo?: number;
    sort?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== '' && v !== 'All' && v !== 0) {
          sp.set(k, String(v));
        }
      }
    }
    const qs = sp.toString();
    return apiFetch<{ books: Book[]; total: number }>(`/api/books${qs ? `?${qs}` : ''}`);
  },

  getBooksMeta: () => apiFetch<BooksMeta>('/api/books/meta'),

  getBookDetail: (bookId: string) =>
    apiFetch<{
      book: Book;
      reviews: Review[];
      similar: RecommendationItem[];
      userLibraryEntry: LibraryEntry | null;
      userRating: number | null;
    }>(`/api/books/${encodeURIComponent(bookId)}`),

  // ML Recommendations
  getRecommendations: (method: 'hybrid' | 'content' | 'collaborative' = 'hybrid', limit = 8) =>
    apiFetch<{
      method: 'hybrid' | 'content' | 'collaborative';
      items: RecommendationItem[];
      profileSummary: RecommendationProfileSummary;
    }>(`/api/recommendations?method=${method}&limit=${limit}`),

  // Preferences (Onboarding)
  savePreferences: (prefs: {
    favoriteGenres: string[];
    favoriteAuthors: string[];
    preferredLanguages: string[];
    favoriteBookIds: string[];
    readingStyles: string[];
  }) =>
    apiFetch<{ preferences: UserPreferences; user: PublicUser | null }>('/api/preferences', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    }),

  // My Library
  getLibrary: () => apiFetch<{ items: LibraryEntry[]; history: HistoryItem[] }>('/api/library'),

  updateLibraryEntry: (
    bookId: string,
    payload: { status?: ReadingStatus | null; isFavorite?: boolean; progressPercent?: number }
  ) =>
    apiFetch<{ entry: LibraryEntry | null }>(`/api/library/${encodeURIComponent(bookId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  removeLibraryEntry: (bookId: string) =>
    apiFetch<{ ok: boolean }>(`/api/library/${encodeURIComponent(bookId)}`, { method: 'DELETE' }),

  rateBook: (bookId: string, score: number) =>
    apiFetch<{ book: Book; userRating: number }>('/api/ratings', {
      method: 'POST',
      body: JSON.stringify({ bookId, score }),
    }),

  submitReview: (bookId: string, rating: number, comment: string) =>
    apiFetch<{ review: Review; book: Book }>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify({ bookId, rating, comment }),
    }),

  // User Dashboard
  getDashboard: () => apiFetch<DashboardData>('/api/dashboard'),

  // Ask BookWise AI Assistant
  askBookWise: (message: string, history: Array<{ role: 'user' | 'assistant'; content: string }>) =>
    apiFetch<{
      reply: string;
      recommendations: BookWiseRecommendation[];
      followUpSuggestions: string[];
    }>('/api/bookwise', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    }),

  // Admin
  getAdminStatus: () =>
    apiFetch<{ configuredViaEnv: boolean; claimed: boolean; requiresFirstRunSetup: boolean }>(
      '/api/admin/status'
    ),

  claimAdmin: (passcode: string) =>
    apiFetch<{ token: string; role: 'admin' }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  loginAdmin: (passcode: string) =>
    apiFetch<{ token: string; role: 'admin' }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  getAdminOverview: () => apiFetch<AdminOverview>('/api/admin/overview', {}, true),

  adminAddBook: (payload: Record<string, unknown>) =>
    apiFetch<{ book: Book }>(
      '/api/admin/books',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),

  adminUpdateBook: (bookId: string, payload: Record<string, unknown>) =>
    apiFetch<{ book: Book }>(
      `/api/admin/books/${encodeURIComponent(bookId)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    ),

  adminDeleteBook: (bookId: string) =>
    apiFetch<{ ok: boolean }>(
      `/api/admin/books/${encodeURIComponent(bookId)}`,
      { method: 'DELETE' },
      true
    ),

  adminDeleteReview: (reviewId: string) =>
    apiFetch<{ ok: boolean }>(
      `/api/admin/reviews/${encodeURIComponent(reviewId)}`,
      { method: 'DELETE' },
      true
    ),

  adminDeleteUser: (userId: string) =>
    apiFetch<{ ok: boolean }>(
      `/api/admin/users/${encodeURIComponent(userId)}`,
      { method: 'DELETE' },
      true
    ),
};
