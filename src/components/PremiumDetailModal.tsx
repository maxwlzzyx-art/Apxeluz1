import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Crown,
  X,
  Copy,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Clock,
  ShieldCheck,
  ExternalLink,
  ArrowRight,
  ArrowLeft,
  HardDrive,
  Tag,
  Layers,
  QrCode,
  Download,
  Send,
  AlertCircle,
  Infinity as InfinityIcon,
} from 'lucide-react';
import { PremiumGame, PremiumPaymentPlan } from '../types/premium';
import {
  PREMIUM_QRIS_IMAGE_PATH,
  PREMIUM_QRIS_MERCHANT_NAME,
  PREMIUM_QRIS_NMID,
  PREMIUM_TELEGRAM_USERNAME,
  PREMIUM_TELEGRAM_URL,
  buildTelegramProofUrl,
  formatRupiah,
  normalizePaymentPlans,
} from '../utils/premiumPlans';
import { safeOpenExternalUrl } from '../utils/urlValidation';
import { useSwipeToClose } from '../utils/useSwipeToClose';
import {
  buildPremiumMediaGallery,
  parseFeatureLines,
  resolvePremiumIconUrl,
} from '../utils/mediaSanitizer';

interface PremiumDetailModalProps {
  game: PremiumGame;
  isCopied: boolean;
  onCopyLink: (game: PremiumGame) => void;
  onClose: () => void;
  initialPlanId?: string;
  initialStep?: 'detail' | 'confirm';
}

export const PremiumDetailModal: React.FC<PremiumDetailModalProps> = ({
  game,
  isCopied,
  onCopyLink,
  onClose,
  initialPlanId,
  initialStep = 'detail',
}) => {
  const plans = useMemo(
    () => normalizePaymentPlans(game.paymentPlans, game.price, game.downloadUrl),
    [game.paymentPlans, game.price, game.downloadUrl]
  );

  const [selectedPlanId, setSelectedPlanId] = useState<string>(() => {
    if (initialPlanId && plans.some((p) => p.id === initialPlanId)) {
      return initialPlanId;
    }
    return plans[0]?.id || '';
  });

  const [step, setStep] = useState<'detail' | 'confirm'>(initialStep);
  const [contentTab, setContentTab] = useState<'overview' | 'howto'>('overview');
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [failedMediaUrls, setFailedMediaUrls] = useState<Set<string>>(() => new Set());
  const [iconFailed, setIconFailed] = useState(false);
  const [lightboxTarget, setLightboxTarget] = useState<'gallery' | 'qris' | null>(null);
  const [redirectTriggered, setRedirectTriggered] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);

  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const lightboxOpen = lightboxTarget !== null;
  const swipe = useSwipeToClose(onClose, !lightboxOpen);

  useEffect(() => {
    const nextPlanId =
      initialPlanId && plans.some((p) => p.id === initialPlanId)
        ? initialPlanId
        : plans[0]?.id || '';
    setSelectedPlanId(nextPlanId);
    setStep(initialStep);
    setContentTab('overview');
    setActiveMediaIndex(0);
    setFailedMediaUrls(new Set());
    setIconFailed(false);
    setLightboxTarget(null);
    setRedirectTriggered(false);
    setCopiedAmount(false);
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [game.id, initialPlanId, initialStep, plans]);

  const rawGallery = useMemo(() => buildPremiumMediaGallery(game), [game]);
  const visibleGallery = useMemo(
    () => rawGallery.filter((url) => !failedMediaUrls.has(url)),
    [rawGallery, failedMediaUrls]
  );

  const safeMediaIndex =
    visibleGallery.length > 0
      ? Math.min(activeMediaIndex, visibleGallery.length - 1)
      : 0;
  const activeMediaUrl = visibleGallery[safeMediaIndex] || '';

  const iconUrl = useMemo(() => resolvePremiumIconUrl(game), [game]);
  const hasWorkingIcon = Boolean(iconUrl) && !iconFailed;

  const selectedPlan: PremiumPaymentPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) || plans[0],
    [plans, selectedPlanId]
  );

  const parsedFeatures = useMemo(() => parseFeatureLines(game.features), [game.features]);
  const featureHeading = parsedFeatures.find((f) => f.isHeading)?.text || 'Fitur Unggulan';
  const featureItems = parsedFeatures.filter((f) => !f.isHeading);

  const hasValidFileSize = Boolean(
    game.fileSize && game.fileSize.trim() && game.fileSize.trim() !== '-'
  );

  const hasDistinctShortDesc = Boolean(
    game.shortDescription?.trim() &&
      game.description?.trim() &&
      game.shortDescription.trim() !== game.description.trim()
  );
  const primaryDescription = (game.description || game.shortDescription || '').trim();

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
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxTarget) {
          setLightboxTarget(null);
        } else if (step === 'confirm' && initialStep === 'detail') {
          setStep('detail');
          setRedirectTriggered(false);
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowLeft' && lightboxTarget === 'gallery') {
        handlePrevSlide();
      } else if (e.key === 'ArrowRight' && lightboxTarget === 'gallery') {
        handleNextSlide();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxTarget, step, initialStep, onClose, handlePrevSlide, handleNextSlide]);

  const handleProceedConfirm = () => {
    if (!selectedPlan) return;
    setRedirectTriggered(false);
    setStep('confirm');
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  };

  const telegramProofUrl = useMemo(
    () =>
      selectedPlan
        ? buildTelegramProofUrl(game.title, selectedPlan.label, selectedPlan.price)
        : PREMIUM_TELEGRAM_URL,
    [game.title, selectedPlan]
  );

  const handleCopyNominal = async () => {
    if (!selectedPlan) return;
    const rawAmount = String(Math.round(selectedPlan.price));
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(rawAmount);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = rawAmount;
        textArea.setAttribute('readonly', '');
        textArea.className = 'fixed -left-[9999px] top-0 opacity-0';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
    } catch {
      // Ignore clipboard failures inside non-interactive frames
    }
    setCopiedAmount(true);
    window.setTimeout(() => setCopiedAmount(false), 2000);
  };

  const handleOpenTelegramProof = () => {
    const opened = safeOpenExternalUrl(telegramProofUrl, '_blank');
    if (opened) {
      setRedirectTriggered(true);
    }
  };

  const showOriginalStrike =
    typeof game.originalPrice === 'number' &&
    game.originalPrice > 0 &&
    selectedPlan &&
    game.originalPrice > selectedPlan.price;

  const discountPercent =
    showOriginalStrike && game.originalPrice
      ? Math.round(((game.originalPrice - selectedPlan.price) / game.originalPrice) * 100)
      : 0;

  const modalContent = (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2.5 sm:p-6 bg-[#0C212C]/40 dark:bg-black/72 backdrop-blur-md overscroll-none backdrop-entrance"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="premium-detail-title"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`relative w-full ${
            step === 'confirm' ? 'max-w-lg' : 'max-w-2xl'
          } max-h-[82dvh] sm:max-h-[85dvh] flex flex-col rounded-3xl liquid-glass overflow-hidden sheet-entrance transition-[max-width] duration-200 ${
            swipe.sheetMotionClass
          }`}
        >
          {/* Swipe-Down Grab Handle & Top Action Bar */}
          <div
            {...swipe.dragHandlers}
            className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing liquid-glass-navbar border-b z-30"
            title="Geser ke bawah untuk menutup"
          >
            <div className="w-full pt-2.5 pb-1.5 flex justify-center">
              <div className={swipe.handleBarClass} />
            </div>

            <div className="px-4 sm:px-5 pb-2.5 flex items-center justify-between gap-2">
              {step === 'confirm' ? (
                <button
                  type="button"
                  onClick={() => {
                    setStep('detail');
                    setRedirectTriggered(false);
                  }}
                  className="min-h-[38px] px-2.5 py-1.5 -ml-1 rounded-xl text-xs font-bold text-[#0C212C] dark:text-[#ECF4F8] hover:bg-[#E3EBEF] dark:hover:bg-[#172735] flex items-center gap-1.5 cursor-pointer tactile-press"
                >
                  <ArrowLeft className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                  <span>Detail Game</span>
                </button>
              ) : (
                <div className="min-w-0 flex items-center gap-2">
                  <Crown className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24] shrink-0" />
                  <span className="heading-font text-xs sm:text-sm font-bold text-[#0C212C] dark:text-[#ECF4F8] truncate">
                    {game.title}
                  </span>
                </div>
              )}

              <div className="flex items-center gap-1.5 shrink-0">
                {step === 'detail' && (
                  <button
                    type="button"
                    onClick={() => onCopyLink(game)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer tactile-press whitespace-nowrap shrink-0 ${
                      isCopied
                        ? 'liquid-glass-button text-white'
                        : 'liquid-glass-button-secondary text-[#0C212C] dark:text-[#ECF4F8]'
                    }`}
                    aria-label={isCopied ? `Link ${game.title} tersalin` : `Salin link ${game.title}`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                        <span>Salin Link</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup detail game premium"
                  className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-2xl liquid-glass-subtle text-[#365261] dark:text-[#A9C0CD] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Body */}
          <div
            ref={scrollBodyRef}
            className="flex-1 overflow-y-auto overscroll-y-contain touch-pan-y custom-scrollbar"
          >
            {step === 'detail' ? (
              <div className="p-4 sm:p-6 space-y-5">
                {/* 1. Real 16:9 Media Stage (Rendered ONLY when a real user image exists) */}
                {activeMediaUrl && (
                  <div className="space-y-2.5">
                    <div className="group relative aspect-video w-full rounded-2xl overflow-hidden bg-[#E3EBEF] dark:bg-[#0B141C] ring-1 ring-inset ring-[#0C212C]/10 dark:ring-white/10 shadow-[0_14px_30px_-14px_rgba(12,33,44,0.3)] dark:shadow-[0_18px_36px_-14px_rgba(0,0,0,0.72)]">
                      <img
                        key={activeMediaUrl}
                        src={activeMediaUrl}
                        alt={
                          safeMediaIndex === 0
                            ? `Banner ${game.title}`
                            : `Tangkapan layar ${game.title} ${safeMediaIndex + 1}`
                        }
                        referrerPolicy="no-referrer"
                        onError={() => handleMarkMediaFailed(activeMediaUrl)}
                        onClick={() => setLightboxTarget('gallery')}
                        className="w-full h-full object-cover cursor-zoom-in transition-transform duration-300 ease-out group-hover:scale-[1.015]"
                      />

                      <div className="absolute inset-x-0 top-0 h-px bg-white/60 dark:bg-white/20 pointer-events-none" />

                      <button
                        type="button"
                        onClick={() => setLightboxTarget('gallery')}
                        aria-label="Perbesar gambar"
                        title="Perbesar gambar"
                        className="absolute top-2.5 right-2.5 min-w-[38px] min-h-[38px] rounded-xl glass-keycap text-[#0C212C] dark:text-[#ECF4F8] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] flex items-center justify-center cursor-pointer tactile-press"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </button>

                      {visibleGallery.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={handlePrevSlide}
                            aria-label="Gambar sebelumnya"
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] rounded-xl glass-keycap text-[#0C212C] dark:text-[#ECF4F8] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] flex items-center justify-center cursor-pointer tactile-press"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={handleNextSlide}
                            aria-label="Gambar berikutnya"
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

                    {/* 16:9 Thumbnail Switcher Strip */}
                    {visibleGallery.length > 1 && (
                      <div
                        className="flex items-center gap-2 overflow-x-auto no-scrollbar mobile-scroll-row py-0.5"
                        role="tablist"
                        aria-label="Galeri pratinjau game"
                      >
                        {visibleGallery.map((url, idx) => {
                          const isActive = idx === safeMediaIndex;
                          return (
                            <button
                              key={url}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              aria-label={`Tampilkan gambar ${idx + 1}`}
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

                {/* 2. App Identity Lockup */}
                <div className="flex items-center gap-3.5 sm:gap-4">
                  <div className="w-16 h-16 sm:w-[76px] sm:h-[76px] aspect-square rounded-2xl overflow-hidden bg-[#FEF3C7] dark:bg-[#2C210B] border-2 border-white dark:border-[#203445] ring-1 ring-[#0C212C]/8 dark:ring-white/10 shadow-lg shrink-0">
                    {hasWorkingIcon ? (
                      <img
                        src={iconUrl}
                        alt={game.title}
                        referrerPolicy="no-referrer"
                        onError={() => setIconFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#D97706] dark:text-[#FBBF24]">
                        <Crown className="w-7 h-7 sm:w-8 sm:h-8" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7C4A03] dark:text-[#FCD34D] flex-wrap">
                      <span>Koleksi Premium</span>
                      <span aria-hidden="true" className="text-[#526C7B]/50 dark:text-[#7B96A6]/50">
                        ·
                      </span>
                      <span className="text-[#0F766E] dark:text-[#2DD4BF]">
                        {game.category || 'Games'}
                      </span>
                    </div>

                    <h2
                      id="premium-detail-title"
                      className="heading-font text-xl sm:text-2xl font-extrabold text-[#0C212C] dark:text-[#ECF4F8] text-3d leading-tight tracking-tight text-balance"
                    >
                      {game.title}
                    </h2>

                    <p className="text-xs text-[#526C7B] dark:text-[#9BB3C1] font-medium flex items-center gap-1.5 flex-wrap tabular-nums">
                      <span>
                        Oleh{' '}
                        <strong className="text-[#0C212C] dark:text-[#ECF4F8] font-semibold">
                          {game.developer || 'APXELUZ'}
                        </strong>
                      </span>
                      {game.version && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{game.version}</span>
                        </>
                      )}
                      {hasValidFileSize && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{game.fileSize}</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* 3. Recessed Tactile Specs Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 sm:p-3 rounded-2xl recessed-well flex items-center gap-2.5">
                    <Tag className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#526C7B] dark:text-[#7B96A6] font-medium leading-none">
                        Versi
                      </div>
                      <div className="font-mono font-bold text-[#0C212C] dark:text-[#ECF4F8] truncate mt-1 tabular-nums">
                        {game.version || 'Terbaru'}
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 sm:p-3 rounded-2xl recessed-well flex items-center gap-2.5">
                    <HardDrive className="w-4 h-4 text-[#1D6FA5] dark:text-[#38BDF8] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#526C7B] dark:text-[#7B96A6] font-medium leading-none">
                        Ukuran
                      </div>
                      <div className="font-mono font-bold text-[#0C212C] dark:text-[#ECF4F8] truncate mt-1 tabular-nums">
                        {hasValidFileSize ? game.fileSize : 'Sesuai Paket'}
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 sm:p-3 rounded-2xl recessed-well flex items-center gap-2.5">
                    <Layers className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#526C7B] dark:text-[#7B96A6] font-medium leading-none">
                        Durasi
                      </div>
                      <div className="font-bold text-[#0C212C] dark:text-[#ECF4F8] truncate mt-1 tabular-nums">
                        {plans.length} Pilihan
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 sm:p-3 rounded-2xl recessed-well flex items-center gap-2.5">
                    <QrCode className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#526C7B] dark:text-[#7B96A6] font-medium leading-none">
                        Pembayaran
                      </div>
                      <div className="font-bold text-[#0F766E] dark:text-[#5EEAD4] truncate mt-1">
                        QRIS · Telegram
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Interactive Duration & Price Selector */}
                <section
                  className="pt-4 border-t border-[#0C212C]/10 dark:border-[#ECF4F8]/10 space-y-3"
                  aria-label="Pilihan paket durasi"
                >
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <h3 className="heading-font text-sm sm:text-[15px] font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle">
                      Pilih Paket Durasi
                    </h3>
                    <span className="text-xs text-[#526C7B] dark:text-[#7B96A6] font-medium">
                      Bayar via QRIS · Kirim bukti ke Telegram
                    </span>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Paket durasi akses"
                    className={`grid gap-2.5 ${
                      plans.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                    }`}
                  >
                    {plans.map((plan, idx) => {
                      const isSelected = selectedPlan?.id === plan.id;
                      const isLifetime =
                        plan.durationDays === null ||
                        plan.durationDays === undefined ||
                        /lifetime|permanent|permanen|selamanya/i.test(plan.label);
                      const isOddLastCard =
                        plans.length > 2 && plans.length % 2 === 1 && idx === plans.length - 1;
                      const planHasStrike =
                        typeof game.originalPrice === 'number' &&
                        game.originalPrice > plan.price;

                      return (
                        <button
                          key={plan.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => setSelectedPlanId(plan.id)}
                          className={`group min-h-[64px] px-4 py-3 rounded-2xl text-left flex items-center justify-between gap-3 cursor-pointer transition-all tactile-press ${
                            isOddLastCard ? 'sm:col-span-2' : ''
                          } ${
                            isSelected
                              ? 'bg-[#D6F2EE] dark:bg-[#0D3B3B] border-2 border-[#0D9488] dark:border-[#2DD4BF] shadow-[0_10px_22px_-10px_rgba(13,148,136,0.38)] dark:shadow-[0_12px_26px_-10px_rgba(20,184,166,0.3)]'
                              : 'bg-white/78 dark:bg-[#132230]/82 hover:bg-white dark:hover:bg-[#192C3D] border border-[#CFDCE3] dark:border-[#24394B] shadow-sm'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                                isSelected
                                  ? 'bg-[#0D9488] dark:bg-[#14B8A6] border-[#0F766E] dark:border-[#2DD4BF] text-white dark:text-[#051B1A]'
                                  : 'bg-white dark:bg-[#0B141C] border-[#526C7B]/45 dark:border-[#7B96A6]/45'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                            </span>

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`text-[13px] font-extrabold leading-tight truncate ${
                                    isSelected
                                      ? 'text-[#0B4F4A] dark:text-[#CCFBF1]'
                                      : 'text-[#0C212C] dark:text-[#ECF4F8]'
                                  }`}
                                >
                                  {plan.label}
                                </span>
                                {isLifetime && plans.length > 1 && (
                                  <span className="text-[11px] font-bold text-[#7C4A03] dark:text-[#FCD34D]">
                                    · Paling hemat
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#526C7B] dark:text-[#9BB3C1] font-medium flex items-center gap-1 mt-0.5">
                                {isLifetime ? (
                                  <>
                                    <InfinityIcon className="w-3 h-3 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                                    <span>Sekali bayar · Permanen</span>
                                  </>
                                ) : (
                                  <>
                                    <Clock className="w-3 h-3 text-[#526C7B] dark:text-[#7B96A6] shrink-0" />
                                    <span>Akses aktif {plan.durationDays} hari</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0 tabular-nums">
                            {planHasStrike && game.originalPrice && (
                              <div className="text-[10.5px] font-mono text-[#526C7B]/80 dark:text-[#7B96A6] line-through leading-none mb-0.5">
                                {formatRupiah(game.originalPrice)}
                              </div>
                            )}
                            <div
                              className={`font-mono text-sm font-extrabold leading-tight ${
                                isSelected
                                  ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                                  : 'text-[#0C212C] dark:text-[#ECF4F8]'
                              }`}
                            >
                              {formatRupiah(plan.price)}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* 5. Segmented Info Tabs */}
                <div className="pt-2 space-y-4">
                  <div className="inline-flex items-center gap-1 p-1 rounded-2xl recessed-well">
                    <button
                      type="button"
                      onClick={() => setContentTab('overview')}
                      className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                        contentTab === 'overview'
                          ? 'bg-white dark:bg-[#192C3D] text-[#0C212C] dark:text-[#ECF4F8] shadow-sm'
                          : 'text-[#526C7B] dark:text-[#9BB3C1] hover:text-[#0C212C] dark:hover:text-[#ECF4F8]'
                      }`}
                    >
                      Ringkasan &amp; Fitur
                    </button>
                    <button
                      type="button"
                      onClick={() => setContentTab('howto')}
                      className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                        contentTab === 'howto'
                          ? 'bg-white dark:bg-[#192C3D] text-[#0C212C] dark:text-[#ECF4F8] shadow-sm'
                          : 'text-[#526C7B] dark:text-[#9BB3C1] hover:text-[#0C212C] dark:hover:text-[#ECF4F8]'
                      }`}
                    >
                      Cara Pembelian
                    </button>
                  </div>

                  {contentTab === 'overview' ? (
                    <div className="space-y-5">
                      {primaryDescription && (
                        <div className="space-y-2">
                          <h3 className="heading-font text-sm font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle">
                            Deskripsi
                          </h3>
                          {hasDistinctShortDesc && (
                            <p className="text-[13px] font-semibold text-[#0C212C] dark:text-[#ECF4F8] whitespace-pre-line leading-relaxed">
                              {game.shortDescription}
                            </p>
                          )}
                          <p className="text-[13px] text-[#365261] dark:text-[#A9C0CD] whitespace-pre-line leading-relaxed">
                            {primaryDescription}
                          </p>
                        </div>
                      )}

                      {featureItems.length > 0 && (
                        <div className="space-y-2.5 pt-4 border-t border-[#0C212C]/10 dark:border-[#ECF4F8]/10">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="heading-font text-sm font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle">
                              {featureHeading}
                            </h3>
                            <span className="text-xs font-mono text-[#526C7B] dark:text-[#7B96A6] tabular-nums">
                              {featureItems.length} fitur
                            </span>
                          </div>
                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {featureItems.map((feat, idx) => (
                              <li
                                key={idx}
                                className="px-3.5 py-2.5 rounded-2xl bg-white/75 dark:bg-[#132230]/80 border border-[#CFDCE3]/85 dark:border-[#24394B] flex items-start gap-2.5 text-xs sm:text-[13px] text-[#0C212C] dark:text-[#ECF4F8] font-medium"
                              >
                                <CheckCircle2 className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
                                <span className="leading-snug">{feat.text}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <ol className="space-y-2.5">
                      {[
                        {
                          num: '01',
                          title: 'Pilih durasi akses',
                          desc: 'Tentukan paket durasi yang diinginkan (misalnya harian, 30 hari, atau Lifetime) pada daftar di atas lalu tekan Lanjut Bayar.',
                        },
                        {
                          num: '02',
                          title: 'Scan QRIS & bayar sesuai harga',
                          desc: 'Scan atau simpan foto QRIS di halaman pembayaran, lalu transfer sesuai nominal harga paket agar game dapat segera dikirim.',
                        },
                        {
                          num: '03',
                          title: 'Kirim bukti ke Telegram t.me/axeluf',
                          desc: 'Kirim screenshot bukti pembayaran yang berhasil ke Telegram t.me/axeluf untuk menerima file game & panduan instalasi.',
                        },
                      ].map((item) => (
                        <li
                          key={item.num}
                          className="p-3.5 rounded-2xl bg-white/75 dark:bg-[#132230]/80 border border-[#CFDCE3]/85 dark:border-[#24394B] flex items-start gap-3"
                        >
                          <span className="w-8 h-8 rounded-xl bg-[#D6F2EE] dark:bg-[#0C3535] text-[#0F766E] dark:text-[#5EEAD4] font-mono text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                            {item.num}
                          </span>
                          <div className="space-y-0.5">
                            <div className="text-[13px] font-bold text-[#0C212C] dark:text-[#ECF4F8]">
                              {item.title}
                            </div>
                            <p className="text-xs text-[#526C7B] dark:text-[#9BB3C1] leading-relaxed">
                              {item.desc}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>
            ) : (
              /* Seamless In-Sheet QRIS Payment & Telegram Proof View */
              <div className="p-4 sm:p-6 space-y-4">
                {/* Item Header Lockup */}
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 aspect-square rounded-2xl overflow-hidden bg-[#FEF3C7] dark:bg-[#2C210B] border-2 border-white dark:border-[#203445] ring-1 ring-[#0C212C]/8 dark:ring-white/10 shadow-sm shrink-0">
                    {hasWorkingIcon ? (
                      <img
                        src={iconUrl}
                        alt={game.title}
                        referrerPolicy="no-referrer"
                        onError={() => setIconFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#D97706] dark:text-[#FBBF24]">
                        <Crown className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5 shrink-0" />
                      <span>Pembayaran QRIS</span>
                    </p>
                    <h2
                      id="premium-detail-title"
                      className="heading-font text-lg font-extrabold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle truncate"
                    >
                      {game.title}
                    </h2>
                    <p className="text-xs font-mono text-[#526C7B] dark:text-[#9BB3C1] tabular-nums">
                      {selectedPlan.label}
                      {game.version ? ` · ${game.version}` : ''}
                      {hasValidFileSize ? ` · ${game.fileSize}` : ''}
                    </p>
                  </div>
                </div>

                {/* Exact Nominal Summary */}
                <div className="p-4 rounded-2xl bg-white/85 dark:bg-[#132230]/88 border border-[#CFDCE3] dark:border-[#24394B] space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#526C7B] dark:text-[#9BB3C1] font-medium">
                      Paket dipilih
                    </span>
                    <span className="font-bold text-[#0C212C] dark:text-[#ECF4F8]">
                      {selectedPlan.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#526C7B] dark:text-[#9BB3C1] font-medium">
                      Kirim bukti ke
                    </span>
                    <span className="font-mono font-bold text-[#1D6FA5] dark:text-[#38BDF8]">
                      t.me/{PREMIUM_TELEGRAM_USERNAME}
                    </span>
                  </div>
                  {showOriginalStrike && game.originalPrice && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#526C7B] dark:text-[#9BB3C1] font-medium">
                        Harga normal
                      </span>
                      <span className="font-mono text-[#526C7B] dark:text-[#7B96A6] line-through tabular-nums">
                        {formatRupiah(game.originalPrice)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#CFDCE3] dark:border-[#24394B]">
                    <div>
                      <span className="text-[#0C212C] dark:text-[#ECF4F8] font-bold block">
                        Nominal Pembayaran
                      </span>
                      {discountPercent > 0 && (
                        <span className="text-[11px] font-bold text-[#7C4A03] dark:text-[#FCD34D]">
                          Hemat {discountPercent}%
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="text-xl font-extrabold font-mono text-[#0F766E] dark:text-[#2DD4BF]">
                        {formatRupiah(selectedPlan.price)}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyNominal}
                        aria-label="Salin nominal pembayaran"
                        className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer tactile-press ${
                          copiedAmount
                            ? 'bg-[#D6F2EE] dark:bg-[#0C3535] text-[#0F766E] dark:text-[#5EEAD4] border border-[#0D9488]/30 dark:border-[#2DD4BF]/35'
                            : 'liquid-glass-subtle text-[#0C212C] dark:text-[#ECF4F8]'
                        }`}
                      >
                        {copiedAmount ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-[#0D9488] dark:text-[#2DD4BF]" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Strict Price-Match Reminder */}
                <div className="p-3.5 rounded-2xl bg-[#FEF3C7] dark:bg-[#2C210B] border border-[#D97706]/25 dark:border-[#FBBF24]/30 text-[#7C4A03] dark:text-[#FCD34D] text-xs flex items-start gap-2.5 leading-relaxed">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706] dark:text-[#FBBF24]" />
                  <span>
                    <strong className="font-bold">Bayar sesuai harga ({formatRupiah(selectedPlan.price)})</strong>{' '}
                    agar game dapat diproses &amp; dikirim. Setelah transfer berhasil, kirim bukti pembayaran ke Telegram{' '}
                    <strong className="font-mono">t.me/{PREMIUM_TELEGRAM_USERNAME}</strong>.
                  </span>
                </div>

                {/* Scannable QRIS Photo Card */}
                <div className="p-3.5 sm:p-4 rounded-2xl bg-white/90 dark:bg-[#132230]/90 border border-[#CFDCE3] dark:border-[#24394B] space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-extrabold text-[#0C212C] dark:text-[#ECF4F8] truncate">
                        QRIS · {PREMIUM_QRIS_MERCHANT_NAME}
                      </div>
                      <div className="text-[11px] font-mono text-[#526C7B] dark:text-[#9BB3C1] tabular-nums">
                        {PREMIUM_QRIS_NMID ? `NMID: ${PREMIUM_QRIS_NMID}` : 'Scan QRIS untuk Pembayaran'}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#D6F2EE] dark:bg-[#0C3535] text-[#0F766E] dark:text-[#5EEAD4] text-[10.5px] font-bold shrink-0">
                      Semua E-Wallet &amp; Bank
                    </span>
                  </div>

                  {/* Framed QRIS Image (1:1 XELUZA QR Card) */}
                  <button
                    type="button"
                    onClick={() => setLightboxTarget('qris')}
                    aria-label="Perbesar foto QRIS pembayaran"
                    className="group relative block w-full max-w-[300px] mx-auto rounded-2xl overflow-hidden bg-[#0B0D10] p-1 border border-[#CFDCE3] dark:border-[#2A4256] shadow-[0_12px_28px_-12px_rgba(12,33,44,0.34)] cursor-zoom-in"
                  >
                    <img
                      src={PREMIUM_QRIS_IMAGE_PATH}
                      alt={`QRIS Pembayaran ${PREMIUM_QRIS_MERCHANT_NAME}`}
                      className="w-full h-auto rounded-xl object-contain"
                    />
                    <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-[#0C212C]/85 text-white text-[11px] font-semibold flex items-center gap-1 backdrop-blur-sm border border-white/15">
                      <Maximize2 className="w-3 h-3" />
                      <span>Perbesar</span>
                    </span>
                  </button>

                  {/* QR Utility Buttons */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setLightboxTarget('qris')}
                      className="min-h-[40px] px-3 py-2 rounded-xl liquid-glass-button-secondary text-xs font-bold text-[#0C212C] dark:text-[#ECF4F8] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                      <span>Perbesar QRIS</span>
                    </button>
                    <a
                      href={PREMIUM_QRIS_IMAGE_PATH}
                      download="QRIS-XELUZA.png"
                      className="min-h-[40px] px-3 py-2 rounded-xl liquid-glass-button-secondary text-xs font-bold text-[#0C212C] dark:text-[#ECF4F8] flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5 text-[#1D6FA5] dark:text-[#38BDF8]" />
                      <span>Simpan QRIS</span>
                    </a>
                  </div>
                </div>

                {/* Compact Telegram Delivery Confirmation */}
                <div className="p-3.5 rounded-2xl bg-[#E2EEF8] dark:bg-[#0E2B42] border border-[#1D6FA5]/20 dark:border-[#38BDF8]/25 text-[#165985] dark:text-[#BAE6FD] text-xs flex items-start gap-2.5 leading-relaxed">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#1D6FA5] dark:text-[#38BDF8]" />
                  <span>
                    Sudah bayar <strong className="text-[#0C212C] dark:text-white">{formatRupiah(selectedPlan.price)}</strong>? Tekan{' '}
                    <strong className="text-[#0C212C] dark:text-white">Kirim Bukti ke Telegram</strong>{' '}
                    untuk langsung chat ke <strong className="font-mono text-[#0C212C] dark:text-white">t.me/{PREMIUM_TELEGRAM_USERNAME}</strong> dan kirim screenshot transaksi.
                  </span>
                </div>

                {redirectTriggered && (
                  <div className="p-3.5 rounded-2xl bg-[#DCFCE7] dark:bg-[#0C3123] border border-[#0D9488]/25 dark:border-[#34D399]/30 text-[#0F766E] dark:text-[#A7F3D0] text-xs space-y-2.5">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#0D9488] dark:text-[#34D399]" />
                      <span>
                        Telegram sedang dibuka. Jika belum terbuka otomatis, ketuk tombol langsung di bawah ini.
                      </span>
                    </div>
                    <a
                      href={telegramProofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-white dark:bg-[#0B2219] border border-[#0D9488]/30 dark:border-[#34D399]/35 text-[#0F766E] dark:text-[#6EE7B7] font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#D6F2EE] dark:hover:bg-[#113527] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Buka Telegram t.me/{PREMIUM_TELEGRAM_USERNAME}</span>
                    </a>
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('detail');
                      setRedirectTriggered(false);
                    }}
                    className="min-h-[46px] px-5 py-2.5 rounded-2xl liquid-glass-button-secondary text-xs font-bold text-[#0C212C] dark:text-[#ECF4F8] cursor-pointer whitespace-nowrap"
                  >
                    Ubah Paket
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenTelegramProof}
                    className="flex-1 min-h-[46px] px-5 py-2.5 rounded-2xl liquid-glass-button text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-4 h-4" />
                    <span>Kirim Bukti ke t.me/{PREMIUM_TELEGRAM_USERNAME}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Bottom Checkout Dock */}
          {step === 'detail' && selectedPlan && (
            <div className="shrink-0 liquid-glass-navbar border-t px-4 sm:px-6 py-3 pb-safe-dock flex items-center justify-between gap-3 z-30">
              <div className="min-w-0 tabular-nums">
                <div className="text-[11px] text-[#526C7B] dark:text-[#9BB3C1] font-semibold truncate">
                  {selectedPlan.label}
                  {discountPercent > 0 ? ` · Hemat ${discountPercent}%` : ''}
                </div>
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="font-mono text-base sm:text-lg font-extrabold text-[#0F766E] dark:text-[#2DD4BF] leading-tight">
                    {formatRupiah(selectedPlan.price)}
                  </span>
                  {showOriginalStrike && game.originalPrice && (
                    <span className="font-mono text-[11px] text-[#526C7B]/80 dark:text-[#7B96A6] line-through">
                      {formatRupiah(game.originalPrice)}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleProceedConfirm}
                className="min-h-[46px] px-5 sm:px-6 py-2.5 rounded-2xl liquid-glass-button text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Lanjut Bayar</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Navigable Full-Screen Image Lightbox (Gallery & QRIS) */}
      {(lightboxTarget === 'qris' || (lightboxTarget === 'gallery' && activeMediaUrl)) && (
        <div
          className="fixed inset-0 z-[60] bg-[#070D12]/92 backdrop-blur-md flex items-center justify-center p-4 backdrop-entrance"
          onClick={() => setLightboxTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightboxTarget === 'qris' ? 'Foto QRIS layar penuh' : 'Pratinjau gambar layar penuh'}
        >
          <div
            className="relative w-full max-w-4xl flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between text-white text-xs font-semibold px-1">
              <span className="truncate pr-4 font-mono">
                {lightboxTarget === 'qris'
                  ? `QRIS · ${PREMIUM_QRIS_MERCHANT_NAME}${selectedPlan ? ` · ${formatRupiah(selectedPlan.price)}` : ''}`
                  : `${game.title}${
                      visibleGallery.length > 1
                        ? ` · ${safeMediaIndex + 1} / ${visibleGallery.length}`
                        : ''
                    }`}
              </span>
              <button
                type="button"
                onClick={() => setLightboxTarget(null)}
                aria-label="Tutup pratinjau gambar"
                className="min-w-[42px] min-h-[42px] rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white flex items-center justify-center shadow-lg cursor-pointer tactile-press shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative w-full flex items-center justify-center">
              {lightboxTarget === 'qris' ? (
                <div className="bg-[#0B0D10] p-1.5 rounded-2xl shadow-2xl border border-white/20">
                  <img
                    src={PREMIUM_QRIS_IMAGE_PATH}
                    alt={`QRIS ${PREMIUM_QRIS_MERCHANT_NAME}`}
                    className="max-h-[78dvh] max-w-full rounded-xl object-contain"
                  />
                </div>
              ) : (
                <img
                  src={activeMediaUrl}
                  alt={`Pratinjau ${game.title} ${safeMediaIndex + 1}`}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    handleMarkMediaFailed(activeMediaUrl);
                    if (visibleGallery.length <= 1) setLightboxTarget(null);
                  }}
                  className="max-h-[78dvh] max-w-full rounded-2xl object-contain border border-white/20 shadow-2xl"
                />
              )}

              {lightboxTarget === 'gallery' && visibleGallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    aria-label="Gambar sebelumnya"
                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-2xl bg-black/60 hover:bg-black/80 border border-white/25 text-white flex items-center justify-center shadow-lg cursor-pointer tactile-press"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSlide}
                    aria-label="Gambar berikutnya"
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
