// components/quests/AccessCodeInput.tsx — Access code entry component with in-form error handling and 5-attempt/60s rate-limiting
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KeyRound, Loader2, ArrowRight, AlertCircle, GraduationCap, ShieldAlert } from 'lucide-react';

interface AccessCodeInputProps {
  className?: string;
  placeholder?: string;
  buttonText?: string;
  onSuccess?: (testId: string, code: string) => void;
}

const STORAGE_KEY = 'questify_access_code_ratelimit';
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 60;

interface RateLimitState {
  failedCount: number;
  lockedUntil: number; // timestamp in ms
}

function getStoredRateLimit(): RateLimitState {
  if (typeof window === 'undefined') {
    return { failedCount: 0, lockedUntil: 0 };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.failedCount === 'number' && typeof parsed.lockedUntil === 'number') {
        return parsed;
      }
    }
  } catch (_) {}
  return { failedCount: 0, lockedUntil: 0 };
}

function saveRateLimit(state: RateLimitState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

export function AccessCodeInput({
  className = '',
  placeholder = 'Nhập mã bài thi (vd: MATH101)...',
  buttonText = 'Vào thi ngay',
  onSuccess
}: AccessCodeInputProps) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockoutRemaining, setLockoutRemaining] = useState<number>(0);

  // Check rate limit status on mount and manage countdown interval
  useEffect(() => {
    const checkLockout = () => {
      const stored = getStoredRateLimit();
      const now = Date.now();
      if (stored.lockedUntil > now) {
        const remaining = Math.ceil((stored.lockedUntil - now) / 1000);
        setLockoutRemaining(remaining);
      } else {
        setLockoutRemaining(0);
        if (stored.lockedUntil > 0) {
          // Lockout period expired: reset counter
          saveRateLimit({ failedCount: 0, lockedUntil: 0 });
        }
      }
    };

    checkLockout();
    const interval = setInterval(checkLockout, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleFailedAttempt = useCallback((serverErrorMessage?: string) => {
    const stored = getStoredRateLimit();
    const newCount = stored.failedCount + 1;

    if (newCount >= MAX_FAILED_ATTEMPTS) {
      const lockUntil = Date.now() + LOCKOUT_SECONDS * 1000;
      saveRateLimit({ failedCount: newCount, lockedUntil: lockUntil });
      setLockoutRemaining(LOCKOUT_SECONDS);
      setError(`Bạn đã nhập sai ${MAX_FAILED_ATTEMPTS} lần. Vui lòng thử lại sau ${LOCKOUT_SECONDS} giây.`);
    } else {
      saveRateLimit({ failedCount: newCount, lockedUntil: 0 });
      const remainingAttempts = MAX_FAILED_ATTEMPTS - newCount;
      const baseMsg = serverErrorMessage || 'Mã truy cập không hợp lệ hoặc đã hết hạn.';
      setError(`${baseMsg} (Còn ${remainingAttempts} lần thử)`);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // If currently locked out, prevent submission
    if (lockoutRemaining > 0) {
      setError(`Hệ thống đang tạm khóa. Vui lòng thử lại sau ${lockoutRemaining} giây.`);
      return;
    }

    const cleanCode = code.trim();
    if (!cleanCode) {
      setError('Vui lòng nhập mã truy cập.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/quest/join-by-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ code: cleanCode })
      });

      let data: any = null;
      try {
        data = await res.json();
      } catch (_) {
        data = null;
      }

      if (!res.ok || !data?.success) {
        let msg = 'Mã truy cập không hợp lệ hoặc đã hết hạn.';
        if (data?.error && typeof data.error === 'string') {
          msg = data.error;
        } else if (res.status === 404) {
          msg = 'Mã truy cập không tồn tại hoặc chưa được kích hoạt.';
        } else if (res.status === 403) {
          msg = 'Mã truy cập đã hết hạn sử dụng.';
        }
        handleFailedAttempt(msg);
        return;
      }

      const targetTestId = data.testId || data.levelId;
      if (!targetTestId) {
        handleFailedAttempt('Không tìm thấy bài thi tương ứng với mã này.');
        return;
      }

      // Success: Reset rate limit tracker
      saveRateLimit({ failedCount: 0, lockedUntil: 0 });
      setLockoutRemaining(0);

      if (onSuccess) {
        onSuccess(targetTestId, cleanCode);
      } else {
        router.push(`/quest/${encodeURIComponent(targetTestId)}?code=${encodeURIComponent(cleanCode)}`);
      }
    } catch (_) {
      // Safe network fallback without re-throwing to Next.js dev overlay
      setError('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.');
    } finally {
      setLoading(false);
    }
  };

  const isLocked = lockoutRemaining > 0;
  const isInputDisabled = loading || isLocked;

  return (
    <div className={`w-full ${className}`} id="access-code-input-wrapper">
      <form
        onSubmit={handleSubmit}
        className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-2 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl border transition-all ${
          error || isLocked
            ? 'border-rose-300 dark:border-rose-800 ring-2 ring-rose-500/10'
            : 'border-slate-200/90 dark:border-slate-800 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10'
        } shadow-xs`}
        id="access-code-form"
      >
        <div className="relative flex-1 flex items-center min-w-0">
          <div className="pl-3.5 pr-2 text-slate-400 dark:text-slate-500 flex items-center pointer-events-none">
            {isLocked ? (
              <ShieldAlert className="w-5 h-5 text-rose-500 animate-pulse" />
            ) : (
              <KeyRound className="w-5 h-5 text-primary/70" />
            )}
          </div>
          <input
            type="text"
            id="access-code-input-field"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (error && !isLocked) setError(null);
            }}
            placeholder={isLocked ? `Tạm khóa (${lockoutRemaining}s)...` : placeholder}
            disabled={isInputDisabled}
            autoComplete="off"
            spellCheck={false}
            className="w-full py-2.5 pr-3 bg-transparent text-sm sm:text-base font-bold text-ink dark:text-slate-100 placeholder:text-slate-400 placeholder:font-normal focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
          />
        </div>

        <button
          type="submit"
          id="access-code-submit-button"
          disabled={isInputDisabled || !code.trim()}
          className={`px-5 py-3 sm:py-2.5 text-white text-sm font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 shrink-0 ${
            isLocked
              ? 'bg-rose-500 cursor-not-allowed opacity-75'
              : 'bg-primary hover:bg-primary/90 active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100'
          }`}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang kiểm tra...</span>
            </>
          ) : isLocked ? (
            <>
              <ShieldAlert className="w-4 h-4" />
              <span>Khóa {lockoutRemaining}s</span>
            </>
          ) : (
            <>
              <span>{buttonText}</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* In-form friendly error alert (Never throws, never crashes page) */}
      {error && (
        <div
          id="access-code-error-message"
          role="alert"
          className="mt-2.5 px-3.5 py-2.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2 animate-in fade-in slide-in-from-top-1 shadow-2xs"
        >
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Student fast login link beside/below access code input */}
      <div className="mt-2.5 flex items-center justify-end px-1">
        <Link
          href="/student-login"
          id="quests-student-login-link"
          className="text-xs font-bold text-primary dark:text-indigo-400 hover:underline inline-flex items-center gap-1.5 transition-colors"
        >
          <GraduationCap className="w-3.5 h-3.5" />
          <span>Học sinh đăng nhập bằng mã? Đăng nhập tại đây →</span>
        </Link>
      </div>
    </div>
  );
}
