import {
  BookHeart,
  Check,
  Compass,
  Feather,
  Flame,
  Globe,
  Hourglass,
  Leaf,
  Moon,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { api } from '../api.ts';
import type { Book, BooksMeta, UserPreferences } from '../types.ts';
import { BookCover } from './BookCover.tsx';

interface OnboardingModalProps {
  open: boolean;
  meta: BooksMeta | null;
  books: Book[];
  initialPreferences: UserPreferences | null;
  onClose: () => void;
  onSaved: (prefs: UserPreferences) => void;
}

const GENRE_VISUALS: Record<string, { icon: typeof Leaf; desc: string; tint: string }> = {
  Fantasy: { icon: Moon, desc: 'Enchanted realms & wonder', tint: 'bg-[#E9EFE6]' },
  Mystery: { icon: Search, desc: 'Clever puzzles & coastal suspense', tint: 'bg-[#EFE5D8]' },
  'Science Fiction': { icon: Compass, desc: 'Stars, wonder & human futures', tint: 'bg-[#E9EFE6]' },
  'Literary Fiction': { icon: Feather, desc: 'Rich prose & interior depth', tint: 'bg-[#F6E6E6]' },
  'Historical Fiction': { icon: Hourglass, desc: 'Sweeping eras & lived history', tint: 'bg-[#EFE5D8]' },
  Romance: { icon: BookHeart, desc: 'Devotion, wit & warmth', tint: 'bg-[#F6E6E6]' },
  Thriller: { icon: Flame, desc: 'Taut twists & dark academia', tint: 'bg-[#EFE5D8]' },
  'Magical Realism': { icon: Sparkles, desc: 'Quiet magic in everyday rooms', tint: 'bg-[#F6E6E6]' },
  'Non-Fiction': { icon: Leaf, desc: 'Nature, craft & clear thinking', tint: 'bg-[#E9EFE6]' },
};

const READING_STYLE_DETAILS: Array<{ style: string; desc: string }> = [
  { style: 'Cozy & Heartwarming', desc: 'Comforting stakes, tea-lit settings, and wholesome bonds.' },
  { style: 'Atmospheric & Lyrical', desc: 'Lush sensory prose, memorable settings, and poetic cadence.' },
  { style: 'Fast-Paced & Gripping', desc: 'Propulsive chapters, sharp reveals, and effortless momentum.' },
  { style: 'Character-Driven', desc: 'Deep emotional portraits, quiet growth, and lived-in relationships.' },
  { style: 'Epic Worldbuilding', desc: 'Intricate lore, magical societies, and expansive adventures.' },
  { style: 'Thought-Provoking', desc: 'Philosophical questions, layered ideas, and lingering resonance.' },
];

export function OnboardingModal({
  open,
  meta,
  books,
  initialPreferences,
  onClose,
  onSaved,
}: OnboardingModalProps) {
  const [step, setStep] = useState(0);
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>([]);
  const [favoriteAuthors, setFavoriteAuthors] = useState<string[]>([]);
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>(['English']);
  const [favoriteBookIds, setFavoriteBookIds] = useState<string[]>([]);
  const [readingStyles, setReadingStyles] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStep(0);
      setError(null);
      setFavoriteGenres(initialPreferences?.favoriteGenres ?? []);
      setFavoriteAuthors(initialPreferences?.favoriteAuthors ?? []);
      setPreferredLanguages(
        initialPreferences?.preferredLanguages.length
          ? initialPreferences.preferredLanguages
          : ['English']
      );
      setFavoriteBookIds(initialPreferences?.favoriteBookIds ?? []);
      setReadingStyles(initialPreferences?.readingStyles ?? []);
    }
  }, [open, initialPreferences]);

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await api.savePreferences({
        favoriteGenres,
        favoriteAuthors,
        preferredLanguages,
        favoriteBookIds,
        readingStyles,
      });
      onSaved(res.preferences);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  const stepsMeta = [
    { title: 'Choose your favourite genres', subtitle: 'Select the worlds you naturally gravitate toward.' },
    { title: 'Select authors you admire', subtitle: 'Pick voices whose storytelling stays with you.' },
    { title: 'Preferred reading languages', subtitle: 'Tell us which languages belong on your shelves.' },
    { title: 'Pick a few favourite books', subtitle: 'Our TF-IDF & collaborative engines use these as anchors.' },
    { title: 'How do you like a story to feel?', subtitle: 'Choose the pacing and atmosphere that delight you most.' },
  ];

  const genresList = meta?.genres.map((g) => g.name) ?? Object.keys(GENRE_VISUALS);
  const authorsList = meta?.authors.slice(0, 16) ?? [];
  const languagesList = meta?.languages ?? ['English', 'Spanish', 'Swedish', 'Japanese'];

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="onboarding-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#382A26]/50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="relative flex w-full max-w-3xl max-h-[90vh] flex-col rounded-2xl border border-[#382A26]/12 bg-[#FBF7F1] shadow-2xl overflow-hidden"
          >
            {/* Header & Progress Bar */}
            <div className="border-b border-[#382A26]/10 px-6 sm:px-8 pt-6 pb-5">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-medium text-[#B9674B] tabular-nums">
                  Step {step + 1} of {stepsMeta.length} · Taste Calibration
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close onboarding"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#6C5A54] hover:bg-[#EFE5D8] hover:text-[#382A26]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <h2
                id="onboarding-title"
                className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-[#382A26]"
              >
                {stepsMeta[step].title}
              </h2>
              <p className="mt-1 text-sm text-[#6C5A54]">{stepsMeta[step].subtitle}</p>

              <div className="mt-4 h-1.5 w-full rounded-full bg-[#EFE5D8] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#B9674B] transition-all duration-300"
                  style={{ width: `${((step + 1) / stepsMeta.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Step Body */}
            <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6">
              {step === 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {genresList.map((genre) => {
                    const selected = favoriteGenres.includes(genre);
                    const visual = GENRE_VISUALS[genre] ?? {
                      icon: Compass,
                      desc: 'Curated editorial stories',
                      tint: 'bg-[#EFE5D8]',
                    };
                    const Icon = visual.icon;
                    return (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => toggleItem(favoriteGenres, genre, setFavoriteGenres)}
                        className={`group flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
                          selected
                            ? 'border-[#722F43] bg-[#722F43] text-[#F7F0E6] shadow-md'
                            : 'border-[#382A26]/12 bg-[#F7F0E6] text-[#382A26] hover:border-[#B9674B]'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                              selected ? 'bg-[#F7F0E6]/15 text-[#D5B77A]' : `${visual.tint} text-[#722F43]`
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          {selected && <Check className="h-4 w-4 text-[#D5B77A]" />}
                        </div>
                        <span className="mt-3 font-serif text-base font-semibold">{genre}</span>
                        <span
                          className={`mt-0.5 text-xs leading-snug ${
                            selected ? 'text-[#F7F0E6]/80' : 'text-[#6C5A54]'
                          }`}
                        >
                          {visual.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {step === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {authorsList.map((author) => {
                    const selected = favoriteAuthors.includes(author.name);
                    return (
                      <button
                        key={author.name}
                        type="button"
                        onClick={() => toggleItem(favoriteAuthors, author.name, setFavoriteAuthors)}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-all ${
                          selected
                            ? 'border-[#74866A] bg-[#74866A] text-[#F7F0E6]'
                            : 'border-[#382A26]/12 bg-[#F7F0E6] text-[#382A26] hover:border-[#B9674B]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-serif text-base font-semibold truncate">{author.name}</p>
                          <p
                            className={`text-xs truncate ${
                              selected ? 'text-[#F7F0E6]/80' : 'text-[#6C5A54]'
                            }`}
                          >
                            {author.primaryGenre} · {author.sampleTitle}
                          </p>
                        </div>
                        {selected && <Check className="h-4 w-4 shrink-0 text-[#F7F0E6]" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {step === 2 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {languagesList.map((lang) => {
                    const selected = preferredLanguages.includes(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => toggleItem(preferredLanguages, lang, setPreferredLanguages)}
                        className={`flex items-center justify-between rounded-xl border p-4 text-left transition-all ${
                          selected
                            ? 'border-[#B9674B] bg-[#B9674B] text-[#F7F0E6]'
                            : 'border-[#382A26]/12 bg-[#F7F0E6] text-[#382A26] hover:border-[#B9674B]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Globe className="h-4 w-4 opacity-80" />
                          <span className="font-serif text-lg font-medium">{lang}</span>
                        </div>
                        {selected && <Check className="h-4 w-4" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {step === 3 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  {books.slice(0, 12).map((book) => {
                    const selected = favoriteBookIds.includes(book.id);
                    return (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => toggleItem(favoriteBookIds, book.id, setFavoriteBookIds)}
                        className={`group relative rounded-xl border p-2 text-left transition-all ${
                          selected
                            ? 'border-[#722F43] bg-[#F6E6E6]/60 ring-2 ring-[#722F43]/30'
                            : 'border-[#382A26]/10 bg-[#F7F0E6] hover:border-[#B9674B]'
                        }`}
                      >
                        <BookCover book={book} size="sm" />
                        {selected && (
                          <span className="absolute top-3.5 right-3.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#722F43] text-[#F7F0E6] shadow">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                        <p className="mt-2 font-serif text-xs font-semibold text-[#382A26] line-clamp-1">
                          {book.title}
                        </p>
                        <p className="text-[11px] text-[#6C5A54] truncate">{book.author}</p>
                      </button>
                    );
                  })}
                </div>
              )}

              {step === 4 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {READING_STYLE_DETAILS.map((item) => {
                    const selected = readingStyles.includes(item.style);
                    return (
                      <button
                        key={item.style}
                        type="button"
                        onClick={() => toggleItem(readingStyles, item.style, setReadingStyles)}
                        className={`flex flex-col rounded-xl border p-4 text-left transition-all ${
                          selected
                            ? 'border-[#722F43] bg-[#722F43] text-[#F7F0E6]'
                            : 'border-[#382A26]/12 bg-[#F7F0E6] text-[#382A26] hover:border-[#B9674B]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-serif text-base font-semibold">{item.style}</span>
                          {selected && <Check className="h-4 w-4 text-[#D5B77A]" />}
                        </div>
                        <span
                          className={`mt-1 text-xs leading-relaxed ${
                            selected ? 'text-[#F7F0E6]/80' : 'text-[#6C5A54]'
                          }`}
                        >
                          {item.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {error && (
                <p className="mt-4 rounded-lg border border-[#722F43]/30 bg-[#F6E6E6] px-4 py-2.5 text-xs text-[#722F43]">
                  {error}
                </p>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between gap-4 border-t border-[#382A26]/10 bg-[#F7F0E6] px-6 sm:px-8 py-4">
              <button
                type="button"
                onClick={() => (step > 0 ? setStep((s) => s - 1) : onClose())}
                className="rounded-lg px-4 py-2 text-sm font-medium text-[#6C5A54] hover:text-[#382A26] transition-colors"
              >
                {step > 0 ? 'Back' : 'Skip for now'}
              </button>

              {step < stepsMeta.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  className="rounded-lg bg-[#B9674B] px-5 py-2.5 text-sm font-medium text-[#F7F0E6] hover:bg-[#9D5238] transition-colors"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="rounded-lg bg-[#722F43] px-5 py-2.5 text-sm font-medium text-[#F7F0E6] hover:bg-[#5A2233] transition-colors disabled:opacity-60"
                >
                  {saving ? 'Building your shelf...' : 'Save & Generate Recommendations'}
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
