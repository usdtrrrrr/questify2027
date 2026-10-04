// components/quests/AccessCodeInput.tsx — Access code entry component for joining tests
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KeyRound, Loader2, ArrowRight, AlertCircle, GraduationCap } from 'lucide-react';

interface AccessCodeInputProps {
  className?: string;
  placeholder?: string;
  buttonText?: string;
  onSuccess?: (testId: string, code: string) => void;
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim();
    if (!cleanCode) {
      setError('Vui lòng nhập mã truy cập.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const res = await fetch('/api/quest/join-by-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ code: cleanCode })
      });

      let data: any = {};
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        try {
          data = await res.json();
        } catch {
          data = {};
        }
      } else {
        const text = await res.text();
        const cleanMsg = text && !text.trim().startsWith('<') ? text : `Request failed with status ${res.status}`;
        throw new Error(cleanMsg);
      }

      const targetTestId = data.testId || data.levelId;
      if (!res.ok || !data.success || !targetTestId) {
        throw new Error(data.error || 'Mã truy cập không hợp lệ hoặc đã hết hạn.');
      }

      if (onSuccess) {
        onSuccess(targetTestId, cleanCode);
      } else {
        router.push(`/quest/${encodeURIComponent(targetTestId)}?code=${encodeURIComponent(cleanCode)}`);
      }
    } catch (err: any) {
      console.error('Error joining quest by access code:', err);
      setError(err.message || 'Mã truy cập không tồn tại hoặc đã hết hạn.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`w-full ${className}`} id="access-code-input-wrapper">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-2 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10 transition-all"
        id="access-code-form"
      >
        <div className="relative flex-1 flex items-center min-w-0">
          <div className="pl-3.5 pr-2 text-slate-400 dark:text-slate-500 flex items-center pointer-events-none">
            <KeyRound className="w-5 h-5 text-primary/70" />
          </div>
          <input
            type="text"
            id="access-code-input-field"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (error) setError(null);
            }}
            placeholder={placeholder}
            disabled={loading}
            autoComplete="off"
            spellCheck={false}
            className="w-full py-2.5 pr-3 bg-transparent text-sm sm:text-base font-bold text-ink dark:text-slate-100 placeholder:text-slate-400 placeholder:font-normal focus:outline-none disabled:opacity-60"
          />
        </div>

        <button
          type="submit"
          id="access-code-submit-button"
          disabled={loading || !code.trim()}
          className="px-5 py-3 sm:py-2.5 bg-primary hover:bg-primary/90 active:scale-[0.98] text-white text-sm font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 shrink-0 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang kiểm tra...</span>
            </>
          ) : (
            <>
              <span>{buttonText}</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {error && (
        <div
          id="access-code-error-message"
          className="mt-2.5 px-3 py-2 bg-danger/5 border border-danger/20 rounded-xl text-xs sm:text-sm font-semibold text-danger flex items-center gap-2 animate-in fade-in slide-in-from-top-1"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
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
