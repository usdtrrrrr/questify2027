'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Award, X, ArrowRight, Zap, CheckCircle2, Circle } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface ModeSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  testId?: string;
  levelId?: string;
  levelTitle: string;
  allowedModes?: string[];
}

export function ModeSelectionModal({
  isOpen,
  onClose,
  testId: inputTestId,
  levelId: legacyLevelId,
  levelTitle,
  allowedModes = ['test', 'train']
}: ModeSelectionModalProps) {
  const router = useRouter();
  const testId = inputTestId || legacyLevelId || '';
  const { t } = useLanguage();
  const hasTrain = allowedModes.includes('train');
  const hasTest = allowedModes.includes('test');

  const defaultMode: 'train' | 'test' = (hasTrain && !hasTest) ? 'train' : (hasTest && !hasTrain) ? 'test' : 'train';
  const [selectedMode, setSelectedMode] = React.useState<'train' | 'test' | null>(null);
  const [isStarting, setIsStarting] = React.useState(false);

  const activeSelectedMode = selectedMode || defaultMode;

  const handleClose = () => {
    setSelectedMode(null);
    setIsStarting(false);
    onClose();
  };

  if (!isOpen) return null;

  const handleConfirmStart = async () => {
    if (!activeSelectedMode || isStarting) return;

    try {
      setIsStarting(true);
      const res = await fetch('/api/quest/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ testId, levelId: testId, mode: activeSelectedMode })
      });

      let data: any = {};
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        try {
          data = await res.json();
        } catch {
          data = {};
        }
      } else {
        const text = await res.text();
        const cleanMsg = text && !text.trim().startsWith('<') ? text : `Request failed with status ${res.status}`;
        throw new Error(cleanMsg);
      }

      if (!res.ok || !data.success || !data.attemptId) {
        throw new Error(data.error || `Server returned status ${res.status}`);
      }

      handleClose();
      router.push(`/quest/${encodeURIComponent(testId)}?attemptId=${data.attemptId}`);
    } catch (err: any) {
      console.error('Error starting attempt:', err);
      handleClose();
      router.push(`/quest/${encodeURIComponent(testId)}`);
    }
  };

  const confirmButtonLabel = isStarting
    ? t('common.loading')
    : activeSelectedMode === 'train'
    ? t('quests.practiceTrain')
    : activeSelectedMode === 'test'
    ? t('quests.startTest')
    : t('quests.startQuestBtn');

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200"
      id="mode-selection-modal-backdrop"
      onClick={handleClose}
    >
      <div 
        className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
        id="mode-selection-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 sm:p-8 pb-4 sm:pb-6 border-b border-slate-100 flex items-start justify-between relative bg-gradient-to-br from-slate-50 to-indigo-50/30">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-200/80 rounded-full text-indigo-700 text-xs font-bold uppercase tracking-wider mb-2.5">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              {t('quests.chooseModeTitle')}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight" id="mode-selection-title">
              {levelTitle || t('quests.chooseModeTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {t('quests.chooseModeSubtitle')}
            </p>
          </div>

          <button
            onClick={handleClose}
            id="close-mode-modal-btn"
            disabled={isStarting}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Cards Grid */}
        <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-5" id="mode-cards-container">
          {/* Train Mode Card */}
          {hasTrain && (
            <button
              type="button"
              onClick={() => setSelectedMode('train')}
              id="select-train-mode-card"
              className={`group relative text-left rounded-2xl border-2 p-6 flex flex-col justify-between transition-all duration-200 cursor-pointer focus:outline-none ${
                activeSelectedMode === 'train'
                  ? 'bg-indigo-50/70 border-indigo-600 ring-2 ring-indigo-600 shadow-md'
                  : 'bg-white hover:bg-indigo-50/30 border-slate-200 hover:border-indigo-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all shadow-sm ${
                    activeSelectedMode === 'train'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-indigo-100 text-indigo-700 group-hover:scale-105'
                  }`}>
                    <BookOpen className="w-6 h-6" />
                  </div>
                  {activeSelectedMode === 'train' ? (
                    <CheckCircle2 className="w-6 h-6 text-indigo-600 animate-in zoom-in duration-150" />
                  ) : (
                    <Circle className="w-6 h-6 text-slate-300 group-hover:text-indigo-400 transition-colors" />
                  )}
                </div>

                <div className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md uppercase tracking-wider mb-2">
                  {t('quests.modePracticeTitle')}
                </div>
                <h3 className="text-lg font-black text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                  {t('quests.practiceTrain')}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {t('quests.modePracticeDesc')}
                </p>
              </div>

              <div className={`pt-4 border-t flex items-center justify-between text-xs font-bold ${
                activeSelectedMode === 'train'
                  ? 'border-indigo-200 text-indigo-700'
                  : 'border-slate-100 text-slate-500 group-hover:text-indigo-600'
              }`}>
                <span>{activeSelectedMode === 'train' ? t('common.status') : t('common.view')}</span>
                <ArrowRight className={`w-4 h-4 transform transition-transform ${
                  activeSelectedMode === 'train' ? 'translate-x-1' : 'group-hover:translate-x-1'
                }`} />
              </div>
            </button>
          )}

          {/* Test Mode Card */}
          {hasTest && (
            <button
              type="button"
              onClick={() => setSelectedMode('test')}
              id="select-test-mode-card"
              className={`group relative text-left rounded-2xl border-2 p-6 flex flex-col justify-between transition-all duration-200 cursor-pointer focus:outline-none ${
                activeSelectedMode === 'test'
                  ? 'bg-amber-50/70 border-amber-600 ring-2 ring-amber-600 shadow-md'
                  : 'bg-white hover:bg-amber-50/30 border-slate-200 hover:border-amber-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all shadow-sm ${
                    activeSelectedMode === 'test'
                      ? 'bg-amber-600 text-white'
                      : 'bg-amber-100 text-amber-800 group-hover:scale-105'
                  }`}>
                    <Award className="w-6 h-6" />
                  </div>
                  {activeSelectedMode === 'test' ? (
                    <CheckCircle2 className="w-6 h-6 text-amber-600 animate-in zoom-in duration-150" />
                  ) : (
                    <Circle className="w-6 h-6 text-slate-300 group-hover:text-amber-400 transition-colors" />
                  )}
                </div>

                <div className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md uppercase tracking-wider mb-2">
                  {t('quests.modeOfficialTitle')}
                </div>
                <h3 className="text-lg font-black text-slate-900 mb-2 group-hover:text-amber-600 transition-colors">
                  {t('quests.startTest')}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {t('quests.modeOfficialDesc')}
                </p>
              </div>

              <div className={`pt-4 border-t flex items-center justify-between text-xs font-bold ${
                activeSelectedMode === 'test'
                  ? 'border-amber-200 text-amber-800'
                  : 'border-slate-100 text-slate-500 group-hover:text-amber-700'
              }`}>
                <span>{activeSelectedMode === 'test' ? t('common.status') : t('common.view')}</span>
                <ArrowRight className={`w-4 h-4 transform transition-transform ${
                  activeSelectedMode === 'test' ? 'translate-x-1' : 'group-hover:translate-x-1'
                }`} />
              </div>
            </button>
          )}
        </div>

        {/* Footer with Confirm & Cancel buttons */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 px-6 sm:px-8">
          <button
            type="button"
            onClick={handleClose}
            id="cancel-mode-modal-btn"
            disabled={isStarting}
            className="w-full sm:w-auto px-5 py-2.5 font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer text-sm"
          >
            {t('common.cancel')}
          </button>

          <button
            type="button"
            onClick={handleConfirmStart}
            disabled={!selectedMode || isStarting}
            id="confirm-start-quest-btn"
            className={`w-full sm:w-auto px-7 py-3 rounded-xl font-black text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-md cursor-pointer ${
              !selectedMode || isStarting
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                : selectedMode === 'train'
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/30 hover:scale-[1.02]'
                : 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/30 hover:scale-[1.02]'
            }`}
          >
            {isStarting ? (
              <>
                <span>{t('common.loading')}</span>
                <span className="animate-spin text-sm">⏳</span>
              </>
            ) : (
              <>
                <span>{confirmButtonLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

