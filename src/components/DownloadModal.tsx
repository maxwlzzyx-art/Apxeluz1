import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ExternalLink,
  ShieldCheck,
  Server,
  FileCheck,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Layers,
} from 'lucide-react';
import { Game } from '../types/game';
import { isValidHttpUrl, safeOpenExternalUrl, getHostingProvider } from '../utils/urlValidation';
import { incrementDownloadCounter } from '../lib/supabaseService';
import { useScrollLock } from '../utils/useScrollLock';
import { useSwipeToClose } from '../utils/useSwipeToClose';
import { sanitizeMediaUrl } from '../utils/mediaSanitizer';

interface DownloadModalProps {
  game: Game | null;
  onClose: () => void;
}

export const DownloadModal: React.FC<DownloadModalProps> = ({ game, onClose }) => {
  const [selectedMirrorIndex, setSelectedMirrorIndex] = useState<number>(0);
  const [redirectedUrl, setRedirectedUrl] = useState<string | null>(null);
  const [redirectedName, setRedirectedName] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [coverFailed, setCoverFailed] = useState<boolean>(false);

  useScrollLock(Boolean(game));
  const { sheetMotionClass, handleBarClass, dragHandlers } = useSwipeToClose(
    onClose,
    Boolean(game)
  );

  if (!game) return null;

  const cleanCoverUrl = sanitizeMediaUrl(game.coverUrl);
  const mirrors =
    game.downloadLinks && game.downloadLinks.length > 0
      ? game.downloadLinks
      : [
          {
            id: 'primary',
            name: 'Primary Download',
            url: 'https://example.com/download/' + (game.slug || game.id),
            isPrimary: true,
            notes: 'Official external mirror',
          },
        ];

  const currentMirror = mirrors[selectedMirrorIndex] || mirrors[0];

  const handleOpenMirror = (url: string, name: string) => {
    setErrorMessage(null);

    if (!isValidHttpUrl(url)) {
      setErrorMessage(`Destination URL is not a valid HTTP/HTTPS address: ${url}`);
      return;
    }

    const success = safeOpenExternalUrl(url, '_blank');
    if (success) {
      setRedirectedUrl(url);
      setRedirectedName(name);

      incrementDownloadCounter(game.id).catch(() => {});
      try {
        fetch(`/api/items/${game.id}/download`, { method: 'POST' }).catch(() => {});
      } catch {
        // Non-blocking
      }
    } else {
      setErrorMessage(
        'Could not open external destination. Please verify browser popup settings.'
      );
    }
  };

  const handleCopyUrl = async (url: string) => {
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // Fallback
      }
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2.5 sm:p-6 bg-[#0C212C]/40 dark:bg-black/72 backdrop-blur-md overscroll-none backdrop-entrance"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-md max-h-[78dvh] sm:max-h-[80dvh] flex flex-col liquid-glass rounded-3xl overflow-hidden text-left overscroll-contain sheet-entrance ${sheetMotionClass}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="download-title"
      >
        {/* Top Grab Handle & Bar */}
        <div
          {...dragHandlers}
          className="shrink-0 liquid-glass-navbar border-b px-4 sm:px-5 pt-1 pb-2.5 touch-none select-none cursor-grab active:cursor-grabbing"
          title="Geser ke bawah untuk menutup"
        >
          <div className="w-full py-2 flex justify-center">
            <div className={handleBarClass} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF]">
              Download Package
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[36px] min-h-[36px] p-1.5 rounded-2xl liquid-glass-subtle text-[#365261] dark:text-[#A9C0CD] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] flex items-center justify-center cursor-pointer"
              aria-label="Close download modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto custom-scrollbar overscroll-y-contain touch-pan-y flex-grow space-y-4">
          {/* Item Header */}
          <div className="flex items-center gap-3.5 pb-4 border-b border-[#0C212C]/10 dark:border-[#ECF4F8]/10">
            <div className="w-14 h-14 aspect-square rounded-2xl overflow-hidden bg-[#DFF2EF] dark:bg-[#0C3535] border-2 border-white dark:border-[#203445] flex-shrink-0 shadow-md flex items-center justify-center">
              {cleanCoverUrl && !coverFailed ? (
                <img
                  src={cleanCoverUrl}
                  alt={game.title}
                  referrerPolicy="no-referrer"
                  onError={() => setCoverFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Layers className="w-6 h-6 text-[#0D9488] dark:text-[#2DD4BF]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono font-bold text-[#0D9488] dark:text-[#2DD4BF] tabular-nums">
                {game.status} · {game.version}
              </p>
              <h2
                id="download-title"
                className="heading-font text-lg font-extrabold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle truncate mt-0.5"
              >
                {game.title}
              </h2>
              <p className="text-xs font-mono text-[#526C7B] dark:text-[#9BB3C1] tabular-nums">
                {game.fileSize} · {game.architecture}
              </p>
            </div>
          </div>

          {redirectedUrl && (
            <div className="p-3.5 rounded-2xl bg-[#DCFCE7] dark:bg-[#0C3123] border border-[#0D9488]/25 dark:border-[#34D399]/30 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[#0F766E] dark:text-[#A7F3D0] font-bold">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488] dark:text-[#34D399] shrink-0" />
                  <span className="truncate">Opened: {redirectedName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(redirectedUrl)}
                  className="flex items-center gap-1 text-[11px] font-bold text-[#1D6FA5] dark:text-[#38BDF8] hover:underline cursor-pointer shrink-0"
                >
                  {copied ? (
                    <Check className="w-3 h-3 text-[#0D9488] dark:text-[#34D399]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy Link'}</span>
                </button>
              </div>
              <p className="text-[#365261] dark:text-[#A7F3D0]/80 text-[11px] font-mono break-all line-clamp-1">
                {redirectedUrl}
              </p>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-[#FFE4E6] dark:bg-[#3B121B] border border-[#F43F5E]/25 text-[#BE123C] dark:text-[#FDA4AF] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Download Destinations List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[#365261] dark:text-[#A9C0CD]">
                Select Download Destination
              </span>
              <span className="text-[11px] font-mono text-[#526C7B] dark:text-[#7B96A6] tabular-nums">
                {mirrors.length} {mirrors.length === 1 ? 'Mirror' : 'Mirrors'}
              </span>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar" role="radiogroup">
              {mirrors.map((mirror, idx) => {
                const isSelected = selectedMirrorIndex === idx;
                const hosting = getHostingProvider(mirror.url, mirror.name);

                return (
                  <div
                    key={mirror.id || idx}
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={0}
                    onClick={() => setSelectedMirrorIndex(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedMirrorIndex(idx);
                      }
                    }}
                    className={`w-full p-3.5 rounded-2xl flex items-center justify-between text-xs cursor-pointer tactile-press transition-all ${
                      isSelected
                        ? 'bg-[#D6F2EE] dark:bg-[#0D3B3B] border-2 border-[#0D9488] dark:border-[#2DD4BF] text-[#0C212C] dark:text-[#ECF4F8]'
                        : 'bg-white/75 dark:bg-[#132230]/80 hover:bg-white dark:hover:bg-[#192C3D] border border-[#CFDCE3] dark:border-[#24394B] text-[#0C212C] dark:text-[#ECF4F8]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div
                        className={`p-2 rounded-xl shrink-0 ${
                          isSelected
                            ? 'bg-[#0D9488] dark:bg-[#14B8A6] text-white dark:text-[#051B1A]'
                            : 'recessed-well text-[#526C7B] dark:text-[#9BB3C1]'
                        }`}
                      >
                        <Server className="w-4 h-4" />
                      </div>
                      <div className="text-left min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[#0C212C] dark:text-[#ECF4F8] truncate">
                            {mirror.name}
                          </span>
                          <span className="text-[10px] text-[#526C7B] dark:text-[#9BB3C1] font-medium shrink-0">
                            · {hosting.label}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#526C7B] dark:text-[#7B96A6] font-mono truncate max-w-[200px] sm:max-w-[240px]">
                          {mirror.url}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedMirrorIndex(idx);
                        handleOpenMirror(mirror.url, mirror.name);
                      }}
                      className="min-w-[38px] min-h-[38px] p-2 rounded-xl liquid-glass-button-secondary text-[#0D9488] dark:text-[#2DD4BF] flex items-center justify-center flex-shrink-0 cursor-pointer"
                      title="Open external download destination in new tab"
                      aria-label={`Open ${mirror.name}`}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Security & Integrity Note */}
          <div className="p-3.5 rounded-2xl recessed-well space-y-2 text-xs">
            <div className="flex items-center justify-between text-[#365261] dark:text-[#A9C0CD]">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                <span>Redirect Security</span>
              </span>
              <span className="text-[#0F766E] dark:text-[#5EEAD4] font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Verified HTTP/HTTPS</span>
              </span>
            </div>
            <div className="flex items-center justify-between text-[#365261] dark:text-[#A9C0CD] gap-2">
              <span className="flex items-center gap-2 shrink-0">
                <FileCheck className="w-4 h-4 text-[#526C7B] dark:text-[#7B96A6]" />
                <span>Package Target</span>
              </span>
              <span className="font-mono text-[#0C212C] dark:text-[#ECF4F8] truncate">
                {game.downloadFilename || `${game.slug}.apk`}
              </span>
            </div>
          </div>

          {/* Primary Action Button */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => handleOpenMirror(currentMirror.url, currentMirror.name)}
              className="w-full min-h-[48px] flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-2xl liquid-glass-button text-white font-extrabold text-sm tracking-wide cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 stroke-[2.5]" />
              <span className="truncate">
                Open {currentMirror.name} ({game.fileSize})
              </span>
            </button>
            <p className="text-[11px] text-center text-[#526C7B] dark:text-[#7B96A6] mt-2">
              Opens the destination page in a new browser tab.
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalContent;
  return createPortal(modalContent, document.body);
};
