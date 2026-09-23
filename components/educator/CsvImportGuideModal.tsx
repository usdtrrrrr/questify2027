'use client';

import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Download,
  X,
  Copy,
  Check,
  HelpCircle,
  Sparkles,
  Info,
  CheckCircle2,
  ChevronDown
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { generateSampleCsv } from '@/lib/csv-question-parser';

interface CsvImportGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSample?: (csvText: string) => void;
}

interface ColumnSpec {
  name: string;
  aliases: string[];
  required: boolean;
  description: string;
  example: string;
}

export function CsvImportGuideModal({
  isOpen,
  onClose,
  onSelectSample
}: CsvImportGuideModalProps) {
  const { t } = useLanguage();
  const [activeFormat, setActiveFormat] = useState<'multi_choice' | 'compact'>('multi_choice');
  const [copied, setCopied] = useState(false);

  // Close on Escape key press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const multiChoiceColumns: ColumnSpec[] = [
    {
      name: 'Question',
      aliases: ['Prompt', 'Câu hỏi', 'Nội dung', 'Question Text'],
      required: true,
      description: 'The main prompt or statement of the question.',
      example: '"What does RAM stand for?"'
    },
    {
      name: 'Option A .. Option D',
      aliases: ['Lựa chọn A/B/C/D', 'Option 1..4', 'A', 'B', 'C', 'D'],
      required: true,
      description: 'Separate columns for answer choices. You can provide 2 or more options.',
      example: '"Random Access Memory", "Read Always Memory", ...'
    },
    {
      name: 'Correct Answer',
      aliases: ['Đáp án', 'Answer', 'Key', 'Solution'],
      required: true,
      description: 'The letter identifier (e.g. "A", "B") OR the exact matching option text.',
      example: '"A" or "Random Access Memory"'
    },
    {
      name: 'Explanation',
      aliases: ['Giải thích', 'Explain', 'Rationale', 'Notes'],
      required: false,
      description: 'Educational rationale shown to students during review or study mode.',
      example: '"RAM stands for Random Access Memory, a volatile storage."'
    },
    {
      name: 'Points',
      aliases: ['Điểm', 'Point', 'Score', 'Weight'],
      required: false,
      description: 'Numeric point value allocated to this question. Defaults to 1 if omitted.',
      example: '1 or 2'
    },
    {
      name: 'Difficulty',
      aliases: ['Độ khó', 'Level', 'Tier'],
      required: false,
      description: 'Accepts "easy", "medium", or "hard". Defaults to "medium".',
      example: 'easy'
    },
    {
      name: 'Category',
      aliases: ['Chủ đề', 'Topic', 'Subject'],
      required: false,
      description: 'Sub-topic classification (e.g., "Hardware", "Networking").',
      example: 'Computer Hardware'
    }
  ];

  const compactColumns: ColumnSpec[] = [
    {
      name: 'Prompt',
      aliases: ['Question', 'Câu hỏi', 'Text'],
      required: true,
      description: 'The question text or prompt statement.',
      example: '"Select all primary cloud providers:"'
    },
    {
      name: 'Type',
      aliases: ['Question Type', 'Loại', 'Format'],
      required: false,
      description: '"single_choice" or "multiple_choice". Auto-inferred if omitted.',
      example: 'multiple_choice'
    },
    {
      name: 'Choices',
      aliases: ['Options', 'Answers', 'Lựa chọn'],
      required: true,
      description: 'All options combined into a single column, separated by a vertical bar (|) or semicolon (;).',
      example: '"AWS | Microsoft Azure | Google Cloud | Notepad"'
    },
    {
      name: 'Answer',
      aliases: ['Correct Answer', 'Đáp án', 'Key'],
      required: true,
      description: 'Correct choice text. For multiple choice, separate multiple answers with commas or bars.',
      example: '"AWS, Microsoft Azure, Google Cloud"'
    },
    {
      name: 'Explanation',
      aliases: ['Giải thích', 'Explain'],
      required: false,
      description: 'Educational explanation for post-attempt review.',
      example: '"AWS, Azure and GCP are cloud infrastructure providers."'
    }
  ];

  const sampleCsvContent = generateSampleCsv(activeFormat);

  const handleDownload = () => {
    const csvContent = sampleCsvContent;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `question_template_${activeFormat}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(sampleCsvContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const columns = activeFormat === 'multi_choice' ? multiChoiceColumns : compactColumns;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-import-guide-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
    >
      <div
        className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="csv-import-guide-modal-title" className="text-lg font-bold text-slate-900">
                  {t('educator.csvImportGuideTitle')}
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  Auto-Detect Supported
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('educator.csvImportGuideSubtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Format Selector Tabs */}
        <div className="px-6 py-3 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveFormat('multi_choice')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                activeFormat === 'multi_choice'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('educator.standardFormatTab')}
            </button>
            <button
              type="button"
              onClick={() => setActiveFormat('compact')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                activeFormat === 'compact'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('educator.compactFormatTab')}
            </button>
          </div>

          {/* Download & Copy Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl font-bold transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">{t('educator.copiedExampleCsv')}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{t('educator.copyExampleCsv')}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('educator.downloadTemplateBtn')}</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Highlight Notification */}
          <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 flex items-start gap-3 text-xs text-indigo-900">
            <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold">Flexible Column Matching & Bilingual Support:</span>
              <p className="text-indigo-700 text-[11px] leading-relaxed">
                The smart parser automatically matches column names in both English and Vietnamese (e.g. &quot;Question&quot; or &quot;Câu hỏi&quot;, &quot;Option A&quot; or &quot;Lựa chọn A&quot;, &quot;Correct Answer&quot; or &quot;Đáp án&quot;). Missing optional columns will be populated with sensible defaults.
              </p>
            </div>
          </div>

          {/* 1. Column Structure Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-800">
                {t('educator.columnStructureTitle')}
              </h3>
              <span className="text-xs text-slate-500 font-medium">
                {columns.length} columns defined
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2.5 px-4 w-44">{t('educator.colHeaderName')}</th>
                      <th className="py-2.5 px-3 w-24 text-center">{t('educator.colRequiredName')}</th>
                      <th className="py-2.5 px-4">{t('educator.colDescriptionName')}</th>
                      <th className="py-2.5 px-4 w-52">{t('educator.colExampleName')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {columns.map((col, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 font-mono text-[11px]">
                            {col.name}
                          </div>
                          {col.aliases && col.aliases.length > 0 && (
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              or: {col.aliases.slice(0, 3).join(', ')}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {col.required ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                              {t('educator.colRequiredBadge')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                              {t('educator.colOptionalBadge')}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-600 text-[11px] leading-relaxed">
                          {col.description}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-700 bg-slate-50/40">
                          <span className="break-all">{col.example}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* 2. Example CSV Raw Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-800">
                {t('educator.examplePreviewTitle')}
              </h3>
              <span className="text-[11px] font-semibold text-slate-400">
                Format: <span className="font-mono text-slate-700 font-bold">{activeFormat}</span>
              </span>
            </div>

            <div className="relative rounded-xl border border-slate-200 bg-slate-950 p-4 overflow-x-auto text-slate-200 font-mono text-[11px] leading-relaxed">
              <pre className="whitespace-pre">{sampleCsvContent}</pre>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-slate-500 text-[11px]">
            Tip: You can upload your file or paste rows directly in the Import workspace.
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            {onSelectSample && (
              <button
                type="button"
                onClick={() => {
                  onSelectSample(sampleCsvContent);
                  onClose();
                }}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl font-bold transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                Use Sample in Upload Modal
              </button>
            )}

            <button
              type="button"
              onClick={handleDownload}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              {t('educator.downloadTemplateBtn')}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl font-bold transition-colors"
            >
              {t('educator.closeGuide')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
