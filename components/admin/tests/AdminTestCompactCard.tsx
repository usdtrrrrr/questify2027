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
  ExternalLink,
  Sparkles
} from 'lucide-react';
import type { AdminTestItem } from '@/hooks/useAdminTests';
import { getTestAccessInfo } from '@/lib/utils/test-access';
import { isSystemOrAdminTest } from '@/lib/utils/test-helpers';
import { DifficultyBadge } from '@/components/shared/DifficultyBadge';

interface AdminTestCompactCardProps {
  test: AdminTestItem;
  onTogglePublish: (id: string, currentStatus: boolean) => void;
  onToggleMode: (testId: string, mode: 'train' | 'test' | 'perfect', currentModes: string[]) => void;
  togglingModeKey: string | null;
  onCopyCode: (code: string, testId: string) => void;
  copiedCodeKey: string | null;
  onCopyId: (id: string) => void;
  copiedIdKey: string | null;
  onOpenAccessModal: (test: AdminTestItem, initialTab?: 'passcode' | 'users' | 'groups') => void;
  onRequestDelete: (test: { id: string; title: string }) => void;
}

const formatTestId = (id?: string) => (id?.startsWith('custom_') ? id.replace('custom_', '') : (id || ''));

export function AdminTestCompactCard({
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
}: AdminTestCompactCardProps) {
  const { isPublic, passcode: cleanCode, allowedCount: userCount } = getTestAccessInfo(test);

  const currentModes: string[] = Array.isArray(test.allowedModes) && test.allowedModes.length > 0
    ? test.allowedModes
    : ['test'];

  const testKey = test._id || test.id;
  const isTrainLoading = togglingModeKey === `${testKey}-train` || togglingModeKey === `${test._id}-train` || togglingModeKey === `${test.id}-train`;
  const isTestLoading = togglingModeKey === `${testKey}-test` || togglingModeKey === `${test._id}-test` || togglingModeKey === `${test.id}-test`;
  const isPerfectLoading = togglingModeKey === `${testKey}-perfect` || togglingModeKey === `${test._id}-perfect` || togglingModeKey === `${test.id}-perfect`;

  const isAdminCreator = isSystemOrAdminTest(test);

  return (
    <div
      id={`admin-test-row-${test._id}`}
      className="bg-white rounded-2xl border border-slate-200/90 hover:border-indigo-300 shadow-2xs hover:shadow-xs transition-all duration-200 p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4"
    >
      {/* Left Section: Info & Identification */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
          <DifficultyBadge difficulty={test.difficulty} />
          {Array.isArray(test.tags) && test.tags.map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100"
            >
              #{tag}
            </span>
          ))}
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
            >
              {isAdminCreator ? (
                <>
                  <Shield className="w-3 h-3 text-purple-600" />
                  <span>Admin</span>
                </>
              ) : (
                test.creatorEmail?.split('@')[0]
              )}
            </span>
          )}
          <span className="text-xs text-slate-400 font-mono ml-1">
            ID: {formatTestId(test.id)}
          </span>
        </div>

        <Link
          href={`/educator/tests/${test._id || test.id}`}
          className="text-base font-bold text-slate-900 hover:text-indigo-600 transition-colors line-clamp-1 block leading-snug"
          title={test.title}
        >
          {test.title || 'Untitled Assessment'}
        </Link>
      </div>

      {/* Middle Section: Metrics, Access & Modes */}
      <div className="flex flex-wrap items-center gap-3 lg:gap-4 shrink-0">
        {/* Questions Counter */}
        <div className="px-3 py-1.5 bg-slate-50 border border-slate-200/80 rounded-xl text-center">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Questions</span>
          <span className="text-xs font-black text-indigo-600">{test.questionCount ?? 0}</span>
        </div>

        {/* Security Access Pill */}
        <div className="min-w-[140px]">
          {isPublic ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Public</span>
            </span>
          ) : cleanCode ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200">
              <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="font-mono font-black">{cleanCode}</span>
              <button
                type="button"
                onClick={() => onCopyCode(cleanCode, test._id)}
                className="p-1 text-amber-700 hover:text-amber-950 rounded hover:bg-amber-100 transition-colors cursor-pointer"
                title="Copy code"
              >
                {copiedCodeKey === test._id ? (
                  <Check className="w-3 h-3 text-emerald-600" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Shield className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>Restricted</span>
            </span>
          )}
        </div>

        {/* Interactive Mode Pills */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isTrainLoading}
            onClick={() => onToggleMode(test._id, 'train', currentModes)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              currentModes.includes('train')
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs'
                : 'bg-slate-50 text-slate-400 border-slate-200/80 hover:bg-slate-100 opacity-60'
            } ${isTrainLoading ? 'opacity-80 cursor-wait' : ''}`}
            title="Toggle Train Mode"
          >
            {isTrainLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <BookOpen className="w-3 h-3" />}
            <span>Train</span>
          </button>

          <button
            type="button"
            disabled={isTestLoading}
            onClick={() => onToggleMode(test._id, 'test', currentModes)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              currentModes.includes('test')
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs'
                : 'bg-slate-50 text-slate-400 border-slate-200/80 hover:bg-slate-100 opacity-60'
            } ${isTestLoading ? 'opacity-80 cursor-wait' : ''}`}
            title="Toggle Test Mode"
          >
            {isTestLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Award className="w-3 h-3" />}
            <span>Test</span>
          </button>

          <button
            type="button"
            disabled={isPerfectLoading}
            onClick={() => onToggleMode(test._id, 'perfect', currentModes)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              currentModes.includes('perfect')
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs'
                : 'bg-slate-50 text-slate-400 border-slate-200/80 hover:bg-slate-100 opacity-60'
            } ${isPerfectLoading ? 'opacity-80 cursor-wait' : ''}`}
            title="Toggle Perfect Mode"
          >
            {isPerfectLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
            <span>Perfect</span>
          </button>
        </div>
      </div>

      {/* Right Section: Publish Toggle & Actions */}
      <div className="flex items-center justify-between lg:justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
        {/* Publish Switch */}
        <div className="flex items-center gap-2">
          <span className={`text-[11px] font-bold ${test.is_published ? 'text-emerald-600' : 'text-slate-400'}`}>
            {test.is_published ? 'Live' : 'Draft'}
          </span>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={!!test.is_published}
              onChange={() => onTogglePublish(test._id, !!test.is_published)}
            />
            <div className="w-8 h-4.5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-emerald-500"></div>
          </label>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5">
          <Link
            href={`/educator/tests/${test._id || test.id}`}
            className="p-2 text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl transition-all cursor-pointer"
            title="Edit Assessment"
          >
            <Edit3 className="w-4 h-4" />
          </Link>
          <Link
            href={`/quest/${test._id || test.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl transition-all cursor-pointer"
            title="Preview Assessment in Student Mode"
            aria-label="Preview Assessment"
          >
            <ExternalLink className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => onOpenAccessModal(test, 'passcode')}
            className="p-2 text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl transition-all cursor-pointer"
            title="Manage Access & Codes"
          >
            <Shield className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onRequestDelete({ id: test._id, title: test.title || test.id || 'Test' })}
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-xl transition-all cursor-pointer"
            title="Delete Test"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
