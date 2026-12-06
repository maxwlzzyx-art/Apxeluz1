import React, { useRef, useState } from 'react';
import {
  Compass,
  Search,
  X,
  Bookmark,
  Filter,
  Layers,
  Shield,
  Crown,
  Sun,
  Moon,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const WEB_PROFILE_ICON_URL =
  'https://cdn.phototourl.com/anon/2026-11-15-95ccde76-958a-450f-91b0-60424cee492b.jpg';

interface HeaderProps {
  activeTab: 'home' | 'saved' | 'premium' | 'admin' | 'all';
  setActiveTab: (tab: 'home' | 'saved' | 'premium' | 'admin' | 'all') => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  savedCount: number;
  onOpenFilters?: () => void;
  isFiltersOpen?: boolean;
  onNavigateHome: () => void;
  onNavigatePremium?: () => void;
  onOpenAdminLogin: () => void;
  isAdminAuthenticated: boolean;
  showRepositorySearch?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  savedCount,
  onOpenFilters,
  isFiltersOpen,
  onNavigateHome,
  onNavigatePremium,
  onOpenAdminLogin,
  isAdminAuthenticated,
  showRepositorySearch = true,
}) => {
  const { isDark, toggleTheme } = useTheme();

  // 5-click hidden admin entry tracker
  const clickCountRef = useRef(0);
  const clickTimerRef = useRef<NodeJS.Timeout | null>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const [profileIconFailed, setProfileIconFailed] = useState(false);

  const handleLogoClick = () => {
    clickCountRef.current += 1;

    if (clickTimerRef.current) {
      clearTimeout(clickTimerRef.current);
    }

    if (clickCountRef.current >= 5) {
      clickCountRef.current = 0;
      onOpenAdminLogin();
      return;
    }

    clickTimerRef.current = setTimeout(() => {
      clickCountRef.current = 0;
    }, 1200);

    if (clickCountRef.current === 1) {
      onNavigateHome();
    }
  };

  const handleMobileSearchJump = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      mobileSearchInputRef.current?.focus();
    }, 180);
  };

  return (
    <>
      {/* Compact Sticky Liquid Glass Top Bar (combined height with mobile bottom dock <= 15% cap) */}
      <header className="sticky top-0 z-40 w-full liquid-glass-navbar border-b">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-[54px] md:h-[68px] flex items-center justify-between gap-3 md:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={handleLogoClick}
            className="flex items-center gap-2.5 group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] dark:focus-visible:ring-[#2DD4BF] rounded-2xl p-1 -m-1 select-none cursor-pointer tactile-press shrink-0"
            aria-label="APXELUZ Home"
            title="APXELUZ"
          >
            <div className="w-8 h-8 md:w-9 md:h-9 rounded-xl md:rounded-2xl overflow-hidden bg-[#D6F2EE] dark:bg-[#0C3535] border border-[#CFDCE3] dark:border-[#203445] shadow-sm flex items-center justify-center text-[#0D9488] dark:text-[#2DD4BF] shrink-0">
              {!profileIconFailed ? (
                <img
                  src={WEB_PROFILE_ICON_URL}
                  alt="APXELUZ"
                  referrerPolicy="no-referrer"
                  onError={() => setProfileIconFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Layers className="w-4 h-4 md:w-5 md:h-5" />
              )}
            </div>
            <span className="heading-font font-extrabold text-base md:text-xl tracking-tight text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle whitespace-nowrap">
              APXE<span className="text-[#0D9488] dark:text-[#2DD4BF]">LUZ</span>
            </span>
          </button>

          {/* Zone 2 (Desktop): Clean Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Primary Navigation">
            <a
              href="/"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                  e.preventDefault();
                  setActiveTab('home');
                  onNavigateHome();
                }
              }}
              className={`min-h-[40px] flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer tactile-press border ${
                activeTab === 'home'
                  ? 'text-[#0F766E] dark:text-[#5EEAD4] bg-[#D6F2EE]/90 dark:bg-[#0D9488]/22 border-[#0D9488]/30 dark:border-[#2DD4BF]/35 shadow-sm'
                  : 'text-[#365261] dark:text-[#A9C0CD] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] hover:bg-[#E3EBEF]/80 dark:hover:bg-[#172735]/80 border-transparent'
              }`}
              aria-label="Discover"
            >
              <Compass className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
              <span>Discover</span>
            </a>

            <a
              href="/premium"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                  e.preventDefault();
                  setActiveTab('premium');
                  if (onNavigatePremium) onNavigatePremium();
                }
              }}
              className={`min-h-[40px] flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer tactile-press border ${
                activeTab === 'premium'
                  ? 'text-[#7C4A03] dark:text-[#FDE68A] bg-[#FEF3C7]/95 dark:bg-[#D97706]/22 border-[#D97706]/35 dark:border-[#FBBF24]/38 shadow-sm'
                  : 'text-[#7C4A03] dark:text-[#FCD34D]/90 hover:bg-[#FEF3C7]/70 dark:hover:bg-[#D97706]/14 border-transparent'
              }`}
              aria-label="Premium Game"
            >
              <Crown className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24]" />
              <span>Premium</span>
            </a>

            <a
              href="/saved"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                  e.preventDefault();
                  setActiveTab('saved');
                }
              }}
              className={`min-h-[40px] flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer tactile-press border ${
                activeTab === 'saved'
                  ? 'text-[#165985] dark:text-[#7DD3FC] bg-[#DBEAF6]/95 dark:bg-[#0284C7]/22 border-[#1D6FA5]/30 dark:border-[#38BDF8]/35 shadow-sm'
                  : 'text-[#365261] dark:text-[#A9C0CD] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] hover:bg-[#E3EBEF]/80 dark:hover:bg-[#172735]/80 border-transparent'
              }`}
              aria-label="Saved Items"
              title="Saved Items"
            >
              <Bookmark className="w-4 h-4 text-[#1D6FA5] dark:text-[#38BDF8]" />
              <span>Saved</span>
              {savedCount > 0 && (
                <span className="text-xs font-mono font-bold tabular-nums text-[#1D6FA5] dark:text-[#38BDF8]">
                  ({savedCount})
                </span>
              )}
            </a>

            {isAdminAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('admin');
                  if (window.location.pathname !== '/admin') {
                    window.history.pushState(null, '', '/admin');
                  }
                }}
                className={`min-h-[40px] flex items-center gap-1.5 px-4 py-2 rounded-2xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer tactile-press ${
                  activeTab === 'admin'
                    ? 'text-white liquid-glass-button'
                    : 'text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#E3EBEF]/80 dark:hover:bg-[#172735]/80 border border-transparent'
                }`}
                aria-label="Admin Dashboard"
                title="Admin Dashboard"
              >
                <Shield className="w-4 h-4" />
                <span>Admin</span>
              </button>
            )}
          </nav>

          {/* Zone 3 (Desktop): Search Input + Filter + Light/Dark Theme Toggle */}
          <div className="hidden md:flex items-center gap-2 flex-1 max-w-md justify-end">
            <div className="relative flex-1 max-w-[260px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 w-4 h-4 text-[#526C7B] dark:text-[#7B96A6] pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (!showRepositorySearch && e.target.value.trim()) {
                    setActiveTab('home');
                    onNavigateHome();
                  }
                }}
                placeholder="Search games, apps & mods..."
                aria-label="Search games, apps and mods"
                className="w-full min-h-[40px] liquid-glass-input text-[#0C212C] dark:text-[#ECF4F8] text-xs font-medium placeholder:text-[#526C7B] dark:placeholder:text-[#7B96A6] pl-10 pr-8 py-2 rounded-2xl focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-10 p-1 rounded-xl text-[#526C7B] dark:text-[#7B96A6] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {showRepositorySearch && onOpenFilters && (
              <button
                type="button"
                onClick={onOpenFilters}
                className={`min-w-[40px] min-h-[40px] p-2.5 rounded-2xl flex items-center justify-center cursor-pointer tactile-press shrink-0 ${
                  isFiltersOpen
                    ? 'text-white liquid-glass-button'
                    : 'liquid-glass-button-secondary text-[#365261] dark:text-[#A9C0CD] hover:text-[#0C212C] dark:hover:text-[#ECF4F8]'
                }`}
                aria-label="Toggle filters"
                aria-pressed={Boolean(isFiltersOpen)}
                title="Filter options"
              >
                <Filter className="w-4 h-4" />
              </button>
            )}

            {/* Tactile Theme Mode Switcher (Light / Dark) */}
            <button
              type="button"
              onClick={toggleTheme}
              data-testid="theme-toggle-desktop"
              aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
              aria-pressed={isDark}
              title={isDark ? 'Mode Terang (Light)' : 'Mode Gelap (Dark)'}
              className="min-h-[40px] px-3 py-2 rounded-2xl liquid-glass-button-secondary text-[#0C212C] dark:text-[#ECF4F8] flex items-center gap-1.5 text-xs font-bold whitespace-nowrap cursor-pointer tactile-press shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] dark:focus-visible:ring-[#2DD4BF]"
            >
              {isDark ? (
                <>
                  <Sun className="w-4 h-4 text-[#FBBF24] shrink-0" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-[#1D6FA5] shrink-0" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>

          {/* Mobile Top Bar Right Actions (Search/Filter on Discover + Theme Toggle on ALL Routes) */}
          <div className="flex md:hidden items-center gap-1.5 shrink-0">
            {showRepositorySearch && (
              <>
                <button
                  type="button"
                  onClick={handleMobileSearchJump}
                  className="min-w-[40px] min-h-[40px] rounded-xl liquid-glass-subtle flex items-center justify-center text-[#0C212C] dark:text-[#ECF4F8] cursor-pointer"
                  aria-label="Focus search"
                >
                  <Search className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                </button>
                {onOpenFilters && (
                  <button
                    type="button"
                    onClick={onOpenFilters}
                    className={`min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center cursor-pointer tactile-press ${
                      isFiltersOpen
                        ? 'liquid-glass-button text-white'
                        : 'liquid-glass-subtle text-[#0C212C] dark:text-[#ECF4F8]'
                    }`}
                    aria-label="Toggle filters"
                    aria-pressed={Boolean(isFiltersOpen)}
                  >
                    <Filter className="w-4 h-4" />
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              data-testid="theme-toggle-mobile"
              aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
              aria-pressed={isDark}
              title={isDark ? 'Mode Terang' : 'Mode Gelap'}
              className="min-w-[40px] min-h-[40px] rounded-xl liquid-glass-button-secondary flex items-center justify-center text-[#0C212C] dark:text-[#ECF4F8] cursor-pointer tactile-press focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] dark:focus-visible:ring-[#2DD4BF]"
            >
              {isDark ? (
                <Sun className="w-[18px] h-[18px] text-[#FBBF24]" />
              ) : (
                <Moon className="w-[18px] h-[18px] text-[#1D6FA5]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Scrollable Search Capsule (Recessed Tactile Instrument Well) */}
      {showRepositorySearch && (
        <div className="md:hidden max-w-7xl w-full mx-auto px-4 pt-3">
          <div className="relative flex items-center">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 w-4 h-4 text-[#526C7B] dark:text-[#7B96A6] pointer-events-none" />
            <input
              ref={mobileSearchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search games, apps & mods..."
              aria-label="Search games, apps & mods"
              className="w-full min-h-[44px] liquid-glass-input text-[#0C212C] dark:text-[#ECF4F8] text-sm placeholder:text-[#526C7B] dark:placeholder:text-[#7B96A6] pl-10 pr-10 py-2 rounded-2xl focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 z-10 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#526C7B] dark:text-[#7B96A6] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Fixed Mobile Bottom Tab Dock (Thumb Zone Ergonomics, 60px + safe area <= 15% cap) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 liquid-glass-navbar border-t pb-safe-dock"
        aria-label="Mobile Navigation"
      >
        <div
          className={`grid ${isAdminAuthenticated ? 'grid-cols-4' : 'grid-cols-3'} items-center h-[60px] max-w-md mx-auto px-1.5`}
        >
          <button
            type="button"
            onClick={() => {
              setActiveTab('home');
              onNavigateHome();
            }}
            className={`relative min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-2xl mx-0.5 tactile-press cursor-pointer border ${
              activeTab === 'home'
                ? 'bg-[#D6F2EE]/95 dark:bg-[#0D9488]/24 text-[#0F766E] dark:text-[#5EEAD4] border-[#0D9488]/30 dark:border-[#2DD4BF]/35 shadow-sm'
                : 'text-[#526C7B] dark:text-[#7B96A6] border-transparent'
            }`}
            aria-label="Discover"
          >
            <Compass
              className={`w-[19px] h-[19px] transition-transform ${
                activeTab === 'home' ? 'text-[#0D9488] dark:text-[#2DD4BF] scale-105' : ''
              }`}
            />
            <span className="text-[10.5px] font-bold tracking-tight whitespace-nowrap">Discover</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('premium');
              if (onNavigatePremium) onNavigatePremium();
            }}
            className={`relative min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-2xl mx-0.5 tactile-press cursor-pointer border ${
              activeTab === 'premium'
                ? 'bg-[#FEF3C7]/95 dark:bg-[#D97706]/24 text-[#7C4A03] dark:text-[#FDE68A] border-[#D97706]/35 dark:border-[#FBBF24]/38 shadow-sm'
                : 'text-[#526C7B] dark:text-[#7B96A6] border-transparent'
            }`}
            aria-label="Premium Game"
          >
            <Crown
              className={`w-[19px] h-[19px] transition-transform ${
                activeTab === 'premium' ? 'text-[#D97706] dark:text-[#FBBF24] scale-105' : ''
              }`}
            />
            <span className="text-[10.5px] font-bold tracking-tight whitespace-nowrap">Premium</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('saved');
              if (window.location.pathname !== '/saved') {
                window.history.pushState(null, '', '/saved');
              }
            }}
            className={`relative min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-2xl mx-0.5 tactile-press cursor-pointer border ${
              activeTab === 'saved'
                ? 'bg-[#DBEAF6]/95 dark:bg-[#0284C7]/24 text-[#165985] dark:text-[#7DD3FC] border-[#1D6FA5]/30 dark:border-[#38BDF8]/35 shadow-sm'
                : 'text-[#526C7B] dark:text-[#7B96A6] border-transparent'
            }`}
            aria-label="Saved Items"
          >
            <div className="relative">
              <Bookmark
                className={`w-[19px] h-[19px] transition-transform ${
                  activeTab === 'saved' ? 'text-[#1D6FA5] dark:text-[#38BDF8] scale-105' : ''
                }`}
              />
              {savedCount > 0 && (
                <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#1D6FA5] dark:bg-[#0284C7] text-white text-[9px] font-mono font-bold flex items-center justify-center tabular-nums shadow-sm">
                  {savedCount}
                </span>
              )}
            </div>
            <span className="text-[10.5px] font-bold tracking-tight whitespace-nowrap">Saved</span>
          </button>

          {isAdminAuthenticated && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('admin');
                if (window.location.pathname !== '/admin') {
                  window.history.pushState(null, '', '/admin');
                }
              }}
              className={`min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-2xl mx-0.5 tactile-press cursor-pointer ${
                activeTab === 'admin'
                  ? 'liquid-glass-button text-white'
                  : 'text-[#526C7B] dark:text-[#7B96A6]'
              }`}
              aria-label="Admin Dashboard"
            >
              <Shield className="w-[19px] h-[19px]" />
              <span className="text-[10.5px] font-bold tracking-tight whitespace-nowrap">Admin</span>
            </button>
          )}
        </div>
      </nav>
    </>
  );
};
