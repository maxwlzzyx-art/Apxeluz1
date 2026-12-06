import React, { useState, useEffect, useRef } from 'react';
import {
  Crown,
  ShoppingBag,
  Clock,
  ShieldCheck,
  ChevronRight,
  Search,
  Link2,
  Check,
} from 'lucide-react';
import { PremiumGame, PremiumPaymentPlan } from '../types/premium';
import { safeFetchJson } from '../utils/apiClient';
import {
  formatRupiah,
  getStartingPrice,
  normalizePaymentPlans,
} from '../utils/premiumPlans';
import { useScrollLock } from '../utils/useScrollLock';
import { subscribeToPremiumGames } from '../lib/supabaseService';
import { GameSkeletonGrid } from './GameCardSkeleton';
import { getSkeletonCountForLayout } from '../utils/loadingState';
import {
  PREMIUM_CACHE_KEY,
  filterPublicPremiumGames,
  mergePremiumGameLists,
} from '../utils/premiumPersistence';
import {
  isLegacySamplePremiumGame,
  resolvePremiumIconUrl,
} from '../utils/mediaSanitizer';
import { PremiumDetailModal } from './PremiumDetailModal';

interface PremiumGamesViewProps {
  onNavigateHome: () => void;
  initialSlug?: string;
  onSyncSlug?: (slug?: string) => void;
}

interface ActiveSheetState {
  game: PremiumGame;
  planId?: string;
  step: 'detail' | 'confirm';
}

export const PremiumGamesView: React.FC<PremiumGamesViewProps> = ({
  onNavigateHome,
  initialSlug,
  onSyncSlug,
}) => {
  const [games, setGames] = useState<PremiumGame[]>(() => {
    try {
      const raw = localStorage.getItem(PREMIUM_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return filterPublicPremiumGames(
            parsed.filter((g) => !isLegacySamplePremiumGame(g))
          );
        }
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedGameId, setCopiedGameId] = useState<string | null>(null);
  const [failedCardImages, setFailedCardImages] = useState<Set<string>>(() => new Set());
  const [activeSheet, setActiveSheet] = useState<ActiveSheetState | null>(null);
  const handledInitialSlugRef = useRef<string | undefined>(undefined);

  const openGameDetail = (game: PremiumGame, planId?: string, step: 'detail' | 'confirm' = 'detail') => {
    setActiveSheet({ game, planId, step });
    onSyncSlug?.(game.slug || game.id);
  };

  const closeGameDetail = () => {
    setActiveSheet(null);
    onSyncSlug?.(undefined);
  };

  // Prevent background page scroll bleed while sidepage is open
  useScrollLock(Boolean(activeSheet));

  const readCachedGames = (): PremiumGame[] => {
    try {
      const raw = localStorage.getItem(PREMIUM_CACHE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((g) => !isLegacySamplePremiumGame(g))
        : [];
    } catch {
      return [];
    }
  };

  const fetchGames = async () => {
    try {
      setLoading(true);
      const res = await safeFetchJson<PremiumGame[]>('/api/v1/premium-games');
      const apiGames =
        res.ok && Array.isArray(res.data)
          ? res.data.filter((g) => !isLegacySamplePremiumGame(g))
          : [];
      const cached = readCachedGames();
      const merged = filterPublicPremiumGames(mergePremiumGameLists(apiGames, cached));
      setGames((prev) =>
        merged.length > 0 ? filterPublicPremiumGames(mergePremiumGameLists(merged, prev)) : prev
      );
    } catch (err) {
      console.warn('Failed loading premium games:', err);
      const cached = readCachedGames();
      if (cached.length > 0) {
        setGames(filterPublicPremiumGames(cached));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGames();

    const unsubscribe = subscribeToPremiumGames((supaGames) => {
      const cleanSupa = supaGames.filter((g) => !isLegacySamplePremiumGame(g));
      const cached = readCachedGames();
      const next = filterPublicPremiumGames(mergePremiumGameLists(cleanSupa, cached));
      setGames(next);
      try {
        localStorage.setItem(PREMIUM_CACHE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      setLoading(false);
    });

    const handleStorage = (e: StorageEvent) => {
      if (e.key === PREMIUM_CACHE_KEY) {
        fetchGames();
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      unsubscribe();
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Keep activeSheet synced with live updates from Supabase
  useEffect(() => {
    if (!activeSheet) return;
    const latest = games.find((g) => g.id === activeSheet.game.id);
    if (latest && latest !== activeSheet.game) {
      setActiveSheet((prev) => (prev ? { ...prev, game: latest } : null));
    }
  }, [games, activeSheet]);

  // Auto-open deep-linked premium game when visiting /premium/:slug
  useEffect(() => {
    if (!initialSlug) {
      handledInitialSlugRef.current = undefined;
      return;
    }
    if (handledInitialSlugRef.current === initialSlug || games.length === 0) return;

    const normalizedTarget = initialSlug.toLowerCase();
    const matched = games.find(
      (g) =>
        g.slug?.toLowerCase() === normalizedTarget ||
        g.id.toLowerCase() === normalizedTarget
    );
    if (matched) {
      handledInitialSlugRef.current = initialSlug;
      setActiveSheet({ game: matched, step: 'detail' });
    }
  }, [initialSlug, games]);

  const copyPremiumLink = async (game: PremiumGame) => {
    const shareUrl = `${window.location.origin}/premium/${game.slug || game.id}`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        textArea.setAttribute('readonly', '');
        textArea.className = 'fixed -left-[9999px] top-0 opacity-0';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
    } catch {
      // Clipboard blocked in non-interactive iframe; still show feedback for visual state
    }
    setCopiedGameId(game.id);
    setTimeout(() => {
      setCopiedGameId((prev) => (prev === game.id ? null : prev));
    }, 2000);
  };

  const getPlansForGame = (game: PremiumGame): PremiumPaymentPlan[] => {
    return normalizePaymentPlans(game.paymentPlans, game.price, game.downloadUrl);
  };

  const handleMarkCardImageFailed = (gameId: string) => {
    setFailedCardImages((prev) => {
      if (prev.has(gameId)) return prev;
      const next = new Set(prev);
      next.add(gameId);
      return next;
    });
  };

  const filteredGames = games.filter((g) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      g.title.toLowerCase().includes(q) ||
      g.shortDescription.toLowerCase().includes(q) ||
      g.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Hero Banner with Solid 3D Frosted Glass (Compact on Mobile so Catalog Cards Show Above Fold) */}
      <section className="relative overflow-hidden rounded-3xl p-4 sm:p-8 liquid-glass border-t-4 border-t-[#0D9488]">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7C4A03]">
              <Crown className="w-4 h-4 text-[#D97706]" />
              <span>APXELUZ Premium</span>
            </div>
            <h1 className="heading-font text-xl sm:text-3xl font-extrabold text-[#10242E] text-3d tracking-tight leading-tight text-balance">
              Eksklusif Game &amp; Mod{' '}
              <span className="text-[#0D9488]">Koleksi Premium</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#4A6270] leading-relaxed">
              Pilih durasi fleksibel (<strong className="text-[#10242E]">Harian</strong>,{' '}
              <strong className="text-[#10242E]">30 Hari</strong>, atau{' '}
              <strong className="text-[#10242E]">Lifetime</strong>). Link pembayaran resmi sudah termasuk tautan download langsung.
            </p>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onNavigateHome}
              className="flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 min-h-[42px] sm:min-h-[46px] rounded-2xl liquid-glass-button-secondary text-[#10242E] font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              <span>Jelajahi Game Gratis</span>
              <ChevronRight className="w-4 h-4 text-[#1D6FA5]" />
            </button>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 pt-4 mt-4 border-t border-[#D3DDE3] text-[11px] sm:text-xs text-[#4A6270] font-medium">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0D9488] flex-shrink-0" />
            <span>Terkurasi &amp; Update Rutin</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#1D6FA5] flex-shrink-0" />
            <span>Durasi Fleksibel &amp; Lifetime</span>
          </div>
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#D97706] flex-shrink-0" />
            <span>Link Bayar Sudah Include Download</span>
          </div>
        </div>
      </section>

      {/* Search and Count Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-[#D6F2EE] border border-[#D3DDE3] flex items-center justify-center text-[#0D9488]">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <h2 className="heading-font text-base sm:text-lg font-extrabold text-[#10242E] text-3d-subtle tracking-tight flex items-center gap-2">
            <span>Daftar Game Premium</span>
            <span className="text-xs font-mono text-[#1D6FA5] tabular-nums">
              ({filteredGames.length})
            </span>
          </h2>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 w-4 h-4 text-[#4A6270] pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari game premium..."
            aria-label="Cari game premium"
            className="w-full min-h-[44px] liquid-glass-input text-[#10242E] placeholder-[#4A6270] text-xs pl-10 pr-3.5 py-2.5 rounded-2xl focus:outline-none"
          />
        </div>
      </div>

      {/* Grid of Premium Games (Matched to Free GameCard Layout) */}
      {loading && games.length === 0 ? (
        <GameSkeletonGrid
          count={getSkeletonCountForLayout('premium')}
          variant="premium"
          label="Memuat katalog game premium"
        />
      ) : filteredGames.length === 0 ? (
        <div className="text-center py-14 liquid-glass rounded-3xl space-y-3 px-4">
          <ShoppingBag className="w-10 h-10 mx-auto text-[#4A6270]" />
          <h3 className="heading-font text-base font-bold text-[#10242E]">
            Tidak ada game premium yang sesuai
          </h3>
          <p className="text-xs text-[#4A6270] max-w-sm mx-auto">
            {searchQuery.trim()
              ? 'Coba ubah kata kunci pencarian Anda atau periksa kembali nanti.'
              : 'Belum ada game premium yang dipublikasikan saat ini.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
          {filteredGames.map((game) => {
            const plans = getPlansForGame(game);
            const previewPlans = plans.slice(0, 2);
            const extraPlanCount = Math.max(0, plans.length - previewPlans.length);
            const startingPrice = getStartingPrice(game);
            const isCopied = copiedGameId === game.id;
            const cardThumbUrl = resolvePremiumIconUrl(game);
            const showCardThumb = Boolean(cardThumbUrl) && !failedCardImages.has(game.id);
            const hasValidSize = Boolean(
              game.fileSize && game.fileSize.trim() && game.fileSize.trim() !== '-'
            );
            const isWideRow = previewPlans.some((p) => p.label.trim().length > 11);

            return (
              <div
                key={game.id}
                onClick={() => openGameDetail(game)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openGameDetail(game);
                  }
                }}
                aria-label={`Lihat detail ${game.title} versi ${game.version}`}
                className="group relative flex flex-col cursor-pointer rounded-3xl liquid-glass-card perf-card overflow-hidden text-left"
              >
                {/* Cover Image Container (1:1 Aspect with Real User Media Only) */}
                <div className="relative aspect-square w-full overflow-hidden bg-[#E6ECEF] ring-1 ring-inset ring-black/5">
                  {showCardThumb ? (
                    <img
                      src={cardThumbUrl}
                      alt={game.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => handleMarkCardImageFailed(game.id)}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#FEF3C7]/60">
                      <Crown className="w-8 h-8 text-[#D97706] mb-2" />
                      <span className="text-xs font-bold text-[#10242E] line-clamp-2">
                        {game.title}
                      </span>
                    </div>
                  )}

                  {/* Top Specular Edge Gleam + Bottom Shelf Rim */}
                  <div className="absolute inset-x-0 top-0 h-px bg-white/60 pointer-events-none" />
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-[#10242E]/10 pointer-events-none" />

                  {/* Single Top Corner Indicator matching GameCard */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 z-10 pointer-events-none">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xl text-[9.5px] sm:text-[10px] font-bold tracking-wide bg-[#FEF3C7]/92 backdrop-blur-md text-[#7C4A03] border border-white/90 shadow-sm">
                      <Crown className="w-3 h-3 text-[#D97706]" />
                      <span>VIP</span>
                    </span>
                  </div>

                  {/* Tactile Floating Copy-Link Keycap Button matching Bookmark position */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      copyPremiumLink(game);
                    }}
                    className={`absolute bottom-2.5 right-2.5 min-w-[40px] min-h-[40px] p-2 rounded-2xl flex items-center justify-center cursor-pointer tactile-press z-10 ${
                      isCopied
                        ? 'liquid-glass-button text-white'
                        : 'bg-white/78 backdrop-blur-md text-[#10242E] hover:text-[#0D9488] border border-white/95 shadow-[0_8px_16px_-4px_rgba(16,36,46,0.2),inset_0_1.5px_0_rgba(255,255,255,1),inset_0_-2px_0_rgba(211,221,227,0.7)]'
                    }`}
                    title={isCopied ? 'Link tersalin!' : 'Salin link game premium'}
                    aria-label={
                      isCopied
                        ? `Link ${game.title} tersalin`
                        : `Salin link ${game.title}`
                    }
                  >
                    {isCopied ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
                  </button>
                </div>

                {/* Clean Info Area matching GameCard */}
                <div className="p-3 sm:p-3.5 flex flex-col flex-grow justify-between gap-2">
                  <div>
                    <h3
                      className="text-[13px] sm:text-sm font-bold text-[#10242E] text-3d-subtle group-hover:text-[#0D9488] transition-colors truncate leading-snug"
                      title={game.title}
                    >
                      {game.title}
                    </h3>

                    <p className="text-[11px] text-[#4A6270] mt-0.5 sm:mt-1 truncate font-medium tabular-nums">
                      {game.version} · {game.category}
                      {hasValidSize ? ` · ${game.fileSize}` : ''}
                    </p>

                    {(game.shortDescription || game.description) && (
                      <p className="text-[11px] text-[#4A6270] mt-1.5 whitespace-pre-line line-clamp-2 leading-relaxed">
                        {game.shortDescription || game.description}
                      </p>
                    )}
                  </div>

                  {/* Compact Bottom Meta & Plans Row */}
                  <div className="pt-2 border-t border-[#10242E]/10 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="font-semibold text-[#4A6270]">Mulai</span>
                      <span className="font-mono font-extrabold text-[#0F766E]">
                        {formatRupiah(startingPrice)}
                      </span>
                    </div>

                    <div
                      className={`grid gap-1.5 ${
                        isWideRow || previewPlans.length === 1
                          ? 'grid-cols-1'
                          : 'grid-cols-1 sm:grid-cols-2'
                      }`}
                    >
                      {previewPlans.map((plan) => (
                        <button
                          key={plan.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openGameDetail(game, plan.id, 'confirm');
                          }}
                          className={`min-h-[38px] px-2.5 py-1.5 rounded-xl liquid-glass-button text-white text-left flex cursor-pointer ${
                            isWideRow || previewPlans.length === 1
                              ? 'items-center justify-between gap-2'
                              : 'items-center justify-between sm:flex-col sm:items-start sm:justify-center'
                          }`}
                        >
                          <span className="text-[10px] font-extrabold leading-tight truncate">
                            {plan.label}
                          </span>
                          <span className="text-[10px] font-mono font-bold text-[#D6F2EE] tabular-nums flex-shrink-0">
                            {formatRupiah(plan.price)}
                          </span>
                        </button>
                      ))}
                    </div>

                    {extraPlanCount > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openGameDetail(game);
                        }}
                        className="w-full min-h-[32px] px-2 py-1 rounded-xl liquid-glass-subtle text-[10.5px] font-bold text-[#0F766E] hover:text-[#10242E] flex items-center justify-center gap-1 cursor-pointer tabular-nums"
                      >
                        <span>+{extraPlanCount} paket lainnya</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Redesigned Premium Detail & Confirmation Sidepage Sheet */}
      {activeSheet && (
        <PremiumDetailModal
          game={activeSheet.game}
          isCopied={copiedGameId === activeSheet.game.id}
          onCopyLink={copyPremiumLink}
          onClose={closeGameDetail}
          initialPlanId={activeSheet.planId}
          initialStep={activeSheet.step}
        />
      )}
    </div>
  );
};
