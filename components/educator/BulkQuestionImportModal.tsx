'use client';

import React, { useState, useRef } from 'react';
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  X, 
  Loader2, 
  FileCode, 
  HelpCircle,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { parseQuestionsFromCSV, getSampleCSVTemplate, ParseResult } from '@/lib/import-export/question-csv';
import { parseQuestionsFromJSON, getSampleJSONTemplate } from '@/lib/import-export/question-json';

export interface BulkQuestionImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiEndpoint?: string;
  targetTestId?: string;
  targetLevelId?: string;
  defaultLevelId?: string;
  availableLevels?: string[];
  defaultCategory?: string;
  testTitle?: string;
  onSuccess?: () => void;
  onImportSuccess?: (newQuestions?: any[]) => void;
  isAdmin?: boolean;
}

export function BulkQuestionImportModal({
  isOpen,
  onClose,
  apiEndpoint,
  targetTestId,
  targetLevelId,
  defaultLevelId,
  availableLevels,
  defaultCategory = 'Technology Basics',
  testTitle = 'Assessment',
  onSuccess,
  onImportSuccess,
  isAdmin = false
}: BulkQuestionImportModalProps) {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload');
  const [selectedFormat, setSelectedFormat] = useState<'csv' | 'json'>('csv');
  const [pastedText, setPastedText] = useState('');
  const [fileName, setFileName] = useState('');
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [skipErrors, setSkipErrors] = useState(true);
  const [selectedLevelId, setSelectedLevelId] = useState<string>(
    defaultLevelId || targetLevelId || (availableLevels && availableLevels.length > 0 ? availableLevels[0] : 'level1_gm_1')
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleProcessText = (content: string, format: 'csv' | 'json') => {
    setImportStatus(null);
    if (!content.trim()) {
      setParseResult(null);
      return;
    }

    let result: ParseResult;
    if (format === 'csv') {
      result = parseQuestionsFromCSV(content, defaultCategory);
    } else {
      result = parseQuestionsFromJSON(content, defaultCategory);
    }
    setParseResult(result);
  };

  const handleFileUpload = (file: File) => {
    setFileName(file.name);
    const isJson = file.name.endsWith('.json');
    const format = isJson ? 'json' : 'csv';
    setSelectedFormat(format);

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (content) {
        setPastedText(content);
        handleProcessText(content, format);
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = (format: 'csv' | 'json') => {
    const content = format === 'csv' ? getSampleCSVTemplate() : getSampleJSONTemplate();
    const blob = new Blob([content], { type: format === 'csv' ? 'text/csv' : 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sample_questions_template.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportQuestions = async () => {
    if (!parseResult || parseResult.validCount === 0) return;

    const questionsToImport = parseResult.items
      .filter(item => item.isValid || !skipErrors)
      .map(item => item.parsed);

    if (questionsToImport.length === 0) {
      setImportStatus({ type: 'error', message: 'No valid questions to import.' });
      return;
    }

    setIsSubmitting(true);
    setImportStatus(null);

    try {
      let endpoint = apiEndpoint || '';
      let body: any = { questions: questionsToImport };

      if (!endpoint) {
        if (targetTestId) {
          endpoint = `/api/educator/tests/${targetTestId}/questions/bulk`;
        } else if (isAdmin || targetLevelId || defaultLevelId) {
          endpoint = `/api/admin/questions/bulk`;
        } else {
          throw new Error('No target test specified for import.');
        }
      }

      if (endpoint.includes('/api/admin/questions/bulk') || isAdmin) {
        body.levelId = selectedLevelId || defaultLevelId || targetLevelId;
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Bulk import failed.');
      }

      setImportStatus({
        type: 'success',
        message: `Successfully imported ${data.importedCount || questionsToImport.length} questions into ${testTitle}!`
      });

      setTimeout(() => {
        if (onImportSuccess) {
          onImportSuccess(data.importedQuestions || data.questions || questionsToImport);
        }
        if (onSuccess) {
          onSuccess();
        }
        onClose();
      }, 1200);
    } catch (err: any) {
      setImportStatus({
        type: 'error',
        message: err?.message || 'Error occurred during bulk question import.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-gray-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-100">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-[#1E1B4B]">
                Bulk Question Import
              </h3>
              <p className="text-xs text-gray-500 font-medium">
                Import questions into <span className="font-bold text-indigo-900">{testTitle}</span> via CSV or JSON
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleDownloadTemplate(selectedFormat)}
              className="px-3 py-1.5 bg-white border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/50 rounded-xl text-xs font-bold text-indigo-700 transition-colors flex items-center gap-1.5 shadow-2xs"
            >
              <Download className="w-3.5 h-3.5" />
              Download {selectedFormat.toUpperCase()} Template
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Format Selector & Mode Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-600 uppercase tracking-wider">Format:</span>
              <div className="flex bg-gray-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFormat('csv');
                    if (pastedText) handleProcessText(pastedText, 'csv');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    selectedFormat === 'csv'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  CSV (Excel / Sheets)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFormat('json');
                    if (pastedText) handleProcessText(pastedText, 'json');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    selectedFormat === 'json'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  JSON (Array / Objects)
                </button>
              </div>
            </div>

            {availableLevels && availableLevels.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-600 uppercase tracking-wider">Target Level:</span>
                <select
                  value={selectedLevelId}
                  onChange={(e) => setSelectedLevelId(e.target.value)}
                  className="bg-gray-100 text-xs font-bold text-indigo-900 rounded-xl px-3 py-1.5 border border-transparent focus:border-indigo-500 outline-none"
                >
                  {availableLevels.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex bg-gray-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'upload'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Upload File
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('paste')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'paste'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                Paste Text / Code
              </button>
            </div>
          </div>

          {/* Tab 1: Drag & Drop File Upload */}
          {activeTab === 'upload' && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files?.[0]) {
                  handleFileUpload(e.dataTransfer.files[0]);
                }
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-indigo-600 bg-indigo-50/70 scale-[1.01]'
                  : 'border-gray-300 hover:border-indigo-400 bg-gray-50/50 hover:bg-indigo-50/20'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.json,.txt"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    handleFileUpload(e.target.files[0]);
                  }
                }}
                className="hidden"
              />
              <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                <Upload className="w-7 h-7" />
              </div>
              <h4 className="text-base font-bold text-gray-900">
                {fileName ? `Loaded: ${fileName}` : `Drag and drop your ${selectedFormat.toUpperCase()} file`}
              </h4>
              <p className="text-xs text-gray-500 mt-1">
                Supports .csv, .json format with question text, options, answers, and explanations
              </p>
              <div className="mt-4 flex items-center justify-center gap-2">
                <span className="px-3 py-1 bg-white border border-gray-200 rounded-lg text-xs font-bold text-indigo-600">
                  Browse file
                </span>
              </div>
            </div>
          )}

          {/* Tab 2: Paste Raw Content */}
          {activeTab === 'paste' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Paste raw {selectedFormat.toUpperCase()} data:
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const sample = selectedFormat === 'csv' ? getSampleCSVTemplate() : getSampleJSONTemplate();
                    setPastedText(sample);
                    handleProcessText(sample, selectedFormat);
                  }}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Load sample data
                </button>
              </div>
              <textarea
                rows={8}
                value={pastedText}
                onChange={(e) => {
                  setPastedText(e.target.value);
                  handleProcessText(e.target.value, selectedFormat);
                }}
                placeholder={selectedFormat === 'csv' ? 'question_text,question_type,category,options,correct_answer...' : '[{"question_text": "...", "question_type": "single_choice", ...}]'}
                className="w-full p-3 font-mono text-xs bg-slate-900 text-emerald-400 rounded-2xl border border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
              />
            </div>
          )}

          {/* Status Message */}
          {importStatus && (
            <div
              className={`p-4 rounded-2xl border flex items-center gap-3 text-xs font-bold ${
                importStatus.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                  : 'bg-rose-50 text-rose-900 border-rose-300'
              }`}
            >
              {importStatus.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <span>{importStatus.message}</span>
            </div>
          )}

          {/* Parsed Results Overview & Verification Table */}
          {parseResult && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-gray-200">
                <div className="flex items-center gap-4 text-xs">
                  <div>
                    <span className="text-gray-500">Parsed:</span>{' '}
                    <strong className="text-gray-900">{parseResult.total}</strong>
                  </div>
                  <div>
                    <span className="text-emerald-700">Valid:</span>{' '}
                    <strong className="text-emerald-700">{parseResult.validCount}</strong>
                  </div>
                  {parseResult.errorCount > 0 && (
                    <div>
                      <span className="text-rose-600">Errors:</span>{' '}
                      <strong className="text-rose-600">{parseResult.errorCount}</strong>
                    </div>
                  )}
                </div>

                {parseResult.errorCount > 0 && (
                  <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={skipErrors}
                      onChange={(e) => setSkipErrors(e.target.checked)}
                      className="rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Skip invalid rows and import {parseResult.validCount} valid questions</span>
                  </label>
                )}
              </div>

              {/* Table */}
              <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-2xs max-h-64 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-100 text-gray-600 font-bold uppercase tracking-wider sticky top-0">
                    <tr>
                      <th className="p-3 w-12 text-center">#</th>
                      <th className="p-3">Question Prompt</th>
                      <th className="p-3 w-28">Type</th>
                      <th className="p-3 w-28">Category</th>
                      <th className="p-3 w-16 text-center">Pts</th>
                      <th className="p-3 w-28">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {parseResult.items.map((item) => (
                      <tr
                        key={item.index}
                        className={item.isValid ? 'hover:bg-gray-50' : 'bg-rose-50/40 hover:bg-rose-50/70'}
                      >
                        <td className="p-3 text-center text-gray-400 font-mono">{item.index}</td>
                        <td className="p-3 font-medium text-gray-900 max-w-xs truncate">
                          {item.raw.question_text || item.parsed?.question_text || (
                            <span className="text-gray-400 italic">Empty text</span>
                          )}
                          {item.errors.length > 0 && (
                            <p className="text-[11px] text-rose-600 font-semibold mt-0.5">
                              {item.errors.join(', ')}
                            </p>
                          )}
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 bg-gray-100 text-gray-700 font-bold rounded text-[10px] uppercase">
                            {item.raw.question_type || item.parsed?.question_type || 'Unknown'}
                          </span>
                        </td>
                        <td className="p-3 text-gray-600 truncate max-w-[100px]">
                          {item.raw.category || item.parsed?.category || 'General'}
                        </td>
                        <td className="p-3 text-center font-bold text-gray-700">
                          {item.raw.points || item.parsed?.points || 1}
                        </td>
                        <td className="p-3">
                          {item.isValid ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-rose-600 font-bold text-[11px]">
                              <AlertCircle className="w-3.5 h-3.5" /> Error
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-gray-200 bg-slate-50 flex items-center justify-between">
          <div className="text-xs text-gray-500 font-medium">
            {parseResult ? (
              <span>
                Ready to commit{' '}
                <strong className="text-indigo-900">
                  {skipErrors ? parseResult.validCount : parseResult.total}
                </strong>{' '}
                questions
              </span>
            ) : (
              <span>Upload or paste content above to preview</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-gray-600 hover:text-gray-900 rounded-xl hover:bg-gray-200/60 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleImportQuestions}
              disabled={!parseResult || parseResult.validCount === 0 || isSubmitting}
              className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-indigo-200"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Importing...</span>
                </>
              ) : (
                <>
                  <span>Import Questions</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
