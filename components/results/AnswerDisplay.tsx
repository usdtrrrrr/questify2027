'use client';

import { useLanguage } from '@/lib/i18n/LanguageContext';

interface AnswerDisplayProps {
  question: any;
  answerData: unknown;
}

export function AnswerDisplay({ question, answerData }: AnswerDisplayProps) {
  const { t } = useLanguage();

  if (answerData === undefined || answerData === null) {
    return <span className="italic text-muted-foreground">{t('results.unansweredLabel')}</span>;
  }

  const arr = Array.isArray(answerData) ? answerData : [answerData];
  if (arr.length === 0) {
    return <span className="italic text-muted-foreground">{t('results.unansweredLabel')}</span>;
  }

  if (question.questionType === 'ordering') {
    return (
      <ol className="list-decimal list-inside space-y-2">
        {arr.map((a, i) => (
          <li key={i}>{String(a)}</li>
        ))}
      </ol>
    );
  }

  if (question.questionType === 'hotspot') {
    return (
      <ul className="list-disc list-inside space-y-2">
        {arr.map((a, i) => {
          const id = String(a);
          const zone = question.zones?.find((z: any) => z.id === id);
          return <li key={i}>{zone ? zone.label : id}</li>;
        })}
      </ul>
    );
  }

  if (
    question.questionType === 'svg_coloring' ||
    question.questionType === 'coloring' ||
    question.questionType === 'target_identification'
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
            <span className={`px-2 py-0.5 rounded ${robotCount > 0 ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}`}>
              {t('results.robotLabel')}: {t('results.sectionsPainted', { count: robotCount, plural: robotCount === 1 ? '' : 's' })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded ${girlCount > 0 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'}`}>
              {t('results.girlLabel')}: {t('results.sectionsPainted', { count: girlCount, plural: girlCount === 1 ? '' : 's' })}
            </span>
            <span className={`px-2 py-0.5 rounded ${dogCount > 0 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'}`}>
              {t('results.puppyLabel')}: {t('results.sectionsPainted', { count: dogCount, plural: dogCount === 1 ? '' : 's' })}
            </span>
          </div>
        </div>
      );
    }

    return (
      <ul className="list-disc list-inside space-y-1">
        {arr.map((a, i) => (
          <li key={i}>{String(a)}</li>
        ))}
      </ul>
    );
  }

  // Default for matching, multiple_true_false, matrix_choice, single_choice, multiple_choice
  return (
    <ul className="list-disc list-inside space-y-2">
      {arr.map((a, i) => {
        const str = String(a);
        if (str.includes('|')) {
          const [term, ...defParts] = str.split('|');
          return (
            <li key={i}>
              <span className="font-bold">{term}</span>{' '}
              <span className="text-muted-foreground mx-1">→</span>{' '}
              <span className="text-muted-foreground">{defParts.join('|')}</span>
            </li>
          );
        }
        return <li key={i}>{str}</li>;
      })}
    </ul>
  );
}
