import { BookOpen, Clock, Heart, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api.ts';
import { BookCover } from '../components/BookCover.tsx';
import type { Book, HistoryItem, LibraryEntry, PublicUser, ReadingStatus } from '../types.ts';

interface MyLibraryPageProps {
  user: PublicUser | null;
  onSelectBook: (book: Book) => void;
  onOpenAuth: () => void;
  onLibraryChanged: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

type ShelfTab = 'want_to_read' | 'currently_reading' | 'completed' | 'favorites' | 'history';

export function MyLibraryPage({
  user,
  onSelectBook,
  onOpenAuth,
  onLibraryChanged,
  onNotify,
}: MyLibraryPageProps) {
  const [tab, setTab] = useState<ShelfTab>('currently_reading');
  const [items, setItems] = useState<LibraryEntry[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [reviewingBookId, setReviewingBookId] = useState<string | null>(null);
  const [reviewDraft, setReviewDraft] = useState('');
  const [reviewScore, setReviewScore] = useState(5);

  const loadLibrary = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.getLibrary();
      setItems(res.items);
      setHistory(res.history);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to load library.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLibrary();
  }, [user?.id]);

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-20 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFE5D8] text-[#722F43]">
          <BookOpen className="h-6 w-6" />
        </span>
        <h1 className="mt-5 font-serif text-4xl font-semibold text-[#382A26]">
          Your Personal Reading Room
        </h1>
        <p className="mt-3 text-base text-[#6C5A54]">
          Sign in or create a free reader account to organize Want to Read, Currently Reading,
          Completed, and Favourites shelves—and track every story you finish.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-7 rounded-xl bg-[#722F43] px-6 py-3 text-sm font-medium text-[#F7F0E6] hover:bg-[#5A2233] transition-colors"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  const shelves: Record<Exclude<ShelfTab, 'history'>, LibraryEntry[]> = {
    want_to_read: items.filter((i) => i.status === 'want_to_read'),
    currently_reading: items.filter((i) => i.status === 'currently_reading'),
    completed: items.filter((i) => i.status === 'completed'),
    favorites: items.filter((i) => i.isFavorite),
  };

  const handleStatusUpdate = async (bookId: string, status: ReadingStatus) => {
    try {
      await api.updateLibraryEntry(bookId, { status });
      await loadLibrary();
      onLibraryChanged();
      onNotify('Reading status updated.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    }
  };

  const handleProgressChange = async (bookId: string, progressPercent: number) => {
    setItems((prev) =>
      prev.map((item) => (item.bookId === bookId ? { ...item, progressPercent } : item))
    );
    try {
      await api.updateLibraryEntry(bookId, { progressPercent });
      if (progressPercent === 100) {
        await loadLibrary();
        onLibraryChanged();
        onNotify('Congratulations on finishing this book!', 'success');
      }
    } catch {
      await loadLibrary();
    }
  };

  const handleRemove = async (bookId: string) => {
    try {
      await api.removeLibraryEntry(bookId);
      await loadLibrary();
      onLibraryChanged();
      onNotify('Removed from your library.', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to remove book.', 'error');
    }
  };

  const handleRate = async (bookId: string, score: number) => {
    try {
      await api.rateBook(bookId, score);
      await loadLibrary();
      onLibraryChanged();
      onNotify(`Saved ${score}-star rating.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save rating.', 'error');
    }
  };

  const handlePostReview = async (bookId: string) => {
    if (!reviewDraft.trim()) return;
    try {
      await api.submitReview(bookId, reviewScore, reviewDraft.trim());
      setReviewingBookId(null);
      setReviewDraft('');
      await loadLibrary();
      onLibraryChanged();
      onNotify('Review published!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not publish review.', 'error');
    }
  };

  const tabs: Array<{ id: ShelfTab; label: string; count: number }> = [
    { id: 'want_to_read', label: 'Want to Read', count: shelves.want_to_read.length },
    { id: 'currently_reading', label: 'Currently Reading', count: shelves.currently_reading.length },
    { id: 'completed', label: 'Completed', count: shelves.completed.length },
    { id: 'favorites', label: 'Favourites', count: shelves.favorites.length },
    { id: 'history', label: 'Reading History', count: history.length },
  ];

  const activeEntries = tab === 'history' ? [] : shelves[tab];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#B9674B]">
          Personal Shelves
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-semibold text-[#382A26]">
          My Library
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#6C5A54]">
          Organize your reading queue, track chapter progress, rate finished books, and revisit your
          reading journal.
        </p>
      </div>

      {/* Shelf Selector Bar */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#382A26]/12 pb-3">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap tabular-nums ${
                active
                  ? 'bg-[#722F43] text-[#F7F0E6]'
                  : 'bg-[#FBF7F1] text-[#6C5A54] border border-[#382A26]/10 hover:text-[#382A26]'
              }`}
            >
              {t.label} ({t.count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-44 rounded-2xl bg-[#EFE5D8] animate-pulse" />
          ))}
        </div>
      ) : tab === 'history' ? (
        <div className="mt-8 space-y-3">
          {history.length === 0 ? (
            <div className="rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] p-10 text-center text-sm text-[#6C5A54]">
              Your reading history will appear here as you explore, rate, and complete books.
            </div>
          ) : (
            history.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-[#382A26]/10 bg-[#FBF7F1] px-5 py-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <Clock className="h-4 w-4 shrink-0 text-[#B9674B]" />
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => h.book && onSelectBook(h.book)}
                      className="font-serif text-base font-semibold text-[#382A26] hover:text-[#B9674B] truncate block text-left"
                    >
                      {h.book?.title}
                    </button>
                    <p className="text-xs text-[#6C5A54]">
                      {h.book?.author} · Action: <span className="capitalize">{h.action}</span>
                    </p>
                  </div>
                </div>
                <span className="text-xs text-[#6C5A54] shrink-0 tabular-nums">
                  {new Date(h.timestamp).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
            ))
          )}
        </div>
      ) : activeEntries.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] p-12 text-center">
          <h3 className="font-serif text-2xl font-semibold text-[#382A26]">
            This shelf is waiting for its next volume
          </h3>
          <p className="mt-2 text-sm text-[#6C5A54]">
            Browse Discover or Recommendations to add books here.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {activeEntries.map((entry) => {
            const book = entry.book;
            if (!book) return null;
            return (
              <div
                key={entry.id}
                className="flex flex-col sm:flex-row gap-5 rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] p-5"
              >
                <button
                  type="button"
                  onClick={() => onSelectBook(book)}
                  className="w-28 shrink-0 self-start"
                >
                  <BookCover book={book} size="sm" />
                </button>

                <div className="flex-1 min-w-0 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectBook(book)}
                        className="text-left font-serif text-xl font-semibold text-[#382A26] hover:text-[#B9674B] line-clamp-1"
                      >
                        {book.title}
                      </button>
                      <p className="text-xs text-[#6C5A54]">
                        {book.author} · {book.genre} · {book.pages} pages
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(book.id)}
                      aria-label={`Remove ${book.title} from library`}
                      className="text-[#6C5A54] hover:text-[#722F43] p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Status selector */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Update status for ${book.title}`}
                      value={entry.status ?? ''}
                      onChange={(e) =>
                        e.target.value &&
                        handleStatusUpdate(book.id, e.target.value as ReadingStatus)
                      }
                      className="rounded-lg border border-[#382A26]/15 bg-[#F7F0E6] px-2.5 py-1.5 text-xs text-[#382A26]"
                    >
                      <option value="">No shelf status</option>
                      <option value="want_to_read">Want to Read</option>
                      <option value="currently_reading">Currently Reading</option>
                      <option value="completed">Completed</option>
                    </select>

                    {entry.isFavorite && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#722F43]">
                        <Heart className="h-3.5 w-3.5" fill="currentColor" />
                        Favourite
                      </span>
                    )}
                  </div>

                  {/* Progress Slider for Currently Reading */}
                  {entry.status === 'currently_reading' && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs text-[#6C5A54] mb-1">
                        <span>Reading progress</span>
                        <span className="font-medium text-[#382A26] tabular-nums">
                          {entry.progressPercent}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={entry.progressPercent}
                        onChange={(e) => handleProgressChange(book.id, Number(e.target.value))}
                        className="w-full accent-[#74866A]"
                      />
                    </div>
                  )}

                  {/* Inline Rating & Review for Completed / Favourites */}
                  {(entry.status === 'completed' || entry.isFavorite) && (
                    <div className="mt-4 pt-3 border-t border-[#382A26]/10">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => handleRate(book.id, star)}
                              aria-label={`Rate ${book.title} ${star} stars`}
                              className="p-0.5"
                            >
                              <Star
                                className="h-4 w-4 text-[#B9674B]"
                                fill={(entry.userRating ?? 0) >= star ? '#D5B77A' : 'none'}
                              />
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setReviewingBookId(reviewingBookId === book.id ? null : book.id);
                            setReviewScore(entry.userRating ?? 5);
                          }}
                          className="text-xs font-medium text-[#722F43] hover:text-[#B9674B]"
                        >
                          {reviewingBookId === book.id ? 'Cancel review' : 'Write a review'}
                        </button>
                      </div>

                      {reviewingBookId === book.id && (
                        <div className="mt-3 space-y-2">
                          <textarea
                            rows={2}
                            value={reviewDraft}
                            onChange={(e) => setReviewDraft(e.target.value)}
                            placeholder="Share a quick reflection..."
                            className="w-full rounded-lg border border-[#382A26]/15 bg-[#F7F0E6] px-3 py-2 text-xs text-[#382A26] focus:border-[#B9674B] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handlePostReview(book.id)}
                            className="rounded-lg bg-[#B9674B] px-3.5 py-1.5 text-xs font-medium text-[#F7F0E6] hover:bg-[#9D5238]"
                          >
                            Post Review
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
