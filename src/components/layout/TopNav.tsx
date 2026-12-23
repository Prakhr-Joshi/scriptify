import { ArrowRight, BookOpen, FileEdit, Home, Menu, Moon, PenTool, Sun, Type, X } from 'lucide-react';
import { useState } from 'react';
import type { NavSection } from '../../types/document';

interface TopNavProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'editor', label: 'Editor', icon: FileEdit },
  { id: 'fonts', label: 'Font Library', icon: Type },
  { id: 'about', label: 'Help & About', icon: BookOpen },
];

export function TopNav({ activeSection, onNavigate, isDark, onToggleTheme }: TopNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (section: NavSection) => {
    onNavigate(section);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between rounded-full border border-[#ddc0b8]/70 bg-white/75 px-4 shadow-[0_8px_32px_rgba(159,65,34,0.06)] backdrop-blur-xl sm:px-6 dark:border-[#4b3e37] dark:bg-[#231f19]/80">
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center gap-2.5 rounded-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122]"
        >
          <span className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-gradient-to-br from-[#9f4122] to-[#ff8a65] text-white shadow-xs">
            <PenTool className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-[#1d1c15] dark:text-[#f6f0e5]">
              Scriptify
            </span>
            <span className="hidden text-[10px] font-medium leading-none text-[#56423c] sm:block dark:text-[#c7b9b2]">
              Handwriting Studio
            </span>
          </span>
        </button>

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
                  isActive
                    ? 'bg-[#ffdbd0]/65 font-semibold text-[#752305] dark:bg-[#9f4122]/30 dark:text-[#ffb59e]'
                    : 'text-[#56423c] hover:bg-[#f3ede2] hover:text-[#1d1c15] dark:text-[#d5c8c1] dark:hover:bg-[#333029] dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[#ddc0b8]/70 bg-white/70 text-[#56423c] transition-colors hover:bg-[#f3ede2] hover:text-[#1d1c15] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#d5c8c1] dark:hover:bg-[#3b342b]"
          >
            {isDark ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {activeSection !== 'editor' && (
            <button
              type="button"
              onClick={() => handleSelect('editor')}
              className="hidden items-center gap-1.5 rounded-full bg-gradient-to-r from-[#9f4122] to-[#ff8a65] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] sm:inline-flex"
            >
              Start Writing
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[#ddc0b8]/70 bg-white/70 text-[#1d1c15] transition-colors hover:bg-[#f3ede2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] md:hidden dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#f6f0e5]"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="mx-auto mt-2 max-w-[1440px] rounded-2xl border border-[#ddc0b8]/70 bg-white/95 p-3 shadow-lg backdrop-blur-xl md:hidden dark:border-[#4b3e37] dark:bg-[#231f19]/95"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelect(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-2.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
                    isActive
                      ? 'bg-[#ffdbd0]/65 font-semibold text-[#752305] dark:bg-[#9f4122]/30 dark:text-[#ffb59e]'
                      : 'text-[#56423c] hover:bg-[#f3ede2] dark:text-[#d5c8c1] dark:hover:bg-[#333029]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
