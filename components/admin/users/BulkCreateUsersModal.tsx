// components/admin/users/BulkCreateUsersModal.tsx — Admin bulk student account creation with preview, per-row status, batching, and CSV export using ModalShell
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Loader2,
  Trash2,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  RefreshCw,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import { ModalShell } from '@/components/shared/ModalShell';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import type {
  BulkStudentInput,
  BulkCreateRequest,
  BulkCreateResponse,
  BulkStudentResultItem
} from '@/lib/types/bulk-user';

export type RowStatus = 'idle' | 'pending' | 'creating' | 'success' | 'error';

export interface BulkStudentRow {
  id: string;
  displayName: string;
  username: string;
  password: string;
  loginCode: string;
  status: RowStatus;
  error?: string;
  createdUser?: BulkStudentResultItem;
}

interface GroupItem {
  id: string;
  _id?: string;
  name: string;
  schoolName?: string;
  gradeLevel?: string;
  studentEmails?: string[];
  studentCount?: number;
}

interface BulkCreateUsersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUsersCreated: (message: string) => void;
}

const BATCH_SIZE = 5;

function generateAlphaCode(): string {
  // 6 characters: 4-5 digits and 1-2 unambiguous uppercase letters (excluding O/0, I/1, L)
  const digits = '23456789';
  const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const numLetters = Math.random() < 0.5 ? 1 : 2;
  const numDigits = 6 - numLetters;
  const chars: string[] = [];
  for (let i = 0; i < numLetters; i++) {
    chars.push(letters.charAt(Math.floor(Math.random() * letters.length)));
  }
  for (let i = 0; i < numDigits; i++) {
    chars.push(digits.charAt(Math.floor(Math.random() * digits.length)));
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function normalizeName(name: string): string {
  return name.replace(/\s+/g, ' ').trim();
}

function nameToUsername(name: string): string {
  const clean = normalizeName(name);
  return (
    clean
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .replace(/[^a-z0-9]/g, '')
      .trim() || 'student'
  );
}

export function BulkCreateUsersModal({ isOpen, onClose, onUsersCreated }: BulkCreateUsersModalProps) {
  const { t } = useLanguage();

  const [namesText, setNamesText] = useState('');
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [groupsError, setGroupsError] = useState<string | null>(null);

  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [rows, setRows] = useState<BulkStudentRow[]>([]);
  const [step, setStep] = useState<'input' | 'preview' | 'completed'>('input');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ current: number; total: number }>({ current: 0, total: 0 });
  const [createdSummary, setCreatedSummary] = useState<BulkStudentResultItem[]>([]);

  const fetchGroups = async () => {
    setLoadingGroups(true);
    setGroupsError(null);
    try {
      const res = await fetch('/api/groups?all=true');
      if (!res.ok) {
        throw new Error(t('admin.bulkUsers.loadGroupsError') || 'Failed to fetch groups');
      }
      const data = await res.json();
      if (Array.isArray(data.groups)) {
        setGroups(data.groups);
      } else {
        setGroups([]);
      }
    } catch (err: any) {
      console.error('Error fetching groups for bulk create:', err);
      setGroupsError(err.message || t('admin.bulkUsers.loadGroupsError'));
    } finally {
      setLoadingGroups(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchGroups();
    }
  }, [isOpen]);

  const handleGeneratePreview = () => {
    setError(null);
    const lines = namesText
      .split('\n')
      .map((l) => normalizeName(l))
      .filter((l) => Boolean(l));

    if (lines.length === 0) {
      setError(t('admin.bulkUsers.emptyListError'));
      return;
    }

    const usernameCounts: Record<string, number> = {};
    const generated: BulkStudentRow[] = lines.map((name) => {
      const baseUser = nameToUsername(name);
      usernameCounts[baseUser] = (usernameCounts[baseUser] || 0) + 1;
      const count = usernameCounts[baseUser];
      const finalUsername = count === 1 ? baseUser : `${baseUser}${count}`;
      const defaultPassword = `${baseUser}@123`;
      const code = generateAlphaCode();

      return {
        id: Math.random().toString(36).substring(2, 10),
        displayName: name,
        username: finalUsername,
        password: defaultPassword,
        loginCode: code,
        status: 'idle'
      };
    });

    setRows(generated);
    setProgress({ current: 0, total: generated.length });
    setStep('preview');
  };

  const handleUpdateRow = (id: string, field: keyof BulkStudentRow, value: string) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              [field]: value,
              ...(field === 'username' || field === 'displayName'
                ? { error: undefined, status: r.status === 'error' ? 'idle' : r.status }
                : {})
            }
          : r
      )
    );
  };

  const handleDeleteRow = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleRegenerateCode = (id: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, loginCode: generateAlphaCode() } : r))
    );
  };

  const failedRowsCount = useMemo(() => {
    return rows.filter((r) => r.status === 'error').length;
  }, [rows]);

  const successfulRowsCount = useMemo(() => {
    return rows.filter((r) => r.status === 'success').length;
  }, [rows]);

  const handleConfirmSubmit = async () => {
    setError(null);
    if (rows.length === 0) {
      setError(t('admin.bulkUsers.emptyListError'));
      return;
    }

    // Filter rows that still need creation (exclude already successful ones)
    const targetRows = rows.filter((r) => r.status !== 'success');
    if (targetRows.length === 0) {
      setStep('completed');
      return;
    }

    // Check duplicate usernames among pending rows
    const uniqueUsernames = new Set(targetRows.map((r) => r.username.trim().toLowerCase()));
    if (uniqueUsernames.size !== targetRows.length) {
      setError(t('admin.bulkUsers.duplicateUsernameError'));
      return;
    }

    try {
      setLoading(true);
      const totalToCreate = targetRows.length;
      setProgress({ current: 0, total: totalToCreate });

      // Mark targeted rows as pending
      const targetIds = new Set(targetRows.map((r) => r.id));
      setRows((prev) =>
        prev.map((r) => (targetIds.has(r.id) ? { ...r, status: 'pending', error: undefined } : r))
      );

      let processedSoFar = 0;
      const accumulatedResults: BulkStudentResultItem[] = [...createdSummary];

      // Process in client batches of 5 (BATCH_SIZE)
      for (let i = 0; i < targetRows.length; i += BATCH_SIZE) {
        const chunk = targetRows.slice(i, i + BATCH_SIZE);
        const chunkIds = new Set(chunk.map((c) => c.id));

        // Mark current chunk as creating
        setRows((prev) =>
          prev.map((r) => (chunkIds.has(r.id) ? { ...r, status: 'creating' } : r))
        );

        const payload: BulkCreateRequest = {
          students: chunk.map((r) => ({
            id: r.id,
            displayName: normalizeName(r.displayName),
            username: r.username.trim().toLowerCase(),
            password: r.password,
            loginCode: r.loginCode.trim()
          })),
          groupId: selectedGroupId || null
        };

        try {
          const res = await fetch('/api/admin/users/bulk', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });

          const data: BulkCreateResponse = await res.json();

          if (!res.ok && (!data.results || data.results.length === 0)) {
            // Entire batch failed
            setRows((prev) =>
              prev.map((r) =>
                chunkIds.has(r.id)
                  ? { ...r, status: 'error', error: data.error || 'Batch creation failed' }
                  : r
              )
            );
          } else {
            // Process per-item result
            const resultMap = new Map<string, BulkStudentResultItem>();
            (data.results || []).forEach((item) => {
              if (item.id) resultMap.set(item.id, item);
              else if (item.username) resultMap.set(item.username.toLowerCase(), item);
            });

            setRows((prev) =>
              prev.map((r) => {
                if (!chunkIds.has(r.id)) return r;
                const resItem = resultMap.get(r.id) || resultMap.get(r.username.toLowerCase());
                if (resItem) {
                  if (resItem.success) {
                    accumulatedResults.push(resItem);
                    return {
                      ...r,
                      status: 'success',
                      error: undefined,
                      createdUser: resItem
                    };
                  } else {
                    return {
                      ...r,
                      status: 'error',
                      error: resItem.error || 'Failed to create'
                    };
                  }
                }
                return {
                  ...r,
                  status: 'error',
                  error: 'No result returned from server'
                };
              })
            );
          }
        } catch (batchErr: any) {
          setRows((prev) =>
            prev.map((r) =>
              chunkIds.has(r.id)
                ? { ...r, status: 'error', error: batchErr.message || 'Network error' }
                : r
            )
          );
        }

        processedSoFar += chunk.length;
        setProgress({
          current: Math.min(processedSoFar, totalToCreate),
          total: totalToCreate
        });
      }

      setCreatedSummary(accumulatedResults);

      // Verify final status
      setRows((latestRows) => {
        const hasErrors = latestRows.some((r) => r.status === 'error');
        const successCount = latestRows.filter((r) => r.status === 'success').length;
        if (!hasErrors && successCount > 0) {
          setStep('completed');
          onUsersCreated(
            t('admin.bulkUsers.completedSubtitle', {
              successCount,
              totalCount: latestRows.length
            })
          );
        }
        return latestRows;
      });
    } catch (err: any) {
      setError(err.message || t('admin.bulkUsers.genericError'));
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadCsv = () => {
    const listToExport = createdSummary.length > 0 ? createdSummary : rows;
    if (listToExport.length === 0) return;

    const headers = [
      t('admin.bulkUsers.colNo'),
      t('admin.bulkUsers.colName'),
      t('admin.bulkUsers.colUsername'),
      t('admin.bulkUsers.colPassword'),
      t('admin.bulkUsers.colLoginCode')
    ];
    const csvRows = [headers.join(',')];

    listToExport.forEach((item, idx) => {
      const row = [
        idx + 1,
        `"${(item.displayName || '').replace(/"/g, '""')}"`,
        `"${(item.username || '').replace(/"/g, '""')}"`,
        `"${(item.password || '').replace(/"/g, '""')}"`,
        `"${(item.loginCode || '').replace(/"/g, '""')}"`
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = '\uFEFF' + csvRows.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `danh_sach_tai_khoan_hoc_sinh_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleResetAndClose = () => {
    setNamesText('');
    setSelectedGroupId('');
    setRows([]);
    setStep('input');
    setError(null);
    setProgress({ current: 0, total: 0 });
    setCreatedSummary([]);
    onClose();
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={handleResetAndClose}
      maxWidth="3xl"
      icon={<Users className="w-5 h-5 text-indigo-600" />}
      title={t('admin.bulkUsers.title')}
      description={t('admin.bulkUsers.subtitle')}
      footer={
        <div className="w-full">
          {step === 'input' && (
            <div className="flex items-center justify-end gap-3 w-full">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer"
              >
                {t('admin.bulkUsers.cancelBtn')}
              </button>
              <button
                type="button"
                onClick={handleGeneratePreview}
                disabled={!namesText.trim()}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>{t('admin.bulkUsers.previewTitle', { count: '' }).replace(/\(\s*\)/, '').trim()}</span>
              </button>
            </div>
          )}

          {step === 'preview' && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>
                  {t('admin.bulkUsers.namesCount', { count: rows.length })}
                </span>
                {successfulRowsCount > 0 && (
                  <span className="text-emerald-600 font-semibold">
                    • {successfulRowsCount} {t('admin.bulkUsers.statusSuccess').toLowerCase()}
                  </span>
                )}
                {failedRowsCount > 0 && (
                  <span className="text-rose-600 font-semibold">
                    • {failedRowsCount} {t('admin.bulkUsers.statusError').toLowerCase()}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => setStep('input')}
                  disabled={loading}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer disabled:opacity-50"
                >
                  {t('admin.bulkUsers.backBtn')}
                </button>

                {failedRowsCount > 0 ? (
                  <button
                    type="button"
                    onClick={handleConfirmSubmit}
                    disabled={loading}
                    className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm transition-all"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>
                          {t('admin.bulkUsers.creatingProgress', {
                            current: progress.current,
                            total: progress.total
                          })}
                        </span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-4 h-4" />
                        <span>{t('admin.bulkUsers.retryFailedBtn', { count: failedRowsCount })}</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleConfirmSubmit}
                    disabled={loading || rows.length === 0}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm transition-all"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>
                          {t('admin.bulkUsers.creatingProgress', {
                            current: progress.current,
                            total: progress.total
                          })}
                        </span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t('admin.bulkUsers.confirmCreateBtn', { count: rows.length })}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )}

          {step === 'completed' && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="w-full sm:w-auto px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all"
              >
                <Download className="w-4 h-4" />
                <span>{t('admin.bulkUsers.downloadCsvBtn')}</span>
              </button>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold cursor-pointer transition-colors"
              >
                {t('admin.bulkUsers.closeBtn')}
              </button>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-4 py-1">
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: INPUT NAMES & GROUP */}
        {step === 'input' && (
          <div className="space-y-4">
            {/* Cohort selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('admin.bulkUsers.groupLabel')}
              </label>

              {loadingGroups ? (
                <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                  <span>{t('admin.bulkUsers.loadingGroups')}</span>
                </div>
              ) : groupsError ? (
                <div className="flex items-center justify-between px-3.5 py-2 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700">
                  <span className="flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {groupsError}
                  </span>
                  <button
                    type="button"
                    onClick={fetchGroups}
                    className="px-2.5 py-1 bg-white dark:bg-slate-800 border border-rose-300 rounded-lg text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    {t('admin.bulkUsers.retryLoadGroups')}
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="relative">
                    <select
                      value={selectedGroupId}
                      onChange={(e) => setSelectedGroupId(e.target.value)}
                      className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none cursor-pointer"
                    >
                      <option value="">{t('admin.bulkUsers.groupIndependent')}</option>
                      {groups.map((g) => {
                        const count =
                          typeof g.studentCount === 'number'
                            ? g.studentCount
                            : (g.studentEmails?.length ?? 0);
                        const label =
                          g.schoolName && !g.name.toLowerCase().includes(g.schoolName.toLowerCase())
                            ? `${g.name} - ${g.schoolName} (${count})`
                            : `${g.name} (${count})`;
                        return (
                          <option key={g.id || g._id} value={g.id || g._id}>
                            {label}
                          </option>
                        );
                      })}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400">
                      <ChevronDown className="w-4 h-4" />
                    </div>
                  </div>
                  {groups.length === 0 && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                      {t('admin.bulkUsers.noGroupsCreateFirst')}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Names Textarea */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {t('admin.bulkUsers.namesLabel')} <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400">
                  {t('admin.bulkUsers.namesCount', {
                    count: namesText.split('\n').filter((l) => l.trim()).length
                  })}
                </span>
              </div>
              <textarea
                rows={8}
                value={namesText}
                onChange={(e) => setNamesText(e.target.value)}
                placeholder={t('admin.bulkUsers.namesPlaceholder')}
                className="w-full p-3.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none transition-all placeholder:text-slate-400 text-slate-800 dark:text-slate-200"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {t('admin.bulkUsers.namesHint')}
              </p>
            </div>
          </div>
        )}

        {/* STEP 2: PREVIEW TABLE */}
        {step === 'preview' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('admin.bulkUsers.previewTitle', { count: rows.length })}
                </h4>
                <p className="text-xs text-slate-500">
                  {t('admin.bulkUsers.previewSubtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep('input')}
                disabled={loading}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer disabled:opacity-50"
              >
                {t('admin.bulkUsers.backToEdit')}
              </button>
            </div>

            {/* Progress bar when batch creating */}
            {(loading || progress.total > 0) && (
              <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 rounded-2xl space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-indigo-950 dark:text-indigo-200">
                    {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />}
                    {t('admin.bulkUsers.creatingProgress', {
                      current: progress.current,
                      total: progress.total
                    })}
                  </span>
                  <span className="font-mono text-indigo-700 dark:text-indigo-300">
                    {progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%`
                    }}
                  />
                </div>
              </div>
            )}

            <div className="max-h-[45vh] overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-2xl">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300 uppercase text-[10px] tracking-wider sticky top-0">
                  <tr>
                    <th className="px-3 py-2.5 w-10">{t('admin.bulkUsers.colNo')}</th>
                    <th className="px-3 py-2.5">{t('admin.bulkUsers.colName')}</th>
                    <th className="px-3 py-2.5">{t('admin.bulkUsers.colUsername')}</th>
                    <th className="px-3 py-2.5">{t('admin.bulkUsers.colPassword')}</th>
                    <th className="px-3 py-2.5">{t('admin.bulkUsers.colLoginCode')}</th>
                    <th className="px-3 py-2.5">{t('admin.bulkUsers.colStatus')}</th>
                    <th className="px-3 py-2.5 text-right">{t('admin.bulkUsers.colAction')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {rows.map((row, idx) => (
                    <tr
                      key={row.id}
                      className={`transition-colors ${
                        row.status === 'success'
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/20'
                          : row.status === 'error'
                          ? 'bg-rose-50/50 dark:bg-rose-950/20'
                          : row.status === 'creating'
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                          : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="px-3 py-1.5 text-slate-400 font-mono">{idx + 1}</td>
                      <td className="px-3 py-1.5">
                        <input
                          type="text"
                          disabled={loading || row.status === 'success'}
                          value={row.displayName}
                          onChange={(e) => handleUpdateRow(row.id, 'displayName', e.target.value)}
                          className="px-2 py-1 border border-slate-200 dark:border-slate-700 rounded-lg text-xs w-44 font-semibold text-slate-800 dark:text-slate-100 dark:bg-slate-800 disabled:opacity-75 disabled:bg-slate-100 dark:disabled:bg-slate-900"
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <input
                          type="text"
                          disabled={loading || row.status === 'success'}
                          value={row.username}
                          onChange={(e) =>
                            handleUpdateRow(
                              row.id,
                              'username',
                              e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '')
                            )
                          }
                          className="px-2 py-1 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono w-36 text-indigo-700 dark:text-indigo-300 bg-white dark:bg-slate-800 disabled:opacity-75 disabled:bg-slate-100 dark:disabled:bg-slate-900"
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <input
                          type="text"
                          disabled={loading || row.status === 'success'}
                          value={row.password}
                          onChange={(e) => handleUpdateRow(row.id, 'password', e.target.value)}
                          className="px-2 py-1 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono w-36 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 disabled:opacity-75 disabled:bg-slate-100 dark:disabled:bg-slate-900"
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            maxLength={6}
                            disabled={loading || row.status === 'success'}
                            value={row.loginCode}
                            onChange={(e) => handleUpdateRow(row.id, 'loginCode', e.target.value.toUpperCase())}
                            className="px-2 py-1 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs font-mono font-bold w-24 text-indigo-900 dark:text-indigo-200 bg-indigo-50/50 dark:bg-indigo-950/50 uppercase disabled:opacity-75"
                          />
                          {row.status !== 'success' && (
                            <button
                              type="button"
                              disabled={loading}
                              onClick={() => handleRegenerateCode(row.id)}
                              title="Đổi mã ngẫu nhiên"
                              className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* STATUS COLUMN */}
                      <td className="px-3 py-1.5">
                        {row.status === 'idle' && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>{t('admin.bulkUsers.statusIdle')}</span>
                          </span>
                        )}
                        {row.status === 'pending' && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 font-medium animate-pulse">
                            <Clock className="w-3.5 h-3.5 text-amber-500" />
                            <span>{t('admin.bulkUsers.statusIdle')}</span>
                          </span>
                        )}
                        {row.status === 'creating' && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-indigo-600 font-bold">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                            <span>{t('admin.bulkUsers.statusCreating')}</span>
                          </span>
                        )}
                        {row.status === 'success' && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-bold">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>{t('admin.bulkUsers.statusSuccess')}</span>
                          </span>
                        )}
                        {row.status === 'error' && (
                          <div className="flex flex-col">
                            <span className="inline-flex items-center gap-1 text-[11px] text-rose-600 font-bold">
                              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                              <span>{t('admin.bulkUsers.statusError')}</span>
                            </span>
                            {row.error && (
                              <span className="text-[10px] text-rose-500 font-normal truncate max-w-[180px]" title={row.error}>
                                {row.error}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-3 py-1.5 text-right">
                        {row.status !== 'success' && (
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => handleDeleteRow(row.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer disabled:opacity-50"
                            title="Xóa dòng này"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* STEP 3: COMPLETED WITH IMMEDIATE CSV DOWNLOAD */}
        {step === 'completed' && (
          <div className="py-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {t('admin.bulkUsers.completedTitle')}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                {t('admin.bulkUsers.completedSubtitle', {
                  successCount: createdSummary.length || successfulRowsCount || rows.length,
                  totalCount: rows.length
                })}
              </p>
            </div>

            <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl text-left max-w-lg mx-auto">
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                {t('admin.bulkUsers.csvNoticeTitle')}
              </p>
              <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-1 leading-relaxed">
                {t('admin.bulkUsers.csvNoticeDesc')}
              </p>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

export default BulkCreateUsersModal;
