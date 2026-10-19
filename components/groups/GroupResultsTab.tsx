'use client';

import React, { useState, useMemo } from 'react';
import {
  Download,
  Search,
  ChevronDown,
  Flag,
  CheckCircle2,
  XCircle,
  FileSpreadsheet
} from 'lucide-react';
import { GroupResultItem, NeedsAttentionData } from '@/app/api/groups/[groupId]/details/route';
import { NeedsAttentionSection } from './NeedsAttentionSection';

interface GroupResultsTabProps {
  results: GroupResultItem[];
  needsAttention: NeedsAttentionData;
  assignedTestOptions: Array<{ testId: string; title: string }>;
  groupName?: string;
  isVi?: boolean;
}

export function GroupResultsTab({
  results,
  needsAttention,
  assignedTestOptions,
  groupName,
  isVi = true
}: GroupResultsTabProps) {
  const [selectedTestId, setSelectedTestId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // 1. Filtered results based on selected test and search query
  const filteredResults = useMemo(() => {
    return results.filter((r) => {
      const matchTest = selectedTestId === 'ALL' || r.testId === selectedTestId;
      if (!matchTest) return false;

      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;

      const matchStudent =
        r.studentName.toLowerCase().includes(q) ||
        r.studentEmail.toLowerCase().includes(q);
      const matchTitle = r.testTitle.toLowerCase().includes(q);

      return matchStudent || matchTitle;
    });
  }, [results, selectedTestId, searchQuery]);

  // 2. CSV Export with UTF-8 BOM for Microsoft Excel compatibility
  const handleExportCSV = () => {
    const headers = [
      isVi ? 'Họ và tên' : 'Student Name',
      isVi ? 'Email' : 'Email',
      isVi ? 'Bài thi' : 'Assessment',
      isVi ? 'Điểm đạt' : 'Score',
      isVi ? 'Điểm tối đa' : 'Max Score',
      isVi ? 'Tỉ lệ (%)' : 'Percentage (%)',
      isVi ? 'Chế độ' : 'Mode',
      isVi ? 'Thời gian nộp' : 'Submitted At',
      isVi ? 'Kết quả' : 'Result',
      isVi ? 'Cờ vi phạm' : 'Flagged'
    ];

    const rows = filteredResults.map((r) => [
      `"${r.studentName.replace(/"/g, '""')}"`,
      `"${r.studentEmail.replace(/"/g, '""')}"`,
      `"${r.testTitle.replace(/"/g, '""')}"`,
      r.score,
      r.maxScore,
      `${r.percentage}%`,
      r.mode.toUpperCase(),
      `"${new Date(r.submittedAt).toLocaleString(isVi ? 'vi-VN' : 'en-US')}"`,
      r.isPassed ? (isVi ? 'ĐẠT' : 'PASSED') : (isVi ? 'CHƯA ĐẠT' : 'FAILED'),
      r.flagged ? (isVi ? 'FLAGGED' : 'FLAGGED') : ''
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `ket-qua-nhom-${groupName ? groupName.replace(/\s+/g, '_') : 'cohort'}-${dateStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatDateTime = (isoDate: string | Date) => {
    try {
      const d = new Date(isoDate);
      return d.toLocaleDateString(isVi ? 'vi-VN' : 'en-US', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return String(isoDate);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Khối Cần Chú Ý */}
      <NeedsAttentionSection data={needsAttention} isVi={isVi} />

      {/* 2. Thanh lọc và Công cụ */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          {/* Test Selector Dropdown with appearance-none and chevron as required by RULES.md */}
          <div className="relative min-w-[200px]">
            <select
              id="select-filter-group-test"
              value={selectedTestId}
              onChange={(e) => setSelectedTestId(e.target.value)}
              className="w-full appearance-none pl-3.5 pr-8 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
            >
              <option value="ALL">{isVi ? 'Tất cả bài thi' : 'All Assessments'} ({results.length})</option>
              {assignedTestOptions.map((opt) => (
                <option key={opt.testId} value={opt.testId}>
                  {opt.title}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400">
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>

          {/* Student Search */}
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isVi ? 'Tìm theo tên học sinh, email...' : 'Search student...'}
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* CSV Export Button */}
        <button
          type="button"
          onClick={handleExportCSV}
          disabled={filteredResults.length === 0}
          className="px-4 py-2 text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>{isVi ? 'Xuất CSV kết quả' : 'Export CSV'}</span>
        </button>
      </div>

      {/* 3. Bảng học sinh × bài thi */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-bold uppercase tracking-wider">{isVi ? 'Học sinh' : 'Student'}</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider">{isVi ? 'Bài thi' : 'Assessment'}</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-center">{isVi ? 'Điểm số' : 'Score'}</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-center">{isVi ? 'Chế độ' : 'Mode'}</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider">{isVi ? 'Thời gian nộp' : 'Submitted At'}</th>
                <th className="px-5 py-3 font-bold uppercase tracking-wider text-right">{isVi ? 'Cờ & Trạng thái' : 'Flags & Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredResults.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400 italic">
                    {results.length === 0
                      ? (isVi ? 'Chưa có lượt nộp bài nào từ học sinh trong nhóm' : 'No assessment submissions from this cohort yet')
                      : (isVi ? 'Không tìm thấy kết quả nào phù hợp với bộ lọc' : 'No results matching current filters')}
                  </td>
                </tr>
              ) : (
                filteredResults.map((r) => {
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900 text-xs sm:text-sm">{r.studentName}</div>
                        <div className="text-[11px] font-mono text-slate-400">{r.studentEmail}</div>
                      </td>

                      <td className="px-4 py-3.5 max-w-xs">
                        <div className="font-semibold text-slate-800 truncate" title={r.testTitle}>
                          {r.testTitle}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        <div className="inline-flex flex-col items-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-xs font-black inline-flex items-center gap-1 ${
                              r.percentage >= 70
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : r.percentage >= 50
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {r.percentage}%
                          </span>
                          <span className="text-[10px] text-slate-400 mt-0.5">
                            {r.score}/{r.maxScore}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
                          {r.mode}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-slate-600 font-medium">
                        {formatDateTime(r.submittedAt)}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {r.flagged && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1">
                              <Flag className="w-3 h-3 text-rose-600" />
                              <span>Flagged</span>
                            </span>
                          )}

                          {r.isPassed ? (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>{isVi ? 'Đạt' : 'Passed'}</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600 inline-flex items-center gap-1">
                              <XCircle className="w-3 h-3 text-slate-500" />
                              <span>{isVi ? 'Chưa đạt' : 'Not Passed'}</span>
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
