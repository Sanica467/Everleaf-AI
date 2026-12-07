import { BookmarkPlus, BookOpen, MessageCircle, Send, Star, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../api.ts';
import type { Book, BookWiseMessage } from '../types.ts';
import { BookCover } from './BookCover.tsx';

interface AskBookWiseProps {
  onSelectBook: (book: Book) => void;
  onAddWantToRead: (book: Book) => void;
}

const STARTER_PROMPTS = [
  'Recommend a fantasy book with a happy ending.',
  'Suggest a short mystery novel.',
  'I loved Harry Potter. What should I read next?',
  'Recommend a book with emotional storytelling.',
  'Suggest beginner-friendly science fiction books.',
  'Find books with protective and wholesome relationships.',
];

export function AskBookWise({ onSelectBook, onAddWantToRead }: AskBookWiseProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<BookWiseMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am BookWise, your Everleaf AI librarian. Tell me a mood, trope, favourite author, or story you loved, and I will handpick matching volumes directly from our catalog.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: BookWiseMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg]
      .filter((m) => m.id !== 'welcome' && !m.error)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.askBookWise(trimmed, nextHistory.slice(0, -1));
      const assistantMsg: BookWiseMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        recommendations: res.recommendations,
        followUpSuggestions: res.followUpSuggestions,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            err instanceof Error
              ? err.message
              : 'I could not connect to BookWise right now. Please try again shortly.',
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <>
      {/* Floating Ask BookWise Trigger */}
      <div className="fixed bottom-5 right-5 z-40">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="inline-flex items-center gap-2.5 rounded-full bg-[#722F43] px-5 py-3.5 text-sm font-medium text-[#F7F0E6] shadow-[0_14px_30px_-8px_rgba(114,47,67,0.55)] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#5A2233] whitespace-nowrap"
        >
          {open ? <X className="h-4 w-4" /> : <MessageCircle className="h-4 w-4 text-[#D5B77A]" />}
          <span>{open ? 'Close BookWise' : 'Ask BookWise'}</span>
        </button>
      </div>

      {/* Chat Panel */}
      <AnimatePresence>
        {open && (
          <motion.aside
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            aria-label="Ask BookWise AI Book Assistant"
            className="fixed bottom-20 right-4 sm:right-5 z-40 flex w-[calc(100vw-2rem)] sm:w-[420px] max-h-[75vh] flex-col rounded-2xl border border-[#382A26]/15 bg-[#FBF7F1] shadow-[0_24px_60px_-16px_rgba(56,42,38,0.38)] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 bg-[#722F43] px-5 py-4 text-[#F7F0E6]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F7F0E6]/15 text-[#D5B77A]">
                  <BookOpen className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-serif text-lg font-semibold leading-none">Ask BookWise</h3>
                  <p className="mt-1 text-xs text-[#F7F0E6]/80 truncate">
                    Curated exclusively from our Everleaf catalog
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Ask BookWise"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#F7F0E6]/80 hover:bg-white/10 hover:text-[#F7F0E6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#B9674B] text-[#F7F0E6] rounded-br-sm'
                        : msg.error
                        ? 'border border-[#722F43]/30 bg-[#F6E6E6] text-[#722F43] rounded-bl-sm'
                        : 'border border-[#382A26]/10 bg-[#F7F0E6] text-[#382A26] rounded-bl-sm'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Inline Recommended Books directly inside conversation */}
                  {msg.recommendations && msg.recommendations.length > 0 && (
                    <div className="mt-2.5 w-full space-y-2.5">
                      {msg.recommendations.map(({ book, note }) => (
                        <div
                          key={book.id}
                          className="flex gap-3 rounded-xl border border-[#382A26]/12 bg-[#F7F0E6] p-3 transition-colors hover:border-[#B9674B]/50"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              onSelectBook(book);
                            }}
                            className="w-16 shrink-0"
                          >
                            <BookCover book={book} size="sm" />
                          </button>

                          <div className="min-w-0 flex-1 flex flex-col">
                            <button
                              type="button"
                              onClick={() => {
                                setOpen(false);
                                onSelectBook(book);
                              }}
                              className="text-left font-serif text-sm font-semibold text-[#382A26] hover:text-[#B9674B] line-clamp-1"
                            >
                              {book.title}
                            </button>
                            <p className="text-[11px] text-[#6C5A54] truncate">
                              {book.author} · {book.genre} ·{' '}
                              <span className="inline-flex items-center gap-0.5 tabular-nums">
                                <Star className="h-2.5 w-2.5 text-[#B9674B]" fill="#D5B77A" />
                                {book.averageRating.toFixed(1)}
                              </span>
                            </p>
                            <p className="mt-1.5 text-xs leading-snug text-[#382A26]/85 line-clamp-3">
                              {note}
                            </p>
                            <div className="mt-2 flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpen(false);
                                  onSelectBook(book);
                                }}
                                className="text-[11px] font-medium text-[#722F43] hover:text-[#B9674B]"
                              >
                                View book
                              </button>
                              <button
                                type="button"
                                onClick={() => onAddWantToRead(book)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#74866A] hover:text-[#382A26]"
                              >
                                <BookmarkPlus className="h-3 w-3" />
                                Want to read
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Follow-up suggestions */}
                  {msg.followUpSuggestions && msg.followUpSuggestions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {msg.followUpSuggestions.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => sendMessage(prompt)}
                          className="rounded-lg border border-[#382A26]/12 bg-[#EFE5D8]/70 px-2.5 py-1.5 text-left text-xs text-[#382A26] hover:border-[#B9674B] hover:bg-[#EFE5D8] transition-colors"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {/* Starter prompts on fresh conversation */}
              {messages.length === 1 && (
                <div className="pt-1">
                  <p className="text-xs font-medium text-[#6C5A54] mb-2">Try asking BookWise:</p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {STARTER_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="rounded-lg border border-[#382A26]/12 bg-[#F7F0E6] px-3 py-2 text-left text-xs text-[#382A26] hover:border-[#B9674B] hover:bg-[#EFE5D8] transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-[#6C5A54] px-2">
                  <span className="h-2 w-2 rounded-full bg-[#B9674B] animate-bounce" />
                  <span className="h-2 w-2 rounded-full bg-[#74866A] animate-bounce [animation-delay:120ms]" />
                  <span className="h-2 w-2 rounded-full bg-[#722F43] animate-bounce [animation-delay:240ms]" />
                  <span className="ml-1">Searching the Everleaf shelves...</span>
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-[#382A26]/10 bg-[#F7F0E6] p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask for a mood, genre, or book match..."
                disabled={loading}
                className="flex-1 rounded-lg border border-[#382A26]/15 bg-[#FBF7F1] px-3.5 py-2 text-sm text-[#382A26] placeholder:text-[#6C5A54]/70 focus:border-[#B9674B] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message to BookWise"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#B9674B] text-[#F7F0E6] hover:bg-[#9D5238] disabled:opacity-50 transition-colors"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
