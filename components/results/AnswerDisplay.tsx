// components/results/AnswerDisplay.tsx — Unified single-column answer review renderer for all question types
'use client';

import React, { useState } from 'react';
import { Check, X, AlertTriangle } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { SvgColoringIllustration } from '@/components/renderers/SvgColoringIllustration';
import { normalizeQuestionType } from '@/lib/question-types';
import { ReviewSubItemRow } from './ReviewSubItemRow';

export interface AnswerDisplayProps {
  question?: Record<string, unknown>;
  questionType?: string;
  userAnswer?: unknown;
  submittedAnswer?: unknown;
  correctAnswer?: unknown;
  options?: Array<Record<string, unknown> | string>;
  statements?: string[];
  zones?: Array<Record<string, unknown>>;
  imageUrl?: string;
  isUserAnswer?: boolean;
  isCorrect?: boolean;
  onlyShowWrong?: boolean;
}

const COLOR_SWATCH_MAP: Record<string, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#eab308',
  orange: '#f97316',
  purple: '#a855f7',
  pink: '#ec4899',
  brown: '#92400e',
  black: '#1e293b',
  white: '#f8fafc',
  gray: '#64748b',
  grey: '#64748b',
  cyan: '#06b6d4',
  teal: '#14b8a6'
};

function getColorHex(colorName: string, palette?: Array<{ name?: string; hex?: string; id?: string }>): string {
  if (!colorName) return '#cbd5e1';
  if (colorName.startsWith('#') || colorName.startsWith('rgb')) return colorName;
  if (Array.isArray(palette)) {
    const found = palette.find(
      (c) =>
        c.name?.toLowerCase() === colorName.toLowerCase() ||
        c.id?.toLowerCase() === colorName.toLowerCase() ||
        c.hex?.toLowerCase() === colorName.toLowerCase()
    );
    if (found?.hex) return found.hex;
  }
  return COLOR_SWATCH_MAP[colorName.toLowerCase()] || colorName;
}

function getColorDisplayLabel(
  colorName: string,
  palette?: Array<{ name?: string; hex?: string; id?: string; label?: string }>,
  uncoloredFallback = 'Chưa tô màu'
): string {
  if (!colorName) return uncoloredFallback;
  if (Array.isArray(palette)) {
    const found = palette.find(
      (c) =>
        c.name?.toLowerCase() === colorName.toLowerCase() ||
        c.id?.toLowerCase() === colorName.toLowerCase() ||
        c.hex?.toLowerCase() === colorName.toLowerCase()
    );
    if (found?.label || found?.name) return String(found.label || found.name);
  }
  return colorName;
}

function isBlankAnswer(ans: unknown): boolean {
  if (ans === null || ans === undefined || ans === '') return true;
  if (typeof ans === 'string') return ans.trim() === '';
  if (Array.isArray(ans) && ans.length === 0) return true;
  if (typeof ans === 'object' && !Array.isArray(ans)) {
    const vals = Object.values(ans as Record<string, unknown>);
    if (vals.length === 0) return true;
    if (vals.every((v) => v === null || v === undefined || v === '')) return true;
  }
  return false;
}

export const AnswerDisplay: React.FC<AnswerDisplayProps> = ({
  question,
  questionType: propQuestionType,
  userAnswer: propUserAnswer,
  submittedAnswer: propSubmittedAnswer,
  correctAnswer: propCorrectAnswer,
  options: propOptions,
  statements: propStatements,
  zones: propZones,
  imageUrl: propImageUrl,
  isCorrect = false,
  onlyShowWrong = false
}) => {
  const { t } = useLanguage();
  const [showCorrectSubItems, setShowCorrectSubItems] = useState(false);

  const qObj = (question || {}) as Record<string, unknown>;
  const qContent = (qObj.content || {}) as Record<string, unknown>;

  const rawType = String(
    propQuestionType ||
      qObj.questionType ||
      qObj.question_type ||
      qObj.type ||
      'single_choice'
  );
  const qType = normalizeQuestionType(rawType);

  const userAns =
    propSubmittedAnswer !== undefined
      ? propSubmittedAnswer
      : propUserAnswer !== undefined
      ? propUserAnswer
      : qObj.submittedAnswer;

  const correctAns =
    propCorrectAnswer !== undefined
      ? propCorrectAnswer
      : qObj.correctAnswer ??
        qObj.correct_answer ??
        qContent.correctAnswer ??
        qContent.correctOption;

  const emptyUser = isBlankAnswer(userAns);

  // 1. Single Choice / Multiple Choice / Drag & Drop Classification
  if (
    qType === 'single_choice' ||
    qType === 'multiple_choice' ||
    qType === 'drag_drop_classification'
  ) {
    const options = (propOptions ||
      qObj.options ||
      qContent.options ||
      []) as Array<Record<string, unknown> | string>;

    const formatChoiceValue = (val: unknown): string => {
      if (isBlankAnswer(val)) return t('results.noAnswer');
      if (Array.isArray(val)) {
        return val
          .map((item) => {
            if (typeof item === 'object' && item !== null) {
              const obj = item as Record<string, unknown>;
              if ('itemId' in obj && 'correctZone' in obj) {
                return `${String(obj.itemId)} → ${String(obj.correctZone)}`;
              }
              return String(obj.text ?? obj.label ?? obj.id ?? JSON.stringify(obj));
            }
            return String(item);
          })
          .join(', ');
      }
      if (typeof val === 'object' && val !== null) {
        return Object.entries(val as Record<string, unknown>)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`)
          .join(' | ');
      }
      if (Array.isArray(options) && options.length > 0) {
        const matched = options.find((o, idx) => {
          if (typeof o === 'object' && o !== null) {
            return (
              String(o.id ?? idx) === String(val) ||
              String(o.text ?? o.label ?? '') === String(val)
            );
          }
          return String(o) === String(val);
        });
        if (matched) {
          return typeof matched === 'object' && matched !== null
            ? String(matched.text ?? matched.label ?? matched.id ?? val)
            : String(matched);
        }
      }
      return String(val);
    };

    const userText = emptyUser ? t('results.noAnswer') : formatChoiceValue(userAns);
    const correctText = formatChoiceValue(correctAns);

    if (isCorrect) {
      if (onlyShowWrong) {
        return (
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
            <span>{userText}</span>
          </div>
        );
      }
      return (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs">
          <span className="font-bold text-emerald-800 dark:text-emerald-200 break-words">
            {userText}
          </span>
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500 text-white shrink-0">
            <Check className="w-3 h-3 stroke-[3]" />
          </span>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-1.5 px-3.5 py-3 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/50 dark:bg-rose-950/25 text-xs">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="font-semibold text-rose-700 dark:text-rose-300 break-words">
              {t('results.youPrefix')} {userText} ✗
            </div>
            <div className="font-bold text-emerald-700 dark:text-emerald-400 break-words">
              {t('results.answerPrefix')} {correctText}
            </div>
          </div>
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-rose-500 text-white shrink-0 mt-0.5">
            <X className="w-3 h-3 stroke-[3]" />
          </span>
        </div>
      </div>
    );
  }

  // 2. Matching: Single-column using ReviewSubItemRow (each item 1 line; correct shows tick; wrong shows user choice + subline "Đáp án: ...")
  if (qType === 'matching') {
    const rawPairs = (qObj.matching_pairs || qContent.pairs || qObj.pairs || []) as Array<
      Record<string, unknown>
    >;
    const correctList = Array.isArray(correctAns) ? correctAns.map((v) => String(v)) : [];
    const userList = Array.isArray(userAns) ? userAns.map((v) => String(v)) : [];

    // Parse "sideA|sideB" or "left -> right" pairs from correctList & userList
    const parsePairList = (list: string[]): Array<{ left: string; right: string }> =>
      list.map((entry, idx) => {
        if (entry.includes('|')) {
          const [l, ...rest] = entry.split('|');
          return { left: l.trim(), right: rest.join('|').trim() };
        }
        if (entry.includes('->')) {
          const [l, ...rest] = entry.split('->');
          return { left: l.trim(), right: rest.join('->').trim() };
        }
        return { left: `#${idx + 1}`, right: entry.trim() };
      });

    const parsedCorrect =
      rawPairs.length > 0
        ? rawPairs.map((p, idx) => ({
            left: String(p.sideA ?? p.left ?? p.term ?? p.prompt ?? `#${idx + 1}`),
            right: String(p.sideB ?? p.right ?? p.definition ?? p.target ?? '')
          }))
        : parsePairList(correctList);

    const userMap = new Map<string, string>();
    if (Array.isArray(userAns)) {
      parsePairList(userList).forEach((p, idx) => {
        userMap.set(p.left.toLowerCase(), p.right);
        userMap.set(String(idx), p.right);
      });
    } else if (typeof userAns === 'object' && userAns !== null) {
      Object.entries(userAns as Record<string, unknown>).forEach(([k, v]) => {
        userMap.set(k.toLowerCase(), v === null || v === undefined ? '' : String(v));
      });
    }

    const rows = parsedCorrect.map((pair, idx) => {
      const userRight =
        userMap.get(pair.left.toLowerCase()) ??
        userMap.get(String(idx)) ??
        '';
      const rowCorrect =
        Boolean(userRight) && userRight.trim().toLowerCase() === pair.right.trim().toLowerCase();

      return {
        key: `${idx}-${pair.left}`,
        indexLabel: idx + 1,
        prompt: pair.left,
        userAnswerText: userRight ? `→ ${userRight}` : t('results.notMatched'),
        correctAnswerText: pair.right,
        isCorrect: rowCorrect
      };
    });

    const wrongRows = rows.filter((r) => !r.isCorrect);
    const correctRows = rows.filter((r) => r.isCorrect);
    const collapseCorrect =
      onlyShowWrong || (!showCorrectSubItems && wrongRows.length > 0 && correctRows.length > 0);
    const visibleRows = collapseCorrect ? wrongRows : rows;

    return (
      <div className="space-y-1.5">
        {visibleRows.map((row) => (
          <ReviewSubItemRow
            key={row.key}
            indexLabel={row.indexLabel}
            prompt={row.prompt}
            isCorrect={row.isCorrect}
            userAnswerText={row.userAnswerText}
            correctAnswerText={row.correctAnswerText}
            variant="stacked"
          />
        ))}
        {!onlyShowWrong && wrongRows.length > 0 && correctRows.length > 0 && (
          <button
            type="button"
            onClick={() => setShowCorrectSubItems((prev) => !prev)}
            className="text-[11px] font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {showCorrectSubItems
              ? t('results.onlyShowMistakes')
              : t('results.correctItemsCollapsed', { count: correctRows.length })}
          </button>
        )}
        {onlyShowWrong && wrongRows.length === 0 && (
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 px-2 py-1">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
            <span>{t('results.allItemsCorrect')}</span>
          </div>
        )}
      </div>
    );
  }

  // 3. Matrix Choice & Multiple True/False: Single-column using ReviewSubItemRow with "Bạn: Đúng ✗ → Đáp án: Sai"
  if (qType === 'matrix_choice' || qType === 'multiple_true_false') {
    const rawStatements = (propStatements ||
      qObj.statements ||
      qContent.rows ||
      qContent.statements ||
      []) as Array<Record<string, unknown> | string>;
    const correctList = Array.isArray(correctAns) ? correctAns : [];

    const normalizeTFLabel = (val: unknown): string => {
      if (val === null || val === undefined || val === '') return t('results.notSelected');
      const s = String(val).trim();
      if (s.includes('|')) {
        const parts = s.split('|');
        return normalizeTFLabel(parts[parts.length - 1]);
      }
      const lower = s.toLowerCase();
      if (lower === 'true' || lower === 'đúng') return t('results.trueLabel');
      if (lower === 'false' || lower === 'sai') return t('results.falseLabel');
      return s;
    };

    const userByStmt = new Map<string, string>();
    const userByIdx: string[] = [];

    if (Array.isArray(userAns)) {
      userAns.forEach((entry, idx) => {
        const s = String(entry ?? '');
        if (s.includes('|')) {
          const [stmt, ...rest] = s.split('|');
          userByStmt.set(stmt.trim().toLowerCase(), rest.join('|').trim());
          userByIdx[idx] = rest.join('|').trim();
        } else {
          userByIdx[idx] = s.trim();
        }
      });
    } else if (typeof userAns === 'object' && userAns !== null) {
      Object.entries(userAns as Record<string, unknown>).forEach(([k, v]) => {
        userByStmt.set(k.trim().toLowerCase(), v === null || v === undefined ? '' : String(v).trim());
      });
    }

    const count = Math.max(rawStatements.length, correctList.length);
    const rows = Array.from({ length: count }, (_, idx) => {
      const rawStmt = rawStatements[idx];
      const stmtText =
        typeof rawStmt === 'object' && rawStmt !== null
          ? String(rawStmt.text ?? rawStmt.statement ?? rawStmt.label ?? `#${idx + 1}`)
          : rawStmt
          ? String(rawStmt)
          : `#${idx + 1}`;

      const expectedRaw = correctList[idx];
      const userRaw =
        userByStmt.get(stmtText.trim().toLowerCase()) ??
        userByStmt.get(String(idx)) ??
        userByIdx[idx] ??
        '';

      const userLabel = normalizeTFLabel(userRaw);
      const expectedLabel = normalizeTFLabel(expectedRaw);

      const isRowCorrect =
        Boolean(userRaw) &&
        (String(userRaw).trim().toLowerCase() === String(expectedRaw ?? '').trim().toLowerCase() ||
          userLabel.toLowerCase() === expectedLabel.toLowerCase());

      return {
        key: `stmt-${idx}`,
        indexLabel: idx + 1,
        prompt: stmtText,
        userAnswerText: userLabel,
        correctAnswerText: expectedLabel,
        isCorrect: isRowCorrect
      };
    });

    const wrongRows = rows.filter((r) => !r.isCorrect);
    const correctRows = rows.filter((r) => r.isCorrect);
    const collapseCorrect =
      onlyShowWrong || (!showCorrectSubItems && wrongRows.length > 0 && correctRows.length > 0);
    const visibleRows = collapseCorrect ? wrongRows : rows;

    return (
      <div className="space-y-1.5">
        {visibleRows.map((row) => (
          <ReviewSubItemRow
            key={row.key}
            indexLabel={row.indexLabel}
            prompt={row.prompt}
            isCorrect={row.isCorrect}
            userAnswerText={row.userAnswerText}
            correctAnswerText={row.correctAnswerText}
            variant="inline-arrow"
          />
        ))}
        {!onlyShowWrong && wrongRows.length > 0 && correctRows.length > 0 && (
          <button
            type="button"
            onClick={() => setShowCorrectSubItems((prev) => !prev)}
            className="text-[11px] font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {showCorrectSubItems
              ? t('results.onlyShowMistakes')
              : t('results.correctItemsCollapsed', { count: correctRows.length })}
          </button>
        )}
        {onlyShowWrong && wrongRows.length === 0 && (
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 px-2 py-1">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
            <span>{t('results.allItemsCorrect')}</span>
          </div>
        )}
      </div>
    );
  }

  // 4. Hotspot: ONE image with 3-color overlay (solid green = selected right, solid red = selected wrong, dashed green = missed), 3-color legend, semantic labels, NO text chip lists
  if (qType === 'hotspot') {
    const resolvedImageUrl = String(
      propImageUrl ||
        qObj.imageUrl ||
        qObj.image_url ||
        qContent.imageUrl ||
        qContent.image ||
        ''
    );
    const zones = (propZones || qObj.zones || qContent.zones || []) as Array<Record<string, unknown>>;

    const correctZoneSet = new Set<string>(
      (Array.isArray(correctAns) ? correctAns : [correctAns])
        .filter((v) => v !== null && v !== undefined && v !== '')
        .map((v) => String(v))
    );
    zones.forEach((z, idx) => {
      if (z.isCorrect === true) {
        correctZoneSet.add(String(z.id ?? idx));
      }
    });

    const userZoneSet = new Set<string>();
    if (Array.isArray(userAns)) {
      userAns.forEach((v) => {
        if (v !== null && v !== undefined && v !== '') userZoneSet.add(String(v));
      });
    } else if (typeof userAns === 'string' || typeof userAns === 'number') {
      if (String(userAns) !== '') userZoneSet.add(String(userAns));
    } else if (typeof userAns === 'object' && userAns !== null) {
      const obj = userAns as Record<string, unknown>;
      if (Array.isArray(obj.selectedZoneIds)) {
        obj.selectedZoneIds.forEach((v) => userZoneSet.add(String(v)));
      }
    }

    return (
      <div className="space-y-3">
        {/* 3-Color Legend */}
        <div className="flex flex-wrap items-center gap-4 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded border-2 border-emerald-600 bg-emerald-500/30 inline-block shrink-0" />
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {t('results.hotspotLegendCorrect')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded border-2 border-rose-600 bg-rose-500/30 inline-block shrink-0" />
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {t('results.hotspotLegendWrong')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded border-2 border-dashed border-emerald-600 bg-emerald-500/10 inline-block shrink-0" />
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {t('results.hotspotLegendMissed')}
            </span>
          </div>
        </div>

        {/* Single Image with Overlaid Boxes & Semantic Labels */}
        {resolvedImageUrl && (
          <div className="relative inline-block w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900/5">
            <img
              src={resolvedImageUrl}
              alt="Hotspot review"
              className="w-full h-auto block select-none"
            />

            {zones.map((zone, idx) => {
              const zoneId = String(zone.id ?? idx);
              const isTarget = correctZoneSet.has(zoneId);
              const isSelected = userZoneSet.has(zoneId);

              type ZoneVisualState = 'correct' | 'wrong' | 'missed' | 'neutral';
              let state: ZoneVisualState = 'neutral';
              if (isSelected && isTarget) state = 'correct';
              else if (isSelected && !isTarget) state = 'wrong';
              else if (!isSelected && isTarget) state = 'missed';

              if (onlyShowWrong && state === 'neutral') return null;

              const x = Number(zone.x ?? 0);
              const y = Number(zone.y ?? 0);
              const width = Number(zone.width ?? 12);
              const height = Number(zone.height ?? 12);
              const zoneName = String(zone.label || zone.name || `#${idx + 1}`);

              let boxClasses =
                'border border-slate-400/50 bg-slate-500/10 text-slate-700';
              let badgeClasses = 'bg-slate-800/80 text-white';
              let semanticStatusLabel = '';

              if (state === 'correct') {
                boxClasses =
                  'border-2 border-solid border-emerald-500 bg-emerald-500/25 shadow-[0_0_0_2px_rgba(16,185,129,0.25)]';
                badgeClasses = 'bg-emerald-600 text-white';
                semanticStatusLabel = `${zoneName} • ${t('results.hotspotTagCorrect')}`;
              } else if (state === 'wrong') {
                boxClasses =
                  'border-2 border-solid border-rose-500 bg-rose-500/25 shadow-[0_0_0_2px_rgba(244,63,94,0.25)]';
                badgeClasses = 'bg-rose-600 text-white';
                semanticStatusLabel = `${zoneName} • ${t('results.hotspotTagWrong')}`;
              } else if (state === 'missed') {
                boxClasses =
                  'border-2 border-dashed border-emerald-500 bg-emerald-500/15';
                badgeClasses = 'bg-emerald-700 text-white border border-dashed border-emerald-300';
                semanticStatusLabel = `${zoneName} • ${t('results.hotspotTagMissed')}`;
              }

              return (
                <div
                  key={zoneId}
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    width: `${width}%`,
                    height: `${height}%`
                  }}
                  className={`absolute rounded-lg transition-all pointer-events-none flex items-start justify-start p-1 ${boxClasses}`}
                >
                  {state !== 'neutral' && (
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold leading-none shadow-sm whitespace-nowrap ${badgeClasses}`}
                    >
                      {state === 'correct' && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      {state === 'wrong' && <X className="w-2.5 h-2.5 stroke-[3]" />}
                      {semanticStatusLabel}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // 5. Ordering: ONE single list, wrong items show their correct position
  if (qType === 'ordering') {
    const expectedSequence: string[] = Array.isArray(correctAns)
      ? correctAns.map((v) => String(v))
      : [];
    const userSequence: string[] = Array.isArray(userAns)
      ? userAns.map((v) => String(v))
      : [];

    const totalLen = Math.max(expectedSequence.length, userSequence.length);
    const rows = Array.from({ length: totalLen }, (_, idx) => {
      const userItemText = userSequence[idx] || t('results.noAnswer');
      const expectedAtPos = expectedSequence[idx] || '';
      const isPosCorrect =
        Boolean(userSequence[idx]) && userItemText.trim() === expectedAtPos.trim();

      const truePosIndex = expectedSequence.findIndex(
        (exp) => exp.trim() === userItemText.trim()
      );

      const correctHint =
        truePosIndex >= 0
          ? `${t('results.correctPositionLabel', { pos: truePosIndex + 1 })} (${t(
              'results.stepOrder',
              { step: idx + 1 }
            )}: ${expectedAtPos})`
          : expectedAtPos;

      return {
        key: `order-${idx}`,
        indexLabel: idx + 1,
        prompt: t('results.stepOrder', { step: idx + 1 }),
        userAnswerText: userItemText,
        correctAnswerText: correctHint,
        isCorrect: isPosCorrect
      };
    });

    const wrongRows = rows.filter((r) => !r.isCorrect);
    const correctRows = rows.filter((r) => r.isCorrect);
    const collapseCorrect =
      onlyShowWrong || (!showCorrectSubItems && wrongRows.length > 0 && correctRows.length > 0);
    const visibleRows = collapseCorrect ? wrongRows : rows;

    return (
      <div className="space-y-1.5">
        {visibleRows.map((row) => (
          <ReviewSubItemRow
            key={row.key}
            indexLabel={row.indexLabel}
            prompt={row.prompt}
            isCorrect={row.isCorrect}
            userAnswerText={row.userAnswerText}
            correctAnswerText={row.correctAnswerText}
            variant="stacked"
          />
        ))}
        {!onlyShowWrong && wrongRows.length > 0 && correctRows.length > 0 && (
          <button
            type="button"
            onClick={() => setShowCorrectSubItems((prev) => !prev)}
            className="text-[11px] font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {showCorrectSubItems
              ? t('results.onlyShowMistakes')
              : t('results.correctItemsCollapsed', { count: correctRows.length })}
          </button>
        )}
      </div>
    );
  }

  // 6. SVG Coloring: ONE illustration figure highlighting wrong regions + single-column status list
  if (qType === 'svg_coloring') {
    const zones = (propZones || qObj.zones || qContent.zones || []) as Array<Record<string, unknown>>;
    const resolvedImageUrl = String(
      propImageUrl || qObj.imageUrl || qObj.image_url || qContent.imageUrl || ''
    );

    const userColorsMap: Record<string, string> = {};
    if (Array.isArray(userAns)) {
      userAns.forEach((id) => {
        userColorsMap[String(id)] = '#6366F1';
      });
    } else if (typeof userAns === 'object' && userAns !== null) {
      const obj = userAns as Record<string, unknown>;
      const pathColors = (obj.pathColors || obj.regionColors || obj) as Record<string, unknown>;
      Object.entries(pathColors).forEach(([k, v]) => {
        if (
          k !== 'coloredPathIds' &&
          k !== 'coloredTargets' &&
          k !== 'coloredDistractors' &&
          typeof v === 'string' &&
          v.trim() !== ''
        ) {
          userColorsMap[k] = v.trim();
        }
      });
      if (Array.isArray(obj.coloredPathIds)) {
        obj.coloredPathIds.forEach((id) => {
          const s = String(id);
          if (!userColorsMap[s]) userColorsMap[s] = '#6366F1';
        });
      }
    }

    const regionRows =
      zones.length > 0
        ? zones.map((z, idx) => {
            const zId = String(z.id ?? idx);
            const zLabel = String(z.label ?? z.name ?? zId);
            const expectedCol = String(
              z.correctColor ?? (z.isCorrect ? '#6366F1' : '')
            );
            const userCol = userColorsMap[zId] || '';
            const isZoneCorrect = z.correctColor
              ? userCol.toLowerCase() === expectedCol.toLowerCase()
              : Boolean(z.isCorrect) === Boolean(userCol);

            return {
              id: zId,
              label: zLabel,
              userHex: userCol ? getColorHex(userCol) : '',
              expectedHex: expectedCol ? getColorHex(expectedCol) : '#e2e8f0',
              userColorName: getColorDisplayLabel(userCol, undefined, t('results.uncoloredLabel')),
              expectedColorName: expectedCol
                ? getColorDisplayLabel(expectedCol, undefined, t('results.uncoloredLabel'))
                : t('results.uncoloredLabel'),
              isCorrect: isZoneCorrect
            };
          })
        : [];

    const wrongRegions = regionRows.filter((r) => !r.isCorrect);
    const visibleRegions = onlyShowWrong ? wrongRegions : regionRows;

    return (
      <div className="space-y-3">
        {/* Single Illustration Figure */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 flex flex-col items-center">
          <div className="w-full max-w-md">
            <SvgColoringIllustration
              pathColors={userColorsMap}
              onPathClick={() => {}}
              disabled={true}
            />
          </div>

          {wrongRegions.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              {wrongRegions.map((wr) => (
                <span
                  key={wr.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-300 dark:border-rose-800"
                >
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>{wr.label}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Single-Column Region Review List */}
        {visibleRegions.length > 0 && (
          <div className="space-y-1.5">
            {visibleRegions.map((reg, idx) => (
              <ReviewSubItemRow
                key={reg.id}
                indexLabel={idx + 1}
                prompt={reg.label}
                isCorrect={reg.isCorrect}
                userAnswerText={
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600 inline-block shrink-0"
                      style={{ backgroundColor: reg.userHex || '#e2e8f0' }}
                    />
                    <span>{reg.userColorName}</span>
                  </span>
                }
                correctAnswerText={
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600 inline-block shrink-0"
                      style={{ backgroundColor: reg.expectedHex }}
                    />
                    <span>{reg.expectedColorName}</span>
                  </span>
                }
                variant="inline-arrow"
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
};
