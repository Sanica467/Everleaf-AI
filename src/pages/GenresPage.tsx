import { ArrowRight } from 'lucide-react';
import { BookCover } from '../components/BookCover.tsx';
import type { Book, BooksMeta } from '../types.ts';

interface GenresPageProps {
  meta: BooksMeta | null;
  books: Book[];
  onFilterByGenre: (genre: string) => void;
  onSelectBook: (book: Book) => void;
}

const GENRE_EDITORIAL_NOTES: Record<string, string> = {
  Fantasy: 'From cozy island sanctuaries and botanical magic to snowbound folklore and mythic schools.',
  Mystery: 'Clever village sleuths, storm-bound islands, and classic gothic mansions layered with intrigue.',
  'Science Fiction': 'Warm interstellar friendships, witty android guardians, and luminous philosophical futures.',
  'Literary Fiction': 'Rain-washed European bookshops, tender neighborhood portraits, and unforgettable prose.',
  'Historical Fiction': 'Four-generation family sagas, ancient Greek myth retellings, and Golden Age cinema.',
  Romance: 'Sparkling wit, quiet devotion, and timeless love stories built on mutual respect.',
  Thriller: 'Autumnal dark academia and sleek psychological mysteries with sharp final turns.',
  'Magical Realism': 'Hidden Tokyo cafés and infinite midnight libraries where quiet miracles unfold.',
  'Non-Fiction': 'Botanical wisdom and practical behavioral clarity for thoughtful everyday living.',
};

export function GenresPage({ meta, books, onFilterByGenre, onSelectBook }: GenresPageProps) {
  const genres = meta?.genres ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#722F43]">
          Curated Shelves
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-semibold text-[#382A26]">
          Browse by Genre
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#6C5A54]">
          Wander through Everleaf’s reading rooms—each shelf highlights our highest-rated volumes
          and connects directly to filtered discovery.
        </p>
      </div>

      <div className="mt-12 space-y-10">
        {genres.map((g, idx) => {
          const shelfBooks = books
            .filter((b) => b.genre === g.name)
            .sort((a, b) => b.averageRating - a.averageRating)
            .slice(0, 4);

          const bgSection =
            idx % 3 === 0
              ? 'bg-[#FBF7F1]'
              : idx % 3 === 1
              ? 'bg-[#E9EFE6]/60'
              : 'bg-[#F6E6E6]/45';

          return (
            <section
              key={g.name}
              className={`rounded-2xl border border-[#382A26]/10 p-6 sm:p-8 ${bgSection}`}
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#382A26]/10">
                <div className="max-w-2xl">
                  <p className="text-xs text-[#6C5A54] tabular-nums">
                    {String(idx + 1).padStart(2, '0')} · {g.count}{' '}
                    {g.count === 1 ? 'volume' : 'volumes'} in collection
                  </p>
                  <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#382A26]">
                    {g.name}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#6C5A54]">
                    {GENRE_EDITORIAL_NOTES[g.name] ??
                      'Hand-picked editions curated for memorable reading.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onFilterByGenre(g.name)}
                  className="inline-flex items-center gap-2 self-start md:self-auto rounded-lg bg-[#722F43] px-4 py-2.5 text-xs font-medium text-[#F7F0E6] hover:bg-[#5A2233] transition-colors whitespace-nowrap"
                >
                  Explore all {g.name}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-5">
                {shelfBooks.map((book) => (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => onSelectBook(book)}
                    className="group text-left"
                  >
                    <BookCover book={book} />
                    <p className="mt-3 font-serif text-base font-semibold text-[#382A26] group-hover:text-[#B9674B] transition-colors line-clamp-1">
                      {book.title}
                    </p>
                    <p className="text-xs text-[#6C5A54] truncate">
                      {book.author} · ★ {book.averageRating.toFixed(1)}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
