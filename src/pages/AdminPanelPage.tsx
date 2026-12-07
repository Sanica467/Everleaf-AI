import { Edit3, KeyRound, Lock, LogOut, Plus, Shield, Star, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, getAdminToken, setAdminToken } from '../api.ts';
import type { AdminOverview, Book } from '../types.ts';

interface AdminPanelPageProps {
  onCatalogMutated: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

type AdminTab = 'overview' | 'books' | 'reviews' | 'users';

const EMPTY_BOOK_FORM = {
  title: '',
  author: '',
  genre: 'Fantasy',
  subgenres: '',
  language: 'English',
  publicationYear: String(new Date().getFullYear()),
  pages: '320',
  readingStyle: 'Atmospheric & Lyrical',
  moods: 'Enchanting, Warm',
  keywords: '',
  description: '',
  summary: '',
  coverImage: '',
  featured: false,
};

export function AdminPanelPage({ onCatalogMutated, onNotify }: AdminPanelPageProps) {
  const [status, setStatus] = useState<{
    configuredViaEnv: boolean;
    claimed: boolean;
    requiresFirstRunSetup: boolean;
  } | null>(null);
  const [authenticated, setAuthenticated] = useState(Boolean(getAdminToken()));
  const [passcode, setPasscode] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Add / Edit Book Modal State
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_BOOK_FORM);
  const [savingBook, setSavingBook] = useState(false);

  const fetchStatus = async () => {
    try {
      const s = await api.getAdminStatus();
      setStatus(s);
    } catch {
      // ignore
    }
  };

  const fetchOverview = async () => {
    setLoadingOverview(true);
    try {
      const data = await api.getAdminOverview();
      setOverview(data);
    } catch (err) {
      setAuthenticated(false);
      setAdminToken(null);
      setAuthError(err instanceof Error ? err.message : 'Admin session expired.');
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    if (getAdminToken()) {
      fetchOverview();
    }
  }, []);

  const handleAdminAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = status?.requiresFirstRunSetup
        ? await api.claimAdmin(passcode)
        : await api.loginAdmin(passcode);
      setAdminToken(res.token);
      setAuthenticated(true);
      setPasscode('');
      await fetchStatus();
      await fetchOverview();
      onNotify(
        status?.requiresFirstRunSetup
          ? 'Administrator passcode claimed and saved securely.'
          : 'Signed in to Everleaf Admin Panel.',
        'success'
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
    setAuthenticated(false);
    setOverview(null);
    onNotify('Signed out of Admin Panel.', 'info');
  };

  const openAddBook = () => {
    setEditingBookId(null);
    setForm(EMPTY_BOOK_FORM);
    setBookModalOpen(true);
  };

  const openEditBook = (book: Book) => {
    setEditingBookId(book.id);
    setForm({
      title: book.title,
      author: book.author,
      genre: book.genre,
      subgenres: book.subgenres.join(', '),
      language: book.language,
      publicationYear: String(book.publicationYear),
      pages: String(book.pages),
      readingStyle: book.readingStyle,
      moods: book.moods.join(', '),
      keywords: book.keywords.join(', '),
      description: book.description,
      summary: book.summary,
      coverImage: book.coverImage ?? '',
      featured: book.featured,
    });
    setBookModalOpen(true);
  };

  const handleSaveBook = async (e: FormEvent) => {
    e.preventDefault();
    setSavingBook(true);
    try {
      const payload = {
        ...form,
        publicationYear: Number(form.publicationYear),
        pages: Number(form.pages),
      };
      if (editingBookId) {
        await api.adminUpdateBook(editingBookId, payload);
        onNotify(`Updated "${form.title}".`, 'success');
      } else {
        await api.adminAddBook(payload);
        onNotify(`Added "${form.title}" to the Everleaf catalog.`, 'success');
      }
      setBookModalOpen(false);
      await fetchOverview();
      onCatalogMutated();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save book.', 'error');
    } finally {
      setSavingBook(false);
    }
  };

  const handleDeleteBook = async (book: Book) => {
    try {
      await api.adminDeleteBook(book.id);
      await fetchOverview();
      onCatalogMutated();
      onNotify(`Deleted "${book.title}".`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete book.', 'error');
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await api.adminDeleteReview(reviewId);
      await fetchOverview();
      onCatalogMutated();
      onNotify('Review removed.', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete review.', 'error');
    }
  };

  const handleDeleteUser = async (userId: string, name: string) => {
    try {
      await api.adminDeleteUser(userId);
      await fetchOverview();
      onCatalogMutated();
      onNotify(`Removed reader account "${name}".`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to remove user.', 'error');
    }
  };

  if (!authenticated) {
    const isFirstRun = Boolean(status?.requiresFirstRunSetup);
    return (
      <div className="mx-auto max-w-md px-4 sm:px-6 py-20">
        <div className="rounded-2xl border border-[#382A26]/12 bg-[#FBF7F1] p-7 sm:p-8 shadow-sm">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#722F43] text-[#F7F0E6]">
            {isFirstRun ? <KeyRound className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
          </span>
          <h1 className="mt-5 font-serif text-3xl font-semibold text-[#382A26]">
            {isFirstRun ? 'Claim Admin Access' : 'Curator Admin Sign In'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#6C5A54]">
            {isFirstRun
              ? 'Set your initial administrator password (8+ characters). It is hashed securely on the server and locks setup once claimed.'
              : 'Enter your administrator passcode to manage Everleaf AI’s books, reviews, and reader community.'}
          </p>

          <form onSubmit={handleAdminAuth} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-passcode" className="block text-xs font-medium text-[#382A26] mb-1.5">
                {isFirstRun ? 'Choose Admin Password' : 'Admin Passcode'}
              </label>
              <input
                id="admin-passcode"
                type="password"
                required
                minLength={isFirstRun ? 8 : 1}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={isFirstRun ? 'At least 8 characters' : 'Enter passcode'}
                className="w-full rounded-xl border border-[#382A26]/20 bg-[#F7F0E6] px-4 py-2.5 text-sm text-[#382A26] focus:border-[#B9674B] focus:outline-none"
              />
            </div>

            {authError && (
              <p className="rounded-lg border border-[#722F43]/30 bg-[#F6E6E6] px-3.5 py-2 text-xs text-[#722F43]">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-[#722F43] px-5 py-3 text-sm font-medium text-[#F7F0E6] hover:bg-[#5A2233] disabled:opacity-60 transition-colors"
            >
              {authLoading
                ? 'Verifying...'
                : isFirstRun
                ? 'Save Admin Password & Enter'
                : 'Sign In to Admin Panel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#382A26]/12">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.14em] uppercase text-[#722F43]">
            <Shield className="h-3.5 w-3.5" />
            Everleaf Operations
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-[#382A26]">Admin Panel</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openAddBook}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B9674B] px-4 py-2.5 text-sm font-medium text-[#F7F0E6] hover:bg-[#9D5238] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add Book
          </button>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-[#382A26]/20 bg-[#FBF7F1] px-4 py-2.5 text-sm font-medium text-[#382A26] hover:border-[#722F43] hover:text-[#722F43] whitespace-nowrap"
          >
            <LogOut className="h-4 w-4" />
            Lock Panel
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Analytics Overview' },
          { id: 'books', label: `Manage Books (${overview?.totals.books ?? 0})` },
          { id: 'reviews', label: `Manage Reviews (${overview?.totals.reviews ?? 0})` },
          { id: 'users', label: `Manage Users (${overview?.totals.users ?? 0})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as AdminTab)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors tabular-nums ${
              activeTab === t.id
                ? 'bg-[#722F43] text-[#F7F0E6]'
                : 'bg-[#FBF7F1] border border-[#382A26]/10 text-[#6C5A54] hover:text-[#382A26]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loadingOverview || !overview ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#EFE5D8] animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-10">
              {/* Totals KPI */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                  { label: 'Total Users', value: overview.totals.users },
                  { label: 'Total Books', value: overview.totals.books },
                  { label: 'Average Rating', value: `${overview.totals.averageRating.toFixed(2)} ★` },
                  { label: 'Total Reviews & Ratings', value: `${overview.totals.reviews} / ${overview.totals.ratings}` },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] p-6"
                  >
                    <p className="text-xs text-[#6C5A54]">{kpi.label}</p>
                    <p className="mt-2 font-serif text-3xl font-semibold text-[#382A26] tabular-nums">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] p-6">
                  <h2 className="font-serif text-2xl font-semibold text-[#382A26]">
                    User Activity Breakdown
                  </h2>
                  <div className="mt-5 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.activityBreakdown} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2D6C6" vertical={false} />
                        <XAxis dataKey="action" tick={{ fill: '#6C5A54', fontSize: 12 }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fill: '#6C5A54', fontSize: 12 }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FBF7F1',
                            borderColor: 'rgba(56,42,38,0.15)',
                            borderRadius: 12,
                            fontSize: 12,
                          }}
                        />
                        <Bar dataKey="count" name="Events" fill="#722F43" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] p-6">
                  <h2 className="font-serif text-2xl font-semibold text-[#382A26]">
                    Catalog & Ratings by Genre
                  </h2>
                  <div className="mt-5 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.genreStats} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2D6C6" vertical={false} />
                        <XAxis dataKey="genre" tick={{ fill: '#6C5A54', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fill: '#6C5A54', fontSize: 12 }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FBF7F1',
                            borderColor: 'rgba(56,42,38,0.15)',
                            borderRadius: 12,
                            fontSize: 12,
                          }}
                        />
                        <Bar dataKey="books" name="Books" fill="#74866A" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="ratings" name="Ratings" fill="#B9674B" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Popular Books Table */}
              <div className="rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#382A26]/10">
                  <h2 className="font-serif text-2xl font-semibold text-[#382A26]">
                    Most Popular Books
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#EFE5D8]/60 text-xs text-[#6C5A54]">
                      <tr>
                        <th className="px-6 py-3 font-medium">Title</th>
                        <th className="px-6 py-3 font-medium">Author</th>
                        <th className="px-6 py-3 font-medium">Genre</th>
                        <th className="px-6 py-3 font-medium text-right">Avg Rating</th>
                        <th className="px-6 py-3 font-medium text-right">Ratings</th>
                        <th className="px-6 py-3 font-medium text-right">Popularity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#382A26]/8">
                      {overview.popularBooks.map((b) => (
                        <tr key={b.id} className="hover:bg-[#F7F0E6]/60">
                          <td className="px-6 py-3.5 font-serif font-semibold text-[#382A26]">{b.title}</td>
                          <td className="px-6 py-3.5 text-[#6C5A54]">{b.author}</td>
                          <td className="px-6 py-3.5 text-[#6C5A54]">{b.genre}</td>
                          <td className="px-6 py-3.5 text-right tabular-nums font-medium">
                            {b.averageRating.toFixed(2)}
                          </td>
                          <td className="px-6 py-3.5 text-right tabular-nums text-[#6C5A54]">
                            {b.ratingsCount}
                          </td>
                          <td className="px-6 py-3.5 text-right tabular-nums text-[#74866A] font-medium">
                            {b.popularityScore.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'books' && (
            <div className="rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#EFE5D8]/60 text-xs text-[#6C5A54]">
                    <tr>
                      <th className="px-5 py-3.5 font-medium">Title & Author</th>
                      <th className="px-5 py-3.5 font-medium">Genre</th>
                      <th className="px-5 py-3.5 font-medium">Year</th>
                      <th className="px-5 py-3.5 font-medium">Rating</th>
                      <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#382A26]/8">
                    {overview.books.map((book) => (
                      <tr key={book.id} className="hover:bg-[#F7F0E6]/60">
                        <td className="px-5 py-3.5">
                          <p className="font-serif font-semibold text-[#382A26]">{book.title}</p>
                          <p className="text-xs text-[#6C5A54]">{book.author}</p>
                        </td>
                        <td className="px-5 py-3.5 text-[#6C5A54]">{book.genre}</td>
                        <td className="px-5 py-3.5 tabular-nums text-[#6C5A54]">
                          {book.publicationYear}
                        </td>
                        <td className="px-5 py-3.5 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 text-[#B9674B]" fill="#D5B77A" />
                            {book.averageRating.toFixed(1)}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditBook(book)}
                            aria-label={`Edit ${book.title}`}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#382A26] hover:bg-[#EFE5D8]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBook(book)}
                            aria-label={`Delete ${book.title}`}
                            className="ml-1 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#722F43] hover:bg-[#F6E6E6]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-3">
              {overview.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 rounded-xl border border-[#382A26]/10 bg-[#FBF7F1] p-5"
                >
                  <div>
                    <p className="text-xs text-[#6C5A54]">
                      <strong className="text-[#382A26]">{rev.userName}</strong> on{' '}
                      <strong className="text-[#722F43]">{rev.bookTitle}</strong> · ★ {rev.rating}.0
                    </p>
                    <p className="mt-2 text-sm text-[#382A26]/90 leading-relaxed">{rev.comment}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteReview(rev.id)}
                    className="inline-flex items-center gap-1 self-start rounded-lg px-3 py-1.5 text-xs font-medium text-[#722F43] hover:bg-[#F6E6E6] shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'users' && (
            <div className="rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#EFE5D8]/60 text-xs text-[#6C5A54]">
                    <tr>
                      <th className="px-5 py-3.5 font-medium">Reader</th>
                      <th className="px-5 py-3.5 font-medium">Email</th>
                      <th className="px-5 py-3.5 font-medium text-right">Ratings</th>
                      <th className="px-5 py-3.5 font-medium text-right">Shelved Books</th>
                      <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#382A26]/8">
                    {overview.users.map((u) => (
                      <tr key={u.id} className="hover:bg-[#F7F0E6]/60">
                        <td className="px-5 py-3.5 font-medium text-[#382A26]">{u.name}</td>
                        <td className="px-5 py-3.5 text-[#6C5A54]">{u.email}</td>
                        <td className="px-5 py-3.5 text-right tabular-nums">{u.ratingsCount}</td>
                        <td className="px-5 py-3.5 text-right tabular-nums">{u.booksShelved}</td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u.id, u.name)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#722F43] hover:bg-[#F6E6E6]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add / Edit Book Modal */}
      {bookModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#382A26]/45 backdrop-blur-sm"
          onClick={() => setBookModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#382A26]/12 bg-[#FBF7F1] p-6 sm:p-8 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl font-semibold text-[#382A26]">
                {editingBookId ? 'Edit Volume' : 'Add New Volume'}
              </h2>
              <button
                type="button"
                onClick={() => setBookModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#6C5A54] hover:bg-[#EFE5D8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#382A26] mb-1">Title *</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full rounded-lg border border-[#382A26]/18 bg-[#F7F0E6] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#382A26] mb-1">Author *</label>
                  <input
                    required
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    className="w-full rounded-lg border border-[#382A26]/18 bg-[#F7F0E6] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#382A26] mb-1">Genre *</label>
                  <select
                    value={form.genre}
                    onChange={(e) => setForm({ ...form, genre: e.target.value })}
                    className="w-full rounded-lg border border-[#382A26]/18 bg-[#F7F0E6] px-3 py-2 text-sm"
                  >
                    {[
                      'Fantasy',
                      'Mystery',
                      'Science Fiction',
                      'Literary Fiction',
                      'Historical Fiction',
                      'Romance',
                      'Thriller',
                      'Magical Realism',
                      'Non-Fiction',
                    ].map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#382A26] mb-1">Year</label>
                  <input
                    type="number"
                    value={form.publicationYear}
                    onChange={(e) => setForm({ ...form, publicationYear: e.target.value })}
                    className="w-full rounded-lg border border-[#382A26]/18 bg-[#F7F0E6] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#382A26] mb-1">Pages</label>
                  <input
                    type="number"
                    value={form.pages}
                    onChange={(e) => setForm({ ...form, pages: e.target.value })}
                    className="w-full rounded-lg border border-[#382A26]/18 bg-[#F7F0E6] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#382A26] mb-1">Language</label>
                  <input
                    value={form.language}
                    onChange={(e) => setForm({ ...form, language: e.target.value })}
                    className="w-full rounded-lg border border-[#382A26]/18 bg-[#F7F0E6] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#382A26] mb-1">Reading Style</label>
                  <input
                    value={form.readingStyle}
                    onChange={(e) => setForm({ ...form, readingStyle: e.target.value })}
                    className="w-full rounded-lg border border-[#382A26]/18 bg-[#F7F0E6] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#382A26] mb-1">
                    Keywords (comma-separated)
                  </label>
                  <input
                    value={form.keywords}
                    onChange={(e) => setForm({ ...form, keywords: e.target.value })}
                    placeholder="found family, cozy, happy ending"
                    className="w-full rounded-lg border border-[#382A26]/18 bg-[#F7F0E6] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#382A26] mb-1">
                    Moods (comma-separated)
                  </label>
                  <input
                    value={form.moods}
                    onChange={(e) => setForm({ ...form, moods: e.target.value })}
                    placeholder="Heartwarming, Atmospheric"
                    className="w-full rounded-lg border border-[#382A26]/18 bg-[#F7F0E6] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#382A26] mb-1">Description *</label>
                <textarea
                  required
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-[#382A26]/18 bg-[#F7F0E6] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#382A26] mb-1">Editorial Summary</label>
                <textarea
                  rows={3}
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  className="w-full rounded-lg border border-[#382A26]/18 bg-[#F7F0E6] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs text-[#382A26]">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="accent-[#722F43]"
                  />
                  Feature on landing page highlights
                </label>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setBookModalOpen(false)}
                    className="rounded-lg px-4 py-2 text-sm text-[#6C5A54]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingBook}
                    className="rounded-lg bg-[#722F43] px-5 py-2 text-sm font-medium text-[#F7F0E6] hover:bg-[#5A2233] disabled:opacity-60"
                  >
                    {savingBook ? 'Saving...' : editingBookId ? 'Save Changes' : 'Add Volume'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
