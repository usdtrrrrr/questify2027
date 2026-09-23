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
  Clock,
  ExternalLink,
  Tag,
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

  return (
    <div
      id={`admin-test-card-${test._id}`}
      className="bg-white rounded-2xl border border-slate-200/90 hover:border-indigo-300 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between p-5 relative group"
    >
      {/* 1. TOP BAR: Status Toggle & Badges */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          {/* Creator & Difficulty Badges */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {/* Created By Admin Pill */}
            {isAdminCreator ? (
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-black bg-purple-50 text-purple-700 border border-purple-200 inline-flex items-center gap-1 shadow-2xs">
                <Shield className="w-3 h-3 text-purple-600 fill-purple-200" />
                <span>Created By Admin</span>
              </span>
            ) : test.creatorEmail === 'System' ? (
              <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-md border border-slate-200">
                System
              </span>
            ) : (
              <span
                className="px-2 py-0.5 text-[10px] font-bold rounded-md border bg-slate-100 text-slate-700 border-slate-200 truncate max-w-[150px]"
                title={test.creatorEmail}
              >
                Educator: {test.creatorEmail?.split('@')[0]}
              </span>
            )}

            {/* Difficulty Badge */}
            <DifficultyBadge difficulty={test.difficulty} />

            {/* Category Badge if available */}
            {test.category && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-50 text-slate-600 border border-slate-200 truncate max-w-[120px]">
                {test.category}
              </span>
            )}
          </div>

          {/* Published Status Live Switch */}
          <div className="flex items-center gap-2 shrink-0">
            <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md transition-colors ${
              test.is_published
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-slate-100 text-slate-600 border border-slate-200'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${test.is_published ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
              {test.is_published ? 'Live' : 'Draft'}
            </span>

            <label
              className="relative inline-flex items-center cursor-pointer"
              title={test.is_published ? 'Assessment is Published (Active) - Click to unpublish' : 'Assessment is in Draft - Click to publish'}
            >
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

        {/* 2. TITLE & LEVEL ID */}
        <div className="mb-3.5">
          <Link
            href={`/educator/tests/${test._id || test.id}`}
            className="text-base font-black text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2 leading-snug block"
            title="Click to view and edit test details"
          >
            {test.title || 'Untitled Assessment'}
          </Link>

          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span className="text-xs text-slate-500 font-mono bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200/70" title={test.id}>
              ID: {formatTestId(test.id)}
            </span>
            <button
              type="button"
              onClick={() => onCopyId(test.id || test._id)}
              className="p-1 text-slate-400 hover:text-slate-600 rounded transition-colors cursor-pointer"
              title="Copy Assessment ID"
            >
              {copiedIdKey === (test.id || test._id) ? (
                <Check className="w-3 h-3 text-emerald-600" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>

            {/* Tags display */}
            {Array.isArray(test.tags) && test.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 items-center">
                {(isTagsExpanded || test.tags.length <= 5
                  ? test.tags
                  : test.tags.slice(0, 5)
                ).map((tag) => (
                  <span
                    key={tag}
                    className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-indigo-50/80 text-indigo-700 border border-indigo-100"
                  >
                    #{tag}
                  </span>
                ))}
                {!isTagsExpanded && test.tags.length > 5 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsTagsExpanded(true);
                    }}
                    className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200 hover:text-slate-700 transition-colors cursor-pointer"
                    title="Click to show all tags"
                  >
                    +{test.tags.length - 5}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 3. TEST CONFIGURATIONS SUMMARY BAR */}
        <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl mb-3.5 text-center">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Questions</span>
            <span className="text-sm font-black text-indigo-600 leading-tight">
              {test.questionCount ?? 0}
            </span>
          </div>
          <div className="border-x border-slate-200/80 px-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Time Limit</span>
            <span className="text-xs font-bold text-slate-700 leading-tight">
              {test.duration ? `${test.duration}m` : '45m'}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pass Mark</span>
            <span className="text-xs font-bold text-slate-700 leading-tight">
              {test.passing_threshold ? `${test.passing_threshold}%` : '70%'}
            </span>
          </div>
        </div>

        {/* 4. ACCESS CONTROL MODULE */}
        <div className="mb-3.5">
          {isPublic ? (
            <div className="flex items-center justify-between px-3 py-2 bg-emerald-50 text-emerald-900 border border-emerald-200/80 rounded-xl text-xs">
              <div className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="font-bold text-emerald-800">Public Access</span>
                <span className="text-emerald-700 text-[11px]">(No passcode required)</span>
              </div>
              <button
                type="button"
                onClick={() => onOpenAccessModal(test)}
                className="text-[11px] text-emerald-700 hover:text-emerald-900 font-bold hover:underline cursor-pointer"
              >
                Configure
              </button>
            </div>
          ) : cleanCode ? (
            <div className="flex items-center justify-between px-3 py-2 bg-amber-50 text-amber-900 border border-amber-200/80 rounded-xl text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="font-bold text-amber-800">Passcode:</span>
                <span className="font-mono font-black text-amber-950 tracking-wider truncate bg-white px-1.5 py-0.5 rounded border border-amber-200">
                  {cleanCode}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onCopyCode(cleanCode, test._id)}
                  className="px-2 py-0.5 bg-white border border-amber-300 text-amber-800 hover:bg-amber-100 rounded-md text-[11px] font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1"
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
                <button
                  type="button"
                  onClick={() => onOpenAccessModal(test)}
                  className="text-[11px] text-amber-700 hover:text-amber-900 font-bold hover:underline cursor-pointer"
                >
                  Edit
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between px-3 py-2 bg-indigo-50 text-indigo-900 border border-indigo-200/80 rounded-xl text-xs">
              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="font-bold text-indigo-800">Restricted Access</span>
                <span className="text-indigo-600 text-[11px]">({userCount} enrolled students)</span>
              </div>
              <button
                type="button"
                onClick={() => onOpenAccessModal(test)}
                className="text-[11px] text-indigo-700 hover:text-indigo-900 font-bold hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>
          )}
        </div>

        {/* 5. ALLOWED MODES TOGGLE CONFIGURATION */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Allowed Assessment Modes</span>
            <span className="text-[10px] text-slate-400 font-medium">Click to toggle</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5" id={`modes-group-${test._id}`}>
            <button
              type="button"
              disabled={isTrainLoading}
              onClick={() => onToggleMode(test._id, 'train', currentModes)}
              className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer border ${
                currentModes.includes('train')
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs'
                  : 'bg-slate-50 text-slate-400 border-slate-200/80 hover:bg-slate-100 opacity-60'
              } ${isTrainLoading ? 'opacity-80 cursor-wait' : ''}`}
              title={currentModes.includes('train') ? 'Train Mode Enabled' : 'Train Mode Disabled (Click to Enable)'}
            >
              {isTrainLoading ? (
                <Loader2 className="w-3 h-3 animate-spin text-indigo-600 shrink-0" />
              ) : (
                <BookOpen className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">Train</span>
            </button>

            <button
              type="button"
              disabled={isTestLoading}
              onClick={() => onToggleMode(test._id, 'test', currentModes)}
              className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer border ${
                currentModes.includes('test')
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs'
                  : 'bg-slate-50 text-slate-400 border-slate-200/80 hover:bg-slate-100 opacity-60'
              } ${isTestLoading ? 'opacity-80 cursor-wait' : ''}`}
              title={currentModes.includes('test') ? 'Test Mode Enabled' : 'Test Mode Disabled (Click to Enable)'}
            >
              {isTestLoading ? (
                <Loader2 className="w-3 h-3 animate-spin text-indigo-600 shrink-0" />
              ) : (
                <Award className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">Test</span>
            </button>

            <button
              type="button"
              disabled={isPerfectLoading}
              onClick={() => onToggleMode(test._id, 'perfect', currentModes)}
              className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer border ${
                currentModes.includes('perfect')
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs'
                  : 'bg-slate-50 text-slate-400 border-slate-200/80 hover:bg-slate-100 opacity-60'
              } ${isPerfectLoading ? 'opacity-80 cursor-wait' : ''}`}
              title={currentModes.includes('perfect') ? 'Perfect Mode Enabled' : 'Perfect Mode Disabled (Click to Enable)'}
            >
              {isPerfectLoading ? (
                <Loader2 className="w-3 h-3 animate-spin text-indigo-600 shrink-0" />
              ) : (
                <Sparkles className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">Perfect</span>
            </button>
          </div>
        </div>
      </div>

      {/* 6. CARD ACTION FOOTER */}
      <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
        {/* Primary Action Button */}
        <Link
          href={`/educator/tests/${test._id || test.id}`}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit Questions</span>
        </Link>

        {/* Student Preview Button */}
        <Link
          href={`/quest/${test._id || test.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl transition-all cursor-pointer"
          title="Preview Assessment in Student Mode"
          aria-label="Preview Assessment"
        >
          <ExternalLink className="w-4 h-4" />
        </Link>

        {/* Manage Access Modal Button */}
        <button
          type="button"
          onClick={() => onOpenAccessModal(test)}
          className="p-2 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl transition-all cursor-pointer"
          title="Manage Security Passcode & Student Access"
          aria-label="Manage Access"
        >
          <Shield className="w-4 h-4" />
        </button>

        {/* Delete Test Button */}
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
