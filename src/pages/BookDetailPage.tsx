import {
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Heart,
  Star,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api.ts';
import { BookCard } from '../components/BookCard.tsx';
import { BookCover } from '../components/BookCover.tsx';
import type {
  Book,
  LibraryEntry,
  PublicUser,
  ReadingStatus,
  RecommendationItem,
  Review,
} from '../types.ts';

interface BookDetailPageProps {
  bookId: string;
  user: PublicUser | null;
  favoriteIds: Set<string>;
  onBack: () => void;
  onSelectBook: (book: Book) => void;
  onQuickView: (book: Book) => void;
  onToggleFavorite: (book: Book) => void;
  onLibraryUpdated: () => void;
  onRequireAuth: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

export function BookDetailPage({
  bookId,
  user,
  favoriteIds,
  onBack,
  onSelectBook,
  onQuickView,
  onToggleFavorite,
  onLibraryUpdated,
  onRequireAuth,
  onNotify,
}: BookDetailPageProps) {
  const [book, setBook] = useState<Book | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [similar, setSimilar] = useState<RecommendationItem[]>([]);
  const [entry, setEntry] = useState<LibraryEntry | null>(null);
  const [userRating, setUserRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getBookDetail(bookId)
      .then((res) => {
        if (!active) return;
        setBook(res.book);
        setReviews(res.reviews);
        setSimilar(res.similar);
        setEntry(res.userLibraryEntry);
        setUserRating(res.userRating ?? 0);
        setReviewRating(res.userRating ?? 5);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load book.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bookId, user?.id]);

  const handleStatusChange = async (status: ReadingStatus) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!book) return;
    try {
      const nextStatus = entry?.status === status ? null : status;
      const res = await api.updateLibraryEntry(book.id, { status: nextStatus });
      setEntry(res.entry);
      onLibraryUpdated();
      const label =
        nextStatus === 'want_to_read'
          ? 'Added to Want to Read.'
          : nextStatus === 'currently_reading'
          ? 'Marked as Currently Reading.'
          : nextStatus === 'completed'
          ? 'Marked as Completed!'
          : 'Removed from reading shelf.';
      onNotify(label, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update shelf.', 'error');
    }
  };

  const handleToggleFavLocal = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!book) return;
    try {
      const nextFav = !(entry?.isFavorite ?? favoriteIds.has(book.id));
      const res = await api.updateLibraryEntry(book.id, { isFavorite: nextFav });
      setEntry(res.entry);
      onLibraryUpdated();
      onNotify(nextFav ? 'Saved to Favourites.' : 'Removed from Favourites.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update favourite.', 'error');
    }
  };

  const handleRate = async (score: number) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!book) return;
    try {
      const res = await api.rateBook(book.id, score);
      setBook(res.book);
      setUserRating(res.userRating);
      setReviewRating(res.userRating);
      onLibraryUpdated();
      onNotify(`Rated "${book.title}" ${score} out of 5 stars.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not save rating.', 'error');
    }
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!book || !reviewText.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await api.submitReview(book.id, reviewRating, reviewText.trim());
      setReviews((prev) => [res.review, ...prev]);
      setBook(res.book);
      setUserRating(reviewRating);
      setReviewText('');
      onLibraryUpdated();
      onNotify('Your review has been published.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not post review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-4 aspect-[3/4] rounded-xl bg-[#EFE5D8] animate-pulse" />
          <div className="md:col-span-8 space-y-4">
            <div className="h-10 w-3/4 rounded bg-[#EFE5D8] animate-pulse" />
            <div className="h-5 w-1/3 rounded bg-[#EFE5D8] animate-pulse" />
            <div className="h-32 w-full rounded bg-[#EFE5D8] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h2 className="font-serif text-3xl text-[#382A26]">Volume unavailable</h2>
        <p className="mt-2 text-sm text-[#6C5A54]">{error ?? 'This book could not be located.'}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 rounded-lg bg-[#B9674B] px-5 py-2.5 text-sm font-medium text-[#F7F0E6]"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  const isFav = entry?.isFavorite ?? favoriteIds.has(book.id);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#6C5A54] hover:text-[#382A26] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to library
      </button>

      {/* Main Museum-Editorial Book Showcase */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Cover & Shelf Controls */}
        <div className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="mx-auto max-w-xs lg:max-w-none">
            <BookCover book={book} size="lg" />
          </div>

          {/* Reading Status Controls */}
          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={handleToggleFavLocal}
              className={`flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
                isFav
                  ? 'border-[#722F43] bg-[#722F43] text-[#F7F0E6]'
                  : 'border-[#382A26]/20 bg-[#FBF7F1] text-[#382A26] hover:border-[#722F43] hover:text-[#722F43]'
              }`}
            >
              <Heart className="h-4 w-4" fill={isFav ? 'currentColor' : 'none'} />
              {isFav ? 'In Your Favourites' : 'Add to Favourites'}
            </button>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleStatusChange('want_to_read')}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-medium transition-colors ${
                  entry?.status === 'want_to_read'
                    ? 'border-[#B9674B] bg-[#B9674B] text-[#F7F0E6]'
                    : 'border-[#382A26]/15 bg-[#FBF7F1] text-[#382A26] hover:border-[#B9674B]'
                }`}
              >
                {entry?.status === 'want_to_read' ? (
                  <BookmarkCheck className="h-4 w-4" />
                ) : (
                  <BookmarkPlus className="h-4 w-4" />
                )}
                <span>Want to Read</span>
              </button>

              <button
                type="button"
                onClick={() => handleStatusChange('currently_reading')}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-medium transition-colors ${
                  entry?.status === 'currently_reading'
                    ? 'border-[#74866A] bg-[#74866A] text-[#F7F0E6]'
                    : 'border-[#382A26]/15 bg-[#FBF7F1] text-[#382A26] hover:border-[#74866A]'
                }`}
              >
                <BookOpen className="h-4 w-4" />
                <span>Reading</span>
              </button>

              <button
                type="button"
                onClick={() => handleStatusChange('completed')}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-medium transition-colors ${
                  entry?.status === 'completed'
                    ? 'border-[#382A26] bg-[#382A26] text-[#F7F0E6]'
                    : 'border-[#382A26]/15 bg-[#FBF7F1] text-[#382A26] hover:border-[#382A26]'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Completed</span>
              </button>
            </div>
          </div>

          {/* Interactive Rating Box */}
          <div className="mt-5 rounded-xl border border-[#382A26]/10 bg-[#FBF7F1] p-4 text-center">
            <p className="text-xs font-medium text-[#6C5A54]">
              {userRating > 0 ? `Your Rating: ${userRating} / 5` : 'Rate this volume'}
            </p>
            <div className="mt-2 flex items-center justify-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = (hoverRating || userRating) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => handleRate(star)}
                    className="p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      className="h-6 w-6 text-[#B9674B]"
                      fill={filled ? '#D5B77A' : 'none'}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Editorial Details, Summary & Reviews */}
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6C5A54]">
            <span className="font-medium text-[#B9674B]">{book.genre}</span>
            <span aria-hidden="true">·</span>
            <span>{book.subgenres.join(' / ')}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{book.publicationYear}</span>
            <span aria-hidden="true">·</span>
            <span>{book.language}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{book.pages} pages</span>
          </div>

          <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-semibold leading-tight text-[#382A26]">
            {book.title}
          </h1>
          <p className="mt-2 font-serif italic text-xl text-[#6C5A54]">by {book.author}</p>

          {/* Rating Summary Strip */}
          <div className="mt-6 flex flex-wrap items-center gap-6 pb-6 border-b border-[#382A26]/12">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className="h-4 w-4 text-[#B9674B]"
                    fill={n <= Math.round(book.averageRating) ? '#D5B77A' : 'none'}
                  />
                ))}
              </div>
              <span className="text-lg font-semibold text-[#382A26] tabular-nums">
                {book.averageRating.toFixed(2)}
              </span>
              <span className="text-xs text-[#6C5A54] tabular-nums">
                ({book.ratingsCount} {book.ratingsCount === 1 ? 'rating' : 'ratings'} ·{' '}
                {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
              </span>
            </div>
          </div>

          {/* Editorial Description & Summary */}
          <div className="mt-7 max-w-2xl space-y-5">
            <p className="text-base sm:text-lg leading-relaxed text-[#382A26] first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-none first-letter:text-[#722F43]">
              {book.description}
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-[#6C5A54]">{book.summary}</p>
          </div>

          {/* Structured Edition Metadata (Accession Definition List) */}
          <dl className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-[#382A26]/12 py-5 text-sm">
            <div>
              <dt className="text-xs text-[#6C5A54]">Reading Style</dt>
              <dd className="mt-1 font-medium text-[#382A26]">{book.readingStyle}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#6C5A54]">Atmosphere</dt>
              <dd className="mt-1 font-medium text-[#382A26]">{book.moods.join(', ')}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#6C5A54]">Language</dt>
              <dd className="mt-1 font-medium text-[#382A26]">{book.language}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#6C5A54]">First Published</dt>
              <dd className="mt-1 font-medium text-[#382A26] tabular-nums">
                {book.publicationYear}
              </dd>
            </div>
          </dl>

          {/* Community Reviews */}
          <section className="mt-12">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#382A26]">
              Reader Reviews
            </h2>

            {/* Review Form */}
            <form
              onSubmit={handleSubmitReview}
              className="mt-5 rounded-2xl border border-[#382A26]/12 bg-[#FBF7F1] p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-medium text-[#382A26]">
                  {user ? `Share your thoughts as ${user.name}` : 'Sign in to leave a review'}
                </p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Select ${star} stars for review`}
                      className="p-0.5"
                    >
                      <Star
                        className="h-4 w-4 text-[#B9674B]"
                        fill={star <= reviewRating ? '#D5B77A' : 'none'}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={3}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="What lingered with you after the final chapter?"
                className="mt-3 w-full rounded-xl border border-[#382A26]/15 bg-[#F7F0E6] px-4 py-3 text-sm text-[#382A26] placeholder:text-[#6C5A54]/70 focus:border-[#B9674B] focus:outline-none"
              />

              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-lg bg-[#722F43] px-5 py-2.5 text-xs font-medium text-[#F7F0E6] hover:bg-[#5A2233] disabled:opacity-60 transition-colors"
                >
                  {submittingReview ? 'Publishing...' : user ? 'Publish Review' : 'Sign In to Review'}
                </button>
              </div>
            </form>

            {/* Reviews List */}
            <div className="mt-6 space-y-4">
              {reviews.length === 0 ? (
                <p className="text-sm text-[#6C5A54] italic">
                  No reviews yet. Be the first reader to share a reflection.
                </p>
              ) : (
                reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-xl border border-[#382A26]/10 bg-[#FBF7F1] p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-sm text-[#382A26]">{rev.userName}</p>
                        <p className="text-xs text-[#6C5A54]">
                          {new Date(rev.createdAt).toLocaleDateString('en-US', {
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#382A26] tabular-nums">
                        <Star className="h-3.5 w-3.5 text-[#B9674B]" fill="#D5B77A" />
                        {rev.rating}.0
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[#382A26]/90">{rev.comment}</p>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Similar Books (TF-IDF Cosine Similarity) */}
      {similar.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#382A26]/12">
          <div className="mb-8">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#74866A]">
              TF-IDF Content Similarity
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#382A26]">
              Similar Books You May Enjoy
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {similar.map((item) => (
              <BookCard
                key={item.book.id}
                book={item.book}
                isFavorite={favoriteIds.has(item.book.id)}
                onSelect={onSelectBook}
                onQuickView={onQuickView}
                onToggleFavorite={onToggleFavorite}
                recommendationNote={item.reason}
                matchScore={item.score}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
