'use client';

import { KeyRound, Lock, Key, Eye, EyeOff, CheckCircle2, AlertCircle, X, Loader2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface PasswordChangeFormProps {
  currentPassword: string;
  setCurrentPassword: (val: string) => void;
  newPassword: string;
  setNewPassword: (val: string) => void;
  confirmPassword: string;
  setConfirmPassword: (val: string) => void;
  showCurrentPassword: boolean;
  setShowCurrentPassword: (val: boolean) => void;
  showNewPassword: boolean;
  setShowNewPassword: (val: boolean) => void;
  showConfirmPassword: boolean;
  setShowConfirmPassword: (val: boolean) => void;
  passwordUpdating: boolean;
  passwordSuccess: string | null;
  setPasswordSuccess: (val: string | null) => void;
  passwordError: string | null;
  setPasswordError: (val: string | null) => void;
  handleChangePassword: (e: React.FormEvent) => void;
  handleResetPasswordForm: () => void;
}

export function PasswordChangeForm({
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  showCurrentPassword,
  setShowCurrentPassword,
  showNewPassword,
  setShowNewPassword,
  showConfirmPassword,
  setShowConfirmPassword,
  passwordUpdating,
  passwordSuccess,
  setPasswordSuccess,
  passwordError,
  setPasswordError,
  handleChangePassword,
  handleResetPasswordForm
}: PasswordChangeFormProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm" id="change-password-card">
      <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900" id="change-password-heading">
              {t('profile.changePasswordHeading')}
            </h2>
            <p className="text-xs text-slate-500">{t('profile.changePasswordSubtitle')}</p>
          </div>
        </div>
      </div>

      {/* Password Feedback Alerts */}
      {passwordSuccess && (
        <div 
          className="p-4 mb-5 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-medium flex items-center gap-2.5 shadow-2xs"
          id="password-success-alert"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span className="flex-1">{passwordSuccess}</span>
          <button 
            type="button" 
            onClick={() => setPasswordSuccess(null)}
            className="p-1 hover:bg-emerald-100 rounded-lg text-emerald-600 cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {passwordError && (
        <div 
          className="p-4 mb-5 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs font-medium flex items-center gap-2.5 shadow-2xs"
          id="password-error-alert"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span className="flex-1">{passwordError}</span>
          <button 
            type="button" 
            onClick={() => setPasswordError(null)}
            className="p-1 hover:bg-rose-100 rounded-lg text-rose-600 cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="space-y-4" id="password-change-fields">
        {/* Current Password */}
        <div>
          <label 
            htmlFor="current-password-input"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
          >
            {t('profile.currentPasswordLabel')}
          </label>
          <div className="relative">
            <input
              type={showCurrentPassword ? 'text' : 'password'}
              id="current-password-input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder={t('profile.currentPasswordPlaceholder')}
              autoComplete="current-password"
              className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-amber-600 focus:border-amber-600 transition-all pl-9 pr-10"
            />
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <button
              type="button"
              onClick={() => setShowCurrentPassword(!showCurrentPassword)}
              className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
              aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
            >
              {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {t('profile.currentPasswordDesc')}
          </p>
        </div>

        {/* New Password & Confirm Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          {/* New Password */}
          <div>
            <label 
              htmlFor="new-password-input"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              {t('profile.newPasswordLabel')}
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                id="new-password-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('profile.newPasswordPlaceholder')}
                autoComplete="new-password"
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-amber-600 focus:border-amber-600 transition-all pl-9 pr-10"
              />
              <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
                aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {t('profile.newPasswordDesc')}
            </p>
          </div>

          {/* Confirm New Password */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label 
                htmlFor="confirm-password-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700"
              >
                {t('profile.confirmPasswordLabel')}
              </label>
              {newPassword && confirmPassword && (
                <span className={`text-[10px] font-bold ${newPassword === confirmPassword ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {newPassword === confirmPassword ? '✓ Match' : '✗ Mismatch'}
                </span>
              )}
            </div>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                id="confirm-password-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('profile.confirmPasswordPlaceholder')}
                autoComplete="new-password"
                className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-amber-600 focus:border-amber-600 transition-all pl-9 pr-10"
              />
              <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {t('profile.confirmPasswordDesc')}
            </p>
          </div>
        </div>

        {/* Password Action Buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          {(currentPassword || newPassword || confirmPassword) && (
            <button
              type="button"
              id="reset-password-form-btn"
              onClick={handleResetPasswordForm}
              disabled={passwordUpdating}
              className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              {t('profile.clearFields')}
            </button>
          )}
          <button
            type="button"
            id="change-password-submit-btn"
            onClick={handleChangePassword}
            disabled={passwordUpdating || !currentPassword || !newPassword || !confirmPassword}
            className={`ml-auto px-5 py-2.5 text-xs font-black rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 ${
              currentPassword && newPassword && confirmPassword
                ? 'bg-amber-600 hover:bg-amber-700 text-white cursor-pointer hover:shadow-md'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {passwordUpdating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{t('profile.updatingPasswordBtn')}</span>
              </>
            ) : (
              <>
                <KeyRound className="w-3.5 h-3.5" />
                <span>{t('profile.updatePasswordBtn')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
