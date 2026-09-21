'use client';

import React from 'react';
import {
  X,
  UserCheck,
  ChevronDown,
  ShieldAlert,
  Loader2,
  Info
} from 'lucide-react';
import { UserItem } from './types';
import { useEditUserForm } from './useEditUserForm';
import { EditUserPasswordSection } from './EditUserPasswordSection';
import { CohortFieldsSection } from './CohortFieldsSection';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface EditUserModalProps {
  user: UserItem;
  currentUserId?: string;
  onClose: () => void;
  onUserUpdated: (user: UserItem, message: string) => void;
}

export function EditUserModal({ user, currentUserId, onClose, onUserUpdated }: EditUserModalProps) {
  const { t } = useLanguage();
  const isCurrent = Boolean(currentUserId && user._id === currentUserId);

  const {
    email,
    setEmail,
    username,
    setUsername,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    generatePassword,
    role,
    setRole,
    status,
    setStatus,
    displayName,
    setDisplayName,
    schoolName,
    gradeLevel,
    subjectSpecialty,
    setSubjectSpecialty,
    customSubject,
    setCustomSubject,
    bio,
    setBio,
    groups,
    selectedGroupId,
    handleSelectGroup,
    loading,
    error,
    handleSubmit
  } = useEditUserForm({ user, onUserUpdated, onClose });

  if (!user) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-gray-100 overflow-hidden my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-300 hover:text-white transition-colors cursor-pointer p-1.5 rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/25 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold">{t('admin.editUserTitle')}</h3>
                {isCurrent && (
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded-md">
                    You
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {t('admin.editUserDesc')}
              </p>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isCurrent && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2 font-medium">
              <Info className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{t('admin.cannotDemoteSelfDesc')}</span>
            </div>
          )}

          {/* Display Name, Username & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {t('admin.emailLabel')} <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                placeholder="user@school.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center justify-between">
                <span>{t('admin.usernameLabel')}</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 font-bold text-xs">
                  @
                </span>
                <input
                  type="text"
                  placeholder="handle"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                  className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all lowercase font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {t('admin.displayNameLabel')}
              </label>
              <input
                type="text"
                placeholder="Alex Morgan"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all"
              />
            </div>
          </div>

          {/* Role & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {t('admin.role')}
              </label>
              <div className="relative">
                <select
                  value={role}
                  disabled={isCurrent}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full appearance-none pl-3.5 pr-10 py-2 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all bg-white cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  <option value="user">{t('admin.studentsUsers')}</option>
                  <option value="educator">{t('admin.educators')}</option>
                  <option value="admin">{t('admin.admins')}</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-gray-400">
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {t('admin.status')}
              </label>
              <div className="relative">
                <select
                  value={status}
                  disabled={isCurrent}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full appearance-none pl-3.5 pr-10 py-2 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all bg-white cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  <option value="active">{t('admin.activeOnly')}</option>
                  <option value="suspended">{t('admin.suspendedOnly')}</option>
                  <option value="inactive">{t('admin.inactiveOnly')}</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-gray-400">
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>

          {/* Password Reset Section */}
          <EditUserPasswordSection
            password={password}
            setPassword={setPassword}
            showPassword={showPassword}
            setShowPassword={setShowPassword}
            onGeneratePassword={generatePassword}
          />

          {/* Group & Cohort Auto-linking Section */}
          <div className="border-t border-gray-100 pt-3">
            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
              {t('admin.schoolCohortSection')}
            </h4>
            <CohortFieldsSection
              role={role}
              isEducatorTemplate={role === 'educator'}
              groups={groups}
              selectedGroupId={selectedGroupId}
              onSelectGroup={handleSelectGroup}
              linkedSchoolName={schoolName}
              linkedGradeLevel={gradeLevel}
              subjectSpecialty={subjectSpecialty}
              setSubjectSpecialty={setSubjectSpecialty}
              customSubject={customSubject}
              setCustomSubject={setCustomSubject}
            />
          </div>

          {/* Bio / Profile Notes */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              {t('admin.bioLabel')}
            </label>
            <textarea
              rows={2}
              placeholder="Short bio or administrative notes..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none resize-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl text-sm font-bold shadow-md shadow-indigo-200 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t('admin.savingUserChanges')}
                </>
              ) : (
                t('admin.saveUserChanges')
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
