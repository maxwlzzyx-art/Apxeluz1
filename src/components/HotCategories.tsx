import React, { useRef } from 'react';
import {
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Sword,
  Compass,
  Layers,
  Shield,
  Cpu,
  Gauge,
  Trophy,
  Boxes,
  FolderOpen,
} from 'lucide-react';
import { HOT_CATEGORIES } from '../data/games';
import { HotCategoriesSkeleton } from './GameCardSkeleton';

interface HotCategoriesProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  onSeeMore?: () => void;
  categories?: typeof HOT_CATEGORIES;
  isLoading?: boolean;
}

export const HotCategories: React.FC<HotCategoriesProps> = ({
  selectedCategory,
  onSelectCategory,
  onSeeMore,
  categories = HOT_CATEGORIES,
  isLoading = false,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const getCategoryIcon = (iconName: string, isSelected: boolean) => {
    const toneTeal = isSelected ? 'text-white' : 'text-[#0D9488] dark:text-[#2DD4BF]';
    const toneSky = isSelected ? 'text-white' : 'text-[#1D6FA5] dark:text-[#38BDF8]';
    const toneGold = isSelected ? 'text-white' : 'text-[#B45309] dark:text-[#FBBF24]';

    switch (iconName) {
      case 'Sword':
        return <Sword className={`w-4 h-4 ${toneTeal}`} />;
      case 'Compass':
        return <Compass className={`w-4 h-4 ${toneSky}`} />;
      case 'Layers':
        return <Layers className={`w-4 h-4 ${toneTeal}`} />;
      case 'Sparkles':
        return <Sparkles className={`w-4 h-4 ${toneSky}`} />;
      case 'Shield':
        return <Shield className={`w-4 h-4 ${toneTeal}`} />;
      case 'Cpu':
        return <Cpu className={`w-4 h-4 ${toneSky}`} />;
      case 'Gauge':
        return <Gauge className={`w-4 h-4 ${toneTeal}`} />;
      case 'Trophy':
        return <Trophy className={`w-4 h-4 ${toneGold}`} />;
      case 'Boxes':
      default:
        return <Boxes className={`w-4 h-4 ${toneTeal}`} />;
    }
  };

  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const offset = direction === 'left' ? -300 : 300;
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  return (
    <section className="w-full">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#D6F2EE] dark:bg-[#0C3535] border border-[#0D9488]/20 dark:border-[#2DD4BF]/25 flex items-center justify-center shadow-sm">
            <Sparkles className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
          </div>
          <div>
            <h2 className="heading-font text-lg sm:text-xl font-bold tracking-tight text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle">
              Hot Categories
            </h2>
          </div>
        </div>

        {categories && categories.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleScroll('left')}
                className="min-w-[38px] min-h-[38px] p-2 rounded-xl liquid-glass-button-secondary text-[#365261] dark:text-[#A9C0CD] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] flex items-center justify-center cursor-pointer"
                aria-label="Scroll categories left"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleScroll('right')}
                className="min-w-[38px] min-h-[38px] p-2 rounded-xl liquid-glass-button-secondary text-[#365261] dark:text-[#A9C0CD] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] flex items-center justify-center cursor-pointer"
                aria-label="Scroll categories right"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {onSeeMore && (
              <button
                type="button"
                onClick={onSeeMore}
                className="min-h-[40px] px-2.5 flex items-center gap-1 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:text-[#0F766E] dark:hover:text-[#5EEAD4] transition-colors group cursor-pointer tactile-press whitespace-nowrap"
                aria-label="See more categories"
              >
                <span>Filters</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Category Content */}
      {isLoading && (!categories || categories.length === 0) ? (
        <HotCategoriesSkeleton />
      ) : !categories || categories.length === 0 ? (
        <div className="p-5 sm:p-6 rounded-3xl liquid-glass flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#DFF2EF] dark:bg-[#0C3535] border border-[#CFDCE3] dark:border-[#203445] flex items-center justify-center text-[#0D9488] dark:text-[#2DD4BF] shadow-sm">
              <FolderOpen className="w-6 h-6 stroke-[1.6]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0C212C] dark:text-[#ECF4F8]">
                No Categories Configured
              </h3>
              <p className="text-xs text-[#526C7B] dark:text-[#9BB3C1] mt-0.5">
                Categories will appear automatically as collections are added.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="flex items-center gap-2.5 overflow-x-auto no-scrollbar mobile-scroll-row scroll-smooth pb-2 pt-0.5 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory"
        >
          {/* All Categories Interactive Filter Tab */}
          <button
            type="button"
            onClick={() => onSelectCategory('All')}
            className={`snap-start flex-shrink-0 min-h-[48px] flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold cursor-pointer tactile-press whitespace-nowrap ${
              selectedCategory === 'All'
                ? 'liquid-glass-button text-white'
                : 'liquid-glass-button-secondary text-[#0C212C] dark:text-[#ECF4F8]'
            }`}
            aria-label="All Categories"
          >
            <span>All Categories</span>
          </button>

          {categories.map((cat) => {
            const isSelected = selectedCategory.toLowerCase() === cat.id.toLowerCase();
            return (
              <button
                type="button"
                key={cat.id}
                onClick={() => onSelectCategory(isSelected ? 'All' : cat.id)}
                className={`snap-start flex-shrink-0 min-h-[48px] flex items-center gap-2.5 px-3.5 py-2 rounded-2xl cursor-pointer group ${
                  isSelected
                    ? 'liquid-glass-button text-white'
                    : 'liquid-glass-card text-[#0C212C] dark:text-[#ECF4F8]'
                }`}
                aria-label={`Filter by ${cat.name}`}
              >
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                    isSelected ? 'bg-white/22 text-white' : 'recessed-well'
                  }`}
                >
                  {getCategoryIcon(cat.icon, isSelected)}
                </div>
                <div className="flex flex-col text-left leading-tight">
                  <span className="text-xs font-bold whitespace-nowrap">{cat.name}</span>
                  <span
                    className={`text-[11px] font-mono tabular-nums font-medium ${
                      isSelected
                        ? 'text-white/90'
                        : 'text-[#526C7B] dark:text-[#7B96A6]'
                    }`}
                  >
                    {cat.count} items
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
