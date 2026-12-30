import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppView } from '../types/sorryflix';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onOpenStudio: () => void;
}

export function TopNav({ activeView, onNavigate, onOpenStudio }: TopNavProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems: { label: string; view: AppView; sectionId?: string }[] = [
    { label: 'Home', view: 'home', sectionId: 'top' },
    { label: 'Episodes', view: 'home', sectionId: 'episodes' },
    { label: 'Artwork', view: 'artwork' },
    { label: 'Letters', view: 'home', sectionId: 'letters' },
    { label: 'BTS Reel', view: 'bts' },
  ];

  const handleLink = (item: { view: AppView; sectionId?: string }) => {
    setMobileOpen(false);
    onNavigate(item.view, item.sectionId);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-colors duration-300 ${
        scrolled || activeView !== 'home' || mobileOpen
          ? 'bg-[#09090b]/94 border-b border-[#f5efe6]/10'
          : 'bg-gradient-to-b from-[#09090b]/88 via-[#09090b]/45 to-transparent'
      }`}
    >
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 h-16 sm:h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleLink({ view: 'home', sectionId: 'top' })}
          className="font-display text-lg sm:text-xl font-semibold tracking-[0.18em] text-[#f5efe6] hover:text-[#d4b584] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          SORRYFLIX
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive =
              (item.view === 'artwork' && activeView === 'artwork') ||
              (item.view === 'bts' && activeView === 'bts') ||
              (item.view === 'home' && item.sectionId === 'top' && activeView === 'home');
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLink(item)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-[#f5efe6]' : 'text-[#c8bfb2] hover:text-[#f5efe6]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-0 h-[1.5px] bg-[#d4b584]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenStudio}
            className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-medium tracking-wide text-[#f5efe6] bg-[#6e1b2f] hover:bg-[#8f263e] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Studio
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#f5efe6] hover:text-[#d4b584] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation sheet */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#09090b] border-t border-[#f5efe6]/10 px-6 py-4 flex flex-col gap-1"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleLink(item)}
              className="text-left py-3 text-base text-[#f5efe6] border-b border-[#f5efe6]/5 hover:text-[#d4b584] transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenStudio();
            }}
            className="mt-3 w-full py-3 text-sm font-medium text-[#f5efe6] bg-[#6e1b2f] hover:bg-[#8f263e] rounded-sm transition-colors cursor-pointer"
          >
            Studio
          </button>
        </nav>
      )}
    </header>
  );
}
