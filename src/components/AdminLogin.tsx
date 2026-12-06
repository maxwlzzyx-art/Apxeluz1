import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Shield,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldAlert,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { safeFetchJson } from '../utils/apiClient';

interface AdminLoginProps {
  onLoginSuccess: (token: string, username: string) => void;
  onNavigateHome: () => void;
}

interface RateLimitInfo {
  isLocked: boolean;
  remainingMinutes: number;
  remainingSeconds: number;
  failedAttempts: number;
  remainingAttempts: number;
  lockedUntil: number | null;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ onLoginSuccess, onNavigateHome }) => {
  const { status, user, adminToken, adminUsername, authError, signInWithPassword, clearAuthError } =
    useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Rate Limiting & 30-min Lockout State (Requirement 3)
  const [rateLimit, setRateLimit] = useState<RateLimitInfo>({
    isLocked: false,
    remainingMinutes: 0,
    remainingSeconds: 0,
    failedAttempts: 0,
    remainingAttempts: 3,
    lockedUntil: null,
  });
  const [localFeedback, setLocalFeedback] = useState<string | null>(null);

  // Check rate limit on mount and when email changes
  const checkRateLimit = async (targetEmail: string) => {
    try {
      const res = await safeFetchJson<RateLimitInfo>(
        `/api/auth/login-check?email=${encodeURIComponent(targetEmail)}`
      );
      if (res.ok && res.data) {
        setRateLimit(res.data);
      }
    } catch {
      // Non-fatal
    }
  };

  useEffect(() => {
    checkRateLimit(email);
  }, [email]);

  // Active countdown timer when locked out
  useEffect(() => {
    if (!rateLimit.isLocked || !rateLimit.lockedUntil) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const diffMs = rateLimit.lockedUntil! - now;
      if (diffMs <= 0) {
        setRateLimit((prev) => ({
          ...prev,
          isLocked: false,
          remainingMinutes: 0,
          remainingSeconds: 0,
          failedAttempts: 0,
          remainingAttempts: 3,
          lockedUntil: null,
        }));
        setLocalFeedback(null);
        clearInterval(interval);
      } else {
        const secs = Math.ceil(diffMs / 1000);
        const mins = Math.ceil(secs / 60);
        setRateLimit((prev) => ({
          ...prev,
          remainingMinutes: mins,
          remainingSeconds: secs,
        }));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [rateLimit.isLocked, rateLimit.lockedUntil]);

  // Transition to Admin Panel as soon as authenticated
  useEffect(() => {
    if (status === 'authenticated' && adminToken) {
      onLoginSuccess(adminToken, adminUsername || user?.email?.split('@')[0] || 'Administrator');
    }
  }, [status, adminToken, adminUsername, user, onLoginSuccess]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setLocalFeedback(null);

    if (!email.trim() || !password) return;

    // Check lockout first
    if (rateLimit.isLocked) {
      setLocalFeedback(
        `Akses login admin diblokir sementara karena 3 kali kesalahan berturut-turut. Silakan tunggu ${rateLimit.remainingMinutes} menit lagi.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await signInWithPassword(email, password);

      if (res.success) {
        await safeFetchJson('/api/auth/login-record', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), success: true }),
        });
        if (adminToken) {
          onLoginSuccess(adminToken, adminUsername || email.split('@')[0]);
        }
      } else {
        const recordRes = await safeFetchJson<RateLimitInfo>('/api/auth/login-record', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            success: false,
            reason: res.error || 'Password mismatch',
          }),
        });

        if (recordRes.data) {
          setRateLimit(recordRes.data);
          if (recordRes.data.isLocked) {
            setLocalFeedback(
              `Akun dan IP Anda diblokir selama 30 menit karena 3 kali kesalahan login berturut-turut demi alasan keamanan.`
            );
          } else {
            setLocalFeedback(
              `Password atau email salah. Tersisa ${recordRes.data.remainingAttempts} kesempatan sebelum login dibekukan selama 30 menit.`
            );
          }
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = status === 'loading' || isSubmitting;
  const isBlocked = rateLimit.isLocked;

  const formatCountdown = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="w-full max-w-md mx-auto py-8 sm:py-14 px-2 sm:px-6 animate-fadeIn">
      <div className="p-6 sm:p-8 rounded-[28px] liquid-glass space-y-6">
        {/* Return to Public Repository Link */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl liquid-glass-button-secondary text-xs font-semibold text-[#365261] dark:text-[#A9C0CD] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
          <span>Kembali ke Repositori Publik</span>
        </button>

        {/* Header */}
        <div className="text-center space-y-2.5">
          <div
            className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center border shadow-sm transition-all ${
              isBlocked
                ? 'bg-[#FFE4E6] dark:bg-[#3A141D] border-[#F43F5E]/30 dark:border-[#FB7185]/35 text-[#BE123C] dark:text-[#FDA4AF]'
                : 'bg-[#D6F2EE] dark:bg-[#0C3535] border-[#0D9488]/25 dark:border-[#2DD4BF]/30 text-[#0D9488] dark:text-[#2DD4BF]'
            }`}
          >
            {isBlocked ? <ShieldAlert className="w-7 h-7" /> : <Shield className="w-7 h-7" />}
          </div>
          <h1 className="heading-font text-2xl font-extrabold text-[#0C212C] dark:text-[#ECF4F8] text-3d tracking-tight">
            Autentikasi Administrator
          </h1>
          <p className="text-xs text-[#365261] dark:text-[#A9C0CD] leading-relaxed">
            Masuk dengan kredensial administrator terverifikasi untuk mengelola konten, unduhan, dan game premium.
          </p>
        </div>

        {/* 30-Minute Lockout Alert */}
        {isBlocked && (
          <div className="p-4 rounded-2xl bg-[#FFE4E6] dark:bg-[#3A141D] border border-[#F43F5E]/30 dark:border-[#FB7185]/35 text-[#881337] dark:text-[#FECDD3] text-xs space-y-2 shadow-sm">
            <div className="flex items-center gap-2 font-bold text-[#BE123C] dark:text-[#FDA4AF]">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Akses Login Diblokir Sementara</span>
            </div>
            <p className="leading-relaxed">
              Percobaan login telah gagal 3 kali berturut-turut. Untuk menjaga keamanan repositori APXELUZ, percobaan login dibekukan selama 30 menit.
            </p>
            <div className="flex items-center gap-2 pt-1 font-mono text-sm font-semibold text-[#BE123C] dark:text-[#FDA4AF] tabular-nums">
              <Clock className="w-4 h-4" />
              <span>Sisa Waktu Pembekuan: {formatCountdown(rateLimit.remainingSeconds)}</span>
            </div>
          </div>
        )}

        {/* Local Rate Warning or Error */}
        {!isBlocked && localFeedback && (
          <div className="p-3.5 rounded-2xl bg-[#FEF3C7] dark:bg-[#2C210B] border border-[#D97706]/25 dark:border-[#FBBF24]/30 text-[#7C4A03] dark:text-[#FCD34D] text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706] dark:text-[#FBBF24]" />
            <span className="leading-relaxed">{localFeedback}</span>
          </div>
        )}

        {/* Supabase Error Alert */}
        {!isBlocked && !localFeedback && authError && (
          <div className="p-3.5 rounded-2xl bg-[#FFE4E6] dark:bg-[#3A141D] border border-[#F43F5E]/30 dark:border-[#FB7185]/35 text-[#881337] dark:text-[#FECDD3] text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#BE123C] dark:text-[#FDA4AF]" />
            <span className="leading-relaxed">{authError}</span>
          </div>
        )}

        {/* Success Alert */}
        {status === 'authenticated' && (
          <div className="p-3.5 rounded-2xl bg-[#D6F2EE] dark:bg-[#0C3535] border border-[#0D9488]/25 dark:border-[#2DD4BF]/30 text-[#0F766E] dark:text-[#5EEAD4] text-xs flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0D9488] dark:text-[#2DD4BF]" />
            <span>Autentikasi berhasil. Membuka Panel Admin...</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Email input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#0C212C] dark:text-[#ECF4F8]">
              Alamat Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#526C7B] dark:text-[#9BB3C1]">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@apxeluz.com"
                required
                autoComplete="email"
                disabled={isLoading || isBlocked || status === 'authenticated'}
                className="w-full min-h-[46px] pl-10 pr-4 py-3 rounded-2xl liquid-glass-input text-sm outline-none disabled:opacity-50"
              />
            </div>
          </div>

          {/* Password input with show/hide button */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-[#0C212C] dark:text-[#ECF4F8]">
                Password
              </label>
              {!isBlocked && rateLimit.failedAttempts > 0 && (
                <span className="text-[11px] text-[#B45309] dark:text-[#FBBF24] font-semibold tabular-nums">
                  {rateLimit.remainingAttempts} kesempatan tersisa
                </span>
              )}
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#526C7B] dark:text-[#9BB3C1]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                autoComplete="current-password"
                disabled={isLoading || isBlocked || status === 'authenticated'}
                className="w-full min-h-[46px] pl-10 pr-11 py-3 rounded-2xl liquid-glass-input text-sm outline-none disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                disabled={isBlocked}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#526C7B] dark:text-[#9BB3C1] hover:text-[#0C212C] dark:hover:text-[#ECF4F8] transition-colors cursor-pointer disabled:opacity-30"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Sign In Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={
                isLoading || isBlocked || status === 'authenticated' || !email.trim() || !password
              }
              className={`w-full min-h-[48px] flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl font-bold text-sm disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer ${
                isBlocked
                  ? 'bg-[#FFE4E6] dark:bg-[#3A141D] text-[#BE123C] dark:text-[#FDA4AF] border border-[#F43F5E]/30 dark:border-[#FB7185]/35 cursor-not-allowed'
                  : 'liquid-glass-button text-white'
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Memverifikasi Kredensial...</span>
                </>
              ) : isBlocked ? (
                <>
                  <ShieldAlert className="w-4 h-4 text-[#BE123C] dark:text-[#FDA4AF]" />
                  <span>Dibekukan ({formatCountdown(rateLimit.remainingSeconds)})</span>
                </>
              ) : (
                <span>Masuk ke Panel Admin</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
