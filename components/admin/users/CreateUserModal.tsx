'use client';

import React from 'react';
import {
  X,
  UserPlus,
  KeyRound,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldAlert,
  Loader2,
  ChevronDown
} from 'lucide-react';
import { UserItem } from './types';
import { useCreateUserForm } from './useCreateUserForm';
import { TemplateSelectorBar } from './TemplateSelectorBar';
import { CohortFieldsSection } from './CohortFieldsSection';

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUserCreated: (user: UserItem, message: string) => void;
}

export function CreateUserModal({ isOpen, onClose, onUserCreated }: CreateUserModalProps) {
  const {
    selectedTemplate,
    applyTemplate,
    groups,
    selectedGroupId,
    handleSelectGroup,
    email,
    setEmail,
    username,
    setUsername,
    loginCode,
    setLoginCode,
    generateRandomLoginCode,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    generatePassword,
    role,
    setRole,
    status,
    setStatus,
    displayName,
    setDisplayName,
    handleDisplayNameChange,
    schoolName,
    gradeLevel,
    subjectSpecialty,
    setSubjectSpecialty,
    customSubject,
    setCustomSubject,
    bio,
    setBio,
    loading,
    error,
    handleSubmit
  } = useCreateUserForm({ onUserCreated, onClose });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-gray-100 overflow-hidden my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1E1B4B] to-[#312E81] text-white p-6 relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-indigo-200 hover:text-white transition-colors cursor-pointer p-1.5 rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/30 border border-indigo-400/30 flex items-center justify-center text-indigo-200">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Create New User Account</h3>
              <p className="text-xs text-indigo-200 mt-0.5">
                Quickly provision accounts with automatic group & cohort linking.
              </p>
            </div>
          </div>
        </div>

        {/* Template Selector Bar */}
        <TemplateSelectorBar
          selectedTemplate={selectedTemplate}
          onSelectTemplate={applyTemplate}
          groups={groups}
          selectedGroupId={selectedGroupId}
          onSelectGroup={handleSelectGroup}
        />

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Full Name First (triggers auto-suggest username) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Họ và Tên (Full Name) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="vd: Lê Văn An"
                value={displayName}
                onChange={(e) => handleDisplayNameChange(e.target.value)}
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all font-medium"
              />
              <p className="text-[10px] text-gray-400 mt-0.5">Tự động sinh username không dấu</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center justify-between">
                <span>Username <span className="text-rose-500">*</span></span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 font-bold text-xs">
                  @
                </span>
                <input
                  type="text"
                  required
                  placeholder="levanan"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                  className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all lowercase font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                placeholder="student@school.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all text-xs"
              />
            </div>
          </div>

          {/* Password & Confirm Password Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-gray-700 flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-gray-400" />
                  Mật khẩu (Password) <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={generatePassword}
                  className="text-[11px] text-[#4F46E5] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Random
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full pl-3.5 pr-10 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-gray-700 flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-gray-400" />
                  Xác nhận Mật khẩu <span className="text-rose-500">*</span>
                </label>
                {password && confirmPassword && (
                  <span className={`text-[10px] font-bold ${password === confirmPassword ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {password === confirmPassword ? '✓ Khớp' : '✗ Không khớp'}
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu"
                  className="w-full pl-3.5 pr-10 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Student Login Code (Mã đăng nhập 6 ký tự) - Shown for students */}
          {role === 'user' && (
            <div className="p-3.5 bg-indigo-50/60 border border-indigo-100 rounded-2xl">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Mã đăng nhập học sinh (6 ký tự)</span>
                  <span className="text-[10px] font-normal text-indigo-600 bg-indigo-100/80 px-2 py-0.5 rounded-full">Hash lưu DB</span>
                </label>
                <button
                  type="button"
                  onClick={generateRandomLoginCode}
                  className="text-[11px] text-indigo-700 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Sinh mã mới
                </button>
              </div>
              <div className="relative">
                <input
                  type="text"
                  maxLength={6}
                  value={loginCode}
                  onChange={(e) => setLoginCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  placeholder="vd: 8X2K9M"
                  className="w-full px-3.5 py-2 bg-white border border-indigo-200 rounded-xl text-base font-mono font-black tracking-widest text-indigo-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 uppercase outline-none"
                />
              </div>
              <p className="text-[11px] text-indigo-700/80 mt-1">
                Mã này dùng cho học sinh đăng nhập tại <strong>/student-login</strong> mà không cần nhớ mật khẩu dài. Mã được hash trong DB và chỉ hiện tại thời điểm này.
              </p>
            </div>
          )}

          {/* Role & Status Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Account Role <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full appearance-none pl-3.5 pr-8 py-2 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none cursor-pointer bg-white"
                >
                  <option value="user">User / Student</option>
                  <option value="educator">Educator</option>
                  <option value="admin">Admin</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Initial Status <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full appearance-none pl-3.5 pr-8 py-2 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none cursor-pointer bg-white"
                >
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                  <option value="inactive">Inactive</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          </div>

          {/* Group & Cohort Auto-linking section */}
          <div className="border-t border-gray-100 pt-3">
            <CohortFieldsSection
              role={role}
              isEducatorTemplate={selectedTemplate === 'educator'}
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

          {/* Optional Bio */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Bio / Account Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Add optional notes or background information..."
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
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl text-sm font-bold shadow-md shadow-indigo-200 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                'Create User Account'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
