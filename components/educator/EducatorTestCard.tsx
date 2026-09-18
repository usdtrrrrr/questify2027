'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  MoreVertical,
  Edit3,
  Trash2,
  Copy,
  Check,
  Share2,
  Eye,
  Shield,
  Clock,
  HelpCircle,
  Users,
  BarChart3,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import type { TestItem } from '@/hooks/useEducatorTests';
import { getCategoryTheme } from '@/lib/utils/category-theme';
import { useLanguage } from '@/lib/i18n/LanguageContext';
export { getCategoryTheme };

interface EducatorTestCardProps {
  test: TestItem;
  isMenuOpen: boolean;
  isBusy: boolean;
  onToggleMenu: (e: React.MouseEvent) => void;
  onCloseMenu: () => void;
  onTogglePublish: (e?: React.MouseEvent) => void;
  onDuplicate: () => void;
  onCopyLink: () => void;
  onOpenAccessModal: () => void;
  onRequestDelete: () => void;
}

export function EducatorTestCard({
  test,
  isMenuOpen,
  isBusy,
  onToggleMenu,
  onCloseMenu,
  onTogglePublish,
  onDuplicate,
  onCopyLink,
  onOpenAccessModal,
  onRequestDelete
}: EducatorTestCardProps) {
  const { t } = useLanguage();
  const theme = getCategoryTheme(test.category);
  const Icon = theme.icon;

  const [copiedCode, setCopiedCode] = useState(false);
  const rawCode = test.accessCode || (Array.isArray(test.accessCodes) && test.accessCodes.length > 0 ? test.accessCodes[0]?.code : '');
  const cleanCode = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';
  const userCount = Array.isArray(test.allowedUsers) ? test.allowedUsers.length : 0;
  const isExplicitPublic = test.visibility === 'public' || test.accessControl === 'public' || test.isPublic === true;
  const isPublic = isExplicitPublic || (!cleanCode && userCount === 0);

  const handleCopyCode = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!cleanCode) return;
    try {
      await navigator.clipboard.writeText(cleanCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-gray-200 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all duration-200 flex flex-col overflow-hidden group relative">
      {/* Visual Header Banner */}
      <div className={`h-24 bg-gradient-to-r ${theme.bg} p-4 text-white relative flex flex-col justify-between overflow-hidden`}>
        <div className="absolute -right-4 -bottom-6 opacity-15 pointer-events-none transform rotate-12">
          <Icon className="w-32 h-32" />
        </div>

        <div className="flex items-center justify-between z-10">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/25 backdrop-blur-xs text-[11px] font-bold text-white tracking-wide uppercase">
            <Icon className="w-3.5 h-3.5" />
            {test.category || 'General'}
          </span>

          {/* Kebab Action Menu */}
          <div className="relative kebab-menu-container">
            <button
              type="button"
              onClick={onToggleMenu}
              className="w-8 h-8 rounded-xl bg-black/20 hover:bg-black/40 text-white flex items-center justify-center transition-colors focus:outline-hidden cursor-pointer"
              title="More options"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {isMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-1.5 z-40 text-gray-700 animate-in fade-in zoom-in-95 duration-150">
                <Link
                  href={`/educator/tests/${test._id || test.id}`}
                  onClick={onCloseMenu}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors"
                >
                  <BarChart3 className="w-4 h-4 text-indigo-600" />
                  <span>{t('educator.viewStats')}</span>
                </Link>

                <Link
                  href={`/educator/tests/${test._id || test.id}`}
                  onClick={onCloseMenu}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors"
                >
                  <Edit3 className="w-4 h-4 text-violet-600" />
                  <span>{t('educator.editTestQuestions')}</span>
                </Link>

                <button
                  type="button"
                  onClick={onOpenAccessModal}
                  className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-purple-600" />
                  <span>{t('educator.manageStudentAccess')}</span>
                </button>

                <button
                  type="button"
                  onClick={onDuplicate}
                  className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-amber-600" />
                  <span>{t('educator.duplicateTest')}</span>
                </button>

                <button
                  type="button"
                  onClick={onCopyLink}
                  className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-blue-600" />
                  <span>{t('educator.copyQuizLink')}</span>
                </button>

                <Link
                  href={`/quest/${test.id}`}
                  onClick={onCloseMenu}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors"
                >
                  <Eye className="w-4 h-4 text-emerald-600" />
                  <span>{t('educator.previewAsStudent')}</span>
                </Link>

                <button
                  type="button"
                  onClick={onTogglePublish}
                  className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors cursor-pointer"
                >
                  {test.is_published ? (
                    <>
                      <ToggleLeft className="w-4 h-4 text-gray-500" />
                      <span>{t('educator.unpublishTest')}</span>
                    </>
                  ) : (
                    <>
                      <ToggleRight className="w-4 h-4 text-emerald-600" />
                      <span>{t('educator.publishTest')}</span>
                    </>
                  )}
                </button>

                <div className="border-t border-gray-100 my-1"></div>

                <button
                  type="button"
                  onClick={onRequestDelete}
                  className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 text-rose-500" />
                  <span>{t('educator.deleteTest')}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Duration and passing score badge */}
        <div className="flex items-center gap-2 z-10 text-[11px] font-medium text-white/90">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {test.duration || '40m'}
          </span>
          <span>•</span>
          <span>Pass: {test.passing_threshold ?? 75}%</span>
        </div>
      </div>

      {/* Card Content Body */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Status Badge, Access Control & Difficulty */}
          <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={onTogglePublish}
                disabled={isBusy}
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold tracking-wide uppercase transition-all cursor-pointer ${
                  test.is_published
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                    : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                }`}
                title="Click to toggle publish status"
              >
                <span
                  className={`w-2 h-2 rounded-full ${test.is_published ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`}
                ></span>
                {test.is_published ? t('educator.publishedFilter') : t('educator.draftFilter')}
              </button>

              {isPublic ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="text-[10px] leading-none">🟢</span>
                  <span>Public</span>
                </span>
              ) : (
                <div className="inline-flex items-center gap-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-300">
                    {cleanCode ? (
                      <>
                        <span className="text-amber-700 font-semibold">🔒 Code:</span>
                        <span className="font-mono font-black tracking-wider text-amber-950">{cleanCode}</span>
                      </>
                    ) : (
                      <>
                        <Shield className="w-3 h-3 text-amber-600 shrink-0" />
                        <span>🔒 Restricted</span>
                      </>
                    )}
                  </span>
                  {cleanCode && (
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="p-1 text-amber-700 hover:text-amber-950 hover:bg-amber-100 rounded-md transition-colors border border-amber-200 cursor-pointer flex items-center justify-center"
                      title={`Sao chép mã ${cleanCode}`}
                      aria-label={`Copy access code ${cleanCode}`}
                    >
                      {copiedCode ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {test.creatorEmail && test.creatorEmail !== 'System' && (
                <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded-md text-[10px] font-bold inline-flex items-center gap-1" title={test.creatorEmail}>
                  🛡️ {test.creatorEmail.includes('admin') || test.creatorEmail.includes('dollar') || test.creatorEmail.includes('truong') ? 'Admin' : test.creatorEmail}
                </span>
              )}
              <span className="text-[11px] font-bold text-gray-400 capitalize">
                {test.difficulty || 'Medium'}
              </span>
            </div>
          </div>

          {/* Title */}
          <h3 className="text-base font-extrabold text-[#1E1B4B] leading-snug line-clamp-2 group-hover:text-[#4F46E5] transition-colors mb-1.5">
            {test.title || 'Untitled Assessment'}
          </h3>

          {/* Tags */}
          {Array.isArray(test.tags) && test.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              {test.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-md text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Description */}
          <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed font-medium mb-4">
            {test.description || 'No description provided for this assessment.'}
          </p>
        </div>

        {/* Operational Metrics Bar */}
        <div>
          <div className="grid grid-cols-2 gap-2 p-3 bg-gray-50 rounded-2xl border border-gray-100 text-xs mb-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-100/60 text-indigo-700 flex items-center justify-center shrink-0">
                <HelpCircle className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{t('educator.questionsCount')}</p>
                <p className="font-black text-gray-900 leading-tight">
                  {test.questionCount ?? 0} {t('admin.questionsBank')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-100/60 text-emerald-700 flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{t('admin.submissionsMetric')}</p>
                <p className="font-black text-gray-900 leading-tight">
                  {test.submissionCount ?? 0} {t('admin.submissionsMetric')}
                </p>
              </div>
            </div>
          </div>

          {/* Card Footer CTAs */}
          <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
            <Link
              href={`/educator/tests/${test._id || test.id}`}
              className="flex-1 py-2.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold rounded-xl text-center transition-colors shadow-2xs flex items-center justify-center gap-1.5"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{t('admin.manage')}</span>
            </Link>

            <Link
              href={`/quest/${test.id}`}
              className="px-3 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors inline-flex items-center justify-center"
              title="Preview test in student view"
            >
              <Eye className="w-3.5 h-3.5" />
            </Link>

            <button
              type="button"
              onClick={onOpenAccessModal}
              className="px-3 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors inline-flex items-center justify-center cursor-pointer"
              title="Manage test permissions"
            >
              <Shield className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
