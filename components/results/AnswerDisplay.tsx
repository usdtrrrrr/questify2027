// components/results/AnswerDisplay.tsx — Unified single-column answer review renderer for all question types
'use client';

import React, { useState } from 'react';
import { Check, X, AlertTriangle, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { resolveImageSrc } from '@/lib/utils/resolveImageSrc';
import { QuestionImageFallback } from '@/components/ui/QuestionImageFallback';
import { SvgColoringIllustration } from '@/components/renderers/SvgColoringIllustration';
import { ReviewSubItemRow } from './ReviewSubItemRow';

export interface AnswerDisplayProps {
  question: any;
  answerData: unknown;
  isYourAnswer?: boolean;
  isCorrect?: boolean;
  isSkipped?: boolean;
  correctAnswerData?: unknown;
  onlyShowWrong?: boolean;
}

function isImageUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const clean = url.trim().toLowerCase();
  return (
    clean.startsWith('http://') ||
    clean.startsWith('https://') ||
    clean.startsWith('/uploads/') ||
    clean.startsWith('data:image/') ||
    clean.endsWith('.png') ||
    clean.endsWith('.jpg') ||
    clean.endsWith('.jpeg') ||
    clean.endsWith('.svg') ||
    clean.endsWith('.webp') ||
    clean.endsWith('.gif')
  );
}

function SafeReviewImage({
  src,
  alt = 'Review image',
  className = ''
}: {
  src: string;
  alt?: string;
  className?: string;
}): React.ReactElement {
  const [hasError, setHasError] = useState(false);
  const resolved = resolveImageSrc(src);

  if (hasError) {
    return <QuestionImageFallback compact className={className} />;
  }

  return (
    <img
      src={resolved}
      alt={alt}
      onError={() => setHasError(true)}
      className={className}
    />
  );
}

function HotspotReviewCanvas({
  imageUrl,
  zones,
  correctZoneIds,
  selectedZoneIds,
  onlyShowWrong = false
}: {
  imageUrl: string;
  zones: any[];
  correctZoneIds: string[];
  selectedZoneIds: string[];
  onlyShowWrong?: boolean;
}): React.ReactElement {
  const { t } = useLanguage();
  const [hasError, setHasError] = useState(false);
  const resolvedUrl = resolveImageSrc(imageUrl);

  if (hasError) {
    return <QuestionImageFallback className="my-4" />;
  }

  return (
    <div className="flex flex-col gap-3" id="hotspot-single-review">
      <div className="relative w-fit max-w-full mx-auto rounded-2xl border border-slate-200 overflow-hidden bg-slate-100 shadow-2xs">
        <img
          src={resolvedUrl}
          alt="Hotspot review"
          onError={() => setHasError(true)}
          className="w-auto max-w-full max-h-[380px] object-contain block mx-auto pointer-events-none select-none"
          draggable={false}
        />
        {zones.map((zone) => {
          const zId = String(zone.id).trim();
          const isZoneCorrect = correctZoneIds.includes(zId) || Boolean(zone.isCorrect);
          const isSelectedByUser = selectedZoneIds.includes(zId);
          const zoneName = zone.label && String(zone.label).trim() !== zId ? String(zone.label).trim() : '';

          // 1. Selected & Correct -> Solid green frame
          if (isZoneCorrect && isSelectedByUser) {
            if (onlyShowWrong) return null;
            const tag = zoneName
              ? `✓ ${t('results.hotspotTagCorrect')}: ${zoneName}`
              : `✓ ${t('results.hotspotTagCorrect')}`;
            return (
              <div
                key={zone.id}
                className="absolute rounded-lg border-3 border-solid border-emerald-600 bg-emerald-500/25 z-20 ring-2 ring-emerald-300/80 flex items-start justify-start p-1 pointer-events-none"
                style={{
                  left: `${zone.x}%`,
                  top: `${zone.y}%`,
                  width: `${zone.width}%`,
                  height: `${zone.height}%`
                }}
              >
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-600 text-white shadow-xs leading-none">
                  {tag}
                </span>
              </div>
            );
          }

          // 2. Selected & Wrong -> Solid red frame
          if (!isZoneCorrect && isSelectedByUser) {
            const tag = zoneName
              ? `✗ ${t('results.hotspotTagWrong')}: ${zoneName}`
              : `✗ ${t('results.hotspotTagWrong')}`;
            return (
              <div
                key={zone.id}
                className="absolute rounded-lg border-3 border-solid border-rose-600 bg-rose-500/30 z-20 ring-2 ring-rose-300/80 flex items-start justify-start p-1 pointer-events-none"
                style={{
                  left: `${zone.x}%`,
                  top: `${zone.y}%`,
                  width: `${zone.width}%`,
                  height: `${zone.height}%`
                }}
              >
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-rose-600 text-white shadow-xs leading-none">
                  {tag}
                </span>
              </div>
            );
          }

          // 3. Not selected & Correct (Missed) -> Dashed green frame
          if (isZoneCorrect && !isSelectedByUser) {
            const tag = zoneName
              ? `${t('results.hotspotTagMissed')}: ${zoneName}`
              : t('results.hotspotTagMissed');
            return (
              <div
                key={zone.id}
                className="absolute rounded-lg border-3 border-dashed border-emerald-600 bg-emerald-500/15 z-10 flex items-start justify-start p-1 pointer-events-none"
                style={{
                  left: `${zone.x}%`,
                  top: `${zone.y}%`,
                  width: `${zone.width}%`,
                  height: `${zone.height}%`
                }}
              >
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-700 text-white shadow-xs leading-none">
                  {tag}
                </span>
              </div>
            );
          }

          return null;
        })}
      </div>

      {/* 3-Color Legend */}
      <div
        id="hotspot-review-legend"
        className="flex flex-wrap items-center justify-center gap-4 px-3 py-2 rounded-xl bg-white border border-slate-200/80 text-xs font-semibold text-slate-700"
      >
        <div className="inline-flex items-center gap-1.5">
          <span className="w-4 h-3 rounded-xs border-2 border-solid border-emerald-600 bg-emerald-500/25 inline-block" />
          <span>{t('results.hotspotLegendCorrect')}</span>
        </div>
        <div className="inline-flex items-center gap-1.5">
          <span className="w-4 h-3 rounded-xs border-2 border-solid border-rose-600 bg-rose-500/30 inline-block" />
          <span>{t('results.hotspotLegendWrong')}</span>
        </div>
        <div className="inline-flex items-center gap-1.5">
          <span className="w-4 h-3 rounded-xs border-2 border-dashed border-emerald-600 bg-emerald-500/15 inline-block" />
          <span>{t('results.hotspotLegendMissed')}</span>
        </div>
      </div>
    </div>
  );
}

export function AnswerDisplay({
  question,
  answerData,
  isCorrect = false,
  isSkipped = false,
  correctAnswerData,
  onlyShowWrong = false
}: AnswerDisplayProps): React.ReactElement {
  const { t, locale } = useLanguage();
  const qType = (question?.questionType || question?.question_type || '').toLowerCase();

  const resolvedCorrectData =
    correctAnswerData !== undefined ? correctAnswerData : question?.correctAnswer ?? question?.correct_answer;

  // 1. HOTSPOT QUESTION TYPE (Single image + 3-color legend, no text chip lists)
  if (qType === 'hotspot') {
    const rawImage = question?.imageUrl || question?.image_url || question?.image;
    const imageUrl = resolveImageSrc(rawImage);
    const zones: any[] = Array.isArray(question?.zones) ? question.zones : [];

    const selectedZoneIds: string[] = Array.isArray(answerData)
      ? answerData.map((v) => String(v).trim())
      : answerData
      ? [String(answerData).trim()]
      : [];

    const correctZoneIds: string[] = Array.isArray(resolvedCorrectData)
      ? resolvedCorrectData.map((v) => String(v).trim())
      : zones.filter((z) => z.isCorrect).map((z) => String(z.id).trim());

    if (!imageUrl) {
      return <span className="italic text-slate-500">{t('results.unansweredLabel')}</span>;
    }

    return (
      <HotspotReviewCanvas
        imageUrl={imageUrl}
        zones={zones}
        correctZoneIds={correctZoneIds}
        selectedZoneIds={selectedZoneIds}
        onlyShowWrong={onlyShowWrong}
      />
    );
  }

  // 2. ORDERING QUESTION TYPE (Single list, wrong rows show correct position)
  if (qType === 'ordering') {
    const correctArr: string[] = Array.isArray(resolvedCorrectData)
      ? resolvedCorrectData.map(String)
      : [];
    const submittedArr: string[] =
      Array.isArray(answerData) && answerData.length > 0 ? answerData.map(String) : [];

    const baseList = submittedArr.length > 0 ? submittedArr : correctArr;

    const rows = baseList.map((item, idx) => {
      const itemStr = String(item);
      const expectedAtPos = correctArr[idx] !== undefined ? String(correctArr[idx]) : '';
      const isRowCorrect =
        !isSkipped &&
        submittedArr.length > 0 &&
        itemStr.trim().toLowerCase() === expectedAtPos.trim().toLowerCase();

      const trueIdx = correctArr.findIndex(
        (c) => String(c).trim().toLowerCase() === itemStr.trim().toLowerCase()
      );
      const correctPos = trueIdx >= 0 ? trueIdx + 1 : idx + 1;

      return {
        idx,
        itemStr,
        expectedAtPos,
        isRowCorrect,
        correctPos
      };
    });

    const visibleRows = onlyShowWrong ? rows.filter((r) => !r.isRowCorrect) : rows;
    const hiddenCount = rows.length - visibleRows.length;

    return (
      <div className="space-y-2" id="ordering-single-review-list">
        {visibleRows.map((row) => (
          <ReviewSubItemRow
            key={row.idx}
            isCorrect={row.isRowCorrect}
            leadingBadge={
              <span
                className={`w-6 h-6 rounded-full font-black text-xs flex items-center justify-center shrink-0 ${
                  row.isRowCorrect
                    ? 'bg-emerald-600 text-white'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {row.idx + 1}
              </span>
            }
            label={
              submittedArr.length > 0 ? (
                row.itemStr
              ) : (
                <span className="italic text-slate-500">{t('results.unansweredLabel')}</span>
              )
            }
            correctAnswerNode={
              !row.isRowCorrect ? (
                <span>
                  {submittedArr.length > 0 && (
                    <>
                      {t('results.orderingCorrectPos', { pos: row.correctPos })}
                      {' · '}
                    </>
                  )}
                  {t('results.orderingExpectedAtPos', {
                    pos: row.idx + 1,
                    item: row.expectedAtPos
                  })}
                </span>
              ) : undefined
            }
          />
        ))}
        {hiddenCount > 0 && (
          <div className="text-xs font-semibold text-slate-400 px-2">
            {t('results.hiddenCorrectItems', { count: hiddenCount })}
          </div>
        )}
      </div>
    );
  }

  // 3. MATCHING QUESTION TYPE (Single column using ReviewSubItemRow)
  if (qType === 'matching') {
    const correctArr: string[] = Array.isArray(resolvedCorrectData)
      ? resolvedCorrectData.map(String)
      : Array.isArray(question?.matching_pairs)
      ? question.matching_pairs.map((p: any) => `${p.sideA || p.term}|${p.sideB || p.definition}`)
      : [];

    const correctMap = new Map<string, { term: string; def: string }>();
    correctArr.forEach((item) => {
      const [tKey, ...rest] = String(item).split('|');
      if (tKey) {
        correctMap.set(tKey.trim().toLowerCase(), {
          term: tKey.trim(),
          def: rest.join('|').trim()
        });
      }
    });

    const submittedArr: string[] = Array.isArray(answerData) ? answerData.map(String) : [];
    const submittedMap = new Map<string, string>();
    submittedArr.forEach((item) => {
      const [tKey, ...rest] = String(item).split('|');
      if (tKey) {
        submittedMap.set(tKey.trim().toLowerCase(), rest.join('|').trim());
      }
    });

    const entries =
      correctMap.size > 0
        ? Array.from(correctMap.entries()).map(([key, val]) => ({
            term: val.term,
            expectedDef: val.def,
            submittedDef: submittedMap.get(key) ?? ''
          }))
        : submittedArr.map((item) => {
            const [term, ...rest] = String(item).split('|');
            return {
              term: term || '',
              expectedDef: '',
              submittedDef: rest.join('|').trim()
            };
          });

    const rows = entries.map((entry, idx) => {
      const isPairMatch =
        !isSkipped &&
        entry.submittedDef !== '' &&
        entry.submittedDef.trim().toLowerCase() === entry.expectedDef.trim().toLowerCase();
      return { ...entry, idx, isPairMatch };
    });

    const visibleRows = onlyShowWrong ? rows.filter((r) => !r.isPairMatch) : rows;
    const hiddenCount = rows.length - visibleRows.length;

    return (
      <div className="space-y-2" id="matching-review-pairs-list">
        {visibleRows.map((row) => {
          const isSubImg = isImageUrl(row.submittedDef);
          const isExpImg = isImageUrl(row.expectedDef);

          return (
            <ReviewSubItemRow
              key={row.idx}
              isCorrect={row.isPairMatch}
              leadingBadge={
                <span className="px-2.5 py-1 rounded-lg bg-purple-100 text-purple-900 border border-purple-200 font-bold text-xs shrink-0">
                  {row.term}
                </span>
              }
              label={
                row.isPairMatch ? (
                  <span className="inline-flex items-center gap-2 text-slate-700">
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {isSubImg ? (
                      <SafeReviewImage
                        src={row.submittedDef}
                        alt={row.term}
                        className="w-14 h-10 object-contain rounded border bg-white"
                      />
                    ) : (
                      <span>{row.submittedDef}</span>
                    )}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 text-rose-900">
                    <ArrowRight className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    {row.submittedDef ? (
                      isSubImg ? (
                        <SafeReviewImage
                          src={row.submittedDef}
                          alt={row.term}
                          className="w-16 h-12 object-contain rounded border bg-white"
                        />
                      ) : (
                        <span>{row.submittedDef}</span>
                      )
                    ) : (
                      <span className="italic text-slate-500">{t('results.unselected')}</span>
                    )}
                  </span>
                )
              }
              correctAnswerNode={
                !row.isPairMatch && row.expectedDef ? (
                  isExpImg ? (
                    <SafeReviewImage
                      src={row.expectedDef}
                      alt="Expected match"
                      className="w-16 h-10 object-contain rounded border border-emerald-200 bg-white"
                    />
                  ) : (
                    <span>{row.expectedDef}</span>
                  )
                ) : undefined
              }
            />
          );
        })}
        {hiddenCount > 0 && (
          <div className="text-xs font-semibold text-slate-400 px-2">
            {t('results.hiddenCorrectItems', { count: hiddenCount })}
          </div>
        )}
      </div>
    );
  }

  // 4. MULTIPLE TRUE / FALSE & MATRIX CHOICE QUESTION TYPE (Single column using ReviewSubItemRow)
  if (qType === 'multiple_true_false' || qType === 'matrix_choice') {
    const statements: string[] =
      Array.isArray(question?.statements) && question.statements.length > 0
        ? question.statements
        : Array.isArray(question?.options)
        ? question.options.map((o: any) => (typeof o === 'string' ? o : o?.text || ''))
        : [];

    const correctAnswers: string[] = Array.isArray(resolvedCorrectData)
      ? resolvedCorrectData.map(String)
      : [];

    const normalizeBool = (val: unknown): string => {
      if (val === undefined || val === null) return '';
      const s = String(val).trim().toLowerCase();
      if (s === 'true' || s === 'đúng' || s === 'dung' || s === '1') {
        return locale === 'vi' ? 'Đúng' : 'True';
      }
      if (s === 'false' || s === 'sai' || s === '0') {
        return locale === 'vi' ? 'Sai' : 'False';
      }
      return String(val).trim();
    };

    const getUserValForStatement = (stmt: string, idx: number): string => {
      if (answerData === undefined || answerData === null) return '';
      if (typeof answerData === 'object' && !Array.isArray(answerData)) {
        const obj = answerData as Record<string, any>;
        const direct = obj[stmt] ?? obj[stmt.trim()] ?? obj[String(idx)];
        if (direct !== undefined) return normalizeBool(direct);
      }
      if (Array.isArray(answerData)) {
        const foundPipe = answerData.find(
          (item) => typeof item === 'string' && item.toLowerCase().startsWith(stmt.toLowerCase() + '|')
        );
        if (foundPipe) {
          return normalizeBool(String(foundPipe).split('|').slice(1).join('|'));
        }
        if (idx < answerData.length) {
          return normalizeBool(answerData[idx]);
        }
      }
      return '';
    };

    const rows = statements.map((stmt, idx) => {
      const userVal = getUserValForStatement(stmt, idx);
      const correctVal = normalizeBool(correctAnswers[idx]) || (locale === 'vi' ? 'Đúng' : 'True');
      const isMatch =
        !isSkipped && userVal !== '' && userVal.toLowerCase() === correctVal.toLowerCase();
      return {
        idx,
        stmt,
        userVal: userVal || t('results.unselected'),
        correctVal,
        isMatch
      };
    });

    const visibleRows = onlyShowWrong ? rows.filter((r) => !r.isMatch) : rows;
    const hiddenCount = rows.length - visibleRows.length;

    return (
      <div className="space-y-2" id="matrix-tf-review-list">
        {visibleRows.map((row) => (
          <ReviewSubItemRow
            key={row.idx}
            isCorrect={row.isMatch}
            label={row.stmt}
            matrixFormat={
              !row.isMatch
                ? {
                    userValue: row.userVal,
                    correctValue: row.correctVal
                  }
                : undefined
            }
            correctAnswerNode={!row.isMatch ? row.correctVal : undefined}
          />
        ))}
        {hiddenCount > 0 && (
          <div className="text-xs font-semibold text-slate-400 px-2">
            {t('results.hiddenCorrectItems', { count: hiddenCount })}
          </div>
        )}
      </div>
    );
  }

  // 5. SVG COLORING QUESTION TYPE (Single figure, highlights wrong regions)
  if (
    qType === 'svg_coloring' ||
    qType === 'coloring' ||
    qType === 'target_identification'
  ) {
    const obj =
      typeof answerData === 'object' && answerData !== null && !Array.isArray(answerData)
        ? (answerData as any)
        : {};
    const rawColoredPaths: string[] = Array.isArray(obj.coloredPathIds)
      ? obj.coloredPathIds.map(String)
      : Array.isArray(answerData)
      ? answerData.map(String)
      : obj.pathColors && typeof obj.pathColors === 'object'
      ? Object.keys(obj.pathColors)
      : [];

    const robotPaths = rawColoredPaths.filter(
      (id) => id.startsWith('robot-') || id.includes('robot')
    );
    const girlPaths = rawColoredPaths.filter(
      (id) => id.startsWith('girl-') || id.includes('girl')
    );
    const dogPaths = rawColoredPaths.filter(
      (id) => id.startsWith('dog-') || id.includes('dog')
    );

    // Highlight wrong distractor paths in red and valid robot paths in green on a single SVG figure
    const reviewPathColors: Record<string, string> = {};
    robotPaths.forEach((id) => {
      reviewPathColors[id] = '#34D399';
    });
    girlPaths.forEach((id) => {
      reviewPathColors[id] = '#F87171';
    });
    dogPaths.forEach((id) => {
      reviewPathColors[id] = '#F87171';
    });

    const wrongRegionBadges: string[] = [];
    if (girlPaths.length > 0) {
      wrongRegionBadges.push(
        t('results.svgWrongRegionBadge', { label: t('results.girlLabel') })
      );
    }
    if (dogPaths.length > 0) {
      wrongRegionBadges.push(
        t('results.svgWrongRegionBadge', { label: t('results.puppyLabel') })
      );
    }
    if (robotPaths.length === 0) {
      wrongRegionBadges.push(
        t('results.svgMissedTargetBadge', { label: t('results.robotLabel') })
      );
    }

    return (
      <div className="flex flex-col gap-3" id="svg-coloring-single-review">
        <div className="max-w-xl mx-auto w-full">
          <SvgColoringIllustration
            pathColors={reviewPathColors}
            onPathClick={() => {}}
            disabled={true}
          />
        </div>

        {wrongRegionBadges.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2" id="svg-coloring-wrong-regions">
            {wrongRegionBadges.map((msg, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span>{msg}</span>
              </span>
            ))}
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold self-start">
            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{t('results.svgAllRegionsCorrect')}</span>
          </div>
        )}
      </div>
    );
  }

  // 6. DEFAULT / SINGLE CHOICE / MULTIPLE CHOICE (Unified 1-column using ReviewSubItemRow)
  const formatVal = (val: unknown): string => {
    if (val === undefined || val === null) return '';
    if (Array.isArray(val)) return val.map(String).filter(Boolean).join(', ');
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
  };

  const userStr = isSkipped ? '' : formatVal(answerData);
  const correctStr = formatVal(resolvedCorrectData);

  if (isCorrect && onlyShowWrong) {
    return (
      <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5 px-2">
        <Check className="w-3.5 h-3.5 text-emerald-600" />
        <span>{userStr || correctStr}</span>
      </div>
    );
  }

  return (
    <ReviewSubItemRow
      isCorrect={isCorrect}
      label={
        userStr ? (
          <span>{userStr}</span>
        ) : (
          <span className="italic text-slate-500">{t('results.unansweredLabel')}</span>
        )
      }
      correctAnswerNode={!isCorrect && correctStr ? <span>{correctStr}</span> : undefined}
    />
  );
}
