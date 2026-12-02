import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import type { NavView } from '../types/bike';

interface NavbarProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  garageCount: number;
}

const NAV_ITEMS: { id: NavView; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'showroom', label: 'Showroom' },
  { id: 'detail', label: 'Bike Detail' },
  { id: 'drag-strip', label: 'Drag Strip' },
  { id: 'garage', label: 'My Garage' },
];

export function Navbar({
  activeView,
  onNavigate,
  isDark,
  onToggleTheme,
  garageCount,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (view: NavView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-slate-200 dark:border-white/10 bg-[#F4F6F8]/95 dark:bg-[#0D0F12]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="font-display text-lg font-bold tracking-tight text-[#0D0F12] dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007C8C] dark:focus-visible:ring-[#CCFF00] rounded-sm"
        >
          Ebike Website
        </button>

        {/* Zone 2: 5 clean single-line text navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            const label =
              item.id === 'garage' && garageCount > 0
                ? `${item.label} (${garageCount})`
                : item.label;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007C8C] dark:focus-visible:ring-[#CCFF00] rounded-sm ${
                  isActive
                    ? 'text-[#0D0F12] dark:text-[#CCFF00]'
                    : 'text-slate-600 hover:text-[#0D0F12] dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-[#0D0F12] dark:bg-[#CCFF00]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Mobile Menu Button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#161A20] px-3.5 py-2 text-xs font-semibold text-[#0D0F12] dark:text-slate-100 hover:border-slate-400 dark:hover:border-[#CCFF00]/60 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007C8C] dark:focus-visible:ring-[#CCFF00]"
          >
            {isDark ? (
              <>
                <Sun className="h-4 w-4 text-[#CCFF00]" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[#007C8C]" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex h-[44px] w-[44px] items-center justify-center rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#161A20] text-[#0D0F12] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007C8C] dark:focus-visible:ring-[#CCFF00]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden border-b border-slate-200 dark:border-white/10 bg-[#F4F6F8] dark:bg-[#0D0F12] px-4 py-3"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              const label =
                item.id === 'garage' && garageCount > 0
                  ? `${item.label} (${garageCount})`
                  : item.label;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#0D0F12] text-white dark:bg-[#CCFF00] dark:text-[#0D0F12]'
                      : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-[#161A20]'
                  }`}
                >
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
