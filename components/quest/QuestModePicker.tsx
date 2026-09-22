'use client';

import Link from 'next/link';
import { BookOpen, Award, Sparkles, Flame } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface QuestModePickerProps {
  testId?: string;
  testTitle?: string;
  allowedModes: string[];
  onSelectMode: (mode: 'train' | 'test' | 'perfect') => void;
}

export function QuestModePicker({
  testId,
  testTitle,
  allowedModes,
  onSelectMode
}: QuestModePickerProps) {
  const { t } = useLanguage();

  return (
    <div className="w-full max-w-3xl mx-auto self-center flex flex-col my-auto py-8">
      <div className="bg-white rounded-3xl p-8 shadow-xl border-2 border-primary/15 flex flex-col">
        <div className="mb-6">
          <Link href="/quests" className="text-xs font-bold text-primary hover:text-primary transition-colors inline-flex items-center gap-1 mb-4">
            ← {t('questRunner.backToQuests')}
          </Link>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary/10 border border-primary/20 rounded-full text-primary text-xs font-bold uppercase tracking-wider mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            {t('quests.chooseModeTitle')}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-ink tracking-tight">
            {testTitle || testId}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {t('quests.chooseModeSubtitle')}
          </p>
        </div>

        <div className={`grid grid-cols-1 ${allowedModes.length >= 3 ? 'md:grid-cols-3' : 'sm:grid-cols-2'} gap-4`}>
          {allowedModes.includes('train') && (
            <button
              type="button"
              id="pick-train-mode-card"
              onClick={() => onSelectMode('train')}
              className="group p-6 rounded-2xl border-2 border-primary/15 hover:border-primary hover:bg-primary/5 text-left transition-all hover:shadow-md cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-ink group-hover:text-primary transition-colors mb-1">
                  {t('quests.practiceTrain')}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t('quests.modePracticeDesc')}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-bold text-primary">
                {t('quests.practiceTrain')} →
              </div>
            </button>
          )}

          {allowedModes.includes('test') && (
            <button
              type="button"
              id="pick-test-mode-card"
              onClick={() => onSelectMode('test')}
              className="group p-6 rounded-2xl border-2 border-accent/15 hover:border-accent hover:bg-accent/5 text-left transition-all hover:shadow-md cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-accent/10 text-amber-800 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Award className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-ink group-hover:text-accent transition-colors mb-1">
                  {t('quests.startTest')}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t('quests.modeOfficialDesc')}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-bold text-accent">
                {t('quests.startTest')} →
              </div>
            </button>
          )}

          {allowedModes.includes('perfect') && (
            <button
              type="button"
              id="pick-perfect-mode-card"
              onClick={() => onSelectMode('perfect')}
              className="group p-6 rounded-2xl border-2 border-rose-500/20 hover:border-rose-500 hover:bg-rose-500/5 text-left transition-all hover:shadow-md cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Flame className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-ink group-hover:text-rose-600 transition-colors mb-1">
                  {t('quests.startPerfect')}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t('quests.modePerfectDesc')}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-bold text-rose-600">
                {t('quests.startPerfect')} →
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
