'use client';

import { useState, useMemo, Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, Eye, EyeOff, Check, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();

  const callbackUrl = searchParams.get('callbackUrl') || '/quests';

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Password safety checks
  const passwordCriteria = useMemo(() => {
    const hasMinLength = password.length >= 8;
    const hasLetter = /[A-Za-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);

    let score = 0;
    if (hasMinLength) score += 1;
    if (hasLetter) score += 1;
    if (hasNumber) score += 1;
    if (hasSpecial || password.length >= 12) score += 1;

    return {
      hasMinLength,
      hasLetter,
      hasNumber,
      hasSpecial,
      isSafe: hasMinLength && hasLetter && hasNumber,
      score // 0 to 4
    };
  }, [password]);

  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const showMismatchWarning = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Safe password client validation
    if (!passwordCriteria.isSafe) {
      setError(
        t('auth.passwordSafeHint') ||
          'Mật khẩu phải có ít nhất 8 ký tự, bao gồm cả chữ cái và số để đảm bảo an toàn.'
      );
      return;
    }

    if (password !== confirmPassword) {
      setError(t('auth.passwordMismatch') || 'Mật khẩu xác nhận không khớp.');
      return;
    }

    setLoading(true);
    setStatusMessage('');

    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanUsername = username.trim().toLowerCase().replace(/^@/, '');
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          username: cleanUsername,
          displayName: displayName.trim(),
          password,
          confirmPassword
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('auth.signUpGenericError'));
        setLoading(false);
        return;
      }

      // Auto sign-in after successful sign-up using username
      setStatusMessage(t('auth.autoSigningIn') || 'Tài khoản đã tạo! Đang tự động đăng nhập...');

      const signInRes = await signIn('credentials', {
        redirect: false,
        username: cleanUsername,
        password
      });

      if (signInRes?.ok) {
        router.push(callbackUrl);
        router.refresh();
      } else {
        // Fallback to signin page if automatic signin fails
        router.push('/signin?registered=true');
      }
    } catch (err: any) {
      setError(err?.message || t('auth.signUpGenericError'));
      setLoading(false);
      setStatusMessage('');
    }
  };

  return (
    <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-[#E5E7EB]">
      <h2 className="text-3xl font-black text-[#1E1B4B] mb-1 text-center italic tracking-tight">questify</h2>
      <h3 className="text-xl font-bold text-[#4F46E5] mb-6 text-center">{t('auth.createAccount')}</h3>

      {error && (
        <div
          id="signup-error-alert"
          className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-semibold flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {statusMessage && (
        <div
          id="signup-status-alert"
          className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm font-semibold flex items-center gap-2"
        >
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-bold text-[#1E1B4B] mb-1">
            {t('auth.emailLabel')} <span className="text-rose-500">*</span>
          </label>
          <input
            type="email"
            id="signup-email-input"
            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5] outline-none transition-all text-sm font-medium"
            value={email}
            placeholder={t('auth.emailPlaceholder')}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-[#1E1B4B] mb-1 flex items-center justify-between">
            <span>
              {t('auth.usernameLabel')} <span className="text-rose-500">*</span>
            </span>
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 font-bold text-sm">
              @
            </span>
            <input
              type="text"
              id="signup-username-input"
              className="w-full pl-8 pr-4 py-3 rounded-xl border border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5] outline-none transition-all text-sm font-medium lowercase"
              value={username}
              placeholder={t('auth.usernamePlaceholder')}
              pattern="^[a-zA-Z0-9_-]{3,24}$"
              title="3-24 alphanumeric characters, underscores, or hyphens"
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
              required
              disabled={loading}
            />
          </div>
          <p className="text-[11px] text-gray-500 mt-1">{t('auth.usernameHint')}</p>
        </div>

        <div>
          <label className="block text-sm font-bold text-[#1E1B4B] mb-1 flex items-center justify-between">
            <span>{t('auth.displayNameLabel')}</span>
            <span className="text-xs font-normal text-gray-500">{t('auth.displayNameOptional')}</span>
          </label>
          <input
            type="text"
            id="signup-displayname-input"
            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5] outline-none transition-all text-sm font-medium"
            value={displayName}
            placeholder={t('auth.displayNamePlaceholder')}
            onChange={(e) => setDisplayName(e.target.value)}
            disabled={loading}
          />
        </div>

        {/* Password Field 1: Password with Safe Check */}
        <div>
          <label className="block text-sm font-bold text-[#1E1B4B] mb-1">
            {t('auth.password')} <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              id="signup-password-input"
              className={`w-full px-4 py-3 pr-11 rounded-xl border outline-none transition-all text-sm font-medium ${
                password.length > 0 && passwordCriteria.isSafe
                  ? 'border-emerald-400 focus:ring-2 focus:ring-emerald-400'
                  : 'border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]'
              }`}
              value={password}
              placeholder={t('auth.passwordPlaceholder')}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              disabled={loading}
            />
            <button
              type="button"
              id="signup-toggle-password-btn"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {/* Password Strength Checklist & Bar */}
          {password.length > 0 && (
            <div className="mt-2.5 p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-600 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
                  {t('auth.passwordStrength') || 'Độ an toàn mật khẩu'}:
                </span>
                <span
                  className={
                    passwordCriteria.score <= 1
                      ? 'text-rose-600'
                      : passwordCriteria.score === 2
                      ? 'text-amber-600'
                      : 'text-emerald-600'
                  }
                >
                  {passwordCriteria.score <= 1
                    ? 'Yếu (Weak)'
                    : passwordCriteria.score === 2
                    ? 'Trung bình (Fair)'
                    : passwordCriteria.score === 3
                    ? 'An toàn (Good)'
                    : 'Rất an toàn (Strong)'}
                </span>
              </div>

              {/* Strength Meter Bar */}
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden flex gap-1">
                <div
                  className={`h-full flex-1 rounded-full transition-all duration-300 ${
                    passwordCriteria.score >= 1
                      ? passwordCriteria.score === 1
                        ? 'bg-rose-500'
                        : passwordCriteria.score === 2
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                      : 'bg-transparent'
                  }`}
                />
                <div
                  className={`h-full flex-1 rounded-full transition-all duration-300 ${
                    passwordCriteria.score >= 2
                      ? passwordCriteria.score === 2
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                      : 'bg-transparent'
                  }`}
                />
                <div
                  className={`h-full flex-1 rounded-full transition-all duration-300 ${
                    passwordCriteria.score >= 3 ? 'bg-emerald-500' : 'bg-transparent'
                  }`}
                />
              </div>

              {/* Real-time Validation Criteria Checklist */}
              <div className="grid grid-cols-3 gap-1.5 pt-1 text-[11px]">
                <div
                  className={`flex items-center gap-1 font-semibold ${
                    passwordCriteria.hasMinLength ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${
                      passwordCriteria.hasMinLength
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-400'
                    }`}
                  >
                    {passwordCriteria.hasMinLength ? <Check className="w-2.5 h-2.5" /> : '•'}
                  </span>
                  <span>{t('auth.pwdRequirementLength') || '≥ 8 ký tự'}</span>
                </div>

                <div
                  className={`flex items-center gap-1 font-semibold ${
                    passwordCriteria.hasLetter ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${
                      passwordCriteria.hasLetter
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-400'
                    }`}
                  >
                    {passwordCriteria.hasLetter ? <Check className="w-2.5 h-2.5" /> : '•'}
                  </span>
                  <span>{t('auth.pwdRequirementLetter') || 'Có chữ cái'}</span>
                </div>

                <div
                  className={`flex items-center gap-1 font-semibold ${
                    passwordCriteria.hasNumber ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${
                      passwordCriteria.hasNumber
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-400'
                    }`}
                  >
                    {passwordCriteria.hasNumber ? <Check className="w-2.5 h-2.5" /> : '•'}
                  </span>
                  <span>{t('auth.pwdRequirementNumber') || 'Có chữ số'}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Password Field 2: Confirm Password */}
        <div>
          <label className="block text-sm font-bold text-[#1E1B4B] mb-1 flex items-center justify-between">
            <span>
              {t('auth.confirmPassword') || 'Nhập lại mật khẩu'} <span className="text-rose-500">*</span>
            </span>
            {passwordsMatch && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t('auth.passwordsMatch') || 'Khớp'}
              </span>
            )}
            {showMismatchWarning && (
              <span className="text-xs font-semibold text-rose-500">
                {t('auth.passwordMismatch') || 'Chưa khớp'}
              </span>
            )}
          </label>
          <div className="relative">
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              id="signup-confirm-password-input"
              className={`w-full px-4 py-3 pr-11 rounded-xl border outline-none transition-all text-sm font-medium ${
                passwordsMatch
                  ? 'border-emerald-400 focus:ring-2 focus:ring-emerald-400'
                  : showMismatchWarning
                  ? 'border-rose-300 focus:ring-2 focus:ring-rose-400'
                  : 'border-gray-300 focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]'
              }`}
              value={confirmPassword}
              placeholder={t('auth.confirmPasswordPlaceholder') || '••••••••'}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              disabled={loading}
            />
            <button
              type="button"
              id="signup-toggle-confirm-password-btn"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
            >
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          id="signup-submit-btn"
          disabled={loading || !passwordCriteria.isSafe || !passwordsMatch}
          className="w-full bg-[#4F46E5] text-white font-black py-3 rounded-xl hover:bg-[#4338CA] transition-colors mt-4 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {statusMessage
              ? statusMessage
              : loading
              ? t('auth.signingUp')
              : t('nav.signUp')}
          </span>
        </button>
      </form>

      <p className="mt-6 text-center text-sm font-semibold text-gray-500">
        {t('auth.alreadyHaveAccount')}{' '}
        <Link href="/signin" className="text-[#4F46E5] hover:underline font-bold">
          {t('nav.signIn')}
        </Link>
      </p>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-full py-8 px-4">
      <Suspense
        fallback={
          <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-[#E5E7EB] text-center text-gray-400 py-12">
            Loading...
          </div>
        }
      >
        <SignUpForm />
      </Suspense>
    </div>
  );
}
