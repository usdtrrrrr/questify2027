'use client';

import React, { useState } from 'react';
import { useSession, signIn, signOut } from 'next-auth/react';
import Link from 'next/link';
import { 
  User, 
  Lock, 
  Loader2, 
  LogIn, 
  ArrowRight, 
  CheckCircle2, 
  ShieldAlert, 
  GraduationCap, 
  LogOut,
  Sparkles,
  Eye,
  EyeOff
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function QuickSignInCard() {
  const { t } = useLanguage();
  const { data: session, status } = useSession();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
        window.location.href = '/quests';
      }
    } catch (err: any) {
      setError(t('auth.signInGenericError'));
    } finally {
      setLoading(false);
    }
  };

  // Authenticated state
  if (status === 'authenticated' && session?.user) {
    const userRole = (session.user as any).role || 'student';
    const isEducatorOrAdmin = userRole === 'educator' || userRole === 'admin';

    return (
      <div 
        id="quick-signin-card"
        className="w-full bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-7 shadow-2xl border border-white/20 text-ink text-left"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-success animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t('nav.signedInAs')}
            </span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
            {userRole}
          </span>
        </div>

        <div className="flex items-center gap-3.5 p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 mb-5">
          <div className="w-12 h-12 rounded-xl bg-primary text-white font-black text-lg flex items-center justify-center shadow-sm shrink-0">
            {session.user.name?.[0]?.toUpperCase() || session.user.email?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-black text-ink truncate">
              {session.user.name || t('nav.you')}
            </h3>
            <p className="text-xs font-medium text-slate-500 truncate">
              {session.user.email}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <Link
            href="/quests"
            id="quick-continue-quests-btn"
            className="w-full flex items-center justify-between px-5 py-3.5 bg-primary text-white font-black rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20 group cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" />
              <span>{t('auth.continueToQuests')}</span>
            </span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>

          {isEducatorOrAdmin && (
            <Link
              href="/educator"
              id="quick-educator-studio-btn"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl transition-colors text-sm"
            >
              <GraduationCap className="w-4 h-4 text-primary" />
              <span>{t('nav.educator')}</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/' })}
            id="quick-signout-btn"
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-slate-500 hover:text-danger hover:bg-danger/5 font-semibold rounded-xl transition-colors text-xs cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('nav.signOut')}</span>
          </button>
        </div>
      </div>
    );
  }

  // Unauthenticated / Loading state
  return (
    <div 
      id="quick-signin-card"
      className="w-full bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-7 shadow-2xl border border-white/20 text-ink text-left"
    >
      <div className="mb-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
            <LogIn className="w-4 h-4" />
          </span>
          <h3 className="text-xl font-black text-ink tracking-tight" id="quick-signin-heading">
            {t('auth.quickSignInTitle')}
          </h3>
        </div>
        <p className="text-xs font-medium text-slate-500">
          {t('auth.quickSignInSubtitle')}
        </p>
      </div>

      {error && (
        <div 
          id="quick-signin-error-alert" 
          className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold flex items-start gap-2 animate-shake"
        >
          <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5" id="quick-signin-form">
        <div>
          <label 
            htmlFor="quick-signin-identifier-input" 
            className="block text-xs font-bold text-slate-700 mb-1"
          >
            {t('auth.identifierLabel')}
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <User className="w-4 h-4" />
            </span>
            <input
              type="text"
              id="quick-signin-identifier-input"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={t('auth.identifierPlaceholder')}
              required
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-sm font-medium bg-white text-ink placeholder:text-slate-400"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label 
              htmlFor="quick-signin-password-input" 
              className="block text-xs font-bold text-slate-700"
            >
              {t('auth.password')}
            </label>
            <Link 
              href="/signin" 
              className="text-[11px] font-bold text-primary hover:underline"
            >
              {t('nav.signIn')} ↗
            </Link>
          </div>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Lock className="w-4 h-4" />
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              id="quick-signin-password-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('auth.passwordPlaceholder')}
              required
              autoComplete="current-password"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-sm font-medium bg-white text-ink placeholder:text-slate-400"
            />
            <button
              type="button"
              id="quick-signin-toggle-password-btn"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              aria-label={showPassword ? t('auth.hidePassword') || 'Hide password' : t('auth.showPassword') || 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          id="quick-signin-submit-btn"
          disabled={loading}
          className="w-full bg-primary hover:bg-primary/90 text-white font-black py-3 rounded-xl transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-sm mt-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t('auth.signingIn')}</span>
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4" />
              <span>{t('auth.quickSignInBtn')}</span>
            </>
          )}
        </button>
      </form>

      <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="text-slate-500 font-medium">
          {t('auth.dontHaveAccount')}
        </span>
        <Link 
          href="/signup" 
          id="quick-signin-signup-link"
          className="text-primary hover:underline font-bold"
        >
          {t('nav.signUp')} →
        </Link>
      </div>
    </div>
  );
}
