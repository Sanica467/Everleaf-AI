import { Eye, Heart, Star } from 'lucide-react';
import type { Book } from '../types.ts';
import { BookCover } from './BookCover.tsx';

interface BookCardProps {
  book: Book;
  isFavorite?: boolean;
  onSelect: (book: Book) => void;
  onQuickView: (book: Book) => void;
  onToggleFavorite: (book: Book) => void;
  recommendationNote?: string;
  matchScore?: number;
}

export function BookCard({
  book,
  isFavorite = false,
  onSelect,
  onQuickView,
  onToggleFavorite,
  recommendationNote,
  matchScore,
}: BookCardProps) {
  return (
    <article className="group flex flex-col bg-[#FBF7F1] rounded-xl border border-[#382A26]/10 p-4 transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-[0_18px_36px_-18px_rgba(56,42,38,0.28)]">
      {/* Cover Frame */}
      <div className="relative">
        <button
          type="button"
          onClick={() => onSelect(book)}
          className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B9674B] rounded-lg"
          aria-label={`Open details for ${book.title}`}
        >
          <BookCover book={book} />
        </button>

        {/* Functional Affordance Controls on Cover */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(book);
            }}
            aria-label={isFavorite ? `Remove ${book.title} from favourites` : `Add ${book.title} to favourites`}
            className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm transition-colors duration-150 ${
              isFavorite
                ? 'bg-[#722F43] text-[#F7F0E6]'
                : 'bg-[#FBF7F1]/90 text-[#382A26] hover:bg-[#722F43] hover:text-[#F7F0E6]'
            }`}
          >
            <Heart className="h-4 w-4" fill={isFavorite ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(book);
            }}
            aria-label={`Quick view ${book.title}`}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FBF7F1]/90 text-[#382A26] backdrop-blur-sm opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-150 hover:bg-[#B9674B] hover:text-[#F7F0E6]"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Editorial Metadata & Title (Zero-Pill Discipline) */}
      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-[#6C5A54]">
          <span className="truncate">
            {book.genre}
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="tabular-nums">{book.publicationYear}</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 font-medium text-[#382A26] tabular-nums">
            <Star className="h-3.5 w-3.5 text-[#B9674B]" fill="#D5B77A" />
            {book.averageRating.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(book)}
          className="mt-1.5 text-left font-serif text-lg font-semibold leading-snug text-[#382A26] transition-colors hover:text-[#B9674B] line-clamp-2"
        >
          {book.title}
        </button>

        <p className="mt-0.5 text-xs text-[#6C5A54] truncate">{book.author}</p>

        {recommendationNote && (
          <div className="mt-3 pt-3 border-t border-[#382A26]/10">
            {typeof matchScore === 'number' && (
              <p className="text-[11px] font-medium text-[#74866A] tabular-nums mb-1">
                {matchScore}% Taste Match
              </p>
            )}
            <p className="text-xs leading-relaxed text-[#6C5A54] line-clamp-2">
              {recommendationNote}
            </p>
          </div>
        )}

        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelect(book)}
            className="text-xs font-medium text-[#722F43] hover:text-[#B9674B] transition-colors whitespace-nowrap"
          >
            Read details
          </button>
          <button
            type="button"
            onClick={() => onQuickView(book)}
            className="text-xs text-[#6C5A54] hover:text-[#382A26] transition-colors whitespace-nowrap"
          >
            Quick view
          </button>
        </div>
      </div>
    </article>
  );
}
