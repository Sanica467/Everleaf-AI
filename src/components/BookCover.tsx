import { useState } from 'react';
import type { Book, CoverMotif } from '../types.ts';

interface BookCoverProps {
  book: Pick<Book, 'title' | 'author' | 'genre' | 'coverImage' | 'coverPalette' | 'coverMotif'>;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

function MotifArtwork({ motif, foil }: { motif: CoverMotif; foil: string }) {
  switch (motif) {
    case 'botanical':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20 opacity-90" fill="none" aria-hidden="true">
          <path
            d="M60 105 C60 72, 60 45, 60 16"
            stroke={foil}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M60 78 C42 74, 30 60, 32 45 C47 47, 57 59, 60 78 Z"
            stroke={foil}
            strokeWidth="1.2"
            fill={foil}
            fillOpacity="0.14"
          />
          <path
            d="M60 66 C78 62, 90 48, 88 33 C73 35, 63 47, 60 66 Z"
            stroke={foil}
            strokeWidth="1.2"
            fill={foil}
            fillOpacity="0.14"
          />
          <path
            d="M60 46 C48 40, 42 29, 46 18 C55 22, 60 32, 60 46 Z"
            stroke={foil}
            strokeWidth="1.2"
            fill={foil}
            fillOpacity="0.18"
          />
          <circle cx="60" cy="14" r="2.5" fill={foil} />
          <circle cx="34" cy="86" r="1.5" fill={foil} opacity="0.7" />
          <circle cx="86" cy="82" r="1.5" fill={foil} opacity="0.7" />
        </svg>
      );
    case 'celestial':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20 opacity-90" fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="36" stroke={foil} strokeWidth="1" strokeDasharray="3 4" />
          <ellipse cx="60" cy="60" rx="46" ry="18" transform="rotate(-24 60 60)" stroke={foil} strokeWidth="1.1" />
          <path
            d="M66 38 A22 22 0 1 0 66 82 A17 17 0 1 1 66 38 Z"
            fill={foil}
            fillOpacity="0.85"
          />
          <circle cx="88" cy="36" r="2.2" fill={foil} />
          <circle cx="30" cy="82" r="1.8" fill={foil} />
          <circle cx="92" cy="76" r="1.4" fill={foil} opacity="0.7" />
        </svg>
      );
    case 'lighthouse':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20 opacity-90" fill="none" aria-hidden="true">
          <path d="M52 96 L56 42 L64 42 L68 96 Z" stroke={foil} strokeWidth="1.3" fill={foil} fillOpacity="0.12" />
          <rect x="53" y="34" width="14" height="8" rx="1" stroke={foil} strokeWidth="1.2" />
          <path d="M51 34 L60 24 L69 34 Z" fill={foil} fillOpacity="0.85" />
          <path d="M67 38 L104 28 L104 48 Z" fill={foil} fillOpacity="0.22" />
          <path d="M22 96 Q40 90 60 96 T98 96" stroke={foil} strokeWidth="1.3" strokeLinecap="round" />
          <path d="M30 104 Q48 99 66 104 T94 104" stroke={foil} strokeWidth="1" opacity="0.7" strokeLinecap="round" />
        </svg>
      );
    case 'archway':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20 opacity-90" fill="none" aria-hidden="true">
          <path d="M34 98 V54 A26 26 0 0 1 86 54 V98" stroke={foil} strokeWidth="1.4" />
          <path d="M42 98 V56 A18 18 0 0 1 78 56 V98" stroke={foil} strokeWidth="1" opacity="0.7" />
          <line x1="26" y1="98" x2="94" y2="98" stroke={foil} strokeWidth="1.4" />
          <circle cx="60" cy="48" r="7" stroke={foil} strokeWidth="1.2" fill={foil} fillOpacity="0.18" />
          <path d="M60 66 V98" stroke={foil} strokeWidth="0.9" strokeDasharray="2 3" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20 opacity-90" fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="36" stroke={foil} strokeWidth="1.2" />
          <circle cx="60" cy="60" r="28" stroke={foil} strokeWidth="0.8" strokeDasharray="2 3" />
          <polygon points="60,20 67,53 100,60 67,67 60,100 53,67 20,60 53,53" stroke={foil} strokeWidth="1.1" fill={foil} fillOpacity="0.16" />
          <circle cx="60" cy="60" r="4" fill={foil} />
        </svg>
      );
    case 'feather':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20 opacity-90" fill="none" aria-hidden="true">
          <path
            d="M30 94 C44 68, 62 42, 92 22 C88 52, 70 74, 42 84 Z"
            stroke={foil}
            strokeWidth="1.3"
            fill={foil}
            fillOpacity="0.16"
          />
          <path d="M24 100 C48 74, 68 48, 92 22" stroke={foil} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M58 58 L46 52 M68 48 L56 42 M48 70 L38 66" stroke={foil} strokeWidth="1" opacity="0.7" />
        </svg>
      );
    case 'bookshop':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20 opacity-90" fill="none" aria-hidden="true">
          <path d="M26 88 V44 C38 38 50 40 60 46 C70 40 82 38 94 44 V88 C82 82 70 84 60 90 C50 84 38 82 26 88 Z" stroke={foil} strokeWidth="1.3" fill={foil} fillOpacity="0.14" />
          <line x1="60" y1="46" x2="60" y2="90" stroke={foil} strokeWidth="1.2" />
          <path d="M35 56 H51 M35 65 H51 M35 74 H48" stroke={foil} strokeWidth="1" opacity="0.7" />
          <path d="M69 56 H85 M69 65 H85 M69 74 H82" stroke={foil} strokeWidth="1" opacity="0.7" />
          <circle cx="60" cy="28" r="4" stroke={foil} strokeWidth="1.2" />
        </svg>
      );
    case 'waves':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20 opacity-90" fill="none" aria-hidden="true">
          <circle cx="60" cy="44" r="14" stroke={foil} strokeWidth="1.2" fill={foil} fillOpacity="0.18" />
          <path d="M20 72 Q35 62 50 72 T80 72 T102 72" stroke={foil} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M24 84 Q39 74 54 84 T84 84 T98 84" stroke={foil} strokeWidth="1.2" opacity="0.8" strokeLinecap="round" />
          <path d="M30 96 Q45 88 60 96 T90 96" stroke={foil} strokeWidth="1" opacity="0.6" strokeLinecap="round" />
        </svg>
      );
    case 'hourglass':
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20 opacity-90" fill="none" aria-hidden="true">
          <line x1="36" y1="24" x2="84" y2="24" stroke={foil} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="36" y1="96" x2="84" y2="96" stroke={foil} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M42 24 C42 46, 56 54, 60 60 C64 54, 78 46, 78 24" stroke={foil} strokeWidth="1.3" />
          <path d="M42 96 C42 74, 56 66, 60 60 C64 66, 78 74, 78 96" stroke={foil} strokeWidth="1.3" />
          <polygon points="48,92 72,92 60,76" fill={foil} fillOpacity="0.35" />
          <circle cx="60" cy="68" r="1.4" fill={foil} />
        </svg>
      );
    case 'sunburst':
    default:
      return (
        <svg viewBox="0 0 120 120" className="w-20 h-20 opacity-90" fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="15" stroke={foil} strokeWidth="1.4" fill={foil} fillOpacity="0.22" />
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30 * Math.PI) / 180;
            const x1 = 60 + Math.cos(angle) * 22;
            const y1 = 60 + Math.sin(angle) * 22;
            const x2 = 60 + Math.cos(angle) * (i % 2 === 0 ? 40 : 31);
            const y2 = 60 + Math.sin(angle) * (i % 2 === 0 ? 40 : 31);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={foil}
                strokeWidth={i % 2 === 0 ? '1.3' : '0.9'}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      );
  }
}

export function BookCover({ book, className = '', size = 'md' }: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showPhoto = Boolean(book.coverImage) && !imgFailed;

  const titleClasses =
    size === 'sm'
      ? 'text-xs leading-snug line-clamp-2'
      : size === 'lg'
      ? 'text-xl sm:text-2xl leading-tight line-clamp-3'
      : 'text-[15px] leading-snug line-clamp-3';

  const authorClasses =
    size === 'sm' ? 'text-[10px]' : size === 'lg' ? 'text-xs tracking-[0.14em]' : 'text-[11px]';

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-lg select-none shadow-[0_10px_28px_-12px_rgba(56,42,38,0.35)] ${className}`}
      style={{ backgroundColor: book.coverPalette.bg }}
    >
      {showPhoto ? (
        <>
          <img
            src={book.coverImage}
            alt={`Editorial cover artwork for ${book.title} by ${book.author}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          {/* Subtle clothbound spine edge & refined dark bottom scrim for edition lettering */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/30 via-white/10 to-transparent" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#241916]/85 via-[#241916]/20 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5 sm:p-4 text-[#F7F0E6]">
            <p className="font-serif font-medium tracking-tight leading-snug text-sm sm:text-[15px] drop-shadow-sm line-clamp-2">
              {book.title}
            </p>
            <p className="mt-0.5 text-[11px] text-[#F7F0E6]/85 truncate">{book.author}</p>
          </div>
        </>
      ) : (
        <div
          className="relative flex h-full w-full flex-col justify-between p-4 sm:p-5 linen-grain"
          style={{
            background: `linear-gradient(155deg, ${book.coverPalette.bg} 0%, #241916 140%)`,
            color: book.coverPalette.text,
          }}
        >
          {/* Hardcover spine crease */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-3.5 bg-gradient-to-r from-black/35 via-white/10 to-transparent" />
          {/* Foil inner editorial frame */}
          <div
            className="pointer-events-none absolute inset-2.5 sm:inset-3 rounded-[4px] border opacity-35"
            style={{ borderColor: book.coverPalette.foil }}
          />

          <div className="relative z-10 text-center pt-1 px-1.5">
            <p
              className="text-[10px] tracking-[0.18em] uppercase opacity-75 truncate"
              style={{ color: book.coverPalette.foil }}
            >
              {book.genre}
            </p>
            <h4 className={`mt-1.5 font-serif font-medium tracking-tight ${titleClasses}`}>
              {book.title}
            </h4>
          </div>

          <div className="relative z-10 flex items-center justify-center my-auto py-1">
            <MotifArtwork motif={book.coverMotif} foil={book.coverPalette.foil} />
          </div>

          <div className="relative z-10 text-center pb-1 px-1.5">
            <div
              className="mx-auto mb-2 h-px w-10 opacity-45"
              style={{ backgroundColor: book.coverPalette.foil }}
            />
            <p className={`font-sans uppercase tracking-[0.12em] opacity-90 truncate ${authorClasses}`}>
              {book.author}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
