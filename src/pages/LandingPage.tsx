import { ArrowRight, BookOpen, Feather, Search, Star } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { BookCard } from '../components/BookCard.tsx';
import type { Book, BooksMeta, PageRoute, RecommendationItem } from '../types.ts';

interface LandingPageProps {
  books: Book[];
  meta: BooksMeta | null;
  recommendations: RecommendationItem[];
  favoriteIds: Set<string>;
  loading: boolean;
  onNavigate: (page: PageRoute) => void;
  onSearchSubmit: (query: string) => void;
  onFilterByGenre: (genre: string) => void;
  onFilterByAuthor: (author: string) => void;
  onSelectBook: (book: Book) => void;
  onQuickView: (book: Book) => void;
  onToggleFavorite: (book: Book) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_everleaf_books_1796661395023.jpg';

const GENRE_BLURBS: Record<string, string> = {
  Fantasy: 'Enchanted conservatories, found families, and mythic quests.',
  Mystery: 'Locked-room puzzles, coastal suspense, and sharp sleuths.',
  'Science Fiction': 'Optimistic voyages, first contact, and human futures.',
  'Literary Fiction': 'Lush prose, hidden bookshops, and enduring emotion.',
  'Historical Fiction': 'Sweeping eras, rich portraiture, and lived memory.',
  Romance: 'Regency wit, slow-burn devotion, and warm endings.',
  Thriller: 'Dark academia, psychological turns, and taut pacing.',
  'Magical Realism': 'Quiet wonder woven gently into everyday rooms.',
  'Non-Fiction': 'Botanical essays, daily rituals, and clear perspective.',
};

export function LandingPage({
  books,
  meta,
  recommendations,
  favoriteIds,
  loading,
  onNavigate,
  onSearchSubmit,
  onFilterByGenre,
  onFilterByAuthor,
  onSelectBook,
  onQuickView,
  onToggleFavorite,
}: LandingPageProps) {
  const [heroSearch, setHeroSearch] = useState('');

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit(heroSearch.trim());
  };

  const trendingBooks = [...books]
    .sort((a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99) || b.popularityScore - a.popularityScore)
    .slice(0, 4);

  const popularBooks = [...books]
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .filter((b) => !trendingBooks.some((t) => t.id === b.id))
    .slice(0, 4);

  const recentlyAdded = [...books]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  const featuredAuthors = (meta?.authors ?? []).slice(0, 6);
  const genres = (meta?.genres ?? []).slice(0, 6);

  return (
    <div className="overflow-x-clip">
      {/* HERO SECTION */}
      <section className="relative bg-gradient-to-b from-[#F7F0E6] via-[#FBF7F1] to-[#F7F0E6] border-b border-[#382A26]/10">
        {/* Subtle Decorative Soft Blobs (Low-contrast editorial warmth) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[#E7BFC0]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-12 h-64 w-64 rounded-full bg-[#D5B77A]/18 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Editorial Copy */}
            <div className="lg:col-span-6">
              <p className="font-serif italic text-base text-[#B9674B]">
                Every great story begins with a recommendation.
              </p>

              <h1 className="mt-4 font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.12] tracking-tight text-[#382A26]">
                Find Stories That Feel Like They Were Written for You.
              </h1>

              <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-[#6C5A54]">
                Discover your next favourite book with intelligent recommendations tailored to your
                reading taste.
              </p>

              {/* Working Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="mt-8 flex flex-col sm:flex-row gap-2.5 max-w-xl"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6C5A54]" />
                  <input
                    type="search"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Search books, authors or genres..."
                    aria-label="Search books, authors or genres"
                    className="w-full rounded-xl border border-[#382A26]/18 bg-[#FBF7F1] py-3.5 pl-11 pr-4 text-sm text-[#382A26] placeholder:text-[#6C5A54]/75 shadow-sm focus:border-[#B9674B] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#382A26] px-6 py-3.5 text-sm font-medium text-[#F7F0E6] transition-colors hover:bg-[#503D38] whitespace-nowrap shrink-0"
                >
                  Search
                </button>
              </form>

              {/* Primary & Secondary CTAs */}
              <div className="mt-6 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#B9674B] px-6 py-3.5 text-sm font-medium text-[#F7F0E6] shadow-[0_10px_24px_-10px_rgba(185,103,75,0.65)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#9D5238] whitespace-nowrap"
                >
                  Explore Books
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('recommendations')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#722F43] px-6 py-3.5 text-sm font-medium text-[#F7F0E6] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#5A2233] whitespace-nowrap"
                >
                  Get My Recommendations
                </button>
              </div>

              {/* Quiet Editorial Ledger Line */}
              <div className="mt-9 pt-6 border-t border-[#382A26]/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#6C5A54]">
                <span className="tabular-nums">
                  <strong className="font-semibold text-[#382A26]">{books.length || 28}</strong> Curated Volumes
                </span>
                <span aria-hidden="true">·</span>
                <span>TF-IDF + Collaborative Hybrid Engine</span>
                <span aria-hidden="true">·</span>
                <span>Ask BookWise Librarian</span>
              </div>
            </div>

            {/* Right Artistic Stack of Books & Floating Elements */}
            <div className="lg:col-span-6 relative">
              <div className="relative mx-auto max-w-lg lg:max-w-none">
                {/* Soft Gold Botanical Arch Backdrop */}
                <div
                  aria-hidden="true"
                  className="absolute -inset-3 sm:-inset-4 rounded-[28px] border border-[#D5B77A]/45 bg-[#EFE5D8]/60 -rotate-1"
                />

                <div className="relative overflow-hidden rounded-3xl border border-[#382A26]/12 bg-[#EFE5D8] shadow-[0_28px_60px_-24px_rgba(56,42,38,0.38)] aspect-[4/3]">
                  <img
                    src={HERO_IMAGE}
                    alt="A warm sunlit stack of clothbound hardcover books with a pressed autumn leaf and brass bookmark"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#382A26]/30 via-transparent to-transparent" />
                </div>

                {/* Subtle Floating Editorial Book Quote Card */}
                {trendingBooks[0] && (
                  <button
                    type="button"
                    onClick={() => onSelectBook(trendingBooks[0])}
                    className="animate-float-slow hidden sm:flex items-center gap-3.5 absolute -bottom-6 -left-5 rounded-2xl border border-[#382A26]/12 bg-[#FBF7F1]/95 backdrop-blur-sm px-4 py-3.5 shadow-[0_18px_36px_-14px_rgba(56,42,38,0.28)] text-left max-w-[260px] hover:border-[#B9674B] transition-colors"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E9EFE6] text-[#74866A]">
                      <BookOpen className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#74866A] font-medium">Reader’s Pick #1</p>
                      <p className="font-serif text-sm font-semibold text-[#382A26] truncate">
                        {trendingBooks[0].title}
                      </p>
                      <p className="text-[11px] text-[#6C5A54] truncate">
                        {trendingBooks[0].author} · ★ {trendingBooks[0].averageRating.toFixed(1)}
                      </p>
                    </div>
                  </button>
                )}

                {/* Subtle Floating Botanical Leaf Card */}
                <div
                  aria-hidden="true"
                  className="animate-float-alt hidden sm:flex items-center gap-2.5 absolute -top-5 -right-3 rounded-2xl border border-[#D5B77A]/50 bg-[#FBF7F1]/95 backdrop-blur-sm px-4 py-2.5 shadow-lg"
                >
                  <Feather className="h-4 w-4 text-[#B9674B]" />
                  <span className="font-serif italic text-xs text-[#382A26]">
                    Hand-curated & AI-matched
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: TRENDING THIS WEEK */}
      <section className="py-16 sm:py-20 bg-[#F7F0E6]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#B9674B]">
                01 · Reading Room Highlights
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#382A26]">
                Trending This Week
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#722F43] hover:text-[#B9674B] transition-colors whitespace-nowrap"
            >
              Browse full catalog
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-[420px] rounded-xl bg-[#EFE5D8] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trendingBooks.map((book) => (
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
      </section>

      {/* SECTION 2: HANDPICKED FOR YOU (LIVE ML RECOMMENDATIONS) */}
      <section className="py-16 sm:py-20 bg-[#E9EFE6]/65 border-y border-[#382A26]/8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#74866A]">
                02 · Hybrid AI Curation
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#382A26]">
                Handpicked for You
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#6C5A54]">
                Generated live using TF-IDF cosine similarity and collaborative reader taste matching.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('recommendations')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#722F43] hover:text-[#B9674B] transition-colors whitespace-nowrap"
            >
              Explore all AI engines
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recommendations.slice(0, 4).map((rec) => (
              <BookCard
                key={rec.book.id}
                book={rec.book}
                isFavorite={favoriteIds.has(rec.book.id)}
                onSelect={onSelectBook}
                onQuickView={onQuickView}
                onToggleFavorite={onToggleFavorite}
                recommendationNote={rec.reason}
                matchScore={rec.score}
              />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: EXPLORE GENRES */}
      <section className="py-16 sm:py-20 bg-[#EFE5D8]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#722F43]">
                03 · Curated Shelves
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#382A26]">
                Explore Genres
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('genres')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#722F43] hover:text-[#B9674B] transition-colors whitespace-nowrap"
            >
              View all genres
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {genres.map((g, idx) => {
              const accents = ['#722F43', '#B9674B', '#74866A', '#8C4E4E', '#6E3B2E', '#4E6154'];
              const accent = accents[idx % accents.length];
              return (
                <button
                  key={g.name}
                  type="button"
                  onClick={() => onFilterByGenre(g.name)}
                  className="group flex flex-col justify-between rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B9674B]/50 hover:shadow-[0_14px_30px_-16px_rgba(56,42,38,0.24)]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="text-xs font-medium tabular-nums"
                        style={{ color: accent }}
                      >
                        {g.count} {g.count === 1 ? 'volume' : 'volumes'}
                      </span>
                      <ArrowRight className="h-4 w-4 text-[#6C5A54] transition-transform group-hover:translate-x-1 group-hover:text-[#B9674B]" />
                    </div>
                    <h3 className="mt-2.5 font-serif text-2xl font-semibold text-[#382A26] group-hover:text-[#722F43] transition-colors">
                      {g.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#6C5A54]">
                      {GENRE_BLURBS[g.name] ?? 'Distinctive editions chosen for thoughtful readers.'}
                    </p>
                  </div>
                  <p className="mt-5 pt-4 border-t border-[#382A26]/10 text-xs text-[#6C5A54] truncate">
                    Featured: <span className="font-medium text-[#382A26]">{g.topBook.title}</span>
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: POPULAR READS */}
      <section className="py-16 sm:py-20 bg-[#F7F0E6]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#B9674B]">
                04 · Reader Favourites
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#382A26]">
                Popular Reads
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#722F43] hover:text-[#B9674B] transition-colors whitespace-nowrap"
            >
              See all popular titles
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {popularBooks.map((book) => (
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
        </div>
      </section>

      {/* SECTION 5: RECENTLY ADDED BOOKS & FEATURED AUTHORS */}
      <section className="py-16 sm:py-20 bg-[#F6E6E6]/45 border-t border-[#382A26]/8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#722F43]">
                05 · Fresh on the Shelves
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#382A26]">
                Recently Added Books
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#722F43] hover:text-[#B9674B] transition-colors whitespace-nowrap"
            >
              Discover more
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentlyAdded.map((book) => (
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

          {/* Featured Authors */}
          <div className="mt-20 pt-14 border-t border-[#382A26]/12">
            <div className="mb-8">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#B9674B]">
                06 · Literary Voices
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#382A26]">
                Featured Authors
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredAuthors.map((author, idx) => {
                const bgTones = ['#722F43', '#B9674B', '#74866A', '#6E3B2E', '#5E343A', '#4E6154'];
                const initials = author.name
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('');
                return (
                  <button
                    key={author.name}
                    type="button"
                    onClick={() => onFilterByAuthor(author.name)}
                    className="group flex items-center gap-4 rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[#B9674B]/50 hover:shadow-md"
                  >
                    <div
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full font-serif text-lg font-semibold text-[#F7F0E6]"
                      style={{ backgroundColor: bgTones[idx % bgTones.length] }}
                    >
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif text-lg font-semibold text-[#382A26] group-hover:text-[#B9674B] transition-colors truncate">
                        {author.name}
                      </h3>
                      <p className="text-xs text-[#6C5A54] truncate">
                        {author.primaryGenre} · {author.sampleTitle}
                      </p>
                      <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#382A26] tabular-nums">
                        <Star className="h-3.5 w-3.5 text-[#B9674B]" fill="#D5B77A" />
                        {author.avgRating.toFixed(1)} avg · {author.booksCount}{' '}
                        {author.booksCount === 1 ? 'book' : 'books'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
