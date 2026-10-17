'use client';

import { useState, Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, CheckCircle2, Eye, EyeOff, GraduationCap } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const justRegistered = searchParams.get('registered') === 'true';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await signIn('credentials', {
        redirect: false,
        username: identifier.trim(),
        password,
      });
      if (res?.error) {
        if (res.error.startsWith('AccountSuspended:')) {
          setError(t('auth.signInSuspended'));
        } else if (res.error.startsWith('AccountInactive:')) {
          setError(t('auth.signInInactive'));
        } else {
          setError(t('auth.signInInvalid'));
        }
      } else {
        const rawCallback = searchParams.get('callbackUrl');
        let destination = '/';
        if (rawCallback) {
          try {
            if (rawCallback.startsWith('http://') || rawCallback.startsWith('https://')) {
              const parsed = new URL(rawCallback);
              destination = parsed.pathname + parsed.search;
            } else if (rawCallback.startsWith('/')) {
              destination = rawCallback;
            }
          } catch (e) {
            destination = '/';
          }
        }
        window.location.href = destination;
      }
    } catch (err: any) {
      setError(t('auth.signInGenericError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-[#E5E7EB]">
      <h2 className="text-3xl font-black text-[#1E1B4B] mb-1 text-center italic tracking-tight">questify</h2>
      <h3 className="text-xl font-bold text-[#4F46E5] mb-6 text-center">{t('auth.welcomeBack')}</h3>

      {justRegistered && (
        <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{t('auth.signUpSuccess')}</span>
        </div>
      )}

      {error && (
        <div id="signin-error-alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-semibold">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-bold text-[#1E1B4B] mb-1">{t('auth.identifierLabel')}</label>
          <input 
            type="text" 
            id="signin-identifier-input"
            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5] outline-none transition-all text-sm font-medium"
            value={identifier}
            placeholder={t('auth.identifierPlaceholder')}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            autoComplete="username"
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-[#1E1B4B] mb-1">{t('auth.password')}</label>
          <div className="relative">
            <input 
              type={showPassword ? 'text' : 'password'} 
              id="signin-password-input"
              className="w-full px-4 py-3 pr-11 rounded-xl border border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5] outline-none transition-all text-sm font-medium"
              value={password}
              placeholder={t('auth.passwordPlaceholder')}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              id="signin-toggle-password-btn"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              aria-label={showPassword ? t('auth.hidePassword') || 'Hide password' : t('auth.showPassword') || 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <button 
          type="submit" 
          id="signin-submit-btn"
          disabled={loading}
          className="w-full bg-[#4F46E5] text-white font-black py-3 rounded-xl hover:bg-[#4338CA] transition-colors mt-4 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{loading ? t('auth.signingIn') : t('nav.signIn')}</span>
        </button>
      </form>
      <p className="mt-6 text-center text-sm font-semibold text-gray-500">
        {t('auth.dontHaveAccount')}{' '}
        <Link href="/signup" className="text-[#4F46E5] hover:underline font-bold">
          {t('nav.signUp')}
        </Link>
      </p>

      {/* Student fast login link */}
      <div className="mt-4 pt-4 border-t border-slate-100 text-center">
        <Link
          href="/student-login"
          id="student-fast-login-link"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline transition-colors"
        >
          <GraduationCap className="w-4 h-4" />
          <span>{t('auth.studentLoginLink')}</span>
        </Link>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-full py-8 px-4">
      <Suspense fallback={<div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-[#E5E7EB] text-center text-gray-400 py-12">Đang tải...</div>}>
        <SignInForm />
      </Suspense>
    </div>
  );
}
