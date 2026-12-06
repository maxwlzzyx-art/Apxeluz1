import React, { useRef } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  Package,
  Zap,
  Trophy,
  Sparkles,
  Inbox,
  Plus,
} from 'lucide-react';
import { Game } from '../types/game';
import { GameCard } from './GameCard';
import { GameCardSkeleton } from './GameCardSkeleton';
import { getSkeletonCountForLayout } from '../utils/loadingState';

interface GameRowProps {
  title: string;
  subtitle?: string;
  iconType: 'package' | 'lightning' | 'trophy' | 'sparkles';
  games: Game[];
  onSelectGame: (game: Game) => void;
  onSeeMore?: () => void;
  savedGameIds: Set<string>;
  onToggleSave: (gameId: string, e: React.MouseEvent) => void;
  showRanking?: boolean;
  emptyMessage?: string;
  onAddContent?: () => void;
  isLoading?: boolean;
}

export const GameRow: React.FC<GameRowProps> = ({
  title,
  subtitle,
  iconType,
  games,
  onSelectGame,
  onSeeMore,
  savedGameIds,
  onToggleSave,
  showRanking = false,
  emptyMessage = 'No items currently in this section. Ready for new releases.',
  onAddContent,
  isLoading = false,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const getSectionIcon = () => {
    switch (iconType) {
      case 'package':
        return (
          <div className="w-9 h-9 rounded-xl bg-[#D6F2EE] dark:bg-[#0C3535] border border-[#0D9488]/20 dark:border-[#2DD4BF]/25 flex items-center justify-center shadow-sm shrink-0">
            <Package className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
          </div>
        );
      case 'lightning':
        return (
          <div className="w-9 h-9 rounded-xl bg-[#DBEAF6] dark:bg-[#0E2B42] border border-[#1D6FA5]/20 dark:border-[#38BDF8]/25 flex items-center justify-center shadow-sm shrink-0">
            <Zap className="w-4 h-4 text-[#1D6FA5] dark:text-[#38BDF8]" />
          </div>
        );
      case 'trophy':
        return (
          <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] dark:bg-[#2C210B] border border-[#D97706]/25 dark:border-[#FBBF24]/30 flex items-center justify-center shadow-sm shrink-0">
            <Trophy className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" />
          </div>
        );
      case 'sparkles':
      default:
        return (
          <div className="w-9 h-9 rounded-xl bg-[#E2EEF8] dark:bg-[#0E2B42] border border-[#1D6FA5]/20 dark:border-[#38BDF8]/25 flex items-center justify-center shadow-sm shrink-0">
            <Sparkles className="w-4 h-4 text-[#1D6FA5] dark:text-[#38BDF8]" />
          </div>
        );
    }
  };

  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = direction === 'left' ? -420 : 420;
      scrollContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <section className="w-full">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          {getSectionIcon()}
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <h2 className="heading-font text-lg sm:text-xl font-bold tracking-tight text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle truncate">
                {title}
              </h2>
              {isLoading && games.length === 0 ? (
                <span
                  aria-hidden="true"
                  className="inline-block h-4 w-7 rounded-md liquid-glass-skeleton-slot"
                />
              ) : (
                <span className="text-xs font-mono text-[#526C7B] dark:text-[#7B96A6] font-semibold tabular-nums shrink-0">
                  {games.length}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-xs text-[#526C7B] dark:text-[#7B96A6] truncate hidden sm:block">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {games.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scroll('left')}
                className="min-w-[38px] min-h-[38px] p-2 rounded-xl liquid-glass-button-secondary text-[#365261] dark:text-[#A9C0CD] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] flex items-center justify-center cursor-pointer"
                aria-label={`Scroll ${title} left`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scroll('right')}
                className="min-w-[38px] min-h-[38px] p-2 rounded-xl liquid-glass-button-secondary text-[#365261] dark:text-[#A9C0CD] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] flex items-center justify-center cursor-pointer"
                aria-label={`Scroll ${title} right`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {onSeeMore && (
              <button
                type="button"
                onClick={onSeeMore}
                className="min-h-[40px] px-2.5 flex items-center gap-1 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:text-[#0F766E] dark:hover:text-[#5EEAD4] transition-colors group cursor-pointer tactile-press whitespace-nowrap"
                aria-label={`See more ${title}`}
              >
                <span>See all</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content Area: Skeleton Loader, Empty State, or Cards */}
      {isLoading && games.length === 0 ? (
        <div
          role="status"
          aria-busy="true"
          aria-label={`Loading ${title}`}
          data-testid={`skeleton-row-${iconType}`}
          className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar mobile-scroll-row pb-3 pt-1 -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          <span className="sr-only">Loading {title}</span>
          {Array.from({ length: getSkeletonCountForLayout('row') }).map((_, idx) => (
            <GameCardSkeleton key={idx} showRanking={showRanking} />
          ))}
        </div>
      ) : games.length === 0 ? (
        <div className="p-5 sm:p-7 rounded-3xl liquid-glass flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#DFF2EF] dark:bg-[#0C3535] border border-[#CFDCE3] dark:border-[#203445] flex items-center justify-center text-[#0D9488] dark:text-[#2DD4BF] shadow-sm">
              <Inbox className="w-6 h-6 stroke-[1.5]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0C212C] dark:text-[#ECF4F8]">
                No {title.toLowerCase()} currently available
              </h3>
              <p className="text-xs text-[#526C7B] dark:text-[#9BB3C1] mt-0.5 max-w-md">
                {emptyMessage}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onAddContent ? (
              <button
                type="button"
                onClick={onAddContent}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl liquid-glass-button text-xs font-bold text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Submit Item</span>
              </button>
            ) : (
              <span className="text-xs font-medium text-[#526C7B] dark:text-[#7B96A6]">
                Awaiting Content
              </span>
            )}
          </div>
        </div>
      ) : (
        <div
          ref={scrollContainerRef}
          className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar mobile-scroll-row scroll-smooth pb-3 pt-1 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory"
        >
          {games.map((game, index) => (
            <GameCard
              key={game.id}
              game={game}
              onSelect={onSelectGame}
              isSaved={savedGameIds.has(game.id)}
              onToggleSave={onToggleSave}
              ranking={showRanking ? index + 1 : undefined}
            />
          ))}
        </div>
      )}
    </section>
  );
};
