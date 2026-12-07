import { BookOpen, SlidersHorizontal, Sparkles, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api.ts';
import { BookCard } from '../components/BookCard.tsx';
import type {
  Book,
  PublicUser,
  RecommendationItem,
  RecommendationProfileSummary,
} from '../types.ts';

interface RecommendationsPageProps {
  user: PublicUser | null;
  favoriteIds: Set<string>;
  refreshKey: number;
  onSelectBook: (book: Book) => void;
  onQuickView: (book: Book) => void;
  onToggleFavorite: (book: Book) => void;
  onOpenOnboarding: () => void;
  onOpenAuth: () => void;
}

const METHODS: Array<{
  id: 'hybrid' | 'content' | 'collaborative';
  label: string;
  subtitle: string;
  icon: typeof Sparkles;
}> = [
  {
    id: 'hybrid',
    label: 'Hybrid Engine',
    subtitle: 'Blends TF-IDF content similarity with collaborative reader patterns for balanced discovery.',
    icon: Sparkles,
  },
  {
    id: 'content',
    label: 'Content-Based (TF-IDF)',
    subtitle: 'Vectorizes descriptions, genres, authors, and keywords using cosine similarity against your taste profile.',
    icon: BookOpen,
  },
  {
    id: 'collaborative',
    label: 'Collaborative Filtering',
    subtitle: 'Identifies readers with overlapping rating histories and surfaces books they rated highest.',
    icon: Users,
  },
];

export function RecommendationsPage({
  user,
  favoriteIds,
  refreshKey,
  onSelectBook,
  onQuickView,
  onToggleFavorite,
  onOpenOnboarding,
  onOpenAuth,
}: RecommendationsPageProps) {
  const [method, setMethod] = useState<'hybrid' | 'content' | 'collaborative'>('hybrid');
  const [items, setItems] = useState<RecommendationItem[]>([]);
  const [summary, setSummary] = useState<RecommendationProfileSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getRecommendations(method, 12)
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setSummary(res.profileSummary);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to generate recommendations.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [method, user?.id, refreshKey]);

  const activeMeta = METHODS.find((m) => m.id === method)!;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#74866A]">
            Intelligent Book Discovery
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-semibold text-[#382A26]">
            Tailored Recommendations
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#6C5A54]">
            Switch between Everleaf AI’s three live recommendation models—each pick includes a
            clear match score and reading explanation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="inline-flex items-center gap-2 rounded-xl border border-[#382A26]/20 bg-[#FBF7F1] px-4 py-2.5 text-sm font-medium text-[#382A26] hover:border-[#B9674B] transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#B9674B]" />
              Refine Taste Preferences
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 rounded-xl bg-[#722F43] px-5 py-2.5 text-sm font-medium text-[#F7F0E6] hover:bg-[#5A2233] transition-colors whitespace-nowrap"
            >
              Sign Up for Personalization
            </button>
          )}
        </div>
      </div>

      {/* Method Selector Tabs */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        {METHODS.map((m) => {
          const Icon = m.icon;
          const active = method === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMethod(m.id)}
              className={`flex flex-col items-start rounded-2xl border p-5 text-left transition-all ${
                active
                  ? 'border-[#722F43] bg-[#722F43] text-[#F7F0E6] shadow-md'
                  : 'border-[#382A26]/12 bg-[#FBF7F1] text-[#382A26] hover:border-[#B9674B]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`h-4 w-4 ${active ? 'text-[#D5B77A]' : 'text-[#B9674B]'}`} />
                <span className="font-serif text-lg font-semibold">{m.label}</span>
              </div>
              <p
                className={`mt-2 text-xs leading-relaxed ${
                  active ? 'text-[#F7F0E6]/85' : 'text-[#6C5A54]'
                }`}
              >
                {m.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Transparent Algorithm Signal Strip */}
      {summary && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#382A26]/10 bg-[#EFE5D8]/75 px-5 py-3.5 text-xs text-[#6C5A54]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              Active model: <strong className="text-[#382A26]">{activeMeta.label}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Top affinity genres:{' '}
              <strong className="text-[#382A26]">{summary.topGenres.join(', ')}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Matched peer readers:{' '}
              <strong className="text-[#382A26]">{summary.matchedPeersCount}</strong>
            </span>
          </div>
          {method === 'hybrid' && (
            <span className="tabular-nums">
              Blend: <strong className="text-[#382A26]">{summary.contentWeight}% Content</strong> /{' '}
              <strong className="text-[#382A26]">{summary.collaborativeWeight}% Collaborative</strong>
            </span>
          )}
        </div>
      )}

      {error && (
        <div className="mt-8 rounded-xl border border-[#722F43]/30 bg-[#F6E6E6] p-5 text-sm text-[#722F43]">
          {error}
        </div>
      )}

      {/* Recommended Books Grid */}
      {loading ? (
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-[460px] rounded-xl bg-[#EFE5D8] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((item) => (
            <div key={item.book.id} className="flex flex-col">
              <BookCard
                book={item.book}
                isFavorite={favoriteIds.has(item.book.id)}
                onSelect={onSelectBook}
                onQuickView={onQuickView}
                onToggleFavorite={onToggleFavorite}
                recommendationNote={item.reason}
                matchScore={item.score}
              />
              {method === 'hybrid' && (
                <div className="mt-2 px-2 flex items-center justify-between text-[11px] text-[#6C5A54] tabular-nums">
                  <span>Content {item.contentScore}%</span>
                  <span>Collaborative {item.collaborativeScore}%</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
