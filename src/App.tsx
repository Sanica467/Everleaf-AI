import { BookOpen } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, setReaderToken } from './api.ts';
import { AskBookWise } from './components/AskBookWise.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { Navbar } from './components/Navbar.tsx';
import { OnboardingModal } from './components/OnboardingModal.tsx';
import { QuickViewModal } from './components/QuickViewModal.tsx';
import { ToastContainer } from './components/ToastContainer.tsx';
import { AdminPanelPage } from './pages/AdminPanelPage.tsx';
import { BookDetailPage } from './pages/BookDetailPage.tsx';
import { DiscoverPage } from './pages/DiscoverPage.tsx';
import { GenresPage } from './pages/GenresPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { MyLibraryPage } from './pages/MyLibraryPage.tsx';
import { RecommendationsPage } from './pages/RecommendationsPage.tsx';
import { UserDashboardPage } from './pages/UserDashboardPage.tsx';
import type {
  Book,
  BooksMeta,
  LibraryEntry,
  PageRoute,
  PublicUser,
  RecommendationItem,
  ToastItem,
  UserPreferences,
} from './types.ts';

export default function App() {
  const [page, setPage] = useState<PageRoute>('home');
  const [previousPage, setPreviousPage] = useState<PageRoute>('discover');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);

  // Catalog & ML state
  const [books, setBooks] = useState<Book[]>([]);
  const [meta, setMeta] = useState<BooksMeta | null>(null);
  const [landingRecs, setLandingRecs] = useState<RecommendationItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Discover pre-filters
  const [discoverQuery, setDiscoverQuery] = useState('');
  const [discoverGenre, setDiscoverGenre] = useState('All');
  const [discoverAuthor, setDiscoverAuthor] = useState('');

  // Auth, preferences & personal library
  const [user, setUser] = useState<PublicUser | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [libraryItems, setLibraryItems] = useState<LibraryEntry[]>([]);

  // Modals & Toasts
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [quickViewBook, setQuickViewBook] = useState<Book | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, tone: 'success' | 'info' | 'error' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadCatalogAndRecs = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [booksRes, metaRes, recsRes] = await Promise.all([
        api.getBooks({ sort: 'popularity' }),
        api.getBooksMeta(),
        api.getRecommendations('hybrid', 4),
      ]);
      setBooks(booksRes.books);
      setMeta(metaRes);
      setLandingRecs(recsRes.items);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load Everleaf catalog.', 'error');
    } finally {
      setLoadingCatalog(false);
    }
  }, [notify]);

  const loadUserLibrary = useCallback(async () => {
    if (!user) {
      setLibraryItems([]);
      return;
    }
    try {
      const res = await api.getLibrary();
      setLibraryItems(res.items);
    } catch {
      // ignore silent sync error
    }
  }, [user]);

  useEffect(() => {
    loadCatalogAndRecs();
  }, [loadCatalogAndRecs, user?.id, refreshKey]);

  useEffect(() => {
    loadUserLibrary();
  }, [loadUserLibrary, refreshKey]);

  const favoriteIds = useMemo(
    () => new Set(libraryItems.filter((i) => i.isFavorite).map((i) => i.bookId)),
    [libraryItems]
  );

  const navigate = (nextPage: PageRoute) => {
    if (nextPage !== 'book') {
      setPreviousPage(nextPage);
    }
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectBook = (book: Book) => {
    if (page !== 'book') setPreviousPage(page);
    setSelectedBookId(book.id);
    setPage('book');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchFromLanding = (q: string) => {
    setDiscoverQuery(q);
    setDiscoverGenre('All');
    setDiscoverAuthor('');
    navigate('discover');
  };

  const handleFilterByGenre = (genre: string) => {
    setDiscoverQuery('');
    setDiscoverGenre(genre);
    setDiscoverAuthor('');
    navigate('discover');
  };

  const handleFilterByAuthor = (author: string) => {
    setDiscoverQuery('');
    setDiscoverGenre('All');
    setDiscoverAuthor(author);
    navigate('discover');
  };

  const handleOpenAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (payload: {
    token: string;
    user: PublicUser;
    preferences: UserPreferences | null;
    isNewRegistration: boolean;
  }) => {
    setReaderToken(payload.token);
    setUser(payload.user);
    setPreferences(payload.preferences);
    setAuthModalOpen(false);
    setRefreshKey((k) => k + 1);
    notify(`Welcome to Everleaf AI, ${payload.user.name.split(' ')[0]}!`, 'success');
    if (payload.isNewRegistration || !payload.user.onboarded) {
      setOnboardingOpen(true);
    }
  };

  const handleLogout = () => {
    setReaderToken(null);
    setUser(null);
    setPreferences(null);
    setLibraryItems([]);
    setRefreshKey((k) => k + 1);
    notify('You have signed out.', 'info');
    if (page === 'dashboard' || page === 'library') {
      navigate('home');
    }
  };

  const handleToggleFavorite = async (book: Book) => {
    if (!user) {
      handleOpenAuth('login');
      notify('Sign in to save favourite books and personalize recommendations.', 'info');
      return;
    }
    const nextFav = !favoriteIds.has(book.id);
    try {
      await api.updateLibraryEntry(book.id, { isFavorite: nextFav });
      setRefreshKey((k) => k + 1);
      notify(
        nextFav ? `Added "${book.title}" to Favourites.` : `Removed "${book.title}" from Favourites.`,
        nextFav ? 'success' : 'info'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update favourite.', 'error');
    }
  };

  const handleAddWantToRead = async (book: Book) => {
    if (!user) {
      handleOpenAuth('login');
      notify('Sign in to add books to your reading shelves.', 'info');
      return;
    }
    try {
      await api.updateLibraryEntry(book.id, { status: 'want_to_read' });
      setRefreshKey((k) => k + 1);
      notify(`Saved "${book.title}" to Want to Read.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update shelf.', 'error');
    }
  };

  const handleOnboardingSaved = (savedPrefs: UserPreferences) => {
    setPreferences(savedPrefs);
    setOnboardingOpen(false);
    setRefreshKey((k) => k + 1);
    notify('Taste profile saved! Your personalized recommendations are ready.', 'success');
    navigate('recommendations');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F0E6] text-[#382A26]">
      <Navbar
        currentPage={page}
        onNavigate={(next) => {
          if (next === 'discover') {
            setDiscoverQuery('');
            setDiscoverGenre('All');
            setDiscoverAuthor('');
          }
          navigate(next);
        }}
        user={user}
        onOpenAuth={handleOpenAuth}
        onOpenOnboarding={() => setOnboardingOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={page === 'book' ? `book-${selectedBookId}` : page}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            {page === 'home' && (
              <LandingPage
                books={books}
                meta={meta}
                recommendations={landingRecs}
                favoriteIds={favoriteIds}
                loading={loadingCatalog}
                onNavigate={navigate}
                onSearchSubmit={handleSearchFromLanding}
                onFilterByGenre={handleFilterByGenre}
                onFilterByAuthor={handleFilterByAuthor}
                onSelectBook={handleSelectBook}
                onQuickView={setQuickViewBook}
                onToggleFavorite={handleToggleFavorite}
              />
            )}

            {page === 'discover' && (
              <DiscoverPage
                meta={meta}
                initialQuery={discoverQuery}
                initialGenre={discoverGenre}
                initialAuthor={discoverAuthor}
                favoriteIds={favoriteIds}
                onSelectBook={handleSelectBook}
                onQuickView={setQuickViewBook}
                onToggleFavorite={handleToggleFavorite}
              />
            )}

            {page === 'genres' && (
              <GenresPage
                meta={meta}
                books={books}
                onFilterByGenre={handleFilterByGenre}
                onSelectBook={handleSelectBook}
              />
            )}

            {page === 'recommendations' && (
              <RecommendationsPage
                user={user}
                favoriteIds={favoriteIds}
                refreshKey={refreshKey}
                onSelectBook={handleSelectBook}
                onQuickView={setQuickViewBook}
                onToggleFavorite={handleToggleFavorite}
                onOpenOnboarding={() => setOnboardingOpen(true)}
                onOpenAuth={() => handleOpenAuth('register')}
              />
            )}

            {page === 'library' && (
              <MyLibraryPage
                user={user}
                onSelectBook={handleSelectBook}
                onOpenAuth={() => handleOpenAuth('login')}
                onLibraryChanged={() => setRefreshKey((k) => k + 1)}
                onNotify={notify}
              />
            )}

            {page === 'dashboard' && (
              <UserDashboardPage
                user={user}
                favoriteIds={favoriteIds}
                refreshKey={refreshKey}
                onSelectBook={handleSelectBook}
                onQuickView={setQuickViewBook}
                onToggleFavorite={handleToggleFavorite}
                onNavigate={navigate}
                onOpenOnboarding={() => setOnboardingOpen(true)}
                onOpenAuth={() => handleOpenAuth('login')}
              />
            )}

            {page === 'book' && selectedBookId && (
              <BookDetailPage
                bookId={selectedBookId}
                user={user}
                favoriteIds={favoriteIds}
                onBack={() => navigate(previousPage)}
                onSelectBook={handleSelectBook}
                onQuickView={setQuickViewBook}
                onToggleFavorite={handleToggleFavorite}
                onLibraryUpdated={() => setRefreshKey((k) => k + 1)}
                onRequireAuth={() => handleOpenAuth('login')}
                onNotify={notify}
              />
            )}

            {page === 'admin' && (
              <AdminPanelPage
                onCatalogMutated={() => setRefreshKey((k) => k + 1)}
                onNotify={notify}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Clean Editorial Footer */}
      <footer className="border-t border-[#382A26]/12 bg-[#EFE5D8]/75 mt-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5">
              <div className="inline-flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#722F43] text-[#F7F0E6]">
                  <BookOpen className="h-4 w-4" />
                </span>
                <span className="font-serif text-xl font-semibold text-[#382A26]">
                  Everleaf <span className="italic font-normal text-[#B9674B]">AI</span>
                </span>
              </div>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#6C5A54]">
                Every great story begins with a recommendation. A warm editorial library combining
                TF-IDF similarity, collaborative reader matching, and Ask BookWise.
              </p>
            </div>

            <div className="md:col-span-4 grid grid-cols-2 gap-4 text-sm">
              <div className="space-y-2.5">
                <p className="font-serif font-semibold text-[#382A26]">Explore</p>
                <button
                  type="button"
                  onClick={() => navigate('discover')}
                  className="block text-[#6C5A54] hover:text-[#B9674B]"
                >
                  Discover Books
                </button>
                <button
                  type="button"
                  onClick={() => navigate('genres')}
                  className="block text-[#6C5A54] hover:text-[#B9674B]"
                >
                  Browse Genres
                </button>
                <button
                  type="button"
                  onClick={() => navigate('recommendations')}
                  className="block text-[#6C5A54] hover:text-[#B9674B]"
                >
                  AI Recommendations
                </button>
              </div>
              <div className="space-y-2.5">
                <p className="font-serif font-semibold text-[#382A26]">Your Space</p>
                <button
                  type="button"
                  onClick={() => navigate('library')}
                  className="block text-[#6C5A54] hover:text-[#B9674B]"
                >
                  My Library
                </button>
                <button
                  type="button"
                  onClick={() => navigate('dashboard')}
                  className="block text-[#6C5A54] hover:text-[#B9674B]"
                >
                  Reader Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className="block text-[#6C5A54] hover:text-[#B9674B]"
                >
                  Admin Panel
                </button>
              </div>
            </div>

            <div className="md:col-span-3 md:text-right text-xs text-[#6C5A54] space-y-1.5">
              <p className="font-serif italic text-sm text-[#382A26]">
                “A room without books is like a body without a soul.”
              </p>
              <p>© {new Date().getFullYear()} Everleaf AI Digital Library</p>
            </div>
          </div>
        </div>
      </footer>

      {/* Modals, Floating Ask BookWise & Toasts */}
      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <OnboardingModal
        open={onboardingOpen}
        meta={meta}
        books={books}
        initialPreferences={preferences}
        onClose={() => setOnboardingOpen(false)}
        onSaved={handleOnboardingSaved}
      />

      <QuickViewModal
        book={quickViewBook}
        isFavorite={quickViewBook ? favoriteIds.has(quickViewBook.id) : false}
        onClose={() => setQuickViewBook(null)}
        onViewFull={handleSelectBook}
        onToggleFavorite={handleToggleFavorite}
        onAddToWantToRead={handleAddWantToRead}
      />

      <AskBookWise onSelectBook={handleSelectBook} onAddWantToRead={handleAddWantToRead} />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
