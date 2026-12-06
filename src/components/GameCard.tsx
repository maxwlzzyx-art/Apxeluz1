import React, { useState } from 'react';
import { Star, Download, Bookmark, Layers } from 'lucide-react';
import { Game } from '../types/game';
import { sanitizeMediaUrl } from '../utils/mediaSanitizer';

interface GameCardProps {
  game: Game;
  onSelect: (game: Game) => void;
  isSaved?: boolean;
  onToggleSave?: (gameId: string, e: React.MouseEvent) => void;
  ranking?: number;
  headingLevel?: 'h2' | 'h3';
  fluid?: boolean;
}

export const GameCard: React.FC<GameCardProps> = ({
  game,
  onSelect,
  isSaved = false,
  onToggleSave,
  ranking,
  headingLevel = 'h3',
  fluid = false,
}) => {
  const HeadingTag = headingLevel;
  const [imgFailed, setImgFailed] = useState(false);
  const cleanCoverUrl = sanitizeMediaUrl(game.coverUrl);

  return (
    <div
      onClick={() => onSelect(game)}
      className={`group relative flex flex-col cursor-pointer rounded-3xl liquid-glass-card perf-card overflow-hidden text-left snap-start focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] dark:focus-visible:ring-[#2DD4BF] ${
        fluid ? 'w-full' : 'flex-shrink-0 w-[160px] sm:w-[198px] md:w-[216px]'
      }`}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(game);
        }
      }}
      aria-label={`View details for ${game.title} version ${game.version}`}
    >
      {/* Cover Image Container (1:1 Icon Aspect with Inset Optical Bezel) */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#E3EBEF] dark:bg-[#0D1821] ring-1 ring-inset ring-black/5 dark:ring-white/8">
        {!imgFailed && cleanCoverUrl ? (
          <img
            src={cleanCoverUrl}
            alt={game.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.035] transition-transform duration-300 ease-out"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#DFF2EF] dark:bg-[#0C2629]">
            <Layers className="w-8 h-8 text-[#0D9488] dark:text-[#2DD4BF] mb-2" />
            <span className="text-xs font-bold text-[#0C212C] dark:text-[#ECF4F8] line-clamp-2">
              {game.title}
            </span>
          </div>
        )}

        {/* Top Specular Edge Gleam + Bottom Shelf Rim (Zero Gradient) */}
        <div className="absolute inset-x-0 top-0 h-px bg-white/60 dark:bg-white/20 pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-1 bg-[#0C212C]/10 dark:bg-black/35 pointer-events-none" />

        {/* Corner Status / Ranking Indicator */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 z-10 pointer-events-none">
          <span
            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold tracking-wide backdrop-blur-md border shadow-sm ${
              game.status === 'Official'
                ? 'bg-white/86 dark:bg-[#0B1F20]/84 text-[#0F766E] dark:text-[#5EEAD4] border-white/95 dark:border-[#2DD4BF]/30'
                : 'bg-[#DBEAF6]/90 dark:bg-[#0C2236]/86 text-[#165985] dark:text-[#7DD3FC] border-white/90 dark:border-[#38BDF8]/30'
            }`}
          >
            {game.status}
          </span>

          {ranking !== undefined && (
            <span
              className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold tabular-nums backdrop-blur-md border shadow-sm ${
                ranking === 1
                  ? 'bg-[#FEF3C7]/94 dark:bg-[#3A2909]/90 text-[#7C4A03] dark:text-[#FDE68A] border-white/90 dark:border-[#FBBF24]/40'
                  : ranking === 2
                  ? 'bg-white/88 dark:bg-[#172735]/90 text-[#0C212C] dark:text-[#ECF4F8] border-white/95 dark:border-white/20'
                  : ranking === 3
                  ? 'bg-[#FFE4E6]/92 dark:bg-[#3B121B]/90 text-[#9F1239] dark:text-[#FDA4AF] border-white/90 dark:border-[#FB7185]/35'
                  : 'bg-white/82 dark:bg-[#0E1B26]/85 text-[#0C212C] dark:text-[#A9C0CD] border-white/90 dark:border-white/15'
              }`}
            >
              #{ranking}
            </span>
          )}
        </div>

        {/* Tactile Floating Bookmark Keycap Button (>= 40px touch hitbox) */}
        {onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(game.id, e);
            }}
            className={`absolute bottom-2.5 right-2.5 min-w-[40px] min-h-[40px] p-2 rounded-2xl flex items-center justify-center cursor-pointer tactile-press ${
              isSaved
                ? 'liquid-glass-button text-white'
                : 'glass-keycap text-[#0C212C] dark:text-[#ECF4F8] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]'
            }`}
            aria-label={isSaved ? `Remove ${game.title} from saved` : `Save ${game.title}`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      {/* Clean Sculpted Info Area */}
      <div className="p-3 sm:p-4 flex flex-col flex-grow justify-between gap-2.5">
        <div>
          <HeadingTag
            className="heading-font text-[13.5px] sm:text-[15px] font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors truncate leading-snug"
            title={game.title}
          >
            {game.title}
          </HeadingTag>

          <p className="text-[11px] text-[#526C7B] dark:text-[#9BB3C1] mt-1 truncate font-medium tabular-nums">
            {game.version} · {game.category} · {game.architecture.includes('64') ? 'ARM64' : 'ARM32'}
          </p>
        </div>

        {/* Meta Stats Row */}
        <div className="flex items-center justify-between text-[11px] text-[#526C7B] dark:text-[#9BB3C1] pt-2.5 border-t border-[#0C212C]/8 dark:border-[#ECF4F8]/10 tabular-nums">
          <div className="flex items-center gap-1 font-semibold text-[#7C4A03] dark:text-[#FCD34D]">
            <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706] dark:fill-[#FBBF24] dark:text-[#FBBF24]" />
            <span>{game.rating.toFixed(1)}</span>
          </div>

          <div className="flex items-center gap-1 font-mono font-semibold text-[#365261] dark:text-[#A9C0CD]">
            <Download className="w-3 h-3 text-[#0D9488] dark:text-[#2DD4BF]" />
            <span>{game.downloads}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
