'use client';

import Link from 'next/link';
import {
  MoreVertical,
  Edit3,
  Trash2,
  Copy,
  Share2,
  Eye,
  Shield,
  Clock,
  HelpCircle,
  Users,
  BarChart3,
  ToggleLeft,
  ToggleRight,
  Code2,
  FlaskConical,
  Calculator,
  Globe2,
  BookOpen
} from 'lucide-react';
import type { TestItem } from '@/hooks/useEducatorTests';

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

export function getCategoryTheme(category?: string) {
  const cat = (category || '').toLowerCase();
  if (cat.includes('tech') || cat.includes('code') || cat.includes('dev') || cat.includes('computer')) {
    return {
      bg: 'from-indigo-600 to-blue-700',
      badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      icon: Code2,
      accent: 'text-indigo-600'
    };
  }
  if (cat.includes('science') || cat.includes('physic') || cat.includes('chem') || cat.includes('bio')) {
    return {
      bg: 'from-emerald-600 to-teal-700',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: FlaskConical,
      accent: 'text-emerald-600'
    };
  }
  if (cat.includes('math') || cat.includes('stat') || cat.includes('logic')) {
    return {
      bg: 'from-violet-600 to-purple-700',
      badge: 'bg-violet-50 text-violet-700 border-violet-200',
      icon: Calculator,
      accent: 'text-violet-600'
    };
  }
  if (cat.includes('history') || cat.includes('social') || cat.includes('geo') || cat.includes('law')) {
    return {
      bg: 'from-amber-600 to-orange-700',
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: Globe2,
      accent: 'text-amber-600'
    };
  }
  return {
    bg: 'from-slate-700 to-indigo-800',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: BookOpen,
    accent: 'text-indigo-600'
  };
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
  const theme = getCategoryTheme(test.category);
  const Icon = theme.icon;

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
              className="w-8 h-8 rounded-xl bg-black/20 hover:bg-black/40 text-white flex items-center justify-center transition-colors focus:outline-hidden"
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
                  <span>View Statistics & Results</span>
                </Link>

                <Link
                  href={`/educator/tests/${test._id || test.id}`}
                  onClick={onCloseMenu}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors"
                >
                  <Edit3 className="w-4 h-4 text-violet-600" />
                  <span>Edit Test & Questions</span>
                </Link>

                <button
                  type="button"
                  onClick={onOpenAccessModal}
                  className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-purple-600" />
                  <span>Manage Student Access</span>
                </button>

                <button
                  type="button"
                  onClick={onDuplicate}
                  className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-amber-600" />
                  <span>Duplicate Test</span>
                </button>

                <button
                  type="button"
                  onClick={onCopyLink}
                  className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-blue-600" />
                  <span>Copy Quiz Link</span>
                </button>

                <Link
                  href={`/quest/${test.id}`}
                  onClick={onCloseMenu}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors"
                >
                  <Eye className="w-4 h-4 text-emerald-600" />
                  <span>Preview as Student</span>
                </Link>

                <button
                  type="button"
                  onClick={onTogglePublish}
                  className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors cursor-pointer"
                >
                  {test.is_published ? (
                    <>
                      <ToggleLeft className="w-4 h-4 text-gray-500" />
                      <span>Revert to Draft</span>
                    </>
                  ) : (
                    <>
                      <ToggleRight className="w-4 h-4 text-emerald-600" />
                      <span>Publish Test Live</span>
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
                  <span>Delete Test</span>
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
          {/* Status Badge & Difficulty */}
          <div className="flex items-center justify-between gap-2 mb-2.5">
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
              {test.is_published ? 'Published' : 'Draft'}
            </button>

            <span className="text-[11px] font-bold text-gray-400 capitalize">
              {test.difficulty || 'Medium'}
            </span>
          </div>

          {/* Title */}
          <h3 className="text-base font-extrabold text-[#1E1B4B] leading-snug line-clamp-2 group-hover:text-[#4F46E5] transition-colors mb-1.5">
            {test.title || 'Untitled Assessment'}
          </h3>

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
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Questions</p>
                <p className="font-black text-gray-900 leading-tight">
                  {test.questionCount ?? 0} Questions
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-100/60 text-emerald-700 flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Attempts</p>
                <p className="font-black text-gray-900 leading-tight">
                  {test.submissionCount ?? 0} Submissions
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
              <span>Manage & Stats</span>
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
