import { BookmarkPlus, Heart, Star, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Book } from '../types.ts';
import { BookCover } from './BookCover.tsx';

interface QuickViewModalProps {
  book: Book | null;
  isFavorite: boolean;
  onClose: () => void;
  onViewFull: (book: Book) => void;
  onToggleFavorite: (book: Book) => void;
  onAddToWantToRead: (book: Book) => void;
}

export function QuickViewModal({
  book,
  isFavorite,
  onClose,
  onViewFull,
  onToggleFavorite,
  onAddToWantToRead,
}: QuickViewModalProps) {
  return (
    <AnimatePresence>
      {book && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-view-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#382A26]/45 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl rounded-2xl border border-[#382A26]/12 bg-[#FBF7F1] p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick view"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-[#6C5A54] hover:bg-[#EFE5D8] hover:text-[#382A26] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-6 sm:gap-8 items-start">
              <div className="mx-auto w-44 sm:w-full">
                <BookCover book={book} />
              </div>

              <div>
                <p className="text-xs text-[#6C5A54]">
                  {book.genre}
                  <span className="mx-1.5">·</span>
                  <span className="tabular-nums">{book.publicationYear}</span>
                  <span className="mx-1.5">·</span>
                  <span>{book.language}</span>
                  <span className="mx-1.5">·</span>
                  <span className="tabular-nums">{book.pages} pages</span>
                </p>

                <h3
                  id="quick-view-title"
                  className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-[#382A26] leading-tight"
                >
                  {book.title}
                </h3>
                <p className="mt-1 text-sm text-[#6C5A54]">by {book.author}</p>

                <div className="mt-3 flex items-center gap-2 text-sm text-[#382A26] tabular-nums">
                  <Star className="h-4 w-4 text-[#B9674B]" fill="#D5B77A" />
                  <span className="font-semibold">{book.averageRating.toFixed(1)}</span>
                  <span className="text-[#6C5A54]">
                    ({book.ratingsCount} {book.ratingsCount === 1 ? 'rating' : 'ratings'})
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#382A26]/90">
                  {book.description}
                </p>

                <p className="mt-3 text-xs text-[#6C5A54]">
                  Reading style: <span className="text-[#382A26] font-medium">{book.readingStyle}</span>
                  <span className="mx-2">·</span>
                  Atmosphere: <span className="text-[#382A26]">{book.moods.join(', ')}</span>
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewFull(book);
                    }}
                    className="rounded-lg bg-[#B9674B] px-4 py-2.5 text-sm font-medium text-[#F7F0E6] hover:bg-[#9D5238] transition-colors whitespace-nowrap"
                  >
                    View Full Details
                  </button>

                  <button
                    type="button"
                    onClick={() => onAddToWantToRead(book)}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#382A26]/20 bg-[#F7F0E6] px-4 py-2.5 text-sm font-medium text-[#382A26] hover:border-[#74866A] hover:text-[#74866A] transition-colors whitespace-nowrap"
                  >
                    <BookmarkPlus className="h-4 w-4" />
                    Want to Read
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(book)}
                    aria-label={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                      isFavorite
                        ? 'border-[#722F43] bg-[#722F43] text-[#F7F0E6]'
                        : 'border-[#382A26]/20 text-[#382A26] hover:border-[#722F43] hover:text-[#722F43]'
                    }`}
                  >
                    <Heart className="h-4 w-4" fill={isFavorite ? 'currentColor' : 'none'} />
                    {isFavorite ? 'Favourited' : 'Favourite'}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
