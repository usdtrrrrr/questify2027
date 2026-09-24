'use client';

import React, { useState, useRef, useId, useMemo } from 'react';
import Papa from 'papaparse';
import {
  Upload,
  FileSpreadsheet,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  X,
  FileText,
  Download,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  SlidersHorizontal,
  Layers,
  HelpCircle,
  Info,
  Check,
  ChevronDown,
  ExternalLink,
  Plus,
  BookOpen
} from 'lucide-react';
import {
  ColumnMappingConfig,
  MissingColumnStrategies,
  autoDetectCsvColumns,
  parseAndValidateQuestions,
  generateSampleCsv,
  ParsedQuestionRow
} from '@/lib/csv-question-parser';
import { CsvImportGuideModal } from './CsvImportGuideModal';

interface SmartQuestionUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetTestId?: string;
  testTitle?: string;
  testCategory?: string;
  isAdmin?: boolean;
  availableLevels?: string[];
  onUploadSuccess?: (importedCount: number) => void;
}

export function SmartQuestionUploadModal({
  isOpen,
  onClose,
  targetTestId,
  testTitle,
  testCategory,
  isAdmin = false,
  availableLevels = [],
  onUploadSuccess
}: SmartQuestionUploadModalProps) {
  // Stepper: 1: Upload -> 2: Map & Strategies -> 3: Preview & Import
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Input States
  const [inputMode, setInputMode] = useState<'file' | 'paste'>('file');
  const [pastedText, setPastedText] = useState('');
  const [fileName, setFileName] = useState<string>('');
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Parsed Raw Data
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, any>[]>([]);

  // Mapping & Strategy Config
  const [mapping, setMapping] = useState<ColumnMappingConfig>({});
  const [missingFields, setMissingFields] = useState<{ field: string; label: string; required: boolean; suggestion: string }[]>([]);
  const [optionsMode, setOptionsMode] = useState<'multi_columns' | 'single_column'>('multi_columns');
  const [selectedOptionCols, setSelectedOptionCols] = useState<string[]>([]);

  const [strategies, setStrategies] = useState<MissingColumnStrategies>({
    defaultType: 'single_choice',
    autoInferType: true,
    defaultPoints: 1,
    defaultDifficulty: 'medium',
    defaultCategory: testCategory || 'General'
  });

  // Target level for admin mode
  const [selectedLevelId, setSelectedLevelId] = useState<string>(
    targetTestId || (availableLevels.length > 0 ? availableLevels[0] : 'level1_gm_1')
  );

  // AI State
  const [isAiDetecting, setIsAiDetecting] = useState(false);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<Record<string, string>>({});

  // Preview & Processing
  const [parsedRows, setParsedRows] = useState<ParsedQuestionRow[]>([]);
  const [previewFilter, setPreviewFilter] = useState<'all' | 'valid' | 'issues'>('all');
  const [selectedRowIndices, setSelectedRowIndices] = useState<Set<number>>(new Set());

  // Submit State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Handle File or Paste Parsing
  const processCsvText = (csvString: string, sourceName = 'pasted_data.csv') => {
    setErrorMessage(null);
    setSuccessMessage(null);

    Papa.parse<Record<string, any>>(csvString, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
      complete: (results) => {
        if (results.errors && results.errors.length > 0 && results.data.length === 0) {
          setErrorMessage(`CSV parsing error: ${results.errors[0].message}`);
          return;
        }

        const headers = results.meta.fields || [];
        if (headers.length === 0) {
          setErrorMessage('Could not detect any column headers in the provided data.');
          return;
        }

        const data = results.data.filter((r) => Object.values(r).some((v) => v !== null && v !== ''));
        if (data.length === 0) {
          setErrorMessage('The uploaded CSV file contains no data rows.');
          return;
        }

        setFileName(sourceName);
        setRawHeaders(headers);
        setRawRows(data);

        // Run auto-detection
        const detected = autoDetectCsvColumns(headers, data.slice(0, 3));
        setMapping(detected.mapping);
        setMissingFields(detected.missingDatabaseFields);

        if (detected.detectedFormat === 'multi_option_columns' && detected.mapping.option_columns) {
          setOptionsMode('multi_columns');
          setSelectedOptionCols(detected.mapping.option_columns);
        } else if (detected.mapping.options_single_column) {
          setOptionsMode('single_column');
        } else {
          // Default to looking for any columns starting with option/choice
          const possible = headers.filter((h) => /^(option|choice|lựa chọn|đáp án|phương án)\s*[a-d]/i.test(h));
          if (possible.length >= 2) {
            setOptionsMode('multi_columns');
            setSelectedOptionCols(possible);
            setMapping((prev) => ({ ...prev, option_columns: possible }));
          }
        }

        // Run smart AI detection in background if enabled
        runSmartAiDetection(headers, data.slice(0, 3));

        setCurrentStep(2);
      }
    });
  };

  // Run AI detector API
  const runSmartAiDetection = async (headers: string[], sampleRows: any[]) => {
    setIsAiDetecting(true);
    setAiNote(null);
    try {
      const res = await fetch('/api/questions/smart-detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headers,
          sampleRows,
          testContext: { id: targetTestId, title: testTitle, category: testCategory }
        })
      });
      const data = await res.json();
      if (data.success) {
        if (data.aiEnhanced && data.aiSuggestions) {
          setAiNote(data.aiSuggestions.explanation);
          if (data.aiSuggestions.missingHandling) {
            setAiSuggestions(data.aiSuggestions.missingHandling);
          }
        }
        if (data.mapping) {
          setMapping(data.mapping);
          if (data.mapping.option_columns && data.mapping.option_columns.length > 0) {
            setOptionsMode('multi_columns');
            setSelectedOptionCols(data.mapping.option_columns);
          } else if (data.mapping.options_single_column) {
            setOptionsMode('single_column');
          }
        }
      }
    } catch (err) {
      console.warn('AI detect failed, continuing with rule-based detection:', err);
    } finally {
      setIsAiDetecting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      processCsvText(text, file.name);
    };
    reader.readAsText(file);
  };

  const handlePasteSubmit = () => {
    if (!pastedText.trim()) {
      setErrorMessage('Please paste your CSV text first.');
      return;
    }
    processCsvText(pastedText, 'pasted_questions.csv');
  };

  const loadExampleData = (format: 'multi' | 'missing_cols' = 'missing_cols') => {
    let sample = '';
    if (format === 'missing_cols') {
      // Intentionally missing Type, Points, Difficulty, Category to show smart suggestion
      sample = [
        'Câu hỏi,Lựa chọn A,Lựa chọn B,Lựa chọn C,Lựa chọn D,Đáp án,Giải thích',
        '"Bộ phận nào lưu trữ dữ liệu tạm thời khi máy tính hoạt động?","Ổ cứng HDD","Bộ nhớ RAM","Thẻ nhớ SD","ROM","B","RAM là bộ nhớ truy xuất ngẫu nhiên, lưu trữ tạm thời."',
        '"Đâu là trình duyệt web phổ biến hiện nay?","Google Chrome","Adobe Photoshop","Microsoft Excel","VLC Media Player","A","Google Chrome là trình duyệt web được sử dụng rộng rãi."',
        '"Giao thức nào mã hóa truyền thông trên World Wide Web?","HTTP","FTP","HTTPS","Telnet","HTTPS","HTTPS mã hóa dữ liệu truyền tải bằng SSL/TLS để bảo mật."',
        '"Hành vi nào giúp bảo vệ tài khoản trực tuyến?","Dùng mật khẩu đơn giản","Bật xác thực 2 yếu tố (2FA)","Chia sẻ mật khẩu cho bạn bè","Không bao giờ đăng xuất trên máy lạ","B","Xác thực 2 yếu tố ngăn chặn xâm nhập trái phép."'
      ].join('\n');
    } else {
      sample = generateSampleCsv('multi_choice');
    }
    setPastedText(sample);
    setInputMode('paste');
    processCsvText(sample, 'sample_questions.csv');
  };

  const downloadSampleTemplate = (type: 'multi_choice' | 'compact') => {
    const csvContent = generateSampleCsv(type);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `question_template_${type}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Step 2 -> Step 3: Run Validation & Parsing
  const goToPreview = () => {
    if (!mapping.question_text) {
      setErrorMessage('Please map the Question Text column before proceeding.');
      return;
    }
    if (optionsMode === 'multi_columns' && selectedOptionCols.length < 2) {
      setErrorMessage('Please select at least 2 Option columns (e.g. Option A, Option B).');
      return;
    }
    if (optionsMode === 'single_column' && !mapping.options_single_column) {
      setErrorMessage('Please select which column contains the choices list.');
      return;
    }
    if (!mapping.correct_answer) {
      setErrorMessage('Please select the Correct Answer column.');
      return;
    }

    setErrorMessage(null);

    const activeMapping: ColumnMappingConfig = {
      ...mapping,
      option_columns: optionsMode === 'multi_columns' ? selectedOptionCols : undefined,
      options_single_column: optionsMode === 'single_column' ? mapping.options_single_column : undefined
    };

    const parsed = parseAndValidateQuestions(rawRows, activeMapping, strategies);
    setParsedRows(parsed.rows);

    // Default select all valid & warning rows
    const initialSelected = new Set<number>();
    parsed.rows.forEach((r) => {
      if (r.status !== 'error') {
        initialSelected.add(r.rowNumber);
      }
    });
    setSelectedRowIndices(initialSelected);

    setCurrentStep(3);
  };

  // Toggle row selection
  const toggleRowSelection = (rowNum: number) => {
    setSelectedRowIndices((prev) => {
      const next = new Set(prev);
      if (next.has(rowNum)) next.delete(rowNum);
      else next.add(rowNum);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedRowIndices.size === parsedRows.filter((r) => r.status !== 'error').length) {
      setSelectedRowIndices(new Set());
    } else {
      const all = new Set<number>();
      parsedRows.forEach((r) => {
        if (r.status !== 'error') all.add(r.rowNumber);
      });
      setSelectedRowIndices(all);
    }
  };

  // Execute Bulk Import
  const handleExecuteImport = async () => {
    const selectedQuestions = parsedRows
      .filter((r) => selectedRowIndices.has(r.rowNumber) && r.status !== 'error')
      .map((r) => ({
        question_text: r.question_text,
        question_type: r.question_type,
        options: r.options,
        correct_answer: r.correct_answer,
        explanation: r.explanation,
        points: r.points,
        difficulty: r.difficulty,
        category: r.category || testCategory || 'General',
        tags: r.tags
      }));

    if (selectedQuestions.length === 0) {
      setErrorMessage('Please select at least one valid question to import.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      let endpoint = '';
      let payload: any = { questions: selectedQuestions };

      if (targetTestId) {
        endpoint = `/api/educator/tests/${targetTestId}/smart-upload`;
      } else {
        endpoint = `/api/admin/questions/smart-upload`;
        payload.targetLevelId = selectedLevelId;
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to upload questions.');
      }

      setSuccessMessage(data.message || `Successfully imported ${data.count} questions!`);
      if (onUploadSuccess) {
        onUploadSuccess(data.count);
      }

      setTimeout(() => {
        onClose();
      }, 1600);
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected error occurred during import.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered preview rows
  const filteredPreviewRows = useMemo(() => {
    if (previewFilter === 'valid') return parsedRows.filter((r) => r.status === 'valid');
    if (previewFilter === 'issues') return parsedRows.filter((r) => r.status !== 'valid');
    return parsedRows;
  }, [parsedRows, previewFilter]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-800">Smart Question Import (CSV)</h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  Auto-Detect Ready
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {targetTestId ? (
                  <>
                    Importing into test: <span className="font-semibold text-slate-700">{testTitle || targetTestId}</span>
                  </>
                ) : (
                  'Importing into Question Bank with intelligent column mapping & fallback strategies'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Progress */}
        <div className="px-6 py-3 bg-white border-b border-slate-100 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${
                currentStep >= 1 ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'
              }`}
            >
              1
            </div>
            <span className={`font-medium ${currentStep === 1 ? 'text-slate-900 font-bold' : 'text-slate-500'}`}>
              Upload & Raw Data
            </span>
          </div>

          <div className="w-8 h-[2px] bg-slate-200" />

          <div className="flex items-center gap-2">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${
                currentStep >= 2 ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'
              }`}
            >
              2
            </div>
            <span className={`font-medium ${currentStep === 2 ? 'text-slate-900 font-bold' : 'text-slate-500'}`}>
              Auto-Map & Missing Columns
            </span>
          </div>

          <div className="w-8 h-[2px] bg-slate-200" />

          <div className="flex items-center gap-2">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${
                currentStep === 3 ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'
              }`}
            >
              3
            </div>
            <span className={`font-medium ${currentStep === 3 ? 'text-slate-900 font-bold' : 'text-slate-500'}`}>
              Verify & Bulk Import
            </span>
          </div>
        </div>

        {/* Global Error or Success Alert */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <div className="flex-1">{errorMessage}</div>
            <button type="button" onClick={() => setErrorMessage(null)} className="text-rose-400 hover:text-rose-700">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {successMessage && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className="font-semibold">{successMessage}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* STEP 1: UPLOAD / PASTE */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setInputMode('file')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      inputMode === 'file'
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Upload CSV File
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputMode('paste')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      inputMode === 'paste'
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Paste Raw Data / Table
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowGuideModal(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg font-bold border border-indigo-200/60 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    CSV Template Guide
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => loadExampleData('missing_cols')}
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-semibold"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Load Sample (Auto-Detect Demo)
                  </button>
                  <span className="text-slate-300">|</span>
                  <div className="relative group">
                    <button
                      type="button"
                      onClick={() => downloadSampleTemplate('multi_choice')}
                      className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Template
                    </button>
                  </div>
                </div>
              </div>

              {inputMode === 'file' ? (
                <label
                  htmlFor={fileInputId}
                  className="border-2 border-dashed border-slate-200 hover:border-primary/50 hover:bg-primary/[0.02] transition-colors rounded-2xl p-10 flex flex-col items-center justify-center text-center cursor-pointer group"
                >
                  <input
                    ref={fileInputRef}
                    id={fileInputId}
                    type="file"
                    accept=".csv,.tsv,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform mb-4">
                    <Upload className="w-7 h-7" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-800">
                    Click to browse or drop your CSV file here
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm">
                    Supports <span className="font-mono">.csv</span>, <span className="font-mono">.tsv</span>, or exported spreadsheets.
                    Our AI automatically matches your columns even if names differ!
                  </p>
                  <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Supports English & Vietnamese formats
                  </div>
                </label>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Paste spreadsheet rows or raw CSV with headers:</span>
                    <span className="font-mono text-[11px]">{pastedText.split('\n').filter(Boolean).length} lines</span>
                  </div>
                  <textarea
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder="Question,Option A,Option B,Option C,Option D,Correct Answer&#10;What does RAM stand for?,Random Access Memory,Read Always Memory,Rapid Action Module,Real Application Mode,A"
                    rows={8}
                    className="w-full p-4 rounded-xl border border-slate-200 font-mono text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-y"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handlePasteSubmit}
                      disabled={!pastedText.trim()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-sm hover:bg-primary/90 disabled:opacity-50 transition-all"
                    >
                      Parse & Auto-Detect Columns
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Explanatory cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs space-y-1">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                    Auto-Detect Columns
                  </div>
                  <p className="text-slate-500 text-[11px] leading-relaxed">
                    Recognizes column names like &quot;Prompt&quot;, &quot;Câu hỏi&quot;, &quot;A/B/C/D&quot;, &quot;Answer&quot;, &quot;Đáp án&quot; automatically.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs space-y-1">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600" />
                    Handles Missing Columns
                  </div>
                  <p className="text-slate-500 text-[11px] leading-relaxed">
                    Missing Type or Difficulty? We auto-infer single/multiple choice and apply smart defaults.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs space-y-1">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Answer Letter Resolution
                  </div>
                  <p className="text-slate-500 text-[11px] leading-relaxed">
                    Correct answers given as &quot;A&quot;, &quot;B&quot;, &quot;C&quot;, &quot;D&quot; or &quot;1, 2&quot; are mapped to full option texts.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: AUTO-MAP & MISSING COLUMN STRATEGIES */}
          {currentStep === 2 && (
            <div className="space-y-6">
              {/* Top AI / Detection Summary Bar */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-primary/5 via-indigo-50/50 to-emerald-50/50 border border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-800">
                        {aiNote || 'Columns Auto-Detected Successfully'}
                      </span>
                      {isAiDetecting && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-primary animate-pulse">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          AI analyzing...
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Found <span className="font-semibold text-slate-700">{rawRows.length} rows</span> with{' '}
                      <span className="font-semibold text-slate-700">{rawHeaders.length} columns</span> in {fileName}.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => runSmartAiDetection(rawHeaders, rawRows.slice(0, 3))}
                  disabled={isAiDetecting}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-primary/20 text-primary hover:bg-primary/5 rounded-lg text-xs font-bold transition-all shadow-sm shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  {isAiDetecting ? 'Analyzing...' : 'Re-Run AI Detection'}
                </button>
              </div>

              {/* Column Mapping Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Database Column Mappings
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Select which CSV header maps to each database question field
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* 1. Question Prompt */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                        Question Text / Prompt
                        <span className="text-rose-500 font-bold">*</span>
                      </label>
                      {mapping.question_text && (
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100/60 px-1.5 py-0.5 rounded">
                          Mapped
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <select
                        value={mapping.question_text || ''}
                        onChange={(e) => setMapping({ ...mapping, question_text: e.target.value })}
                        className="w-full appearance-none pl-2.5 pr-8 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:ring-1 focus:ring-primary outline-none cursor-pointer"
                      >
                        <option value="">-- Select CSV Column --</option>
                        {rawHeaders.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  {/* 2. Correct Answer */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                        Correct Answer Key
                        <span className="text-rose-500 font-bold">*</span>
                      </label>
                      {mapping.correct_answer && (
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100/60 px-1.5 py-0.5 rounded">
                          Mapped
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <select
                        value={mapping.correct_answer || ''}
                        onChange={(e) => setMapping({ ...mapping, correct_answer: e.target.value })}
                        className="w-full appearance-none pl-2.5 pr-8 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:ring-1 focus:ring-primary outline-none cursor-pointer"
                      >
                        <option value="">-- Select CSV Column (e.g. Answer, Key, Đáp án) --</option>
                        {rawHeaders.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>
                </div>

                {/* 3. Options Setup */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-800">
                      Answer Choices / Options Format <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex items-center gap-3 text-xs">
                      <label className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-700">
                        <input
                          type="radio"
                          name="optionsFormat"
                          checked={optionsMode === 'multi_columns'}
                          onChange={() => setOptionsMode('multi_columns')}
                          className="text-primary focus:ring-primary"
                        />
                        Separate Columns (Option A, B, C, D)
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-700">
                        <input
                          type="radio"
                          name="optionsFormat"
                          checked={optionsMode === 'single_column'}
                          onChange={() => setOptionsMode('single_column')}
                          className="text-primary focus:ring-primary"
                        />
                        Single Delimited Column (| or ;)
                      </label>
                    </div>
                  </div>

                  {optionsMode === 'multi_columns' ? (
                    <div>
                      <span className="text-[11px] text-slate-500 block mb-2">
                        Select which columns represent choices for each question:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {rawHeaders.map((h) => {
                          const isSelected = selectedOptionCols.includes(h);
                          return (
                            <button
                              key={h}
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  setSelectedOptionCols(selectedOptionCols.filter((c) => c !== h));
                                } else {
                                  setSelectedOptionCols([...selectedOptionCols, h]);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                                isSelected
                                  ? 'bg-primary text-white shadow-sm'
                                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3" />}
                              {h}
                            </button>
                          );
                        })}
                      </div>
                      {selectedOptionCols.length < 2 && (
                        <p className="text-[11px] text-rose-500 mt-2">
                          Please select at least 2 option columns (currently selected: {selectedOptionCols.length}).
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="relative">
                      <select
                        value={mapping.options_single_column || ''}
                        onChange={(e) => setMapping({ ...mapping, options_single_column: e.target.value })}
                        className="w-full appearance-none pl-2.5 pr-8 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:ring-1 focus:ring-primary outline-none cursor-pointer"
                      >
                        <option value="">-- Select Column holding delimited choices --</option>
                        {rawHeaders.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                    </div>
                  )}
                </div>

                {/* 4. Optional Columns (Explanation, Type, Points, Difficulty, Category) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Explanation */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Explanation / Rationale</label>
                    <div className="relative">
                      <select
                        value={mapping.explanation || ''}
                        onChange={(e) => setMapping({ ...mapping, explanation: e.target.value })}
                        className="w-full appearance-none pl-2 pr-7 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 cursor-pointer outline-none"
                      >
                        <option value="">(None / Leave blank)</option>
                        {rawHeaders.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3 h-3 text-slate-400 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  {/* Question Type column if present */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Question Type Column</label>
                    <div className="relative">
                      <select
                        value={mapping.question_type || ''}
                        onChange={(e) => setMapping({ ...mapping, question_type: e.target.value })}
                        className="w-full appearance-none pl-2 pr-7 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 cursor-pointer outline-none"
                      >
                        <option value="">(Not in CSV - Use Auto-Infer)</option>
                        {rawHeaders.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3 h-3 text-slate-400 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  {/* Difficulty column if present */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Difficulty Column</label>
                    <div className="relative">
                      <select
                        value={mapping.difficulty || ''}
                        onChange={(e) => setMapping({ ...mapping, difficulty: e.target.value })}
                        className="w-full appearance-none pl-2 pr-7 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 cursor-pointer outline-none"
                      >
                        <option value="">(Not in CSV - Use Default)</option>
                        {rawHeaders.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3 h-3 text-slate-400 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>
                </div>
              </div>

              {/* MISSING DATABASE COLUMNS STRATEGY SECTION (CRITICAL REQUIREMENT) */}
              <div className="p-4 rounded-xl border border-amber-200/80 bg-amber-50/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-amber-600" />
                    <h3 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                      Missing Column Smart Handling & Fallbacks
                    </h3>
                  </div>
                  <span className="text-[11px] text-amber-700 font-medium">
                    Auto-resolves fields not present in your CSV
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                  {/* Strategy: Question Type */}
                  <div className="p-3 rounded-xl bg-white border border-amber-200/60 shadow-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">Question Type</span>
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                        Missing in CSV
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      {aiSuggestions.question_type ||
                        'Smart infer based on options and answers (single choice vs multiple choice).'}
                    </p>
                    <div className="space-y-1.5 pt-1">
                      <label className="flex items-center gap-1.5 text-xs text-slate-700 font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={strategies.autoInferType}
                          onChange={(e) => setStrategies({ ...strategies, autoInferType: e.target.checked })}
                          className="rounded text-primary focus:ring-primary"
                        />
                        Auto-infer type per question
                      </label>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <span>Fallback:</span>
                        <div className="relative inline-flex items-center">
                          <select
                            value={strategies.defaultType}
                            onChange={(e) => setStrategies({ ...strategies, defaultType: e.target.value })}
                            className="appearance-none pl-2 pr-6 py-1 rounded border border-slate-200 text-xs font-semibold bg-white cursor-pointer outline-none"
                          >
                            <option value="single_choice">Single Choice</option>
                            <option value="multiple_choice">Multiple Choice</option>
                            <option value="multiple_true_false">True / False</option>
                          </select>
                          <ChevronDown className="w-3 h-3 text-slate-400 pointer-events-none absolute right-1.5" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Strategy: Points */}
                  <div className="p-3 rounded-xl bg-white border border-amber-200/60 shadow-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">Points / Score</span>
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                        Missing in CSV
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      {aiSuggestions.points || 'Assign standard score weight for each imported question.'}
                    </p>
                    <div className="flex items-center gap-2 pt-1 text-xs">
                      <span className="text-slate-600 font-medium">Default Points:</span>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={strategies.defaultPoints}
                        onChange={(e) =>
                          setStrategies({ ...strategies, defaultPoints: Math.max(1, parseInt(e.target.value, 10) || 1) })
                        }
                        className="w-16 p-1 rounded border border-slate-200 text-xs font-semibold text-center"
                      />
                      <span className="text-slate-500">pt(s)</span>
                    </div>
                  </div>

                  {/* Strategy: Difficulty */}
                  <div className="p-3 rounded-xl bg-white border border-amber-200/60 shadow-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">Difficulty</span>
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                        Missing in CSV
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      {aiSuggestions.difficulty || 'Default difficulty level when not specified in CSV.'}
                    </p>
                    <div className="flex items-center gap-2 pt-1 text-xs">
                      <span className="text-slate-600 font-medium">Level:</span>
                      <div className="relative inline-flex items-center">
                        <select
                          value={strategies.defaultDifficulty}
                          onChange={(e) => setStrategies({ ...strategies, defaultDifficulty: e.target.value })}
                          className="appearance-none pl-2 pr-6 py-1 rounded border border-slate-200 text-xs font-semibold bg-white cursor-pointer outline-none"
                        >
                          <option value="easy">Easy</option>
                          <option value="medium">Medium</option>
                          <option value="hard">Hard</option>
                        </select>
                        <ChevronDown className="w-3 h-3 text-slate-400 pointer-events-none absolute right-1.5" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Admin target level picker if applicable */}
              {isAdmin && !targetTestId && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-800">Target Level / Test ID:</span>
                    <p className="text-[11px] text-slate-500">Associate imported questions with this test identifier.</p>
                  </div>
                  <div className="relative inline-flex items-center">
                    <select
                      value={selectedLevelId}
                      onChange={(e) => setSelectedLevelId(e.target.value)}
                      className="appearance-none pl-2.5 pr-7 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-xs cursor-pointer outline-none"
                    >
                      {availableLevels.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                      {availableLevels.length === 0 && <option value="level1_gm_1">level1_gm_1</option>}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2" />
                  </div>
                </div>
              )}

              {/* Bottom Nav */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Upload
                </button>

                <button
                  type="button"
                  onClick={goToPreview}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-sm hover:bg-primary/90 transition-all"
                >
                  Preview Questions & Validate
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: PREVIEW & IMPORT */}
          {currentStep === 3 && (
            <div className="space-y-5">
              {/* Summary Stats Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-800">Total Parsed:</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 font-mono font-bold">
                      {parsedRows.length}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-slate-600">Valid:</span>
                    <span className="font-bold text-emerald-700">
                      {parsedRows.filter((r) => r.status === 'valid').length}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span className="text-slate-600">Resolved Warnings:</span>
                    <span className="font-bold text-amber-700">
                      {parsedRows.filter((r) => r.status === 'warning').length}
                    </span>
                  </div>

                  {parsedRows.some((r) => r.status === 'error') && (
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      <span className="text-slate-600">Errors:</span>
                      <span className="font-bold text-rose-700">
                        {parsedRows.filter((r) => r.status === 'error').length}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex bg-slate-200/70 p-0.5 rounded-lg text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setPreviewFilter('all')}
                      className={`px-2.5 py-1 rounded-md transition-all ${
                        previewFilter === 'all' ? 'bg-white shadow-xs text-slate-800' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      All ({parsedRows.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewFilter('valid')}
                      className={`px-2.5 py-1 rounded-md transition-all ${
                        previewFilter === 'valid' ? 'bg-white shadow-xs text-slate-800' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Valid
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewFilter('issues')}
                      className={`px-2.5 py-1 rounded-md transition-all ${
                        previewFilter === 'issues' ? 'bg-white shadow-xs text-slate-800' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Warnings & Errors
                    </button>
                  </div>
                </div>
              </div>

              {/* Selection Bar */}
              <div className="flex items-center justify-between text-xs px-1 text-slate-500">
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="font-bold text-primary hover:underline"
                >
                  {selectedRowIndices.size === parsedRows.filter((r) => r.status !== 'error').length
                    ? 'Deselect All'
                    : 'Select All Valid'}
                </button>
                <span>
                  <span className="font-bold text-slate-800">{selectedRowIndices.size}</span> of{' '}
                  <span className="font-bold text-slate-800">{parsedRows.length}</span> questions selected for import
                </span>
              </div>

              {/* Questions Preview List */}
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {filteredPreviewRows.map((row) => {
                  const isSelected = selectedRowIndices.has(row.rowNumber);
                  const isError = row.status === 'error';

                  return (
                    <div
                      key={row.rowNumber}
                      className={`p-4 rounded-xl border transition-all ${
                        isError
                          ? 'border-rose-200 bg-rose-50/40 opacity-75'
                          : isSelected
                          ? 'border-primary/30 bg-primary/[0.02] shadow-xs'
                          : 'border-slate-200 bg-white opacity-60'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          disabled={isError}
                          checked={isSelected}
                          onChange={() => toggleRowSelection(row.rowNumber)}
                          className="mt-1 rounded text-primary focus:ring-primary shrink-0"
                        />

                        <div className="flex-1 space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-slate-400">
                                #{row.rowNumber}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
                                {row.question_type.replace('_', ' ')}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold text-indigo-700 bg-indigo-50">
                                {row.points} pt{row.points > 1 ? 's' : ''}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold text-slate-500 bg-slate-100">
                                {row.difficulty}
                              </span>
                            </div>

                            {row.status === 'valid' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Ready
                              </span>
                            )}
                            {row.status === 'warning' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Resolved
                              </span>
                            )}
                            {row.status === 'error' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600">
                                <AlertCircle className="w-3.5 h-3.5" />
                                Invalid
                              </span>
                            )}
                          </div>

                          {/* Question Text */}
                          <p className="text-xs font-bold text-slate-900 leading-snug">
                            {row.question_text || <span className="text-rose-500 italic">Empty question prompt</span>}
                          </p>

                          {/* Options */}
                          {row.options.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                              {row.options.map((opt, idx) => {
                                const isCorrect = row.correct_answer.includes(opt);
                                const letter = String.fromCharCode(65 + idx);
                                return (
                                  <div
                                    key={idx}
                                    className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-2 border ${
                                      isCorrect
                                        ? 'border-emerald-300 bg-emerald-50/80 text-emerald-900 font-semibold'
                                        : 'border-slate-200/80 bg-white text-slate-600'
                                    }`}
                                  >
                                    <span className="font-bold text-[10px] opacity-60">{letter}.</span>
                                    <span className="truncate">{opt}</span>
                                    {isCorrect && (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 ml-auto shrink-0" />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Issues / Notices */}
                          {row.issues.length > 0 && (
                            <div className="text-[11px] space-y-0.5 pt-1">
                              {row.issues.map((iss, i) => (
                                <div
                                  key={i}
                                  className={`flex items-center gap-1.5 ${
                                    isError ? 'text-rose-600 font-medium' : 'text-amber-700'
                                  }`}
                                >
                                  <Info className="w-3 h-3 shrink-0" />
                                  <span>{iss}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Explanation if present */}
                          {row.explanation && (
                            <p className="text-[11px] text-slate-500 italic pt-1">
                              <span className="font-semibold text-slate-700">Explanation:</span> {row.explanation}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Adjust Mappings & Strategies
                </button>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleExecuteImport}
                    disabled={selectedRowIndices.size === 0 || isSubmitting}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-md hover:bg-primary/90 disabled:opacity-50 transition-all"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Importing Questions...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        Import {selectedRowIndices.size} Question{selectedRowIndices.size > 1 ? 's' : ''}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CSV Import Template Guide Modal */}
      <CsvImportGuideModal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        onSelectSample={(sample) => {
          setPastedText(sample);
          setInputMode('paste');
          processCsvText(sample, 'template_questions.csv');
        }}
      />
    </div>
  );
}
