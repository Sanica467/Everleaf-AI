import { ArrowRight, BookOpen, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api.ts';
import { BookCard } from '../components/BookCard.tsx';
import { BookCover } from '../components/BookCover.tsx';
import type { Book, DashboardData, PageRoute, PublicUser } from '../types.ts';

interface UserDashboardPageProps {
  user: PublicUser | null;
  favoriteIds: Set<string>;
  refreshKey: number;
  onSelectBook: (book: Book) => void;
  onQuickView: (book: Book) => void;
  onToggleFavorite: (book: Book) => void;
  onNavigate: (page: PageRoute) => void;
  onOpenOnboarding: () => void;
  onOpenAuth: () => void;
}

const CHART_COLORS = ['#722F43', '#B9674B', '#74866A', '#D5B77A', '#8C4E4E', '#4E6154'];

export function UserDashboardPage({
  user,
  favoriteIds,
  refreshKey,
  onSelectBook,
  onQuickView,
  onToggleFavorite,
  onNavigate,
  onOpenOnboarding,
  onOpenAuth,
}: UserDashboardPageProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id, refreshKey]);

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-20 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFE5D8] text-[#B9674B]">
          <BookOpen className="h-6 w-6" />
        </span>
        <h1 className="mt-5 font-serif text-4xl font-semibold text-[#382A26]">
          Your Personalized Reading Dashboard
        </h1>
        <p className="mt-3 text-base text-[#6C5A54]">
          Sign in to see your reading progress, favourite genre chart, recently viewed titles,
          reading insights, and custom recommendations.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-7 rounded-xl bg-[#722F43] px-6 py-3 text-sm font-medium text-[#F7F0E6] hover:bg-[#5A2233]"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <div className="h-24 rounded-2xl bg-[#EFE5D8] animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#EFE5D8] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-[#722F43]">
        {error ?? 'Dashboard data is unavailable right now.'}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      {/* Welcome Banner */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#382A26]/12">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#74866A]">
            Reader Journal
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-semibold text-[#382A26]">
            Welcome back, {data.user.name.split(' ')[0]}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#6C5A54]">
            Your reading progress, literary patterns, and personalized Everleaf selections at a
            glance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="inline-flex items-center gap-2 rounded-xl border border-[#382A26]/18 bg-[#FBF7F1] px-4 py-2.5 text-sm font-medium text-[#382A26] hover:border-[#B9674B] whitespace-nowrap"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#B9674B]" />
            Edit Preferences
          </button>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#722F43] px-5 py-2.5 text-sm font-medium text-[#F7F0E6] hover:bg-[#5A2233] whitespace-nowrap"
          >
            Open My Library
          </button>
        </div>
      </section>

      {/* KPI Metrics Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            label: 'Total Books Read',
            value: data.stats.totalCompleted,
            sub: `${data.stats.totalPagesRead.toLocaleString()} pages finished`,
          },
          {
            label: 'Currently Reading',
            value: data.stats.currentlyReadingCount,
            sub: `${data.stats.wantToReadCount} on Want to Read shelf`,
          },
          {
            label: 'Favourite Volumes',
            value: data.stats.favoritesCount,
            sub: `${data.stats.reviewsCount} community reviews written`,
          },
          {
            label: 'Average Rating Given',
            value: data.stats.avgRatingGiven > 0 ? data.stats.avgRatingGiven.toFixed(1) : '—',
            sub: `Across ${data.stats.ratingsCount} rated books`,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] p-5 sm:p-6"
          >
            <p className="text-xs text-[#6C5A54]">{stat.label}</p>
            <p className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#382A26] tabular-nums">
              {stat.value}
            </p>
            <p className="mt-1.5 text-xs text-[#6C5A54] tabular-nums">{stat.sub}</p>
          </div>
        ))}
      </section>

      {/* Reading Progress & Personalized Insights */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <h2 className="font-serif text-2xl font-semibold text-[#382A26]">Reading Progress</h2>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="text-xs font-medium text-[#722F43] hover:text-[#B9674B]"
            >
              Manage shelves
            </button>
          </div>

          {data.currentlyReading.length === 0 ? (
            <div className="rounded-xl bg-[#F7F0E6] p-6 text-sm text-[#6C5A54]">
              No active books on your Currently Reading shelf yet. Open any book and mark it as
              Currently Reading to track your progress here.
            </div>
          ) : (
            <div className="space-y-4">
              {data.currentlyReading.map((entry) => {
                if (!entry.book) return null;
                return (
                  <div
                    key={entry.id}
                    className="flex items-center gap-4 rounded-xl bg-[#F7F0E6] p-4"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectBook(entry.book!)}
                      className="w-14 shrink-0"
                    >
                      <BookCover book={entry.book} size="sm" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectBook(entry.book!)}
                        className="font-serif text-base font-semibold text-[#382A26] hover:text-[#B9674B] truncate block text-left"
                      >
                        {entry.book.title}
                      </button>
                      <p className="text-xs text-[#6C5A54]">{entry.book.author}</p>
                      <div className="mt-2.5 flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-[#EFE5D8] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#74866A]"
                            style={{ width: `${entry.progressPercent}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-[#382A26] tabular-nums">
                          {entry.progressPercent}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Personalized Reading Insights */}
        <div className="lg:col-span-5 rounded-2xl border border-[#382A26]/10 bg-[#E9EFE6]/65 p-6">
          <h2 className="font-serif text-2xl font-semibold text-[#382A26]">
            Personalized Reading Insights
          </h2>
          <ul className="mt-5 space-y-4">
            {data.insights.map((insight, idx) => (
              <li
                key={idx}
                className="rounded-xl bg-[#FBF7F1] border border-[#382A26]/8 px-4 py-3.5 text-sm leading-relaxed text-[#382A26]"
              >
                {insight}
              </li>
            ))}
          </ul>

          <div className="mt-6 pt-5 border-t border-[#382A26]/10 text-xs text-[#6C5A54]">
            Hybrid profile weights:{' '}
            <strong className="text-[#382A26] tabular-nums">
              {data.profileSummary.contentWeight}% Content TF-IDF
            </strong>{' '}
            ·{' '}
            <strong className="text-[#382A26] tabular-nums">
              {data.profileSummary.collaborativeWeight}% Collaborative
            </strong>
          </div>
        </div>
      </section>

      {/* Visualizations: Reading Activity & Favourite Genres */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] p-6">
          <h2 className="font-serif text-2xl font-semibold text-[#382A26]">
            Reading Activity
          </h2>
          <p className="mt-1 text-xs text-[#6C5A54]">
            Monthly library interactions & completed volumes
          </p>
          <div className="mt-6 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.activitySeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2D6C6" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#6C5A54', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#6C5A54', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FBF7F1',
                    borderColor: 'rgba(56,42,38,0.15)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="interactions" name="Library Activity" fill="#B9674B" radius={[6, 6, 0, 0]} />
                <Bar dataKey="books" name="Completed Books" fill="#74866A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#382A26]/10 bg-[#FBF7F1] p-6">
          <h2 className="font-serif text-2xl font-semibold text-[#382A26]">
            Favourite Genres
          </h2>
          <p className="mt-1 text-xs text-[#6C5A54]">
            Distribution across your shelves and taste profile
          </p>
          {data.genreBreakdown.length === 0 ? (
            <div className="mt-8 rounded-xl bg-[#F7F0E6] p-8 text-center text-sm text-[#6C5A54]">
              Save books or complete onboarding preferences to see your genre palette.
            </div>
          ) : (
            <div className="mt-6 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.genreBreakdown}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2D6C6" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: '#6C5A54', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="genre"
                    width={110}
                    tick={{ fill: '#382A26', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FBF7F1',
                      borderColor: 'rgba(56,42,38,0.15)',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" name="Volumes" radius={[0, 6, 6, 0]}>
                    {data.genreBreakdown.map((entry, idx) => (
                      <Cell key={entry.genre} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Recently Viewed Books */}
      {data.recentlyViewed.length > 0 && (
        <section>
          <h2 className="font-serif text-3xl font-semibold text-[#382A26] mb-6">
            Recently Viewed Books
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {data.recentlyViewed.map((book) => (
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
        </section>
      )}

      {/* Recommended For You */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-3xl font-semibold text-[#382A26]">
              Recommended for You
            </h2>
            <p className="mt-1 text-sm text-[#6C5A54]">
              Refreshed automatically as you rate and shelve books.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('recommendations')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#722F43] hover:text-[#B9674B]"
          >
            See all recommendations
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {data.recommendations.map((rec) => (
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
      </section>
    </div>
  );
}
