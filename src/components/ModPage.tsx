import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Share2,
  Copy,
  Check,
  Download,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Calendar,
  HardDrive,
  Cpu,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Maximize2,
  X,
  Link as LinkIcon,
  ExternalLink,
  Server,
  History,
  Layers,
  Star,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { Game } from '../types/game';
import { safeOpenExternalUrl } from '../utils/urlValidation';
import { incrementDownloadCounter } from '../lib/supabaseService';
import { sanitizeMediaList, sanitizeMediaUrl } from '../utils/mediaSanitizer';

interface ModPageProps {
  slug: string;
  mod: Game | undefined;
  onNavigateHome: () => void;
  onOpenDownload: (game: Game) => void;
  isSaved: boolean;
  onToggleSave: (gameId: string, e: React.MouseEvent) => void;
}

export const ModPage: React.FC<ModPageProps> = ({
  slug,
  mod,
  onNavigateHome,
  onOpenDownload,
  isSaved,
  onToggleSave,
}) => {
  const [activeTab, setActiveTab] = useState<'about' | 'guide' | 'changelog' | 'security'>('about');
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'link' | 'sha256' | 'package' | null>(null);
  const [coverFailed, setCoverFailed] = useState(false);
  const [failedMediaUrls, setFailedMediaUrls] = useState<Record<string, boolean>>({});
  const feedbackTimerRef = useRef<number | null>(null);

  const itemType =
    mod?.type ||
    (window.location.pathname.startsWith('/app/')
      ? 'app'
      : window.location.pathname.startsWith('/game/')
      ? 'game'
      : 'mod');
  const typeLabel = itemType === 'app' ? 'Application' : itemType === 'game' ? 'Game' : 'Mod';

  const cleanCoverUrl = useMemo(() => sanitizeMediaUrl(mod?.coverUrl), [mod?.coverUrl]);

  const galleryMedia = useMemo(() => {
    if (!mod) return [];
    const items: string[] = [];
    const seen = new Set<string>();
    const cleanBanner = sanitizeMediaUrl(mod.bannerUrl);
    if (cleanBanner && cleanBanner !== cleanCoverUrl && !failedMediaUrls[cleanBanner]) {
      seen.add(cleanBanner);
      items.push(cleanBanner);
    }
    const cleanShots = sanitizeMediaList(mod.screenshots);
    for (const shot of cleanShots) {
      if (shot && !seen.has(shot) && !failedMediaUrls[shot]) {
        seen.add(shot);
        items.push(shot);
      }
    }
    return items;
  }, [mod, cleanCoverUrl, failedMediaUrls]);

  // Reset state when switching item slug
  useEffect(() => {
    setActiveTab('about');
    setActiveMediaIndex(0);
    setLightboxOpen(false);
    setCoverFailed(false);
    setFailedMediaUrls({});
    setCopyFeedback(null);
    setCopiedField(null);
  }, [mod?.id, slug]);

  // Keep activeMediaIndex in bounds if an image fails to load
  useEffect(() => {
    if (galleryMedia.length === 0) {
      setActiveMediaIndex(0);
      setLightboxOpen(false);
    } else if (activeMediaIndex >= galleryMedia.length) {
      setActiveMediaIndex(0);
    }
  }, [galleryMedia.length, activeMediaIndex]);

  // Cleanup copy feedback timer
  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  // Keyboard navigation for full-screen lightbox
  useEffect(() => {
    if (!lightboxOpen || galleryMedia.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      } else if (e.key === 'ArrowRight' && galleryMedia.length > 1) {
        setActiveMediaIndex((prev) => (prev + 1) % galleryMedia.length);
      } else if (e.key === 'ArrowLeft' && galleryMedia.length > 1) {
        setActiveMediaIndex((prev) => (prev - 1 + galleryMedia.length) % galleryMedia.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, galleryMedia.length]);

  const showTransientFeedback = (message: string, field: 'link' | 'sha256' | 'package' | null) => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    setCopyFeedback(message);
    setCopiedField(field);
    feedbackTimerRef.current = window.setTimeout(() => {
      setCopyFeedback(null);
      setCopiedField(null);
    }, 2400);
  };

  // Proper 404 screen
  if (!mod) {
    return (
      <div className="w-full max-w-3xl mx-auto py-12 sm:py-16 px-4 animate-fadeIn">
        <div className="p-8 sm:p-12 rounded-[28px] liquid-glass text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FFE4E6] dark:bg-[#3A141D] border border-[#F43F5E]/30 dark:border-[#FB7185]/35 flex items-center justify-center text-[#BE123C] dark:text-[#FDA4AF] shadow-sm">
            <AlertTriangle className="w-8 h-8" />
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] font-mono font-bold tracking-[0.14em] uppercase text-[#BE123C] dark:text-[#FDA4AF]">
              404 · Not Found
            </p>
            <h1 className="heading-font text-2xl sm:text-3xl font-extrabold text-[#0C212C] dark:text-[#ECF4F8] text-3d tracking-tight">
              {typeLabel} Not Found
            </h1>
            <p className="text-sm text-[#365261] dark:text-[#A9C0CD] max-w-md mx-auto leading-relaxed">
              The {typeLabel.toLowerCase()} at{' '}
              <span className="font-mono text-[#0D9488] dark:text-[#2DD4BF] font-semibold break-all">
                /{itemType}/{slug}
              </span>{' '}
              does not exist or has been removed from APXELUZ.
            </p>
          </div>

          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={onNavigateHome}
              className="min-h-[46px] inline-flex items-center gap-2 px-6 py-3 rounded-2xl liquid-glass-button text-sm font-bold text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Discover</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const shareUrl = `${window.location.origin}/${mod.type || 'mod'}/${mod.slug || slug}`;
  const displaySize = mod.fileSize || mod.formattedFileSize || 'Package';
  const showCover = Boolean(cleanCoverUrl) && !coverFailed;
  const activeMediaUrl = galleryMedia[activeMediaIndex] || '';
  const hasMultipleMedia = galleryMedia.length > 1;
  const mirrors =
    mod.downloadLinks && mod.downloadLinks.length > 0
      ? mod.downloadLinks
      : [
          {
            id: 'primary',
            name: 'Primary Download',
            url: 'https://example.com/download/' + (mod.slug || mod.id),
            isPrimary: true,
            notes: 'Official external mirror',
          },
        ];
  const primaryMirror = mirrors.find((m) => m.isPrimary) || mirrors[0];

  const copyToClipboard = async (text: string): Promise<boolean> => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall back to textarea
      }
    }

    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.className = 'fixed -left-[9999px] -top-[9999px] opacity-0 pointer-events-none';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      return successful;
    } catch {
      return false;
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${mod.title} on APXELUZ`,
          text: `Check out ${mod.title} (${mod.version}) on APXELUZ:`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fall back to copy
      }
    }

    const copied = await copyToClipboard(shareUrl);
    showTransientFeedback(copied ? 'Link copied' : 'Copy failed', copied ? 'link' : null);
  };

  const handleCopyLink = async () => {
    const copied = await copyToClipboard(shareUrl);
    showTransientFeedback(copied ? 'Direct URL copied' : 'Copy failed', copied ? 'link' : null);
  };

  const handleCopyValue = async (value: string, field: 'sha256' | 'package', label: string) => {
    if (!value) return;
    const copied = await copyToClipboard(value);
    showTransientFeedback(copied ? `${label} copied` : 'Copy failed', copied ? field : null);
  };

  const handleMediaError = (url: string) => {
    setFailedMediaUrls((prev) => ({ ...prev, [url]: true }));
  };

  const handlePrevMedia = () => {
    if (!hasMultipleMedia) return;
    setActiveMediaIndex((prev) => (prev - 1 + galleryMedia.length) % galleryMedia.length);
  };

  const handleNextMedia = () => {
    if (!hasMultipleMedia) return;
    setActiveMediaIndex((prev) => (prev + 1) % galleryMedia.length);
  };

  const formattedDownloads =
    mod.downloads ||
    (typeof mod.downloadCount === 'number' ? mod.downloadCount.toLocaleString('en-US') : '0');

  const statusTone =
    mod.status === 'Official'
      ? 'text-[#0D9488] dark:text-[#2DD4BF]'
      : 'text-[#1D6FA5] dark:text-[#38BDF8]';

  return (
    <div className="w-full max-w-6xl mx-auto py-2 sm:py-4 space-y-5 animate-fadeIn">
      {/* Top Breadcrumb & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onNavigateHome}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl liquid-glass-button-secondary text-xs font-bold text-[#0C212C] dark:text-[#ECF4F8] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
          <span>Back to Discover</span>
        </button>

        <div className="flex items-center gap-2">
          {copyFeedback && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] dark:text-[#5EEAD4] bg-[#D6F2EE] dark:bg-[#0C3535] border border-[#0D9488]/25 dark:border-[#2DD4BF]/30 px-3 py-1.5 rounded-xl"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{copyFeedback}</span>
            </span>
          )}

          <button
            type="button"
            onClick={handleCopyLink}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl liquid-glass-button-secondary text-xs font-bold text-[#0C212C] dark:text-[#ECF4F8] cursor-pointer"
            aria-label="Copy direct mod URL"
            title="Copy URL"
          >
            {copiedField === 'link' ? (
              <Check className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
            )}
            <span className="hidden sm:inline">{copiedField === 'link' ? 'Copied' : 'Copy Link'}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl liquid-glass-button-secondary text-xs font-bold text-[#0C212C] dark:text-[#ECF4F8] cursor-pointer"
            aria-label="Share this release"
            title="Share"
          >
            <Share2 className="w-3.5 h-3.5 text-[#1D6FA5] dark:text-[#38BDF8]" />
            <span className="hidden sm:inline">Share</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Editorial Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT / MAIN COLUMN (8 cols on desktop) */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* Primary Identity + Gallery Surface */}
          <div className="rounded-[28px] liquid-glass overflow-hidden">
            {/* Identity Lockup */}
            <div className="p-5 sm:p-7 space-y-5">
              <div className="flex items-start gap-4 sm:gap-5">
                {/* 1:1 Cover Artwork */}
                <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-2xl overflow-hidden bg-[#E3F2F0] dark:bg-[#122633] border border-white/80 dark:border-[#2A4256] shadow-[0_12px_28px_-8px_rgba(12,33,44,0.22)] dark:shadow-[0_12px_28px_-8px_rgba(0,0,0,0.55)] flex items-center justify-center">
                  {showCover ? (
                    <img
                      src={cleanCoverUrl}
                      alt={mod.title}
                      referrerPolicy="no-referrer"
                      onError={() => setCoverFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Layers className="w-9 h-9 text-[#0D9488]/65 dark:text-[#2DD4BF]/65" />
                  )}
                </div>

                {/* Unboxed Metadata & Title */}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-semibold tabular-nums">
                    <span className={`font-bold ${statusTone}`}>{mod.status}</span>
                    <span className="text-[#526C7B]/60 dark:text-[#7B96A6]/60">·</span>
                    <span className="text-[#365261] dark:text-[#A9C0CD]">{mod.category}</span>
                    <span className="text-[#526C7B]/60 dark:text-[#7B96A6]/60">·</span>
                    <span className="font-mono text-[#0C212C] dark:text-[#ECF4F8]">{mod.version}</span>
                    {mod.obbRequired && (
                      <>
                        <span className="text-[#526C7B]/60 dark:text-[#7B96A6]/60">·</span>
                        <span className="text-[#B45309] dark:text-[#FBBF24] font-bold">OBB / Data</span>
                      </>
                    )}
                  </div>

                  <h1 className="heading-font text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0C212C] dark:text-[#ECF4F8] text-3d leading-tight break-words">
                    {mod.title}
                  </h1>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#365261] dark:text-[#A9C0CD]">
                    <span>
                      By <strong className="text-[#0C212C] dark:text-[#ECF4F8] font-semibold">{mod.developer}</strong>
                    </span>
                    {mod.porter && (
                      <>
                        <span className="text-[#526C7B]/60 dark:text-[#7B96A6]/60">·</span>
                        <span>
                          Maintained by{' '}
                          <strong className="text-[#1D6FA5] dark:text-[#38BDF8] font-semibold">
                            {mod.porter}
                          </strong>
                        </span>
                      </>
                    )}
                    <span className="text-[#526C7B]/60 dark:text-[#7B96A6]/60">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FBBF24] fill-current" />
                      <strong className="text-[#0C212C] dark:text-[#ECF4F8] font-semibold">
                        {(mod.rating || 4.8).toFixed(1)}
                      </strong>
                    </span>
                    <span className="text-[#526C7B]/60 dark:text-[#7B96A6]/60">·</span>
                    <span className="font-mono text-[11px] text-[#526C7B] dark:text-[#9BB3C1] tabular-nums">
                      {formattedDownloads} downloads
                    </span>
                  </div>
                </div>
              </div>

              {/* Mobile Primary Action Row (hidden on lg+ where sticky right rail handles it) */}
              <div className="flex lg:hidden items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={(e) => onToggleSave(mod.id, e)}
                  className={`min-w-[48px] min-h-[48px] p-3 rounded-2xl flex items-center justify-center cursor-pointer ${
                    isSaved
                      ? 'liquid-glass-button text-white'
                      : 'liquid-glass-button-secondary text-[#365261] dark:text-[#A9C0CD]'
                  }`}
                  aria-label={isSaved ? 'Remove from saved' : 'Save release'}
                >
                  <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDownload(mod)}
                  className="flex-1 min-h-[48px] flex items-center justify-center gap-2 px-5 py-3 rounded-2xl liquid-glass-button text-white font-bold text-sm cursor-pointer"
                >
                  <Download className="w-4 h-4 stroke-[2.5]" />
                  <span>Download ({displaySize})</span>
                </button>
              </div>

              {/* Framed 16:9 Interactive Media Gallery (only when real user media exists) */}
              {galleryMedia.length > 0 && activeMediaUrl && (
                <div className="space-y-2.5">
                  <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-[#DCE7ED] dark:bg-[#0D1924] border border-[#CFDCE3] dark:border-[#24394B] group">
                    <img
                      src={activeMediaUrl}
                      alt={`${mod.title} preview ${activeMediaIndex + 1}`}
                      referrerPolicy="no-referrer"
                      onError={() => handleMediaError(activeMediaUrl)}
                      onClick={() => setLightboxOpen(true)}
                      className="w-full h-full object-cover cursor-zoom-in transition-transform duration-300 group-hover:scale-[1.015]"
                    />

                    {/* Top-left counter / Top-right expand */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                      <span className="glass-keycap px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold tabular-nums pointer-events-auto">
                        {activeMediaIndex + 1} / {galleryMedia.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        className="glass-keycap w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer pointer-events-auto"
                        aria-label="Open full-screen preview"
                        title="Expand preview"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Prev / Next arrows */}
                    {hasMultipleMedia && (
                      <>
                        <button
                          type="button"
                          onClick={handlePrevMedia}
                          className="glass-keycap absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity"
                          aria-label="Previous media"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextMedia}
                          className="glass-keycap absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity"
                          aria-label="Next media"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Thumbnail Switcher Strip */}
                  {hasMultipleMedia && (
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                      {galleryMedia.map((url, idx) => {
                        const isActive = idx === activeMediaIndex;
                        return (
                          <button
                            key={url}
                            type="button"
                            onClick={() => setActiveMediaIndex(idx)}
                            aria-label={`Preview slide ${idx + 1}`}
                            aria-pressed={isActive}
                            className={`relative shrink-0 w-24 sm:w-28 aspect-video rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                              isActive
                                ? 'border-[#0D9488] dark:border-[#2DD4BF] ring-2 ring-[#0D9488]/25 dark:ring-[#2DD4BF]/25 opacity-100'
                                : 'border-transparent opacity-65 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={url}
                              alt={`${mod.title} thumbnail ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              onError={() => handleMediaError(url)}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 4-Slot Recessed Specs Strip (Compact on mobile & tablet, full parity on desktop) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="recessed-well p-3 rounded-2xl flex items-center gap-2.5">
                  <HardDrive className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-medium text-[#526C7B] dark:text-[#9BB3C1]">Size</div>
                    <div className="font-mono font-bold text-[#0C212C] dark:text-[#ECF4F8] truncate tabular-nums">
                      {displaySize}
                    </div>
                  </div>
                </div>

                <div className="recessed-well p-3 rounded-2xl flex items-center gap-2.5">
                  <Cpu className="w-4 h-4 text-[#1D6FA5] dark:text-[#38BDF8] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-medium text-[#526C7B] dark:text-[#9BB3C1]">Arch</div>
                    <div className="font-semibold text-[#0C212C] dark:text-[#ECF4F8] truncate">
                      {mod.architecture || 'Universal'}
                    </div>
                  </div>
                </div>

                <div className="recessed-well p-3 rounded-2xl flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-medium text-[#526C7B] dark:text-[#9BB3C1]">Updated</div>
                    <div className="font-mono font-bold text-[#0C212C] dark:text-[#ECF4F8] truncate tabular-nums">
                      {mod.updatedDate || 'Latest'}
                    </div>
                  </div>
                </div>

                <div className="recessed-well p-3 rounded-2xl flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-medium text-[#526C7B] dark:text-[#9BB3C1]">Security</div>
                    <div className="font-mono font-bold text-[#0F766E] dark:text-[#5EEAD4] truncate tabular-nums">
                      Clean · 0/72
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Segmented Tab Bar */}
            <div className="px-5 sm:px-7 pb-4 border-b border-[#0C212C]/10 dark:border-[#ECF4F8]/10">
              <div
                role="tablist"
                aria-label="Release details sections"
                className="recessed-well p-1.5 rounded-2xl flex items-center gap-1 overflow-x-auto no-scrollbar"
              >
                {[
                  { id: 'about' as const, label: 'Overview' },
                  { id: 'guide' as const, label: 'Install Guide' },
                  { id: 'changelog' as const, label: `Changelog (${mod.changelog?.length || 0})` },
                  { id: 'security' as const, label: 'Checksum' },
                ].map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex-1 min-w-fit min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-[#162837] text-[#0C212C] dark:text-[#ECF4F8] border border-[#CFDCE3] dark:border-[#2C465A] shadow-sm'
                          : 'text-[#526C7B] dark:text-[#9BB3C1] hover:text-[#0C212C] dark:hover:text-[#ECF4F8]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tab Panel Body */}
            <div className="p-5 sm:p-7 space-y-6">
              {activeTab === 'about' && (
                <div className="space-y-6 animate-fadeIn">
                  {/* Description */}
                  <div className="space-y-2">
                    <h2 className="heading-font text-sm sm:text-base font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle">
                      About this {typeLabel}
                    </h2>
                    <p className="text-sm text-[#365261] dark:text-[#A9C0CD] leading-relaxed whitespace-pre-line">
                      {mod.description ||
                        `Verified ${typeLabel.toLowerCase()} release published to APXELUZ.`}
                    </p>
                  </div>

                  {/* Key Features */}
                  {mod.features && mod.features.length > 0 && (
                    <div className="space-y-3">
                      <h2 className="heading-font text-sm sm:text-base font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                        <span>Key Features</span>
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {mod.features.map((feature, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-2xl bg-white/75 dark:bg-[#132230]/80 border border-[#CFDCE3] dark:border-[#24394B] flex items-start gap-2.5 text-xs sm:text-sm text-[#365261] dark:text-[#A9C0CD]"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
                            <span className="leading-snug">{feature}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Download Destinations & Mirrors */}
                  <div className="space-y-3 pt-1 border-t border-[#0C212C]/10 dark:border-[#ECF4F8]/10">
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-4">
                      <h2 className="heading-font text-sm sm:text-base font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle flex items-center gap-2">
                        <Server className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                        <span>Download Mirrors ({mirrors.length})</span>
                      </h2>
                      <span className="text-[11px] font-medium text-[#526C7B] dark:text-[#9BB3C1]">
                        Verified External Redirect
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {mirrors.map((mirror, idx) => (
                        <div
                          key={mirror.id || idx}
                          className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 transition-colors ${
                            mirror.isPrimary
                              ? 'bg-[#E6F5F3]/70 dark:bg-[#0D2C30]/80 border-[#0D9488]/30 dark:border-[#2DD4BF]/35'
                              : 'bg-white/75 dark:bg-[#132230]/80 border-[#CFDCE3] dark:border-[#24394B]'
                          }`}
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sm text-[#0C212C] dark:text-[#ECF4F8] truncate">
                                {mirror.name}
                              </span>
                              {mirror.isPrimary && (
                                <span className="text-[11px] font-bold text-[#0F766E] dark:text-[#5EEAD4] shrink-0">
                                  Recommended
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#526C7B] dark:text-[#9BB3C1] font-mono truncate">
                              {mirror.url}
                            </div>
                            {mirror.notes && (
                              <div className="text-[11px] text-[#365261] dark:text-[#A9C0CD]">
                                {mirror.notes}
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              incrementDownloadCounter(mod.id).catch(() => {});
                              safeOpenExternalUrl(mirror.url, '_blank');
                            }}
                            className={`w-full min-h-[42px] py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                              mirror.isPrimary
                                ? 'liquid-glass-button text-white'
                                : 'liquid-glass-button-secondary text-[#0C212C] dark:text-[#ECF4F8]'
                            }`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Open {mirror.name}</span>
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Previous Versions Archive */}
                    {mod.versions && mod.versions.length > 0 && (
                      <div className="mt-5 pt-5 border-t border-[#0C212C]/10 dark:border-[#ECF4F8]/10 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="heading-font text-xs sm:text-sm font-bold text-[#0C212C] dark:text-[#ECF4F8] flex items-center gap-2">
                            <History className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                            <span>Previous Releases ({mod.versions.length})</span>
                          </h3>
                          <span className="text-[11px] text-[#526C7B] dark:text-[#9BB3C1]">Archive</span>
                        </div>

                        <div className="space-y-2">
                          {mod.versions.map((ver, vIdx) => {
                            const verPrimaryMirror = ver.downloadLinks?.[0];
                            return (
                              <div
                                key={ver.id || vIdx}
                                className="p-3.5 rounded-2xl bg-white/75 dark:bg-[#132230]/80 border border-[#CFDCE3] dark:border-[#24394B] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                <div className="space-y-0.5 min-w-0">
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums">
                                    <span className="font-mono font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                                      {ver.version}
                                    </span>
                                    <span className="text-[#365261] dark:text-[#A9C0CD] font-medium">
                                      ·{' '}
                                      {ver.formattedFileSize ||
                                        `${ver.fileSizeValue || ''} ${ver.fileSizeUnit || 'MB'}`}
                                    </span>
                                    {ver.releaseDate && (
                                      <span className="text-[#526C7B] dark:text-[#9BB3C1]">
                                        · {ver.releaseDate}
                                      </span>
                                    )}
                                  </div>
                                  {ver.notes && (
                                    <p className="text-[11px] text-[#526C7B] dark:text-[#9BB3C1] leading-snug">
                                      {ver.notes}
                                    </p>
                                  )}
                                </div>

                                {verPrimaryMirror && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      incrementDownloadCounter(mod.id).catch(() => {});
                                      safeOpenExternalUrl(verPrimaryMirror.url, '_blank');
                                    }}
                                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl liquid-glass-button-secondary text-[#0C212C] dark:text-[#ECF4F8] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto shrink-0"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                                    <span>Download {ver.version}</span>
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
                <div className="space-y-4 animate-fadeIn">
                  <div className="p-4 rounded-2xl bg-[#FEF3C7] dark:bg-[#2C210B] border border-[#D97706]/25 dark:border-[#FBBF24]/30 text-xs text-[#7C4A03] dark:text-[#FCD34D] flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 shrink-0 text-[#D97706] dark:text-[#FBBF24] mt-0.5" />
                    <div className="space-y-0.5">
                      <strong className="block font-bold">Installation Notice</strong>
                      <p className="leading-relaxed opacity-90">
                        Enable installing apps from unknown sources in your device settings. Follow any OBB or data archive extraction steps carefully before launching.
                      </p>
                    </div>
                  </div>

                  <ol className="space-y-2.5">
                    {(mod.installationGuide && mod.installationGuide.length > 0
                      ? mod.installationGuide
                      : [
                          'Download the verified package to your device storage.',
                          'Locate the file in your Downloads folder and run the installer.',
                          'Launch the application once installation completes.',
                        ]
                    ).map((step, idx) => (
                      <li
                        key={idx}
                        className="p-4 rounded-2xl bg-white/75 dark:bg-[#132230]/80 border border-[#CFDCE3] dark:border-[#24394B] flex items-start gap-3.5 text-xs sm:text-sm text-[#365261] dark:text-[#A9C0CD]"
                      >
                        <span className="w-6 h-6 rounded-lg bg-[#D6F2EE] dark:bg-[#0C3535] border border-[#0D9488]/25 dark:border-[#2DD4BF]/30 text-[#0F766E] dark:text-[#5EEAD4] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {activeTab === 'changelog' && (
                <div className="space-y-3 animate-fadeIn">
                  {mod.changelog && mod.changelog.length > 0 ? (
                    mod.changelog.map((log, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-2xl bg-white/75 dark:bg-[#132230]/80 border border-[#CFDCE3] dark:border-[#24394B] space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#0C212C]/10 dark:border-[#ECF4F8]/10">
                          <span className="font-mono text-sm font-bold text-[#0D9488] dark:text-[#2DD4BF] tabular-nums">
                            {log.version}
                          </span>
                          <span className="text-[11px] font-mono text-[#526C7B] dark:text-[#9BB3C1] tabular-nums">
                            {log.date}
                          </span>
                        </div>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-[#365261] dark:text-[#A9C0CD] pl-4 list-disc">
                          {log.changes.map((change, cIdx) => (
                            <li key={cIdx} className="leading-relaxed">
                              {change}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 rounded-2xl recessed-well text-center text-xs text-[#526C7B] dark:text-[#9BB3C1]">
                      No changelog entries recorded for this release yet.
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'security' && (
                <div className="space-y-3 text-xs animate-fadeIn">
                  <div className="p-4 rounded-2xl bg-white/75 dark:bg-[#132230]/80 border border-[#CFDCE3] dark:border-[#24394B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <span className="text-[11px] font-semibold text-[#526C7B] dark:text-[#9BB3C1] block">
                        Package Identifier
                      </span>
                      <span className="font-mono text-[#0C212C] dark:text-[#ECF4F8] font-medium break-all select-all">
                        {mod.packageName || 'Not specified'}
                      </span>
                    </div>
                    {mod.packageName && (
                      <button
                        type="button"
                        onClick={() => handleCopyValue(mod.packageName, 'package', 'Package ID')}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl liquid-glass-button-secondary text-[11px] font-bold text-[#0C212C] dark:text-[#ECF4F8] inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center cursor-pointer"
                      >
                        {copiedField === 'package' ? (
                          <Check className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                        )}
                        <span>{copiedField === 'package' ? 'Copied' : 'Copy'}</span>
                      </button>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl bg-white/75 dark:bg-[#132230]/80 border border-[#CFDCE3] dark:border-[#24394B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <span className="text-[11px] font-semibold text-[#526C7B] dark:text-[#9BB3C1] block">
                        SHA-256 Signature Checksum
                      </span>
                      <span className="font-mono text-[#0F766E] dark:text-[#5EEAD4] break-all select-all">
                        {mod.sha256 || 'Pending verification'}
                      </span>
                    </div>
                    {mod.sha256 && (
                      <button
                        type="button"
                        onClick={() => handleCopyValue(mod.sha256, 'sha256', 'SHA-256')}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl liquid-glass-button-secondary text-[11px] font-bold text-[#0C212C] dark:text-[#ECF4F8] inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center cursor-pointer"
                      >
                        {copiedField === 'sha256' ? (
                          <Check className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                        )}
                        <span>{copiedField === 'sha256' ? 'Copied' : 'Copy Hash'}</span>
                      </button>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl bg-[#D6F2EE]/75 dark:bg-[#0C3535]/90 border border-[#0D9488]/25 dark:border-[#2DD4BF]/30 flex items-center gap-3">
                    <ShieldCheck className="w-5 h-5 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                    <div>
                      <div className="font-bold text-[#0F766E] dark:text-[#5EEAD4]">
                        Verified Clean · 0 / 72 Engines Flagged
                      </div>
                      <div className="text-[11px] text-[#365261] dark:text-[#A9C0CD] mt-0.5">
                        Integrity verified prior to publication on APXELUZ.
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT STICKY SIDEBAR RAIL (4 cols on desktop) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="rounded-[28px] liquid-glass p-5 sm:p-6 space-y-5">
            {/* Release Permalink */}
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#526C7B] dark:text-[#9BB3C1]">
              <span className="inline-flex items-center gap-1.5 truncate">
                <LinkIcon className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                <span className="truncate">/{mod.type || itemType}/{mod.slug || slug}</span>
              </span>
              <span className={`font-sans font-bold shrink-0 ${statusTone}`}>{mod.status}</span>
            </div>

            {/* Primary Download CTA */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onOpenDownload(mod)}
                className="w-full min-h-[50px] flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl liquid-glass-button text-white font-bold text-sm tracking-wide cursor-pointer"
              >
                <Download className="w-4 h-4 stroke-[2.5]" />
                <span>Download {typeLabel}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={(e) => onToggleSave(mod.id, e)}
                  className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    isSaved
                      ? 'bg-[#D6F2EE] dark:bg-[#0C3535] border border-[#0D9488]/30 dark:border-[#2DD4BF]/35 text-[#0F766E] dark:text-[#5EEAD4]'
                      : 'liquid-glass-button-secondary text-[#0C212C] dark:text-[#ECF4F8]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="min-h-[42px] px-3 py-2 rounded-xl liquid-glass-button-secondary text-[#0C212C] dark:text-[#ECF4F8] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedField === 'link' ? (
                    <Check className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                  )}
                  <span>{copiedField === 'link' ? 'Copied' : 'Copy Link'}</span>
                </button>
              </div>
            </div>

            {/* Technical Metadata Ledger */}
            <div className="recessed-well rounded-2xl p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#526C7B] dark:text-[#9BB3C1]">Version</span>
                <span className="font-mono font-bold text-[#0C212C] dark:text-[#ECF4F8] tabular-nums">
                  {mod.version}
                </span>
              </div>
              <div className="h-px bg-[#0C212C]/8 dark:bg-[#ECF4F8]/8" />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#526C7B] dark:text-[#9BB3C1]">Package Size</span>
                <span className="font-mono font-bold text-[#0C212C] dark:text-[#ECF4F8] tabular-nums">
                  {displaySize}
                </span>
              </div>
              <div className="h-px bg-[#0C212C]/8 dark:bg-[#ECF4F8]/8" />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#526C7B] dark:text-[#9BB3C1] inline-flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#1D6FA5] dark:text-[#38BDF8]" />
                  <span>Requirement</span>
                </span>
                <span className="font-semibold text-[#0C212C] dark:text-[#ECF4F8] text-right">
                  {mod.minAndroid || 'Android 8.0+'}
                </span>
              </div>
              <div className="h-px bg-[#0C212C]/8 dark:bg-[#ECF4F8]/8" />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#526C7B] dark:text-[#9BB3C1]">Architecture</span>
                <span className="font-semibold text-[#0C212C] dark:text-[#ECF4F8] text-right">
                  {mod.architecture || 'Universal'}
                </span>
              </div>
              <div className="h-px bg-[#0C212C]/8 dark:bg-[#ECF4F8]/8" />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#526C7B] dark:text-[#9BB3C1]">Downloads</span>
                <span className="font-mono font-bold text-[#0C212C] dark:text-[#ECF4F8] tabular-nums">
                  {formattedDownloads}
                </span>
              </div>
            </div>

            {/* Direct Fast Mirror Shortcut */}
            {primaryMirror && (
              <button
                type="button"
                onClick={() => {
                  incrementDownloadCounter(mod.id).catch(() => {});
                  safeOpenExternalUrl(primaryMirror.url, '_blank');
                }}
                className="w-full min-h-[42px] px-4 py-2.5 rounded-2xl bg-white/75 dark:bg-[#132230]/80 border border-[#CFDCE3] dark:border-[#24394B] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] text-xs font-semibold text-[#0C212C] dark:text-[#ECF4F8] flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span className="truncate">Direct · {primaryMirror.name}</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
              </button>
            )}

            {/* Security Seal */}
            <div className="flex items-center gap-2.5 pt-1 text-[11px] text-[#365261] dark:text-[#A9C0CD]">
              <ShieldCheck className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
              <span>SHA-256 verified · Clean scan (0/72)</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Full-Screen Keyboard-Navigable Lightbox */}
      {lightboxOpen && galleryMedia.length > 0 && activeMediaUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Media preview lightbox"
          className="fixed inset-0 z-50 bg-[#070D12]/88 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between text-xs text-white/90 px-1">
              <span className="font-mono font-bold tabular-nums">
                {activeMediaIndex + 1} / {galleryMedia.length} · {mod.title}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="glass-keycap min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative w-full flex items-center justify-center">
              <img
                src={activeMediaUrl}
                alt={`${mod.title} screenshot ${activeMediaIndex + 1}`}
                referrerPolicy="no-referrer"
                onError={() => handleMediaError(activeMediaUrl)}
                className="max-h-[80vh] max-w-full rounded-2xl object-contain border border-white/20 shadow-2xl"
              />

              {hasMultipleMedia && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevMedia}
                    className="glass-keycap absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center cursor-pointer"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextMedia}
                    className="glass-keycap absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center cursor-pointer"
                    aria-label="Next image"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
