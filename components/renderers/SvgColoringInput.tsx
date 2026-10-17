'use client';

import React from 'react';
import { SvgColoringQuestion } from '@/lib/types';
import { SvgColoringIllustration } from './SvgColoringIllustration';
import { ImageColoringCanvas } from './ImageColoringCanvas';
import { RotateCcw, Trash2, CheckCircle2, AlertTriangle, Sparkles, Paintbrush, Eraser, Palette } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useSvgColoring, type SvgColoringValue } from '@/hooks/useSvgColoring';
import { resolveImageSrc } from '@/lib/utils/resolveImageSrc';

export type { SvgColoringValue };

interface SvgColoringInputProps {
  question: SvgColoringQuestion;
  value: unknown;
  onChange: (val: SvgColoringValue | string[]) => void;
  evaluation?: {
    correct: boolean;
    correctAnswer: unknown;
    explanation?: string;
  } | null;
  disabled?: boolean;
}

const COLOR_SWATCHES = [
  { name: 'Indigo Blue', hex: '#6366F1' },
  { name: 'Electric Cyan', hex: '#06B6D4' },
  { name: 'Emerald Green', hex: '#10B981' },
  { name: 'Sunny Amber', hex: '#F59E0B' },
  { name: 'Coral Rose', hex: '#F43F5E' },
  { name: 'Purple Neon', hex: '#A855F7' },
  { name: 'Deep Sapphire', hex: '#3B82F6' },
  { name: 'Tangerine', hex: '#F97316' },
  { name: 'Charcoal', hex: '#334155' },
  { name: 'Eraser (White)', hex: '#FFFFFF', isEraser: true },
];

export function SvgColoringInput({
  question,
  value,
  onChange,
  evaluation,
  disabled = false
}: SvgColoringInputProps) {
  const { t } = useLanguage();

  const {
    activeColor,
    setActiveColor,
    history,
    currentData,
    handleColorAction,
    handleUndo,
    handleClearAll
  } = useSvgColoring({ value, onChange, disabled });

  const { pathColors, coloredPathIds } = currentData;
  const totalColoredCount = coloredPathIds.length;
  const isImageBased = Boolean(question.image_url);

  return (
    <div className="flex flex-col gap-5 w-full" id="svg-coloring-container">
      {/* Interactive Tool Palette & Color Swatches */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 bg-white rounded-2xl border-2 border-slate-200/90 shadow-sm">
        {/* Active Color Info & Swatches */}
        <div className="flex flex-col gap-2 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Paintbrush className="w-4 h-4 text-primary" />
            <span className="text-xs font-black uppercase tracking-wider text-ink">
              {t('questions.colorPalette')}
            </span>
            <span className="text-xs font-bold text-primary">
              {COLOR_SWATCHES.find(s => s.hex.toLowerCase() === activeColor.toLowerCase())?.name || 'Custom'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2" id="coloring-swatches-palette">
            {COLOR_SWATCHES.map(swatch => {
              const isSelected = activeColor.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.name}
                  type="button"
                  onClick={() => !disabled && setActiveColor(swatch.hex)}
                  disabled={disabled}
                  title={swatch.name}
                  aria-label={`Select color ${swatch.name}`}
                  className={`relative w-8 h-8 rounded-full transition-all flex items-center justify-center ${
                    isSelected
                      ? 'ring-4 ring-primary ring-offset-2 scale-110 shadow-md'
                      : 'hover:scale-105 opacity-90 hover:opacity-100'
                  } ${swatch.isEraser ? 'border-2 border-dashed border-gray-400 bg-white' : 'border border-black/10'}`}
                  style={{ backgroundColor: swatch.isEraser ? '#ffffff' : swatch.hex }}
                >
                  {swatch.isEraser && (
                    <Eraser className="w-4 h-4 text-gray-600" />
                  )}
                  {isSelected && !swatch.isEraser && (
                    <span className="w-2 h-2 rounded-full bg-white shadow-xs" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Controls: Undo & Clear All */}
        <div className="flex items-center gap-2 self-end md:self-center">
          <button
            type="button"
            onClick={handleUndo}
            disabled={disabled || history.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-500 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title={t('questions.undo')}
            id="coloring-undo-btn"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('questions.undo')}
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            disabled={disabled || totalColoredCount === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-danger bg-danger/10 hover:bg-danger/20 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title={t('questions.clearAll')}
            id="coloring-clear-btn"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t('questions.clearAll')}
          </button>
        </div>
      </div>

      {/* Neutral Instructions & Clean Counter (No Target/Distractor Leaks) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2 text-sm text-ink font-semibold">
          <Sparkles className="w-4 h-4 text-warning" />
          <span>{t('questions.coloringHelp')}</span>
        </div>

        {/* Neutral Counter */}
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className={`px-2.5 py-1 rounded-lg border transition-colors flex items-center gap-1.5 ${
            totalColoredCount > 0
              ? 'bg-primary/10 text-primary border-primary/20'
              : 'bg-slate-50 text-slate-500 border-slate-200/90'
          }`}>
            <Palette className="w-3.5 h-3.5" />
            <span>{t('questions.sectionsColored', { count: totalColoredCount })}</span>
          </span>
        </div>
      </div>

      {/* Interactive Coloring Canvas: Real Image or Scalable SVG */}
      {isImageBased ? (
        <ImageColoringCanvas
          imageUrl={resolveImageSrc(question.image_url)!}
          zones={question.zones || []}
          pathColors={pathColors}
          onZoneClick={handleColorAction}
          disabled={disabled}
        />
      ) : (
        <SvgColoringIllustration
          pathColors={pathColors}
          onPathClick={(pathId) => handleColorAction(pathId)}
          disabled={disabled}
        />
      )}

      {/* Post-submission Evaluation Feedback (Only when evaluated in Train Mode / Review) */}
      {evaluation && (
        <div className={`p-4 rounded-2xl border-2 flex items-start gap-3 mt-2 ${
          evaluation.correct
            ? 'bg-success/10 border-success/30 text-success'
            : 'bg-danger/10 border-danger/30 text-danger'
        }`}>
          {evaluation.correct ? (
            <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-danger shrink-0 mt-0.5" />
          )}
          <div className="flex flex-col gap-1">
            <span className="font-black text-sm uppercase tracking-wide">
              {evaluation.correct ? t('questions.coloredCorrectly') : t('questions.incorrectColoring')}
            </span>
            <p className="text-xs font-medium opacity-90 leading-relaxed">
              {evaluation.explanation || (
                evaluation.correct
                  ? t('questions.coloredCorrectlyDesc')
                  : t('questions.incorrectColoringDesc')
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
