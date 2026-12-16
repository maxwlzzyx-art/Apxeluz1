import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Layers, Sun, Moon } from 'lucide-react';
import { useScrollLock } from '../utils/useScrollLock';
import { useSwipeToClose } from '../utils/useSwipeToClose';
import { useTheme } from '../context/ThemeContext';

const WEB_PROFILE_ICON_URL =
  'https://cdn.phototourl.com/anon/2026-11-15-95ccde76-958a-450f-91b0-60424cee492b.jpg';

interface FooterProps {
  onNavigateHome?: () => void;
  onNavigatePremium?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateHome,
  onNavigatePremium,
}) => {
  const { isDark, toggleTheme } = useTheme();
  const [modalContent, setModalContent] = useState<{ title: string; body: string } | null>(null);
  const { sheetMotionClass, handleBarClass, dragHandlers } = useSwipeToClose(
    () => setModalContent(null),
    Boolean(modalContent)
  );
  const [profileIconFailed, setProfileIconFailed] = useState(false);

  useScrollLock(Boolean(modalContent));

  const openLegalModal = (type: 'privacy' | 'terms') => {
    switch (type) {
      case 'privacy':
        setModalContent({
          title: 'Privacy Policy',
          body: 'APXELUZ operates with zero trackers, zero data harvesting, and zero third-party advertising cookies. Saved items and theme preferences are stored exclusively on your local device.',
        });
        break;
      case 'terms':
        setModalContent({
          title: 'Terms of Service & DMCA',
          body: 'All trademarks, logos, and original game assets belong to their respective copyright holders. APXELUZ indexes community-submitted modifications and packages with integrity verification. We urge users to support original creators by owning legitimate software copies.',
        });
        break;
    }
  };

  return (
    <footer className="w-full liquid-glass-navbar border-t mt-12 pt-8 pb-24 md:py-9">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
          {/* APXELUZ Branding */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl overflow-hidden bg-[#D6F2EE] dark:bg-[#0C3535] border border-[#CFDCE3] dark:border-[#203445] flex items-center justify-center text-[#0D9488] dark:text-[#2DD4BF] shadow-sm">
              {!profileIconFailed ? (
                <img
                  src={WEB_PROFILE_ICON_URL}
                  alt="APXELUZ"
                  referrerPolicy="no-referrer"
                  onError={() => setProfileIconFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Layers className="w-4 h-4" />
              )}
            </div>
            <span className="heading-font font-extrabold text-base tracking-tight text-[#0C212C] dark:text-[#ECF4F8]">
              APXE<span className="text-[#0D9488] dark:text-[#2DD4BF]">LUZ</span>
            </span>
            <span className="text-xs text-[#526C7B]/50 dark:text-[#7B96A6]/50 hidden sm:inline">
              ·
            </span>
            <span className="text-xs text-[#526C7B] dark:text-[#7B96A6] hidden sm:inline">
              Curated by Axeluf
            </span>
          </div>

          {/* Site & Legal Links */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs font-medium text-[#365261] dark:text-[#A9C0CD]">
            <a
              href="/"
              onClick={(e) => {
                if (onNavigateHome && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                  e.preventDefault();
                  onNavigateHome();
                }
              }}
              className="min-h-[36px] px-2 inline-flex items-center hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors"
            >
              Discover
            </a>
            <span aria-hidden="true" className="text-[#526C7B]/40 dark:text-[#7B96A6]/40">
              ·
            </span>
            <a
              href="/premium"
              onClick={(e) => {
                if (onNavigatePremium && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                  e.preventDefault();
                  onNavigatePremium();
                }
              }}
              className="min-h-[36px] px-2 inline-flex items-center hover:text-[#D97706] dark:hover:text-[#FBBF24] transition-colors"
            >
              Premium
            </a>
            <span aria-hidden="true" className="text-[#526C7B]/40 dark:text-[#7B96A6]/40">
              ·
            </span>
            <button
              type="button"
              onClick={() => openLegalModal('privacy')}
              className="min-h-[36px] px-2 hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors cursor-pointer tactile-press"
            >
              Privacy
            </button>
            <span aria-hidden="true" className="text-[#526C7B]/40 dark:text-[#7B96A6]/40">
              ·
            </span>
            <button
              type="button"
              onClick={() => openLegalModal('terms')}
              className="min-h-[36px] px-2 hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors cursor-pointer tactile-press"
            >
              Terms &amp; DMCA
            </button>
          </div>

          {/* Copyright & Quick Theme Switch */}
          <div className="flex items-center gap-3 text-xs text-[#526C7B] dark:text-[#7B96A6]">
            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[34px] px-2.5 py-1 rounded-xl recessed-well inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#365261] dark:text-[#A9C0CD] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] cursor-pointer tactile-press"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#FBBF24]" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#1D6FA5]" />
                  <span>Dark</span>
                </>
              )}
            </button>
            <span className="tabular-nums">© {new Date().getFullYear()} APXELUZ</span>
          </div>
        </div>
      </div>

      {/* Dual-Theme Frosted Bottom Sheet / Info Dialog */}
      {modalContent &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2.5 sm:p-4 bg-[#0C212C]/40 dark:bg-black/70 backdrop-blur-md overscroll-none backdrop-entrance"
            onClick={() => setModalContent(null)}
          >
            <div
              className={`w-full max-w-md liquid-glass rounded-3xl p-6 sm:p-7 pt-2 sm:pt-3 text-left overscroll-y-contain sheet-entrance ${sheetMotionClass}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                {...dragHandlers}
                className="w-full py-2.5 flex justify-center touch-none select-none cursor-grab active:cursor-grabbing mb-1"
                title="Geser ke bawah untuk menutup"
              >
                <div className={handleBarClass} />
              </div>
              <h2 className="heading-font text-lg font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle mb-3">
                {modalContent.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#365261] dark:text-[#A9C0CD] leading-relaxed whitespace-pre-line">
                {modalContent.body}
              </p>
              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setModalContent(null)}
                  className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-2xl liquid-glass-button text-white font-bold text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </footer>
  );
};
