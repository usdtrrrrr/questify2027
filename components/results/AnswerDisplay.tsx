'use client';

import React, { useState } from 'react';
import { Check, X, CheckCircle2, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { resolveImageSrc } from '@/lib/utils/resolveImageSrc';
import { QuestionImageFallback } from '@/components/ui/QuestionImageFallback';

interface AnswerDisplayProps {
  question: any;
  answerData: unknown;
  isYourAnswer?: boolean;
  isCorrect?: boolean;
  correctAnswerData?: unknown;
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
}) {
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
  locale
}: {
  imageUrl: string;
  zones: any[];
  correctZoneIds: string[];
  selectedZoneIds: string[];
  locale: string;
}) {
  const [hasError, setHasError] = useState(false);
  const resolvedUrl = resolveImageSrc(imageUrl);

  if (hasError) {
    return <QuestionImageFallback className="my-4" />;
  }

  return (
    <div className="relative w-fit max-w-full mx-auto rounded-2xl border border-slate-200 overflow-hidden bg-slate-100 shadow-2xs">
      <img
        src={resolvedUrl}
        alt="Hotspot review"
        onError={() => setHasError(true)}
        className="w-auto max-w-full max-h-[360px] object-contain block mx-auto pointer-events-none select-none"
        draggable={false}
      />
      {zones.map((zone) => {
        const zId = String(zone.id).trim();
        const isZoneCorrect = correctZoneIds.includes(zId) || zone.isCorrect;
        const isSelectedByUser = selectedZoneIds.includes(zId);

        let zoneClass = 'border-slate-300/40 bg-slate-400/5';
        let badgeText = '';
        let badgeClass = '';

        if (isZoneCorrect && isSelectedByUser) {
          zoneClass = 'border-3 border-emerald-500 bg-emerald-500/30 z-20 ring-2 ring-emerald-300';
          badgeText = locale === 'vi' ? '✓ Bạn chọn đúng' : '✓ Correct Choice';
          badgeClass = 'bg-emerald-600 text-white';
        } else if (isZoneCorrect && !isSelectedByUser) {
          zoneClass = 'border-3 border-emerald-500 bg-emerald-500/20 z-10';
          badgeText = locale === 'vi' ? '✓ Vùng đúng' : '✓ Correct Zone';
          badgeClass = 'bg-emerald-600 text-white';
        } else if (!isZoneCorrect && isSelectedByUser) {
          zoneClass = 'border-3 border-rose-500 bg-rose-500/30 z-20 ring-2 ring-rose-300';
          badgeText = locale === 'vi' ? '✕ Bạn chọn sai' : '✕ Wrong Choice';
          badgeClass = 'bg-rose-600 text-white';
        }

        return (
          <div
            key={zone.id}
            className={`absolute rounded-lg transition-all flex items-start justify-start p-1 pointer-events-none ${zoneClass}`}
            style={{
              left: `${zone.x}%`,
              top: `${zone.y}%`,
              width: `${zone.width}%`,
              height: `${zone.height}%`
            }}
          >
            {badgeText && (
              <span className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded shadow-xs leading-none ${badgeClass}`}>
                {badgeText}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function AnswerDisplay({
  question,
  answerData,
  isYourAnswer = false,
  isCorrect = false,
  correctAnswerData
}: AnswerDisplayProps) {
  const { t, locale } = useLanguage();

  const qType = (question?.questionType || question?.question_type || '').toLowerCase();

  // If answer data is completely empty
  if (answerData === undefined || answerData === null) {
    return <span className="italic text-slate-500">{t('results.unansweredLabel')}</span>;
  }

  if (Array.isArray(answerData) && answerData.length === 0) {
    return <span className="italic text-slate-500">{t('results.unansweredLabel')}</span>;
  }

  // 1. ORDERING QUESTION TYPE
  if (qType === 'ordering') {
    const arr = Array.isArray(answerData) ? answerData : [answerData];
    const correctArr = Array.isArray(correctAnswerData)
      ? correctAnswerData
      : Array.isArray(question?.correct_answer)
      ? question.correct_answer
      : [];

    if (isCorrect) {
      return (
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700 mb-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>{t('results.sortedCorrectly')}</span>
          </div>
          <div className="space-y-1.5">
            {arr.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80 text-sm font-semibold text-slate-900"
              >
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                  {idx + 1}
                </span>
                <span className="flex-1">{String(item)}</span>
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (isYourAnswer) {
      return (
        <div className="space-y-1.5">
          {arr.map((item, idx) => {
            const targetItem = correctArr[idx];
            const isMatch = targetItem !== undefined && String(item).trim() === String(targetItem).trim();
            return (
              <div
                key={idx}
                className={`flex items-center gap-3 p-2.5 rounded-xl border text-sm transition-colors ${
                  isMatch
                    ? 'bg-emerald-50/50 border-emerald-200 text-slate-900'
                    : 'bg-rose-50/80 border-rose-300 text-rose-900'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full font-black text-xs flex items-center justify-center shrink-0 ${
                    isMatch
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-rose-600 text-white shadow-2xs'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className={`flex-1 font-medium ${!isMatch ? 'font-bold' : ''}`}>
                  {String(item)}
                </span>
                {isMatch ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <X className="w-4 h-4 text-rose-600 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      );
    }

    return (
      <div className="space-y-1.5">
        {arr.map((item, idx) => (
          <div
            key={idx}
            className="flex items-center gap-3 p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-200 text-sm font-semibold text-slate-900"
          >
            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
              {idx + 1}
            </span>
            <span className="flex-1">{String(item)}</span>
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  // 2. HOTSPOT QUESTION TYPE
  if (qType === 'hotspot') {
    const rawImage = question.imageUrl || question.image_url || question.image;
    const imageUrl = resolveImageSrc(rawImage);
    const zones: any[] = Array.isArray(question.zones) ? question.zones : [];

    const selectedZoneIds: string[] = Array.isArray(answerData)
      ? answerData.map(v => String(v).trim())
      : answerData
      ? [String(answerData).trim()]
      : [];

    const correctZoneIds: string[] = Array.isArray(correctAnswerData)
      ? correctAnswerData.map(v => String(v).trim())
      : Array.isArray(question.correct_answer)
      ? question.correct_answer.map((v: any) => String(v).trim())
      : zones.filter(z => z.isCorrect).map(z => String(z.id).trim());

    return (
      <div className="flex flex-col gap-3">
        {imageUrl && (
          <HotspotReviewCanvas
            imageUrl={imageUrl}
            zones={zones}
            correctZoneIds={correctZoneIds}
            selectedZoneIds={selectedZoneIds}
            locale={locale}
          />
        )}

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-500">{t('results.correctZone')}:</span>
          {zones
            .filter(z => correctZoneIds.includes(String(z.id).trim()) || z.isCorrect)
            .map(z => (
              <span
                key={z.id}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold border border-emerald-200"
              >
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                {z.label || z.id}
              </span>
            ))}

          {selectedZoneIds.length > 0 && isYourAnswer && (
            <>
              <span className="font-bold text-slate-500 ml-2">{t('results.yourSelection')}:</span>
              {selectedZoneIds.map(id => {
                const matched = zones.find(z => String(z.id).trim() === id);
                const isMatch = correctZoneIds.includes(id) || matched?.isCorrect;
                return (
                  <span
                    key={id}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border ${
                      isMatch
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-rose-100 text-rose-800 border-rose-300'
                    }`}
                  >
                    {isMatch ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                    {matched ? matched.label : id}
                  </span>
                );
              })}
            </>
          )}
        </div>
      </div>
    );
  }

  // 3. MATCHING QUESTION TYPE (Redesigned with purple chip, clear arrow, thumbnail, left border accent, and indented correct answer)
  if (qType === 'matching') {
    const arr = Array.isArray(answerData) ? answerData : [answerData];
    const correctArr: string[] = Array.isArray(correctAnswerData)
      ? correctAnswerData.map(String)
      : Array.isArray(question?.correct_answer)
      ? question.correct_answer.map(String)
      : Array.isArray(question?.matching_pairs)
      ? question.matching_pairs.map((p: any) => `${p.sideA || p.term}|${p.sideB || p.definition}`)
      : [];

    const correctMap = new Map<string, string>();
    correctArr.forEach(item => {
      const [tKey, ...rest] = String(item).split('|');
      if (tKey) {
        correctMap.set(tKey.trim().toLowerCase(), rest.join('|').trim());
      }
    });

    return (
      <div className="space-y-2.5" id="matching-review-pairs-list">
        {arr.map((item, idx) => {
          const str = String(item);
          const [term, ...defParts] = str.split('|');
          const submittedDef = defParts.join('|').trim();
          const expectedDef = correctMap.get((term || '').trim().toLowerCase()) || '';
          const isPairMatch = submittedDef.toLowerCase() === expectedDef.toLowerCase();

          const isDefImage = isImageUrl(submittedDef);
          const isExpectedImage = isImageUrl(expectedDef);

          return (
            <div key={idx} className="flex flex-col gap-1.5">
              {/* Main Matching Row Card */}
              <div
                className={`p-3 sm:p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs ${
                  isPairMatch || !isYourAnswer
                    ? 'border-slate-200 border-l-4 border-l-emerald-500 bg-emerald-50/40'
                    : 'border-slate-200 border-l-4 border-l-rose-500 bg-rose-50/40'
                }`}
              >
                {/* Left side: Icon + Term chip */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="w-5 h-5 flex items-center justify-center shrink-0">
                    {isPairMatch || !isYourAnswer ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <X className="w-4 h-4 text-rose-600" />
                    )}
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-purple-100/90 text-purple-900 border border-purple-200 font-bold text-xs sm:text-sm tracking-wide shadow-2xs">
                    {term}
                  </div>
                </div>

                {/* Arrow in middle */}
                <div className="hidden sm:flex items-center justify-center text-purple-400">
                  <ArrowRight className="w-4 h-4" />
                </div>

                {/* Right side: Definition frame */}
                <div className="flex-1 min-w-0 sm:max-w-[55%]">
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200/90 text-xs sm:text-sm text-slate-800 font-medium">
                    {isDefImage ? (
                      <SafeReviewImage
                        src={submittedDef}
                        alt={term}
                        className="w-20 h-14 object-contain rounded-lg border bg-slate-50"
                      />
                    ) : (
                      <span>{submittedDef || <span className="italic text-slate-400">{t('results.unselected')}</span>}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Sub-row for incorrect match (when isYourAnswer): Shows expected definition */}
              {isYourAnswer && !isPairMatch && expectedDef && (
                <div className="ml-8 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200/90 flex items-center gap-2 text-xs text-emerald-950 font-medium shadow-2xs">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="font-bold text-emerald-800 uppercase tracking-wider text-[11px]">
                    {locale === 'vi' ? 'Đáp án đúng:' : 'Correct pair:'}
                  </span>
                  {isExpectedImage ? (
                    <SafeReviewImage
                      src={expectedDef}
                      alt="Correct definition"
                      className="w-16 h-10 object-contain rounded-lg border border-emerald-200 bg-white"
                    />
                  ) : (
                    <span className="font-semibold text-emerald-900">{expectedDef}</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // 4. MULTIPLE TRUE / FALSE & MATRIX CHOICE QUESTION TYPE
  if (qType === 'multiple_true_false' || qType === 'matrix_choice') {
    const statements: string[] =
      Array.isArray(question.statements) && question.statements.length > 0
        ? question.statements
        : Array.isArray(question.options)
        ? question.options.map((o: any) => (typeof o === 'string' ? o : o?.text || ''))
        : [];

    const correctAnswers: string[] = Array.isArray(correctAnswerData)
      ? correctAnswerData.map(String)
      : Array.isArray(question.correct_answer)
      ? question.correct_answer.map(String)
      : [];

    const normalizeBool = (val: unknown): string => {
      if (val === undefined || val === null) return '';
      const s = String(val).trim().toLowerCase();
      if (s === 'true' || s === 'đúng' || s === 'dung' || s === '1') return locale === 'vi' ? 'Đúng' : 'True';
      if (s === 'false' || s === 'sai' || s === '0') return locale === 'vi' ? 'Sai' : 'False';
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
          item => typeof item === 'string' && item.toLowerCase().startsWith(stmt.toLowerCase() + '|')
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

    if (statements.length > 0) {
      if (isYourAnswer) {
        return (
          <div className="space-y-2">
            {statements.map((stmt, idx) => {
              const userVal = getUserValForStatement(stmt, idx);
              const correctVal = normalizeBool(correctAnswers[idx]);
              const isAnswered = userVal !== '';
              const isMatch = isAnswered && userVal.toLowerCase() === correctVal.toLowerCase();

              return (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${
                    !isAnswered
                      ? 'bg-slate-50 border-slate-200 text-slate-500'
                      : isMatch
                      ? 'bg-emerald-50/50 border-emerald-200 text-slate-900'
                      : 'bg-rose-50/80 border-rose-300 text-rose-950'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-semibold flex-1 leading-snug">
                    {stmt}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-slate-400 text-xs">→</span>
                    {isAnswered ? (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black uppercase border ${
                          isMatch
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-rose-100 text-rose-800 border-rose-300'
                        }`}
                      >
                        {isMatch ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <X className="w-3.5 h-3.5 text-rose-600" />
                        )}
                        {userVal}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold italic text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                        {t('results.unselected')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        );
      }

      return (
        <div className="space-y-2">
          {statements.map((stmt, idx) => {
            const correctVal = normalizeBool(correctAnswers[idx]);
            return (
              <div
                key={idx}
                className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-slate-900"
              >
                <span className="text-xs sm:text-sm font-semibold flex-1 leading-snug">
                  {stmt}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-slate-400 text-xs">→</span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black uppercase bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    {correctVal || 'True'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      );
    }
  }

  // 5. SVG COLORING QUESTION TYPE
  if (
    qType === 'svg_coloring' ||
    qType === 'coloring' ||
    qType === 'target_identification'
  ) {
    if (typeof answerData === 'object' && answerData !== null && !Array.isArray(answerData)) {
      const obj = answerData as any;
      const coloredPaths = obj.coloredPathIds || [];
      const robotCount = coloredPaths.filter((id: string) => id.startsWith('robot-') || id.includes('robot')).length;
      const girlCount = coloredPaths.filter((id: string) => id.startsWith('girl-') || id.includes('girl')).length;
      const dogCount = coloredPaths.filter((id: string) => id.startsWith('dog-') || id.includes('dog')).length;

      return (
        <div className="space-y-1.5 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded ${robotCount > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-50 text-slate-500'}`}>
              {t('results.robotLabel')}: {t('results.sectionsPainted', { count: robotCount, plural: robotCount === 1 ? '' : 's' })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded ${girlCount > 0 ? 'bg-rose-100 text-rose-800' : 'bg-slate-50 text-slate-500'}`}>
              {t('results.girlLabel')}: {t('results.sectionsPainted', { count: girlCount, plural: girlCount === 1 ? '' : 's' })}
            </span>
            <span className={`px-2 py-0.5 rounded ${dogCount > 0 ? 'bg-rose-100 text-rose-800' : 'bg-slate-50 text-slate-500'}`}>
              {t('results.puppyLabel')}: {t('results.sectionsPainted', { count: dogCount, plural: dogCount === 1 ? '' : 's' })}
            </span>
          </div>
        </div>
      );
    }

    const arr = Array.isArray(answerData) ? answerData : [answerData];
    return (
      <ul className="list-disc list-inside space-y-1">
        {arr.map((a, i) => (
          <li key={i}>{String(a)}</li>
        ))}
      </ul>
    );
  }

  // 6. DEFAULT / SINGLE / MULTIPLE CHOICE
  const arr = Array.isArray(answerData) ? answerData : [answerData];
  return (
    <ul className="list-disc list-inside space-y-2">
      {arr.map((a, i) => {
        const str = String(a);
        return <li key={i}>{str}</li>;
      })}
    </ul>
  );
}
