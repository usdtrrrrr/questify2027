'use client';

import Link from 'next/link';
import { BookOpen, Award, Sparkles } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface QuestModePickerProps {
  levelId: string;
  testTitle?: string;
  allowedModes: string[];
  onSelectMode: (mode: 'train' | 'test') => void;
}

export function QuestModePicker({
  levelId,
  testTitle,
  allowedModes,
  onSelectMode
}: QuestModePickerProps) {
  const { t } = useLanguage();

  return (
    <div className="w-full max-w-2xl mx-auto self-center flex flex-col my-auto py-8">
      <div className="bg-white rounded-3xl p-8 shadow-xl border-2 border-indigo-100 flex flex-col">
        <div className="mb-6">
          <Link href="/quests" className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors inline-flex items-center gap-1 mb-4">
            ← {t('questRunner.backToQuests')}
          </Link>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-200/80 rounded-full text-indigo-700 text-xs font-bold uppercase tracking-wider mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            {t('quests.chooseModeTitle')}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {testTitle || levelId}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {t('quests.chooseModeSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {allowedModes.includes('train') && (
            <button
              type="button"
              id="pick-train-mode-card"
              onClick={() => onSelectMode('train')}
              className="group p-6 rounded-2xl border-2 border-indigo-100 hover:border-indigo-500 hover:bg-indigo-50/30 text-left transition-all hover:shadow-md cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-indigo-600 transition-colors mb-1">
                  {t('quests.practiceTrain')}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t('quests.modePracticeDesc')}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-bold text-indigo-600">
                {t('quests.practiceTrain')} →
              </div>
            </button>
          )}

          {allowedModes.includes('test') && (
            <button
              type="button"
              id="pick-test-mode-card"
              onClick={() => onSelectMode('test')}
              className="group p-6 rounded-2xl border-2 border-amber-100 hover:border-amber-500 hover:bg-amber-50/30 text-left transition-all hover:shadow-md cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Award className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-amber-600 transition-colors mb-1">
                  {t('quests.startTest')}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t('quests.modeOfficialDesc')}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-bold text-amber-700">
                {t('quests.startTest')} →
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
