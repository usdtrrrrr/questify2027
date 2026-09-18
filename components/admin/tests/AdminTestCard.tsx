'use client';

import React from 'react';
import Link from 'next/link';
import {
  Edit3,
  Shield,
  Trash2,
  Copy,
  Check,
  BookOpen,
  Award,
  Loader2,
  Lock,
  Globe,
  Clock,
  CheckCircle2,
  HelpCircle,
  ExternalLink
} from 'lucide-react';
import type { AdminTestItem } from '@/hooks/useAdminTests';

interface AdminTestCardProps {
  test: AdminTestItem;
  onTogglePublish: (id: string, currentStatus: boolean) => void;
  onToggleMode: (testId: string, mode: 'train' | 'test', currentModes: string[]) => void;
  togglingModeKey: string | null;
  onCopyCode: (code: string, testId: string) => void;
  copiedCodeKey: string | null;
  onCopyId: (id: string) => void;
  copiedIdKey: string | null;
  onOpenAccessModal: (test: AdminTestItem) => void;
  onRequestDelete: (test: { id: string; title: string }) => void;
}

const formatTestId = (id?: string) => (id?.startsWith('custom_') ? id.replace('custom_', '') : (id || ''));

export function AdminTestCard({
  test,
  onTogglePublish,
  onToggleMode,
  togglingModeKey,
  onCopyCode,
  copiedCodeKey,
  onCopyId,
  copiedIdKey,
  onOpenAccessModal,
  onRequestDelete
}: AdminTestCardProps) {
  const userCount = Array.isArray(test.allowedUsers) ? test.allowedUsers.length : 0;
  const rawCode = test.accessCode || (Array.isArray(test.accessCodes) && test.accessCodes.length > 0 ? test.accessCodes[0]?.code : '');
  const cleanCode = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';
  const isExplicitPublic = test.visibility === 'public' || test.accessControl === 'public' || test.isPublic === true;
  const isPublic = isExplicitPublic || (!cleanCode && userCount === 0);

  const currentModes: string[] = Array.isArray(test.allowedModes) && test.allowedModes.length > 0
    ? test.allowedModes
    : ['test'];

  const isTrainLoading = togglingModeKey === `${test._id}-train`;
  const isTestLoading = togglingModeKey === `${test._id}-test`;

  const isAdminCreator =
    test.creatorEmail?.toLowerCase().includes('admin') ||
    test.creatorEmail?.toLowerCase().includes('dollar') ||
    test.creatorEmail?.toLowerCase().includes('truong') ||
    test.createdByName === 'Admin';

  const difficultyTheme = {
    easy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    medium: 'bg-amber-50 text-amber-700 border-amber-200',
    hard: 'bg-rose-50 text-rose-700 border-rose-200'
  }[test.difficulty?.toLowerCase() || 'medium'] || 'bg-slate-50 text-slate-700 border-slate-200';

  return (
    <div
      id={`admin-test-card-${test._id}`}
      className="bg-white rounded-2xl border border-slate-200/90 hover:border-indigo-300 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between p-5 relative group"
    >
      {/* Top Header Row: Difficulty, Tags, Creator, and Publish Switch */}
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          {/* Left Badges */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Difficulty Badge */}
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider border ${difficultyTheme}`}>
              {test.difficulty || 'Medium'}
            </span>

            {/* Level / Tags Badges */}
            {Array.isArray(test.tags) && test.tags.length > 0 && (
              test.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100"
                >
                  #{tag}
                </span>
              ))
            )}

            {/* Creator Badge */}
            {test.creatorEmail === 'System' ? (
              <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-md border border-slate-200">
                System
              </span>
            ) : (
              <span
                className={`px-2 py-0.5 text-[10px] font-bold rounded-md border inline-flex items-center gap-1 ${
                  isAdminCreator
                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
                title={test.creatorEmail}
              >
                {isAdminCreator ? '🛡️ Admin' : test.creatorEmail?.split('@')[0]}
              </span>
            )}
          </div>

          {/* Right: Quick Publish Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-[11px] font-bold transition-colors ${test.is_published ? 'text-emerald-600' : 'text-slate-400'}`}>
              {test.is_published ? 'Live' : 'Draft'}
            </span>
            <label className="relative inline-flex items-center cursor-pointer" title={test.is_published ? 'Assessment is published' : 'Assessment is draft'}>
              <input
                type="checkbox"
                className="sr-only peer"
                checked={!!test.is_published}
                onChange={() => onTogglePublish(test._id, !!test.is_published)}
              />
              <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
            </label>
          </div>
        </div>

        {/* Title and ID */}
        <div className="mb-3.5">
          <Link
            href={`/educator/tests/${test._id || test.id}`}
            className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2 leading-snug"
            title="Click to view and edit test"
          >
            {test.title || 'Untitled Assessment'}
          </Link>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-slate-400 font-mono" title={test.id}>
              ID: {formatTestId(test.id)}
            </span>
            <button
              type="button"
              onClick={() => onCopyId(test.id || test._id)}
              className="p-1 text-slate-400 hover:text-slate-600 rounded transition-colors cursor-pointer"
              title="Copy Test ID"
            >
              {copiedIdKey === (test.id || test._id) ? (
                <Check className="w-3 h-3 text-emerald-600" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>
          </div>
        </div>

        {/* Assessment Metrics Bar */}
        <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl mb-3.5 text-center">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Questions</span>
            <span className="text-sm font-black text-indigo-600 leading-tight">
              {test.questionCount ?? 0}
            </span>
          </div>
          <div className="border-x border-slate-200/80 px-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Duration</span>
            <span className="text-xs font-bold text-slate-700 leading-tight">
              {test.duration ? `${test.duration}m` : '45m'}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Passing</span>
            <span className="text-xs font-bold text-slate-700 leading-tight">
              {test.passing_threshold ? `${test.passing_threshold}%` : '70%'}
            </span>
          </div>
        </div>

        {/* Security / Access Control Pill */}
        <div className="mb-3.5">
          {isPublic ? (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200/80 rounded-xl text-xs font-medium">
              <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Public (No passcode required)</span>
            </div>
          ) : cleanCode ? (
            <div className="flex items-center justify-between px-3 py-1.5 bg-amber-50 text-amber-900 border border-amber-200/80 rounded-xl text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="font-semibold text-amber-800">Passcode:</span>
                <span className="font-mono font-black text-amber-950 tracking-wider truncate">{cleanCode}</span>
              </div>
              <button
                type="button"
                onClick={() => onCopyCode(cleanCode, test._id)}
                className="ml-2 px-2 py-0.5 bg-white border border-amber-300 text-amber-800 hover:bg-amber-100 rounded-md text-[11px] font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1"
                title="Copy Passcode"
              >
                {copiedCodeKey === test._id ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-900 border border-indigo-200/80 rounded-xl text-xs font-medium">
              <Shield className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>Restricted Access {userCount > 0 ? `(${userCount} Students)` : ''}</span>
            </div>
          )}
        </div>

        {/* Interactive Allowed Modes Toggle */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Modes Available</span>
            <span className="text-[10px] text-slate-400">Click to toggle</span>
          </div>
          <div className="grid grid-cols-2 gap-2" id={`modes-group-${test._id}`}>
            <button
              type="button"
              disabled={isTrainLoading}
              onClick={() => onToggleMode(test._id, 'train', currentModes)}
              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                currentModes.includes('train')
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs'
                  : 'bg-slate-50 text-slate-400 border-slate-200/80 hover:bg-slate-100 opacity-60'
              } ${isTrainLoading ? 'opacity-80 cursor-wait' : ''}`}
            >
              {isTrainLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
              ) : (
                <BookOpen className="w-3.5 h-3.5" />
              )}
              <span>Train Mode</span>
            </button>

            <button
              type="button"
              disabled={isTestLoading}
              onClick={() => onToggleMode(test._id, 'test', currentModes)}
              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                currentModes.includes('test')
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs'
                  : 'bg-slate-50 text-slate-400 border-slate-200/80 hover:bg-slate-100 opacity-60'
              } ${isTestLoading ? 'opacity-80 cursor-wait' : ''}`}
            >
              {isTestLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
              ) : (
                <Award className="w-3.5 h-3.5" />
              )}
              <span>Test Mode</span>
            </button>
          </div>
        </div>
      </div>

      {/* Card Action Footer */}
      <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
        <Link
          href={`/educator/tests/${test._id || test.id}`}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 border border-slate-200 hover:border-indigo-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit Questions</span>
        </Link>

        <button
          type="button"
          onClick={() => onOpenAccessModal(test)}
          className="p-2 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl transition-all cursor-pointer"
          title="Manage Security & Student Access"
          aria-label="Manage Access"
        >
          <Shield className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onRequestDelete({ id: test._id, title: test.title || test.id || 'Test' })}
          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-xl transition-all cursor-pointer"
          title="Delete Assessment"
          aria-label="Delete Test"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
