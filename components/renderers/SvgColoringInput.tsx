'use client';

import React, { useState, useMemo } from 'react';
import { SvgColoringQuestion } from '@/lib/types';
import { SvgColoringIllustration } from './SvgColoringIllustration';
import { ImageColoringCanvas } from './ImageColoringCanvas';
import { RotateCcw, Trash2, CheckCircle2, AlertTriangle, Sparkles, Paintbrush, Eraser } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface SvgColoringValue {
  coloredPathIds: string[];
  pathColors: Record<string, string>;
  coloredTargets: string[];
  coloredDistractors: string[];
}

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
  const [activeColor, setActiveColor] = useState<string>('#6366F1');
  const [history, setHistory] = useState<{ pathId: string; previousColor: string }[]>([]);

  // Parse current state from prop
  const currentData = useMemo<SvgColoringValue>(() => {
    if (!value) {
      return {
        coloredPathIds: [],
        pathColors: {},
        coloredTargets: [],
        coloredDistractors: []
      };
    }

    if (Array.isArray(value)) {
      const pathColors: Record<string, string> = {};
      const coloredTargets: string[] = [];
      const coloredDistractors: string[] = [];
      
      value.forEach((id: string) => {
        pathColors[id] = '#6366F1';
        if (id.startsWith('robot-') || id.includes('robot') || id.includes('target')) {
          if (!coloredTargets.includes('target-robot')) coloredTargets.push('target-robot');
        } else if (id.startsWith('girl-') || id.includes('girl')) {
          if (!coloredDistractors.includes('distractor-girl')) coloredDistractors.push('distractor-girl');
        } else if (id.startsWith('dog-') || id.includes('dog')) {
          if (!coloredDistractors.includes('distractor-dog')) coloredDistractors.push('distractor-dog');
        }
      });

      return {
        coloredPathIds: value,
        pathColors,
        coloredTargets,
        coloredDistractors
      };
    }

    if (typeof value === 'object' && value !== null) {
      const obj = value as any;
      const pathColors = obj.pathColors && typeof obj.pathColors === 'object' ? obj.pathColors : {};
      const coloredPathIds = Array.isArray(obj.coloredPathIds)
        ? obj.coloredPathIds
        : Object.keys(pathColors).filter(
            id => pathColors[id] && pathColors[id].toLowerCase() !== '#ffffff' && pathColors[id].toLowerCase() !== 'white'
          );

      return {
        coloredPathIds,
        pathColors,
        coloredTargets: Array.isArray(obj.coloredTargets) ? obj.coloredTargets : [],
        coloredDistractors: Array.isArray(obj.coloredDistractors) ? obj.coloredDistractors : []
      };
    }

    return {
      coloredPathIds: [],
      pathColors: {},
      coloredTargets: [],
      coloredDistractors: []
    };
  }, [value]);

  const { pathColors, coloredPathIds } = currentData;

  const handleColorAction = (elementId: string) => {
    if (disabled) return;

    const previousColor = pathColors[elementId] || '#ffffff';
    const newColors = { ...pathColors };

    if (activeColor.toLowerCase() === '#ffffff' || activeColor.toLowerCase() === 'white') {
      delete newColors[elementId];
    } else {
      newColors[elementId] = activeColor;
    }

    // Recalculate colored element IDs
    const newColoredPaths = Object.keys(newColors).filter(
      id => newColors[id] && newColors[id].toLowerCase() !== '#ffffff' && newColors[id].toLowerCase() !== 'white'
    );

    // Recalculate target and distractor groups if applicable
    const newTargets: string[] = [];
    const newDistractors: string[] = [];

    newColoredPaths.forEach(id => {
      if (id.startsWith('robot-') || id.includes('robot') || id.includes('target')) {
        if (!newTargets.includes('target-robot')) newTargets.push('target-robot');
      }
      if (id.startsWith('girl-') || id.includes('girl')) {
        if (!newDistractors.includes('distractor-girl')) newDistractors.push('distractor-girl');
      }
      if (id.startsWith('dog-') || id.includes('dog')) {
        if (!newDistractors.includes('distractor-dog')) newDistractors.push('distractor-dog');
      }
    });

    setHistory(prev => [...prev, { pathId: elementId, previousColor }]);

    onChange({
      coloredPathIds: newColoredPaths,
      pathColors: newColors,
      coloredTargets: newTargets,
      coloredDistractors: newDistractors
    });
  };

  const handleUndo = () => {
    if (disabled || history.length === 0) return;

    const lastAction = history[history.length - 1];
    const newHistory = history.slice(0, -1);
    setHistory(newHistory);

    const newColors = { ...pathColors };
    if (!lastAction.previousColor || lastAction.previousColor === '#ffffff' || lastAction.previousColor === 'white') {
      delete newColors[lastAction.pathId];
    } else {
      newColors[lastAction.pathId] = lastAction.previousColor;
    }

    const newColoredPaths = Object.keys(newColors).filter(
      id => newColors[id] && newColors[id].toLowerCase() !== '#ffffff' && newColors[id].toLowerCase() !== 'white'
    );

    const newTargets: string[] = [];
    const newDistractors: string[] = [];

    newColoredPaths.forEach(id => {
      if (id.startsWith('robot-') || id.includes('robot') || id.includes('target')) {
        if (!newTargets.includes('target-robot')) newTargets.push('target-robot');
      }
      if (id.startsWith('girl-') || id.includes('girl')) {
        if (!newDistractors.includes('distractor-girl')) newDistractors.push('distractor-girl');
      }
      if (id.startsWith('dog-') || id.includes('dog')) {
        if (!newDistractors.includes('distractor-dog')) newDistractors.push('distractor-dog');
      }
    });

    onChange({
      coloredPathIds: newColoredPaths,
      pathColors: newColors,
      coloredTargets: newTargets,
      coloredDistractors: newDistractors
    });
  };

  const handleClearAll = () => {
    if (disabled) return;
    setHistory([]);
    onChange({
      coloredPathIds: [],
      pathColors: {},
      coloredTargets: [],
      coloredDistractors: []
    });
  };

  const totalColoredCount = coloredPathIds.length;
  const isImageBased = Boolean(question.image_url);

  return (
    <div className="flex flex-col gap-5 w-full" id="svg-coloring-container">
      {/* Interactive Tool Palette & Color Swatches */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 bg-white rounded-2xl border-2 border-[#E0E7FF] shadow-sm">
        {/* Active Color Info & Swatches */}
        <div className="flex flex-col gap-2 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Paintbrush className="w-4 h-4 text-[#4F46E5]" />
            <span className="text-xs font-black uppercase tracking-wider text-[#1E1B4B]">
              {t('questions.colorPalette')}
            </span>
            <span className="text-xs font-bold text-[#6366F1]">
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
                      ? 'ring-4 ring-[#4F46E5] ring-offset-2 scale-110 shadow-md'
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
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#475569] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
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
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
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
        <div className="flex items-center gap-2 text-sm text-[#1E1B4B] font-semibold">
          <Sparkles className="w-4 h-4 text-[#F59E0B]" />
          <span>{t('questions.coloringHelp')}</span>
        </div>

        {/* Neutral Counter */}
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className={`px-2.5 py-1 rounded-lg border transition-colors ${
            totalColoredCount > 0
              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
              : 'bg-gray-100 text-gray-500 border-gray-200'
          }`}>
            🎨 {t('questions.sectionsColored', { count: totalColoredCount })}
          </span>
        </div>
      </div>

      {/* Interactive Coloring Canvas: Real Image or Scalable SVG */}
      {isImageBased ? (
        <ImageColoringCanvas
          imageUrl={question.image_url!}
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
            ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#166534]'
            : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
        }`}>
          {evaluation.correct ? (
            <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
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
