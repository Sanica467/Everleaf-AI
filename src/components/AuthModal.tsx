import { BookOpen, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { api } from '../api.ts';
import type { PublicUser, UserPreferences } from '../types.ts';

interface AuthModalProps {
  open: boolean;
  initialMode: 'login' | 'register';
  onClose: () => void;
  onSuccess: (payload: {
    token: string;
    user: PublicUser;
    preferences: UserPreferences | null;
    isNewRegistration: boolean;
  }) => void;
}

export function AuthModal({ open, initialMode, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync mode when modal re-opens
  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await api.register({ name, email, password });
        onSuccess({ ...res, isNewRegistration: true });
      } else {
        const res = await api.login({ email, password });
        onSuccess({ ...res, isNewRegistration: false });
      }
      setName('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#382A26]/45 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl border border-[#382A26]/12 bg-[#FBF7F1] p-6 sm:p-8 shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in dialog"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-[#6C5A54] hover:bg-[#EFE5D8] hover:text-[#382A26] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#722F43] text-[#F7F0E6]">
                <BookOpen className="h-4 w-4" />
              </span>
              <span className="font-serif text-lg font-semibold text-[#382A26]">
                Everleaf <span className="italic font-normal text-[#B9674B]">AI</span>
              </span>
            </div>

            <h2
              id="auth-modal-title"
              className="mt-5 font-serif text-2xl sm:text-3xl font-semibold text-[#382A26]"
            >
              {mode === 'register' ? 'Begin your reading profile' : 'Welcome back, reader'}
            </h2>
            <p className="mt-1.5 text-sm text-[#6C5A54]">
              {mode === 'register'
                ? 'Create an account to save shelves, rate books, and unlock tailored ML recommendations.'
                : 'Sign in to access your library, reading progress, and personalized picks.'}
            </p>

            {/* Segmented Mode Control */}
            <div className="mt-6 grid grid-cols-2 gap-1 rounded-lg bg-[#EFE5D8] p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-md py-2 text-sm font-medium transition-colors ${
                  mode === 'login'
                    ? 'bg-[#FBF7F1] text-[#382A26] shadow-sm'
                    : 'text-[#6C5A54] hover:text-[#382A26]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`rounded-md py-2 text-sm font-medium transition-colors ${
                  mode === 'register'
                    ? 'bg-[#FBF7F1] text-[#382A26] shadow-sm'
                    : 'text-[#6C5A54] hover:text-[#382A26]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[#382A26] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Amelia Bennett"
                    className="w-full rounded-lg border border-[#382A26]/20 bg-[#F7F0E6] px-3.5 py-2.5 text-sm text-[#382A26] placeholder:text-[#6C5A54]/60 focus:border-[#B9674B] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#382A26] mb-1.5">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="reader@example.com"
                  className="w-full rounded-lg border border-[#382A26]/20 bg-[#F7F0E6] px-3.5 py-2.5 text-sm text-[#382A26] placeholder:text-[#6C5A54]/60 focus:border-[#B9674B] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#382A26] mb-1.5">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-lg border border-[#382A26]/20 bg-[#F7F0E6] px-3.5 py-2.5 text-sm text-[#382A26] placeholder:text-[#6C5A54]/60 focus:border-[#B9674B] focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-[#722F43]/30 bg-[#F6E6E6] px-3.5 py-2.5 text-xs text-[#722F43]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#B9674B] px-5 py-3 text-sm font-medium text-[#F7F0E6] transition-colors hover:bg-[#9D5238] disabled:opacity-60"
              >
                {loading
                  ? mode === 'register'
                    ? 'Creating your library...'
                    : 'Signing in...'
                  : mode === 'register'
                  ? 'Create Account & Personalize'
                  : 'Sign In'}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
