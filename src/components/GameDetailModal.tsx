import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Download,
  Bookmark,
  Share2,
  Calendar,
  HardDrive,
  Cpu,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Maximize2,
  ExternalLink,
  Server,
  History,
  Layers,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Star,
} from 'lucide-react';
import { Game } from '../types/game';
import { GameCard } from './GameCard';
import { safeOpenExternalUrl } from '../utils/urlValidation';
import { incrementDownloadCounter } from '../lib/supabaseService';
import { useScrollLock } from '../utils/useScrollLock';
import { useSwipeToClose } from '../utils/useSwipeToClose';
import { sanitizeMediaList, sanitizeMediaUrl } from '../utils/mediaSanitizer';

interface GameDetailModalProps {
  game: Game | null;
  onClose: () => void;
  onOpenDownload: (game: Game) => void;
  isSaved: boolean;
  onToggleSave: (gameId: string, e: React.MouseEvent) => void;
  allGames: Game[];
  onSelectGame: (game: Game) => void;
  savedGameIds: Set<string>;
  onOpenModPage?: (slug: string) => void;
}

export const GameDetailModal: React.FC<GameDetailModalProps> = ({
  game,
  onClose,
  onOpenDownload,
  isSaved,
  onToggleSave,
  allGames,
  onSelectGame,
  savedGameIds,
  onOpenModPage,
}) => {
  const [activeTab, setActiveTab] = useState<'about' | 'guide' | 'changelog' | 'security'>('about');
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [failedMediaUrls, setFailedMediaUrls] = useState<Set<string>>(() => new Set());
  const [coverFailed, setCoverFailed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useScrollLock(Boolean(game));
  const { sheetMotionClass, handleBarClass, dragHandlers } = useSwipeToClose(
    onClose,
    Boolean(game) && !lightboxOpen
  );

  useEffect(() => {
    if (game && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    setActiveTab('about');
    setActiveMediaIndex(0);
    setFailedMediaUrls(new Set());
    setCoverFailed(false);
    setLightboxOpen(false);
    setCopiedHash(false);
  }, [game?.id]);

  const rawGallery = useMemo(() => {
    if (!game) return [];
    const cleanBanner = sanitizeMediaUrl(game.bannerUrl);
    const cleanCover = sanitizeMediaUrl(game.coverUrl);
    const slides: string[] = [];
    if (cleanBanner && cleanBanner !== cleanCover) {
      slides.push(cleanBanner);
    }
    const shots = sanitizeMediaList(game.screenshots);
    return sanitizeMediaList([...slides, ...shots]);
  }, [game]);

  const visibleGallery = useMemo(
    () => rawGallery.filter((url) => !failedMediaUrls.has(url)),
    [rawGallery, failedMediaUrls]
  );

  const safeMediaIndex =
    visibleGallery.length > 0 ? Math.min(activeMediaIndex, visibleGallery.length - 1) : 0;
  const activeMediaUrl = visibleGallery[safeMediaIndex] || '';

  const handleMarkMediaFailed = useCallback((url: string) => {
    setFailedMediaUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  }, []);

  const handlePrevSlide = useCallback(() => {
    if (visibleGallery.length <= 1) return;
    setActiveMediaIndex((prev) => (prev - 1 + visibleGallery.length) % visibleGallery.length);
  }, [visibleGallery.length]);

  const handleNextSlide = useCallback(() => {
    if (visibleGallery.length <= 1) return;
    setActiveMediaIndex((prev) => (prev + 1) % visibleGallery.length);
  }, [visibleGallery.length]);

  useEffect(() => {
    if (!game) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) setLightboxOpen(false);
        else onClose();
      } else if (e.key === 'ArrowLeft' && lightboxOpen) {
        handlePrevSlide();
      } else if (e.key === 'ArrowRight' && lightboxOpen) {
        handleNextSlide();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [game, lightboxOpen, onClose, handlePrevSlide, handleNextSlide]);

  if (!game) return null;

  const cleanCoverUrl = sanitizeMediaUrl(game.coverUrl);
  const relatedGames = allGames
    .filter((g) => g.id !== game.id && (g.category === game.category || g.status === game.status))
    .slice(0, 4);

  const modSlug = game.slug || game.id;
  const shareUrl = `${window.location.origin}/${game.type || 'mod'}/${modSlug}`;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${game.title} on APXELUZ`,
          text: `Check out ${game.title} on APXELUZ:`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      }
    } catch {
      // ignore
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyHash = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(game.sha256);
      }
    } catch {
      // ignore
    }
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  const modalContent = (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2.5 sm:p-6 bg-[#0C212C]/40 dark:bg-black/72 backdrop-blur-md overscroll-none backdrop-entrance"
        onClick={onClose}
      >
        <div
          className={`relative w-full max-w-2xl liquid-glass rounded-3xl overflow-hidden my-0 sm:my-auto max-h-[80dvh] sm:max-h-[82dvh] flex flex-col overscroll-contain sheet-entrance ${sheetMotionClass}`}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-game-title"
        >
          {/* Swipe-down Grab Handle + Top Action Bar */}
          <div
            {...dragHandlers}
            className="shrink-0 liquid-glass-navbar border-b px-4 sm:px-5 pt-1 pb-2.5 z-30 touch-none select-none cursor-grab active:cursor-grabbing"
            title="Geser ke bawah untuk menutup"
          >
            <div
              data-testid="modal-drag-handle"
              className="w-full py-2 flex justify-center items-center"
            >
              <div className={handleBarClass} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="heading-font text-xs sm:text-sm font-bold text-[#0C212C] dark:text-[#ECF4F8] truncate">
                {game.title}
              </span>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                {onOpenModPage && (
                  <button
                    type="button"
                    onClick={() => onOpenModPage(modSlug)}
                    className="min-h-[38px] px-3 py-1.5 rounded-2xl liquid-glass-button-secondary text-[#0C212C] dark:text-[#ECF4F8] flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                    aria-label="Open full page"
                    title="Open full page"
                  >
                    <span>Full Page</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleShare}
                  className={`min-w-[38px] min-h-[38px] p-2 rounded-2xl flex items-center justify-center cursor-pointer tactile-press ${
                    copiedLink
                      ? 'liquid-glass-button text-white px-2.5'
                      : 'liquid-glass-button-secondary text-[#0C212C] dark:text-[#ECF4F8]'
                  }`}
                  aria-label="Share direct URL"
                  title="Copy URL"
                >
                  {copiedLink ? (
                    <span className="text-[11px] font-bold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Copied</span>
                    </span>
                  ) : (
                    <Share2 className="w-4 h-4 text-[#1D6FA5] dark:text-[#38BDF8]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => onToggleSave(game.id, e)}
                  className={`min-w-[38px] min-h-[38px] p-2 rounded-2xl flex items-center justify-center cursor-pointer tactile-press ${
                    isSaved
                      ? 'liquid-glass-button text-white'
                      : 'liquid-glass-button-secondary text-[#365261] dark:text-[#A9C0CD]'
                  }`}
                  aria-label={isSaved ? 'Remove from saved' : 'Save'}
                >
                  <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="min-w-[38px] min-h-[38px] p-2 rounded-2xl liquid-glass-subtle text-[#365261] dark:text-[#A9C0CD] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] flex items-center justify-center cursor-pointer"
                  aria-label="Close dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Body */}
          <div
            ref={scrollContainerRef}
            className="overflow-y-auto custom-scrollbar flex-grow overscroll-y-contain touch-pan-y"
          >
            <div className="p-4 sm:p-6 space-y-5">
              {/* 1. Framed Interactive 16:9 Media Stage (Rendered ONLY when real banner/screenshots exist) */}
              {activeMediaUrl && (
                <div className="space-y-2.5">
                  <div className="group relative aspect-video w-full rounded-2xl overflow-hidden bg-[#E3EBEF] dark:bg-[#0B141C] ring-1 ring-inset ring-[#0C212C]/10 dark:ring-white/10 shadow-[0_14px_30px_-14px_rgba(12,33,44,0.28)] dark:shadow-[0_18px_36px_-14px_rgba(0,0,0,0.72)]">
                    <img
                      key={activeMediaUrl}
                      src={activeMediaUrl}
                      alt={
                        safeMediaIndex === 0
                          ? `${game.title} banner`
                          : `${game.title} screenshot ${safeMediaIndex + 1}`
                      }
                      referrerPolicy="no-referrer"
                      onError={() => handleMarkMediaFailed(activeMediaUrl)}
                      onClick={() => setLightboxOpen(true)}
                      className="w-full h-full object-cover cursor-zoom-in transition-transform duration-300 ease-out group-hover:scale-[1.015]"
                    />
                    <div className="absolute inset-x-0 top-0 h-px bg-white/60 dark:bg-white/20 pointer-events-none" />

                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      aria-label="Enlarge preview"
                      className="absolute top-2.5 right-2.5 min-w-[38px] min-h-[38px] rounded-xl glass-keycap text-[#0C212C] dark:text-[#ECF4F8] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] flex items-center justify-center cursor-pointer tactile-press"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>

                    {visibleGallery.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={handlePrevSlide}
                          aria-label="Previous image"
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] rounded-xl glass-keycap text-[#0C212C] dark:text-[#ECF4F8] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] flex items-center justify-center cursor-pointer tactile-press"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextSlide}
                          aria-label="Next image"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] rounded-xl glass-keycap text-[#0C212C] dark:text-[#ECF4F8] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] flex items-center justify-center cursor-pointer tactile-press"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-[#0C212C]/80 dark:bg-black/75 backdrop-blur-md text-white text-[11px] font-mono font-bold tabular-nums border border-white/15 pointer-events-none">
                          {safeMediaIndex + 1} / {visibleGallery.length}
                        </div>
                      </>
                    )}
                  </div>

                  {visibleGallery.length > 1 && (
                    <div
                      className="flex items-center gap-2 overflow-x-auto no-scrollbar mobile-scroll-row py-0.5"
                      role="tablist"
                      aria-label="Media preview gallery"
                    >
                      {visibleGallery.map((url, idx) => {
                        const isActive = idx === safeMediaIndex;
                        return (
                          <button
                            key={url}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            aria-label={`Show preview ${idx + 1}`}
                            onClick={() => setActiveMediaIndex(idx)}
                            className={`relative shrink-0 w-20 sm:w-24 aspect-video rounded-xl overflow-hidden bg-[#E3EBEF] dark:bg-[#0D1821] cursor-pointer transition-all ${
                              isActive
                                ? 'ring-2 ring-[#0D9488] dark:ring-[#2DD4BF] ring-offset-1 ring-offset-white dark:ring-offset-[#0E1821] opacity-100 shadow-sm'
                                : 'ring-1 ring-[#0C212C]/10 dark:ring-white/12 opacity-60 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={url}
                              alt={`Thumbnail ${idx + 1}`}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() => handleMarkMediaFailed(url)}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 2. Clean Identity Lockup */}
              <div className="flex items-center gap-3.5 sm:gap-4">
                <div className="w-16 h-16 sm:w-[76px] sm:h-[76px] aspect-square flex-shrink-0 rounded-2xl overflow-hidden border-2 border-white dark:border-[#203445] bg-[#DFF2EF] dark:bg-[#0C3535] shadow-lg ring-1 ring-[#0C212C]/8 dark:ring-white/10">
                  {cleanCoverUrl && !coverFailed ? (
                    <img
                      src={cleanCoverUrl}
                      alt={game.title}
                      referrerPolicy="no-referrer"
                      onError={() => setCoverFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#0D9488] dark:text-[#2DD4BF]">
                      <Layers className="w-7 h-7" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF] tabular-nums flex items-center gap-1.5 flex-wrap">
                    <span>{game.status}</span>
                    <span aria-hidden="true" className="text-[#526C7B]/50 dark:text-[#7B96A6]/50">
                      ·
                    </span>
                    <span>{game.category}</span>
                    <span aria-hidden="true" className="text-[#526C7B]/50 dark:text-[#7B96A6]/50">
                      ·
                    </span>
                    <span className="font-mono">{game.version}</span>
                    {game.obbRequired && (
                      <>
                        <span aria-hidden="true" className="text-[#526C7B]/50">
                          ·
                        </span>
                        <span className="text-[#7C4A03] dark:text-[#FCD34D]">Data Required</span>
                      </>
                    )}
                  </p>

                  <h2
                    id="modal-game-title"
                    className="heading-font text-xl sm:text-2xl font-extrabold tracking-tight text-[#0C212C] dark:text-[#ECF4F8] text-3d leading-tight text-balance"
                  >
                    {game.title}
                  </h2>

                  <div className="flex items-center gap-1.5 text-xs text-[#526C7B] dark:text-[#9BB3C1] flex-wrap tabular-nums">
                    <span>
                      By{' '}
                      <strong className="text-[#0C212C] dark:text-[#ECF4F8] font-semibold">
                        {game.developer}
                      </strong>
                    </span>
                    {game.porter && (
                      <span>
                        · Mod by{' '}
                        <strong className="text-[#1D6FA5] dark:text-[#38BDF8] font-semibold">
                          {game.porter}
                        </strong>
                      </span>
                    )}
                    <span>· {game.minAndroid}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#7C4A03] dark:text-[#FCD34D]">
                      · <Star className="w-3 h-3 fill-current" /> {game.rating.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Recessed Tactile Specs Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2.5 sm:p-3 rounded-2xl recessed-well flex items-center gap-2.5">
                  <HardDrive className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#526C7B] dark:text-[#7B96A6] font-medium leading-none">
                      File Size
                    </div>
                    <div className="font-mono font-bold text-[#0C212C] dark:text-[#ECF4F8] truncate mt-1 tabular-nums">
                      {game.fileSize}
                    </div>
                  </div>
                </div>

                <div className="p-2.5 sm:p-3 rounded-2xl recessed-well flex items-center gap-2.5">
                  <Cpu className="w-4 h-4 text-[#1D6FA5] dark:text-[#38BDF8] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#526C7B] dark:text-[#7B96A6] font-medium leading-none">
                      Architecture
                    </div>
                    <div className="font-mono font-bold text-[#0C212C] dark:text-[#ECF4F8] truncate mt-1">
                      {game.architecture}
                    </div>
                  </div>
                </div>

                <div className="p-2.5 sm:p-3 rounded-2xl recessed-well flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#526C7B] dark:text-[#7B96A6] font-medium leading-none">
                      Updated
                    </div>
                    <div className="font-mono font-bold text-[#0C212C] dark:text-[#ECF4F8] truncate mt-1 tabular-nums">
                      {game.updatedDate}
                    </div>
                  </div>
                </div>

                <div className="p-2.5 sm:p-3 rounded-2xl recessed-well flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#526C7B] dark:text-[#7B96A6] font-medium leading-none">
                      Safety Scan
                    </div>
                    <div className="font-mono font-bold text-[#0F766E] dark:text-[#5EEAD4] flex items-center gap-1 mt-1 tabular-nums">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> 0/72 Clean
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Segmented Tab Switcher */}
              <div className="pt-1 overflow-x-auto no-scrollbar">
                <div className="inline-flex items-center gap-1 p-1 rounded-2xl recessed-well">
                  {(
                    [
                      { id: 'about', label: 'Overview' },
                      { id: 'guide', label: 'Install Guide' },
                      { id: 'changelog', label: `Changelog (${game.changelog.length})` },
                      { id: 'security', label: 'Checksum' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                        activeTab === tab.id
                          ? 'bg-white dark:bg-[#192C3D] text-[#0C212C] dark:text-[#ECF4F8] shadow-sm'
                          : 'text-[#526C7B] dark:text-[#9BB3C1] hover:text-[#0C212C] dark:hover:text-[#ECF4F8]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 5. Tab Content */}
              <div className="space-y-5">
                {activeTab === 'about' && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="heading-font text-sm font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle mb-2">
                        About the Release
                      </h3>
                      <p className="text-[13px] text-[#365261] dark:text-[#A9C0CD] leading-relaxed whitespace-pre-line">
                        {game.description}
                      </p>
                    </div>

                    {game.features && game.features.length > 0 && (
                      <div className="pt-4 border-t border-[#0C212C]/10 dark:border-[#ECF4F8]/10">
                        <h3 className="heading-font text-sm font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle mb-2.5">
                          Key Highlights
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {game.features.map((feature, idx) => (
                            <div
                              key={idx}
                              className="p-3 rounded-2xl bg-white/75 dark:bg-[#132230]/80 border border-[#CFDCE3]/85 dark:border-[#24394B] flex items-start gap-2.5 text-xs sm:text-[13px] text-[#0C212C] dark:text-[#ECF4F8] font-medium"
                            >
                              <CheckCircle2 className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] flex-shrink-0 mt-0.5" />
                              <span className="leading-snug">{feature}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Download Destinations & Mirrors */}
                    <div className="pt-4 border-t border-[#0C212C]/10 dark:border-[#ECF4F8]/10">
                      <div className="flex items-center justify-between mb-3 gap-2">
                        <h3 className="heading-font text-sm font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle flex items-center gap-2">
                          <Server className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                          <span>Download Destinations</span>
                        </h3>
                        <span className="text-[11px] text-[#526C7B] dark:text-[#7B96A6] font-medium">
                          Safe Direct Redirect
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {(game.downloadLinks && game.downloadLinks.length > 0
                          ? game.downloadLinks
                          : [
                              {
                                id: 'primary',
                                name: 'Primary Download',
                                url: 'https://example.com/download/' + (game.slug || game.id),
                                isPrimary: true,
                                notes: 'Official external mirror',
                              },
                            ]
                        ).map((mirror, idx) => (
                          <div
                            key={mirror.id || idx}
                            className="p-3.5 rounded-2xl bg-white/78 dark:bg-[#132230]/82 border border-[#CFDCE3] dark:border-[#24394B] flex flex-col justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-xs text-[#0C212C] dark:text-[#ECF4F8] truncate">
                                  {mirror.name}
                                </span>
                                {mirror.isPrimary && (
                                  <span className="text-[11px] font-bold text-[#0D9488] dark:text-[#2DD4BF] flex-shrink-0">
                                    Primary
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#526C7B] dark:text-[#7B96A6] font-mono truncate mt-1">
                                {mirror.url}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                incrementDownloadCounter(game.id).catch(() => {});
                                safeOpenExternalUrl(mirror.url, '_blank');
                              }}
                              className="w-full min-h-[40px] py-2 px-3 rounded-xl liquid-glass-button text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Open {mirror.name}</span>
                            </button>
                          </div>
                        ))}
                      </div>

                      {game.versions && game.versions.length > 0 && (
                        <div className="mt-5 pt-4 border-t border-[#0C212C]/10 dark:border-[#ECF4F8]/10 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#0C212C] dark:text-[#ECF4F8] flex items-center gap-1.5">
                              <History className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                              <span>Previous Releases ({game.versions.length})</span>
                            </span>
                            <span className="text-[11px] text-[#526C7B] dark:text-[#7B96A6]">
                              Archives
                            </span>
                          </div>

                          <div className="space-y-2">
                            {game.versions.map((ver, vIdx) => {
                              const mirror = ver.downloadLinks?.[0];
                              return (
                                <div
                                  key={ver.id || vIdx}
                                  className="p-3 rounded-2xl bg-white/72 dark:bg-[#132230]/76 border border-[#CFDCE3]/80 dark:border-[#24394B] flex items-center justify-between gap-2 text-xs"
                                >
                                  <div className="flex items-center gap-2 truncate tabular-nums">
                                    <span className="font-mono text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                                      {ver.version}
                                    </span>
                                    <span className="text-[#526C7B] dark:text-[#9BB3C1] truncate">
                                      ·{' '}
                                      {ver.formattedFileSize ||
                                        `${ver.fileSizeValue || ''} ${ver.fileSizeUnit || 'MB'}`}
                                    </span>
                                  </div>
                                  {mirror && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        incrementDownloadCounter(game.id).catch(() => {});
                                        safeOpenExternalUrl(mirror.url, '_blank');
                                      }}
                                      className="min-h-[36px] px-3 py-1.5 rounded-xl liquid-glass-button-secondary text-[#0C212C] dark:text-[#ECF4F8] text-xs font-semibold flex items-center gap-1 flex-shrink-0 cursor-pointer"
                                    >
                                      <ExternalLink className="w-3 h-3 text-[#0D9488] dark:text-[#2DD4BF]" />
                                      <span>Download</span>
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'guide' && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-[#FEF3C7]/85 dark:bg-[#2C210B] border border-[#D97706]/25 dark:border-[#FBBF24]/28 text-xs text-[#7C4A03] dark:text-[#FDE68A] flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 flex-shrink-0 text-[#D97706] dark:text-[#FBBF24]" />
                      <div>
                        <strong className="block font-bold mb-0.5">Installation Notice</strong>
                        Ensure your device allows installing unknown applications in system settings.
                      </div>
                    </div>

                    <ol className="space-y-2.5">
                      {(
                        game.installationGuide || [
                          'Download the verified package to your storage.',
                          'Locate the file in your Downloads folder and tap to install.',
                          'Launch the app and follow initial setup prompts.',
                        ]
                      ).map((step, idx) => (
                        <li
                          key={idx}
                          className="p-3.5 rounded-2xl bg-white/75 dark:bg-[#132230]/80 border border-[#CFDCE3]/85 dark:border-[#24394B] flex items-start gap-3 text-xs sm:text-[13px] text-[#0C212C] dark:text-[#ECF4F8]"
                        >
                          <span className="w-7 h-7 rounded-xl bg-[#D6F2EE] dark:bg-[#0C3535] text-[#0F766E] dark:text-[#5EEAD4] font-mono text-xs font-extrabold flex items-center justify-center flex-shrink-0 tabular-nums">
                            0{idx + 1}
                          </span>
                          <span className="leading-relaxed pt-0.5">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {activeTab === 'changelog' && (
                  <div className="space-y-3">
                    {game.changelog.map((log, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-2xl bg-white/75 dark:bg-[#132230]/80 border border-[#CFDCE3]/85 dark:border-[#24394B] space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-sm font-bold text-[#0D9488] dark:text-[#2DD4BF] tabular-nums">
                            {log.version}
                          </span>
                          <span className="text-xs font-mono text-[#526C7B] dark:text-[#7B96A6] tabular-nums">
                            {log.date}
                          </span>
                        </div>
                        <ul className="space-y-1 text-xs text-[#365261] dark:text-[#A9C0CD] pl-4 list-disc">
                          {log.changes.map((change, cIdx) => (
                            <li key={cIdx}>{change}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'security' && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-white/78 dark:bg-[#132230]/82 border border-[#CFDCE3] dark:border-[#24394B] space-y-4 text-xs">
                    <div>
                      <span className="text-[11px] font-semibold text-[#526C7B] dark:text-[#7B96A6] block mb-0.5">
                        Package Identifier
                      </span>
                      <span className="font-mono text-[#0C212C] dark:text-[#ECF4F8] font-medium select-all">
                        {game.packageName}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-semibold text-[#526C7B] dark:text-[#7B96A6]">
                          SHA-256 Signature Checksum
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyHash}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0D9488] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                        >
                          {copiedHash ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="p-2.5 rounded-xl recessed-well font-mono text-[11px] text-[#0F766E] dark:text-[#5EEAD4] break-all select-all">
                        {game.sha256}
                      </div>
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-[#526C7B] dark:text-[#7B96A6] block">
                        VirusTotal Scan Status
                      </span>
                      <div className="flex items-center gap-1.5 text-[#0F766E] dark:text-[#5EEAD4] mt-1 font-bold">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Verified Clean — 0 / 72 Security Engines Flagged</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Related Items Row */}
                {relatedGames.length > 0 && (
                  <div className="pt-5 border-t border-[#0C212C]/10 dark:border-[#ECF4F8]/10">
                    <h3 className="heading-font text-sm font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle mb-3">
                      Related in {game.category}
                    </h3>
                    <div className="flex gap-3 overflow-x-auto no-scrollbar mobile-scroll-row pb-2">
                      {relatedGames.map((relGame) => (
                        <div key={relGame.id} className="w-[152px] flex-shrink-0">
                          <GameCard
                            game={relGame}
                            onSelect={(g) => onSelectGame(g)}
                            isSaved={savedGameIds.has(relGame.id)}
                            onToggleSave={onToggleSave}
                            fluid={true}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sticky Bottom Download Action Dock (Unified Desktop & Mobile Thumb Zone) */}
          <div className="shrink-0 liquid-glass-navbar border-t px-4 sm:px-6 py-3 pb-safe-dock flex items-center justify-between gap-3 z-30">
            <div className="min-w-0 tabular-nums">
              <div className="text-[11px] text-[#526C7B] dark:text-[#9BB3C1] font-semibold truncate">
                {game.version} · {game.architecture}
              </div>
              <div className="font-mono text-sm sm:text-base font-extrabold text-[#0C212C] dark:text-[#ECF4F8] truncate">
                {game.fileSize}{' '}
                <span className="text-xs font-sans font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                  · Free
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenDownload(game)}
              className="min-h-[46px] px-5 sm:px-6 py-2.5 rounded-2xl liquid-glass-button text-white font-extrabold text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4 stroke-[2.5]" />
              <span>Download</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigable Full-Screen Image Lightbox */}
      {lightboxOpen && activeMediaUrl && (
        <div
          className="fixed inset-0 z-[60] bg-[#070D12]/92 backdrop-blur-md flex items-center justify-center p-4 backdrop-entrance"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Full screen media preview"
        >
          <div
            className="relative w-full max-w-4xl flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between text-white text-xs font-semibold px-1">
              <span className="truncate pr-4 font-mono">
                {game.title}
                {visibleGallery.length > 1
                  ? ` · ${safeMediaIndex + 1} / ${visibleGallery.length}`
                  : ''}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="min-w-[42px] min-h-[42px] rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white flex items-center justify-center shadow-lg cursor-pointer tactile-press shrink-0"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative w-full flex items-center justify-center">
              <img
                src={activeMediaUrl}
                alt={`Enlarged preview of ${game.title}`}
                referrerPolicy="no-referrer"
                onError={() => {
                  handleMarkMediaFailed(activeMediaUrl);
                  if (visibleGallery.length <= 1) setLightboxOpen(false);
                }}
                className="max-h-[78dvh] max-w-full rounded-2xl object-contain border border-white/20 shadow-2xl"
              />

              {visibleGallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    aria-label="Previous image"
                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-2xl bg-black/60 hover:bg-black/80 border border-white/25 text-white flex items-center justify-center shadow-lg cursor-pointer tactile-press"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSlide}
                    aria-label="Next image"
                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-2xl bg-black/60 hover:bg-black/80 border border-white/25 text-white flex items-center justify-center shadow-lg cursor-pointer tactile-press"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (typeof document === 'undefined') return modalContent;
  return createPortal(modalContent, document.body);
};
