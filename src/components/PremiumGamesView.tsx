import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Crown,
  ShoppingBag,
  Clock,
  ShieldCheck,
  ChevronRight,
  Search,
  Link2,
  QrCode,
  Check,
  X,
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

  const openGameDetail = (
    game: PremiumGame,
    planId?: string,
    step: 'detail' | 'confirm' = 'detail'
  ) => {
    setActiveSheet({ game, planId, step });
    onSyncSlug?.(game.slug || game.id);
  };

  const closeGameDetail = () => {
    setActiveSheet(null);
    onSyncSlug?.(undefined);
  };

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

  useEffect(() => {
    if (!activeSheet) return;
    const latest = games.find((g) => g.id === activeSheet.game.id);
    if (latest && latest !== activeSheet.game) {
      setActiveSheet((prev) => (prev ? { ...prev, game: latest } : null));
    }
  }, [games, activeSheet]);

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
      // Clipboard blocked in non-interactive iframe; still show feedback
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

  const lowestCatalogPrice = useMemo(() => {
    if (games.length === 0) return null;
    return Math.min(...games.map((g) => getStartingPrice(g)));
  }, [games]);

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
    <div className="space-y-6 sm:space-y-9 animate-fadeIn">
      {/* Editorial Premium Hero Panel */}
      <section className="relative overflow-hidden rounded-3xl p-5 sm:p-8 lg:p-9 liquid-glass">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#7C4A03] dark:text-[#FCD34D]">
              <Crown className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24]" />
              <span>APXELUZ Premium</span>
              <span aria-hidden="true" className="text-[#526C7B]/40 dark:text-[#7B96A6]/40">
                ·
              </span>
              <span className="text-[#526C7B] dark:text-[#9BB3C1]">Akses Resmi &amp; Update Rutin</span>
            </div>

            <h1 className="heading-font text-2xl sm:text-4xl font-extrabold text-[#0C212C] dark:text-[#ECF4F8] text-3d tracking-tight leading-[1.12] text-balance">
              Eksklusif Game &amp; Mod{' '}
              <span className="text-[#0D9488] dark:text-[#2DD4BF]">Koleksi Premium</span>
            </h1>

            <p className="text-xs sm:text-[15px] text-[#365261] dark:text-[#A9C0CD] leading-relaxed max-w-xl">
              Pilih durasi fleksibel (<strong className="text-[#0C212C] dark:text-[#ECF4F8]">Harian</strong>,{' '}
              <strong className="text-[#0C212C] dark:text-[#ECF4F8]">30 Hari</strong>, atau{' '}
              <strong className="text-[#0C212C] dark:text-[#ECF4F8]">Lifetime</strong>). Bayar via <strong className="text-[#0C212C] dark:text-[#ECF4F8]">QRIS</strong> sesuai harga dan kirim bukti ke Telegram <strong className="font-mono text-[#0C212C] dark:text-[#ECF4F8]">t.me/axeluf</strong>.
            </p>
          </div>

          {/* Right Tabular Summary + Secondary Navigation */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-4 shrink-0">
            <div className="flex items-center gap-5 px-4 py-2.5 rounded-2xl recessed-well tabular-nums">
              <div>
                <div className="text-[11px] font-medium text-[#526C7B] dark:text-[#7B96A6]">
                  Koleksi
                </div>
                <div className="font-mono text-base sm:text-lg font-extrabold text-[#0C212C] dark:text-[#ECF4F8]">
                  {loading && games.length === 0 ? '—' : `${games.length} VIP`}
                </div>
              </div>
              {lowestCatalogPrice !== null && (
                <>
                  <div
                    className="h-7 w-px bg-[#0C212C]/10 dark:bg-[#ECF4F8]/12"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="text-[11px] font-medium text-[#526C7B] dark:text-[#7B96A6]">
                      Mulai dari
                    </div>
                    <div className="font-mono text-base sm:text-lg font-extrabold text-[#0F766E] dark:text-[#2DD4BF]">
                      {formatRupiah(lowestCatalogPrice)}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onNavigateHome}
              className="flex items-center justify-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-2xl liquid-glass-button-secondary text-[#0C212C] dark:text-[#ECF4F8] font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              <span>Jelajahi Game Gratis</span>
              <ChevronRight className="w-4 h-4 text-[#1D6FA5] dark:text-[#38BDF8]" />
            </button>
          </div>
        </div>

        {/* Clean Hairline Highlights */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 pt-4 mt-5 border-t border-[#0C212C]/8 dark:border-[#ECF4F8]/10 text-xs text-[#365261] dark:text-[#A9C0CD] font-medium">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] flex-shrink-0" />
            <span>Terkurasi &amp; Update Rutin</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#1D6FA5] dark:text-[#38BDF8] flex-shrink-0" />
            <span>Durasi Fleksibel &amp; Lifetime</span>
          </div>
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24] flex-shrink-0" />
            <span>QRIS · Kirim Bukti ke t.me/axeluf</span>
          </div>
        </div>
      </section>

      {/* Search and Count Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] dark:bg-[#2C210B] border border-[#D97706]/25 dark:border-[#FBBF24]/30 flex items-center justify-center text-[#B45309] dark:text-[#FBBF24] shadow-sm">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <h2 className="heading-font text-lg sm:text-xl font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle tracking-tight flex items-baseline gap-2">
              <span>Daftar Game Premium</span>
              <span className="text-xs font-mono font-semibold text-[#526C7B] dark:text-[#7B96A6] tabular-nums">
                {filteredGames.length}
              </span>
            </h2>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 w-4 h-4 text-[#526C7B] dark:text-[#7B96A6] pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari game premium..."
            aria-label="Cari game premium"
            className="w-full min-h-[44px] liquid-glass-input text-[#0C212C] dark:text-[#ECF4F8] placeholder:text-[#526C7B] dark:placeholder:text-[#7B96A6] text-xs font-medium pl-10 pr-9 py-2.5 rounded-2xl focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 -translate-y-1/2 z-10 p-1.5 rounded-xl text-[#526C7B] dark:text-[#7B96A6] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Grid of Premium Games */}
      {loading && games.length === 0 ? (
        <GameSkeletonGrid
          count={getSkeletonCountForLayout('premium')}
          variant="premium"
          label="Memuat katalog game premium"
        />
      ) : filteredGames.length === 0 ? (
        <div className="text-center py-16 liquid-glass rounded-3xl space-y-3 px-6">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FEF3C7] dark:bg-[#2C210B] border border-[#D97706]/25 flex items-center justify-center text-[#B45309] dark:text-[#FBBF24]">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h3 className="heading-font text-lg font-bold text-[#0C212C] dark:text-[#ECF4F8]">
            Tidak ada game premium yang sesuai
          </h3>
          <p className="text-xs sm:text-sm text-[#526C7B] dark:text-[#9BB3C1] max-w-sm mx-auto">
            {searchQuery.trim()
              ? 'Coba ubah kata kunci pencarian Anda atau periksa kembali nanti.'
              : 'Belum ada game premium yang dipublikasikan saat ini.'}
          </p>
          {searchQuery.trim() && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="min-h-[40px] px-5 py-2 rounded-2xl liquid-glass-button-secondary text-xs font-bold text-[#0C212C] dark:text-[#ECF4F8] cursor-pointer"
              >
                Tampilkan Semua
              </button>
            </div>
          )}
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
                className="group relative flex flex-col cursor-pointer rounded-3xl liquid-glass-card perf-card overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] dark:focus-visible:ring-[#2DD4BF]"
              >
                {/* Cover Image Container (1:1 Aspect with Real User Media Only) */}
                <div className="relative aspect-square w-full overflow-hidden bg-[#E3EBEF] dark:bg-[#0D1821] ring-1 ring-inset ring-black/5 dark:ring-white/8">
                  {showCardThumb ? (
                    <img
                      src={cardThumbUrl}
                      alt={game.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => handleMarkCardImageFailed(game.id)}
                      className="w-full h-full object-cover group-hover:scale-[1.035] transition-transform duration-300 ease-out"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#FEF3C7]/70 dark:bg-[#261D0A]">
                      <Crown className="w-8 h-8 text-[#D97706] dark:text-[#FBBF24] mb-2" />
                      <span className="text-xs font-bold text-[#0C212C] dark:text-[#ECF4F8] line-clamp-2">
                        {game.title}
                      </span>
                    </div>
                  )}

                  {/* Top Specular Edge Gleam + Bottom Shelf Rim */}
                  <div className="absolute inset-x-0 top-0 h-px bg-white/60 dark:bg-white/20 pointer-events-none" />
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-[#0C212C]/10 dark:bg-black/35 pointer-events-none" />

                  {/* Single Top Corner VIP Indicator */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 z-10 pointer-events-none">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold tracking-wide bg-[#FEF3C7]/94 dark:bg-[#2F2208]/90 backdrop-blur-md text-[#7C4A03] dark:text-[#FDE68A] border border-white/90 dark:border-[#FBBF24]/38 shadow-sm">
                      <Crown className="w-3 h-3 text-[#D97706] dark:text-[#FBBF24]" />
                      <span>VIP</span>
                    </span>
                  </div>

                  {/* Tactile Floating Copy-Link Keycap Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      copyPremiumLink(game);
                    }}
                    className={`absolute bottom-2.5 right-2.5 min-w-[40px] min-h-[40px] p-2 rounded-2xl flex items-center justify-center cursor-pointer tactile-press z-10 ${
                      isCopied
                        ? 'liquid-glass-button text-white'
                        : 'glass-keycap text-[#0C212C] dark:text-[#ECF4F8] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]'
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
                <div className="p-3 sm:p-4 flex flex-col flex-grow justify-between gap-2.5">
                  <div>
                    <h3
                      className="heading-font text-[13.5px] sm:text-[15px] font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors truncate leading-snug"
                      title={game.title}
                    >
                      {game.title}
                    </h3>

                    <p className="text-[11px] text-[#526C7B] dark:text-[#9BB3C1] mt-1 truncate font-medium tabular-nums">
                      {game.version} · {game.category}
                      {hasValidSize ? ` · ${game.fileSize}` : ''}
                    </p>

                    {(game.shortDescription || game.description) && (
                      <p className="text-[11px] text-[#365261] dark:text-[#9BB3C1] mt-1.5 whitespace-pre-line line-clamp-2 leading-relaxed">
                        {game.shortDescription || game.description}
                      </p>
                    )}
                  </div>

                  {/* Compact Bottom Meta & Plans Row */}
                  <div className="pt-2.5 border-t border-[#0C212C]/8 dark:border-[#ECF4F8]/10 space-y-2">
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="font-semibold text-[#526C7B] dark:text-[#7B96A6]">Mulai</span>
                      <span className="font-mono font-extrabold text-[#0F766E] dark:text-[#2DD4BF]">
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
                          <span className="text-[10px] font-mono font-bold text-[#CCFBF1] tabular-nums flex-shrink-0">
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
                        className="w-full min-h-[34px] px-2 py-1 rounded-xl liquid-glass-subtle text-[10.5px] font-bold text-[#0F766E] dark:text-[#5EEAD4] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] flex items-center justify-center gap-1 cursor-pointer tabular-nums"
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

      {/* Redesigned Dual-Theme Premium Detail & Confirmation Sidepage Sheet */}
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
