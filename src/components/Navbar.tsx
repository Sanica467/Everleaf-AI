import { BookOpen, ChevronDown, LayoutDashboard, LogOut, Menu, Shield, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PageRoute, PublicUser } from '../types.ts';

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  user: PublicUser | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenOnboarding: () => void;
  onLogout: () => void;
}

const NAV_LINKS: Array<{ page: PageRoute; label: string }> = [
  { page: 'home', label: 'Home' },
  { page: 'discover', label: 'Discover' },
  { page: 'genres', label: 'Genres' },
  { page: 'recommendations', label: 'Recommendations' },
  { page: 'library', label: 'My Library' },
];

export function Navbar({
  currentPage,
  onNavigate,
  user,
  onOpenAuth,
  onOpenOnboarding,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleNav = (page: PageRoute) => {
    onNavigate(page);
    setMobileOpen(false);
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#382A26]/10 bg-[#F7F0E6]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 h-16">
        {/* Zone 1: Brand Wordmark with small book icon */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B9674B] rounded"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#722F43] text-[#F7F0E6]">
            <BookOpen className="h-4 w-4" />
          </span>
          <span className="font-serif text-xl font-semibold tracking-tight text-[#382A26]">
            Everleaf <span className="font-normal italic text-[#B9674B]">AI</span>
          </span>
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => {
            const active = currentPage === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleNav(item.page)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#722F43]' : 'text-[#6C5A54] hover:text-[#382A26]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#B9674B]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action or Signed-In Account Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2.5 rounded-lg border border-[#382A26]/15 bg-[#FBF7F1] px-3.5 py-2 text-sm font-medium text-[#382A26] hover:border-[#B9674B]/50 transition-colors whitespace-nowrap shrink-0"
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold text-[#F7F0E6]"
                  style={{ backgroundColor: user.avatarTone }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[110px] truncate">{user.name.split(' ')[0]}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#6C5A54]" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#382A26]/12 bg-[#FBF7F1] py-2 shadow-[0_18px_36px_-14px_rgba(56,42,38,0.25)]">
                  <div className="px-4 py-2 border-b border-[#382A26]/10">
                    <p className="text-sm font-medium text-[#382A26] truncate">{user.name}</p>
                    <p className="text-xs text-[#6C5A54] truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNav('dashboard')}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-[#382A26] hover:bg-[#EFE5D8] transition-colors"
                  >
                    <LayoutDashboard className="h-4 w-4 text-[#B9674B]" />
                    Reader Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenOnboarding();
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-[#382A26] hover:bg-[#EFE5D8] transition-colors"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-[#74866A]" />
                    Reading Preferences
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('admin')}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-[#382A26] hover:bg-[#EFE5D8] transition-colors"
                  >
                    <Shield className="h-4 w-4 text-[#722F43]" />
                    Admin Panel
                  </button>
                  <div className="my-1 border-t border-[#382A26]/10" />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-[#722F43] hover:bg-[#F6E6E6] transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#722F43] px-4 py-2 text-sm font-medium text-[#F7F0E6] transition-colors hover:bg-[#5A2233] whitespace-nowrap shrink-0"
            >
              Login / Sign Up
            </button>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg border border-[#382A26]/15 text-[#382A26]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#382A26]/10 bg-[#FBF7F1] px-4 py-4 space-y-1">
          {NAV_LINKS.map((item) => {
            const active = currentPage === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleNav(item.page)}
                className={`block w-full rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                  active ? 'bg-[#EFE5D8] text-[#722F43]' : 'text-[#382A26] hover:bg-[#EFE5D8]/60'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="block w-full rounded-lg px-3.5 py-2.5 text-left text-sm font-medium text-[#382A26] hover:bg-[#EFE5D8]/60"
          >
            Reader Dashboard
          </button>
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className="block w-full rounded-lg px-3.5 py-2.5 text-left text-sm font-medium text-[#382A26] hover:bg-[#EFE5D8]/60"
          >
            Admin Panel
          </button>
          {!user && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('login');
                }}
                className="w-full rounded-lg bg-[#722F43] px-4 py-2.5 text-sm font-medium text-[#F7F0E6]"
              >
                Login / Sign Up
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
