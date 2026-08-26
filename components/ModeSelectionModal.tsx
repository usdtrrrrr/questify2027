'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Award, X, ArrowRight, Zap, CheckCircle2 } from 'lucide-react';

interface ModeSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  levelId: string;
  levelTitle: string;
  allowedModes?: string[];
}

export function ModeSelectionModal({
  isOpen,
  onClose,
  levelId,
  levelTitle,
  allowedModes = ['test', 'train']
}: ModeSelectionModalProps) {
  const router = useRouter();
  const [startingMode, setStartingMode] = React.useState<string | null>(null);

  if (!isOpen) return null;

  const hasTrain = allowedModes.includes('train');
  const hasTest = allowedModes.includes('test');

  const handleSelectMode = async (mode: 'train' | 'test') => {
    try {
      setStartingMode(mode);
      const res = await fetch('/api/quest/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ levelId, mode })
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.attemptId) {
        throw new Error(data.error || 'Failed to initialize quest attempt');
      }

      onClose();
      router.push(`/quest/${encodeURIComponent(levelId)}?attemptId=${data.attemptId}`);
    } catch (err: any) {
      console.error('Error starting attempt:', err);
      alert(err.message || 'Could not start quest attempt. Please try again.');
      setStartingMode(null);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200"
      id="mode-selection-modal-backdrop"
      onClick={onClose}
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
              Mode Selection
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight" id="mode-selection-title">
              {levelTitle || 'Choose Quest Mode'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Select how you would like to experience this assessment.
            </p>
          </div>

          <button
            onClick={onClose}
            id="close-mode-modal-btn"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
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
              onClick={() => handleSelectMode('train')}
              id="select-train-mode-card"
              className="group relative text-left bg-white hover:bg-indigo-50/40 rounded-2xl border-2 border-indigo-100 hover:border-indigo-500 p-6 flex flex-col justify-between transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-indigo-100/80 text-indigo-700 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md uppercase tracking-wider mb-2">
                  Learning &amp; Practice
                </div>
                <h3 className="text-lg font-black text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                  Train Mode
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  Fixed question order with instant feedback and explanations provided after each question to build mastery.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-indigo-600 group-hover:text-indigo-700">
                <span>Start Training</span>
                <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          )}

          {/* Test Mode Card */}
          {hasTest && (
            <button
              onClick={() => handleSelectMode('test')}
              id="select-test-mode-card"
              className="group relative text-left bg-white hover:bg-amber-50/40 rounded-2xl border-2 border-amber-100 hover:border-amber-500 p-6 flex flex-col justify-between transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-amber-100/80 text-amber-800 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:bg-amber-500 group-hover:text-white transition-all shadow-sm">
                  <Award className="w-6 h-6" />
                </div>
                <div className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md uppercase tracking-wider mb-2">
                  Formal Assessment
                </div>
                <h3 className="text-lg font-black text-slate-900 mb-2 group-hover:text-amber-600 transition-colors">
                  Test Mode
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  Shuffled question order with full evaluation, scoring analysis, and results reported at the end.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-amber-700 group-hover:text-amber-800">
                <span>Start Test</span>
                <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 px-6 sm:px-8">
          <span className="flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="w-4 h-4 text-indigo-500" />
            Your progress will be securely saved
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-xl transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
