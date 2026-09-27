// components/admin/tests/AdminTestCard.tsx — Compact Admin Test Card component for assessment administration
'use client';

import React, { useState } from 'react';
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
  Users,
  Sparkles
} from 'lucide-react';
import type { AdminTestItem } from '@/hooks/useAdminTests';
import { getTestAccessInfo } from '@/lib/utils/test-access';
import { isSystemOrAdminTest } from '@/lib/utils/test-helpers';
import { DifficultyBadge } from '@/components/shared/DifficultyBadge';

interface AdminTestCardProps {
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
  const [isTagsExpanded, setIsTagsExpanded] = useState(false);
  const { isPublic, passcode: cleanCode, allowedCount: userCount } = getTestAccessInfo(test);

  const currentModes: string[] = Array.isArray(test.allowedModes) && test.allowedModes.length > 0
    ? test.allowedModes
    : ['test'];

  const testKey = test._id || test.id;
  const isTrainLoading = togglingModeKey === `${testKey}-train` || togglingModeKey === `${test._id}-train` || togglingModeKey === `${test.id}-train`;
  const isTestLoading = togglingModeKey === `${testKey}-test` || togglingModeKey === `${test._id}-test` || togglingModeKey === `${test.id}-test`;
  const isPerfectLoading = togglingModeKey === `${testKey}-perfect` || togglingModeKey === `${test._id}-perfect` || togglingModeKey === `${test.id}-perfect`;

  const isAdminCreator = isSystemOrAdminTest(test);
  const displayId = formatTestId(test.id || test._id);

  return (
    <div
      id={`admin-test-card-${test._id}`}
      className="bg-white rounded-xl border border-slate-200/90 hover:border-indigo-300 shadow-2xs hover:shadow-sm transition-all duration-200 flex flex-col justify-between p-3.5 relative group"
    >
      <div>
        {/* 1. TOP BAR: Compact Single Row with Badges + Live Toggle */}
        <div className="flex items-center justify-between gap-2 mb-2">
          {/* Badges: Creator, Difficulty, Category */}
          <div className="flex flex-wrap items-center gap-1 min-w-0">
            {isAdminCreator ? (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-purple-50 text-purple-700 border border-purple-200 inline-flex items-center gap-0.5">
                <Shield className="w-2.5 h-2.5 text-purple-600 fill-purple-200" />
                <span>Admin</span>
              </span>
            ) : test.creatorEmail === 'System' ? (
              <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded border border-slate-200">
                System
              </span>
            ) : (
              <span
                className="px-1.5 py-0.5 text-[10px] font-bold rounded border bg-slate-100 text-slate-700 border-slate-200 truncate max-w-[120px]"
                title={test.creatorEmail}
              >
                Edu: {test.creatorEmail?.split('@')[0]}
              </span>
            )}

            <DifficultyBadge difficulty={test.difficulty} className="!px-1.5 !py-0.5 !text-[9px]" />

            {test.category && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-50 text-slate-600 border border-slate-200 truncate max-w-[100px]">
                {test.category}
              </span>
            )}
          </div>

          {/* Published Status Live Switch */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded transition-colors ${
                test.is_published
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-500 border border-slate-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  test.is_published ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              />
              {test.is_published ? 'Live' : 'Draft'}
            </span>

            <label
              className="relative inline-flex items-center cursor-pointer"
              title={
                test.is_published
                  ? 'Assessment is Published (Active) - Click to unpublish'
                  : 'Assessment is in Draft - Click to publish'
              }
            >
              <input
                type="checkbox"
                className="sr-only peer"
                checked={!!test.is_published}
                onChange={() => onTogglePublish(test._id, !!test.is_published)}
              />
              <div className="w-7 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-emerald-500" />
            </label>
          </div>
        </div>

        {/* 2. TITLE + ID ON ONE LINE */}
        <div className="mb-2.5">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <Link
              href={`/educator/tests/${test._id || test.id}`}
              className="text-sm font-black text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1 leading-snug"
              title={test.title || 'Untitled Assessment'}
            >
              {test.title || 'Untitled Assessment'}
            </Link>
            <span
              className="text-[11px] text-slate-400 font-mono tracking-tight shrink-0 inline-flex items-center gap-0.5"
              title={test.id}
            >
              <span>#{displayId}</span>
              <button
                type="button"
                onClick={() => onCopyId(test.id || test._id)}
                className="p-0.5 text-slate-300 hover:text-slate-600 rounded transition-colors cursor-pointer"
                title="Copy ID"
              >
                {copiedIdKey === (test.id || test._id) ? (
                  <Check className="w-2.5 h-2.5 text-emerald-600" />
                ) : (
                  <Copy className="w-2.5 h-2.5" />
                )}
              </button>
            </span>
          </div>

          {/* Tags (if any) */}
          {Array.isArray(test.tags) && test.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 items-center mt-1">
              {(isTagsExpanded || test.tags.length <= 4
                ? test.tags
                : test.tags.slice(0, 4)
              ).map((tag) => (
                <span
                  key={tag}
                  className="px-1 py-0.2 rounded text-[9px] font-bold bg-indigo-50/70 text-indigo-700 border border-indigo-100"
                >
                  #{tag}
                </span>
              ))}
              {!isTagsExpanded && test.tags.length > 4 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsTagsExpanded(true);
                  }}
                  className="px-1 py-0.2 rounded text-[9px] font-bold bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200 transition-colors cursor-pointer"
                  title="Click to show all tags"
                >
                  +{test.tags.length - 4}
                </button>
              )}
            </div>
          )}
        </div>

        {/* 3. TEST STATS SUMMARY: Questions / Time Limit / Pass Mark (Tight padding, smaller labels) */}
        <div className="grid grid-cols-3 gap-1 py-1.5 px-2 bg-slate-50/80 border border-slate-200/70 rounded-lg mb-2 text-center">
          <div>
            <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-tight block">Questions</span>
            <span className="text-xs font-black text-indigo-600 leading-tight">
              {test.questionCount ?? 0}
            </span>
          </div>
          <div className="border-x border-slate-200/70 px-0.5">
            <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-tight block">Time</span>
            <span className="text-[11px] font-bold text-slate-700 leading-tight">
              {test.duration ? `${test.duration}m` : '45m'}
            </span>
          </div>
          <div>
            <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-tight block">Pass</span>
            <span className="text-[11px] font-bold text-slate-700 leading-tight">
              {test.passing_threshold ? `${test.passing_threshold}%` : '70%'}
            </span>
          </div>
        </div>

        {/* 4. PASSCODE / ACCESS CONTROL: Compact Single Horizontal Line */}
        <div className="mb-2">
          {isPublic ? (
            <div className="flex items-center justify-between px-2 py-1 bg-emerald-50/60 text-emerald-900 border border-emerald-200/60 rounded-lg text-[11px]">
              <div className="flex items-center gap-1 min-w-0">
                <Globe className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="font-semibold text-emerald-800 truncate">Public (No passcode)</span>
              </div>
              <button
                type="button"
                onClick={() => onOpenAccessModal(test, 'passcode')}
                className="text-[10px] text-emerald-700 hover:text-emerald-900 font-bold hover:underline cursor-pointer shrink-0 ml-1"
              >
                Configure
              </button>
            </div>
          ) : cleanCode ? (
            <div className="flex items-center justify-between px-2 py-1 bg-amber-50/50 text-amber-900 border border-amber-200/60 rounded-lg text-[11px]">
              <div className="flex items-center gap-1.5 min-w-0">
                <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                <span className="text-[10px] font-medium text-amber-800">Passcode:</span>
                <span className="font-mono font-bold text-amber-950 text-[11px] tracking-wide truncate bg-white/90 px-1 py-0.2 rounded border border-amber-200/70">
                  {cleanCode}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0 ml-1">
                <button
                  type="button"
                  onClick={() => onCopyCode(cleanCode, test._id)}
                  className="p-1 text-amber-700 hover:text-amber-900 hover:bg-amber-100/70 rounded transition-colors cursor-pointer"
                  title="Copy Passcode"
                >
                  {copiedCodeKey === test._id ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAccessModal(test, 'passcode')}
                  className="text-[10px] text-amber-700 hover:text-amber-900 font-bold hover:underline cursor-pointer ml-0.5"
                >
                  Edit
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between px-2 py-1 bg-indigo-50/60 text-indigo-900 border border-indigo-200/60 rounded-lg text-[11px]">
              <div className="flex items-center gap-1 min-w-0">
                <Users className="w-3 h-3 text-indigo-600 shrink-0" />
                <span className="font-semibold text-indigo-800 truncate">Restricted ({userCount} students)</span>
              </div>
              <button
                type="button"
                onClick={() => onOpenAccessModal(test, 'users')}
                className="text-[10px] text-indigo-700 hover:text-indigo-900 font-bold hover:underline cursor-pointer shrink-0 ml-1"
              >
                Manage
              </button>
            </div>
          )}
        </div>

        {/* 5. MODES: Inline With Label, Compact Pills, No Extra Sublabel */}
        <div className="mb-2.5 flex items-center justify-between gap-1.5">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight shrink-0">
            Modes:
          </span>
          <div className="flex items-center gap-1 flex-1 justify-end" id={`modes-group-${test._id}`}>
            <button
              type="button"
              disabled={isTrainLoading}
              onClick={() => onToggleMode(test._id, 'train', currentModes)}
              className={`flex items-center gap-1 py-1 px-1.5 rounded-md text-[10px] font-bold transition-all cursor-pointer border ${
                currentModes.includes('train')
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : 'bg-slate-50 text-slate-400 border-slate-200/70 opacity-60 hover:opacity-90'
              } ${isTrainLoading ? 'opacity-80 cursor-wait' : ''}`}
              title={currentModes.includes('train') ? 'Train Mode Enabled' : 'Train Mode Disabled (Click to Enable)'}
            >
              {isTrainLoading ? (
                <Loader2 className="w-2.5 h-2.5 animate-spin text-indigo-600 shrink-0" />
              ) : (
                <BookOpen className="w-2.5 h-2.5 shrink-0" />
              )}
              <span>Train</span>
            </button>

            <button
              type="button"
              disabled={isTestLoading}
              onClick={() => onToggleMode(test._id, 'test', currentModes)}
              className={`flex items-center gap-1 py-1 px-1.5 rounded-md text-[10px] font-bold transition-all cursor-pointer border ${
                currentModes.includes('test')
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : 'bg-slate-50 text-slate-400 border-slate-200/70 opacity-60 hover:opacity-90'
              } ${isTestLoading ? 'opacity-80 cursor-wait' : ''}`}
              title={currentModes.includes('test') ? 'Test Mode Enabled' : 'Test Mode Disabled (Click to Enable)'}
            >
              {isTestLoading ? (
                <Loader2 className="w-2.5 h-2.5 animate-spin text-indigo-600 shrink-0" />
              ) : (
                <Award className="w-2.5 h-2.5 shrink-0" />
              )}
              <span>Test</span>
            </button>

            <button
              type="button"
              disabled={isPerfectLoading}
              onClick={() => onToggleMode(test._id, 'perfect', currentModes)}
              className={`flex items-center gap-1 py-1 px-1.5 rounded-md text-[10px] font-bold transition-all cursor-pointer border ${
                currentModes.includes('perfect')
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : 'bg-slate-50 text-slate-400 border-slate-200/70 opacity-60 hover:opacity-90'
              } ${isPerfectLoading ? 'opacity-80 cursor-wait' : ''}`}
              title={currentModes.includes('perfect') ? 'Perfect Mode Enabled' : 'Perfect Mode Disabled (Click to Enable)'}
            >
              {isPerfectLoading ? (
                <Loader2 className="w-2.5 h-2.5 animate-spin text-indigo-600 shrink-0" />
              ) : (
                <Sparkles className="w-2.5 h-2.5 shrink-0" />
              )}
              <span>Perfect</span>
            </button>
          </div>
        </div>
      </div>

      {/* 6. CARD ACTION FOOTER (Retained full action set with compact spacing) */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
        <Link
          href={`/educator/tests/${test._id || test.id}`}
          className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold transition-all cursor-pointer"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit Questions</span>
        </Link>

        <Link
          href={`/quest/${test._id || test.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.5 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-lg transition-all cursor-pointer"
          title="Preview Assessment in Student Mode"
          aria-label="Preview Assessment"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        <button
          type="button"
          onClick={() => onOpenAccessModal(test)}
          className="p-1.5 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-lg transition-all cursor-pointer"
          title="Manage Security Passcode & Student Access"
          aria-label="Manage Access"
        >
          <Shield className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onRequestDelete({ id: test._id, title: test.title || test.id || 'Test' })}
          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-lg transition-all cursor-pointer"
          title="Delete Assessment"
          aria-label="Delete Test"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
