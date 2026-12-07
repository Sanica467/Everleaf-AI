import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api.ts';
import { BookCard } from '../components/BookCard.tsx';
import type { Book, BooksMeta } from '../types.ts';

interface DiscoverPageProps {
  meta: BooksMeta | null;
  initialQuery?: string;
  initialGenre?: string;
  initialAuthor?: string;
  favoriteIds: Set<string>;
  onSelectBook: (book: Book) => void;
  onQuickView: (book: Book) => void;
  onToggleFavorite: (book: Book) => void;
}

export function DiscoverPage({
  meta,
  initialQuery = '',
  initialGenre = 'All',
  initialAuthor = '',
  favoriteIds,
  onSelectBook,
  onQuickView,
  onToggleFavorite,
}: DiscoverPageProps) {
  const [query, setQuery] = useState(initialQuery);
  const [genre, setGenre] = useState(initialGenre);
  const [authorFilter, setAuthorFilter] = useState(initialAuthor);
  const [language, setLanguage] = useState('All');
  const [minRating, setMinRating] = useState(0);
  const [yearRange, setYearRange] = useState('all');
  const [sort, setSort] = useState('popularity');
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setGenre(initialGenre);
  }, [initialGenre]);

  useEffect(() => {
    setAuthorFilter(initialAuthor);
  }, [initialAuthor]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        let yearFrom = 0;
        let yearTo = 0;
        if (yearRange === '2020s') yearFrom = 2020;
        else if (yearRange === '2010s') {
          yearFrom = 2010;
          yearTo = 2019;
        } else if (yearRange === 'classic') {
          yearTo = 2009;
        }

        const res = await api.getBooks({
          q: query,
          genre,
          author: authorFilter,
          language,
          minRating,
          yearFrom,
          yearTo,
          sort,
        });
        if (active) setBooks(res.books);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load books.');
      } finally {
        if (active) setLoading(false);
      }
    }, 140);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, genre, authorFilter, language, minRating, yearRange, sort]);

  const resetFilters = () => {
    setQuery('');
    setGenre('All');
    setAuthorFilter('');
    setLanguage('All');
    setMinRating(0);
    setYearRange('all');
    setSort('popularity');
  };

  const hasFilters =
    Boolean(query) ||
    genre !== 'All' ||
    Boolean(authorFilter) ||
    language !== 'All' ||
    minRating > 0 ||
    yearRange !== 'all';

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      {/* Header */}
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#B9674B]">
          Everleaf Catalog
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-semibold text-[#382A26]">
          Discover Books
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#6C5A54]">
          Search across titles, authors, genres, and themes—or refine by language, rating, and
          publication era.
        </p>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="mt-8 rounded-2xl border border-[#382A26]/12 bg-[#FBF7F1] p-5 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5 relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6C5A54]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, author, genre, or theme..."
              className="w-full rounded-xl border border-[#382A26]/15 bg-[#F7F0E6] py-2.5 pl-10 pr-4 text-sm text-[#382A26] placeholder:text-[#6C5A54]/70 focus:border-[#B9674B] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by category"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="w-full rounded-xl border border-[#382A26]/15 bg-[#F7F0E6] px-3 py-2.5 text-sm text-[#382A26] focus:border-[#B9674B] focus:outline-none"
            >
              <option value="All">All Genres</option>
              {(meta?.genres ?? []).map((g) => (
                <option key={g.name} value={g.name}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-xl border border-[#382A26]/15 bg-[#F7F0E6] px-3 py-2.5 text-sm text-[#382A26] focus:border-[#B9674B] focus:outline-none"
            >
              <option value="All">All Languages</option>
              {(meta?.languages ?? ['English']).map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Sort books"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full rounded-xl border border-[#382A26]/15 bg-[#F7F0E6] px-3 py-2.5 text-sm text-[#382A26] focus:border-[#B9674B] focus:outline-none"
            >
              <option value="popularity">Sort: Popularity</option>
              <option value="rating">Sort: Highest Rating</option>
              <option value="newest">Sort: Newest Releases</option>
            </select>
          </div>
        </div>

        {/* Secondary Filter Strip */}
        <div className="mt-4 pt-4 border-t border-[#382A26]/10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 text-xs text-[#6C5A54]">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#B9674B]" />
              <span>Minimum Rating:</span>
              <div className="inline-flex rounded-lg bg-[#EFE5D8] p-0.5">
                {[
                  { label: 'Any', val: 0 },
                  { label: '4.0+', val: 4.0 },
                  { label: '4.5+', val: 4.5 },
                  { label: '4.8+', val: 4.8 },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setMinRating(opt.val)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
                      minRating === opt.val
                        ? 'bg-[#FBF7F1] text-[#382A26] shadow-sm'
                        : 'text-[#6C5A54] hover:text-[#382A26]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#6C5A54]">
              <span>Era:</span>
              <div className="inline-flex rounded-lg bg-[#EFE5D8] p-0.5">
                {[
                  { label: 'All Years', val: 'all' },
                  { label: '2020+', val: '2020s' },
                  { label: '2010–2019', val: '2010s' },
                  { label: 'Classic (<2010)', val: 'classic' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setYearRange(opt.val)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      yearRange === opt.val
                        ? 'bg-[#FBF7F1] text-[#382A26] shadow-sm'
                        : 'text-[#6C5A54] hover:text-[#382A26]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#6C5A54]">
            {authorFilter && (
              <span>
                Author: <strong className="text-[#382A26]">{authorFilter}</strong>
              </span>
            )}
            <span className="tabular-nums">
              Showing <strong className="text-[#382A26]">{books.length}</strong>{' '}
              {books.length === 1 ? 'volume' : 'volumes'}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-medium text-[#722F43] hover:text-[#B9674B]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {error && (
        <div className="mt-8 rounded-xl border border-[#722F43]/30 bg-[#F6E6E6] p-5 text-sm text-[#722F43]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-[430px] rounded-xl bg-[#EFE5D8] animate-pulse" />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] p-12 text-center">
          <h3 className="font-serif text-2xl font-semibold text-[#382A26]">
            No matching books found
          </h3>
          <p className="mt-2 text-sm text-[#6C5A54]">
            Try broadening your search terms, clearing a genre filter, or asking BookWise for a
            tailored suggestion.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-lg bg-[#B9674B] px-5 py-2.5 text-sm font-medium text-[#F7F0E6] hover:bg-[#9D5238]"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {books.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              isFavorite={favoriteIds.has(book.id)}
              onSelect={onSelectBook}
              onQuickView={onQuickView}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}
