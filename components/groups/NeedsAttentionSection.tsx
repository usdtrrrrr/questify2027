'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  UserX,
  Clock,
  TrendingDown,
  Flag,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { NeedsAttentionData } from '@/app/api/groups/[groupId]/details/route';

interface NeedsAttentionSectionProps {
  data: NeedsAttentionData;
  isVi?: boolean;
}

export function NeedsAttentionSection({ data, isVi = true }: NeedsAttentionSectionProps) {
  const [expandedSection, setExpandedSection] = useState<'neverLoggedIn' | 'noAttempts' | 'belowThreshold' | 'flagged' | null>(null);

  const totalIssues =
    data.neverLoggedIn.length +
    data.noAttempts.length +
    data.belowThreshold.length +
    data.flagged.length;

  if (totalIssues === 0) {
    return (
      <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 sm:p-5 flex items-center gap-3 text-emerald-800">
        <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-4 h-4 text-emerald-600" />
        </div>
        <div>
          <h4 className="text-sm font-bold">
            {isVi ? 'Tình hình học tập nhóm ổn định' : 'Cohort Performance is on Track'}
          </h4>
          <p className="text-xs text-emerald-700/90 mt-0.5">
            {isVi
              ? 'Không phát hiện học sinh nào chưa đăng nhập, trượt ngưỡng điểm hoặc bị cắm cờ bất thường.'
              : 'All students are active and no critical issues or test flags detected.'}
          </p>
        </div>
      </div>
    );
  }

  const toggleSection = (section: 'neverLoggedIn' | 'noAttempts' | 'belowThreshold' | 'flagged') => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  return (
    <div className="bg-white rounded-2xl border border-amber-200/90 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="bg-amber-50/70 px-5 py-3.5 border-b border-amber-200/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-amber-900 flex items-center gap-2">
              <span>{isVi ? 'Khối Cần Chú Ý' : 'Needs Attention'}</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-200/80 text-amber-900">
                {totalIssues} {isVi ? 'mục' : 'items'}
              </span>
            </h3>
            <p className="text-[11px] text-amber-800/80 mt-0.5">
              {isVi
                ? 'Các trường hợp học sinh cần giáo viên đôn đốc, nhắc nhở hoặc hỗ trợ thêm'
                : 'Students requiring teacher follow-up, re-engagement, or support'}
            </p>
          </div>
        </div>
      </div>

      {/* 4 Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 bg-white">
        {/* 1. Chưa đăng nhập */}
        <button
          type="button"
          onClick={() => toggleSection('neverLoggedIn')}
          className={`p-4 text-left transition-colors flex flex-col justify-between cursor-pointer hover:bg-slate-50/80 ${
            expandedSection === 'neverLoggedIn' ? 'bg-amber-50/40' : ''
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
              <UserX className="w-3.5 h-3.5 text-rose-500" />
              {isVi ? 'Chưa đăng nhập' : 'Never Logged In'}
            </span>
            {expandedSection === 'neverLoggedIn' ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            )}
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black ${data.neverLoggedIn.length > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
              {data.neverLoggedIn.length}
            </span>
            <span className="text-xs text-slate-500">{isVi ? 'học sinh' : 'students'}</span>
          </div>
        </button>

        {/* 2. Chưa làm bài */}
        <button
          type="button"
          onClick={() => toggleSection('noAttempts')}
          className={`p-4 text-left transition-colors flex flex-col justify-between cursor-pointer hover:bg-slate-50/80 ${
            expandedSection === 'noAttempts' ? 'bg-amber-50/40' : ''
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              {isVi ? 'Chưa làm bài' : 'No Attempts'}
            </span>
            {expandedSection === 'noAttempts' ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            )}
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black ${data.noAttempts.length > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
              {data.noAttempts.length}
            </span>
            <span className="text-xs text-slate-500">{isVi ? 'học sinh' : 'students'}</span>
          </div>
        </button>

        {/* 3. Dưới ngưỡng điểm */}
        <button
          type="button"
          onClick={() => toggleSection('belowThreshold')}
          className={`p-4 text-left transition-colors flex flex-col justify-between cursor-pointer hover:bg-slate-50/80 ${
            expandedSection === 'belowThreshold' ? 'bg-amber-50/40' : ''
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-indigo-500" />
              {isVi ? 'Dưới ngưỡng đạt' : 'Below Threshold'}
            </span>
            {expandedSection === 'belowThreshold' ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            )}
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black ${data.belowThreshold.length > 0 ? 'text-indigo-600' : 'text-slate-400'}`}>
              {data.belowThreshold.length}
            </span>
            <span className="text-xs text-slate-500">{isVi ? 'lượt nộp' : 'submissions'}</span>
          </div>
        </button>

        {/* 4. Bị flagged */}
        <button
          type="button"
          onClick={() => toggleSection('flagged')}
          className={`p-4 text-left transition-colors flex flex-col justify-between cursor-pointer hover:bg-slate-50/80 ${
            expandedSection === 'flagged' ? 'bg-amber-50/40' : ''
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
              <Flag className="w-3.5 h-3.5 text-red-500" />
              {isVi ? 'Bị cắm cờ (Flagged)' : 'Flagged Attempts'}
            </span>
            {expandedSection === 'flagged' ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            )}
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black ${data.flagged.length > 0 ? 'text-red-600' : 'text-slate-400'}`}>
              {data.flagged.length}
            </span>
            <span className="text-xs text-slate-500">{isVi ? 'lượt nộp' : 'submissions'}</span>
          </div>
        </button>
      </div>

      {/* Expanded Details Section */}
      {expandedSection && (
        <div className="p-4 bg-slate-50/90 border-t border-slate-200/80 max-h-56 overflow-y-auto">
          {expandedSection === 'neverLoggedIn' && (
            <div className="space-y-1.5">
              <h5 className="text-xs font-bold text-slate-700 mb-2">
                {isVi ? 'Danh sách học sinh chưa đăng nhập:' : 'Students who never logged in:'}
              </h5>
              {data.neverLoggedIn.length === 0 ? (
                <p className="text-xs text-slate-400 italic">{isVi ? 'Không có học sinh nào' : 'None'}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {data.neverLoggedIn.map((st, i) => (
                    <div key={i} className="p-2 rounded-lg bg-white border border-slate-200 text-xs">
                      <div className="font-semibold text-slate-800">{st.name}</div>
                      <div className="text-slate-400 font-mono text-[11px] truncate">{st.email}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {expandedSection === 'noAttempts' && (
            <div className="space-y-1.5">
              <h5 className="text-xs font-bold text-slate-700 mb-2">
                {isVi ? 'Danh sách học sinh chưa làm bài nào:' : 'Students with 0 test attempts:'}
              </h5>
              {data.noAttempts.length === 0 ? (
                <p className="text-xs text-slate-400 italic">{isVi ? 'Tất cả học sinh đều đã làm bài' : 'None'}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {data.noAttempts.map((st, i) => (
                    <div key={i} className="p-2 rounded-lg bg-white border border-slate-200 text-xs">
                      <div className="font-semibold text-slate-800">{st.name}</div>
                      <div className="text-slate-400 font-mono text-[11px] truncate">{st.email}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {expandedSection === 'belowThreshold' && (
            <div className="space-y-1.5">
              <h5 className="text-xs font-bold text-slate-700 mb-2">
                {isVi ? 'Danh sách bài nộp dưới ngưỡng đạt:' : 'Submissions below passing threshold:'}
              </h5>
              {data.belowThreshold.length === 0 ? (
                <p className="text-xs text-slate-400 italic">{isVi ? 'Không có bài nộp nào dưới ngưỡng' : 'None'}</p>
              ) : (
                <div className="divide-y divide-slate-200 bg-white rounded-xl border border-slate-200 overflow-hidden">
                  {data.belowThreshold.map((item, i) => (
                    <div key={i} className="p-2.5 flex items-center justify-between text-xs gap-3">
                      <div>
                        <span className="font-semibold text-slate-800">{item.studentName}</span>
                        <span className="text-slate-400 text-[11px] ml-1.5 font-mono">({item.studentEmail})</span>
                        <div className="text-[11px] text-slate-500 font-medium">{item.testTitle}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md font-bold text-rose-700 bg-rose-50 border border-rose-200 text-xs shrink-0">
                        {item.percentage}% (&lt; {item.threshold}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {expandedSection === 'flagged' && (
            <div className="space-y-1.5">
              <h5 className="text-xs font-bold text-slate-700 mb-2">
                {isVi ? 'Danh sách bài thi bị cắm cờ (Flagged):' : 'Flagged submissions:'}
              </h5>
              {data.flagged.length === 0 ? (
                <p className="text-xs text-slate-400 italic">{isVi ? 'Không có bài thi nào bị cắm cờ' : 'None'}</p>
              ) : (
                <div className="divide-y divide-slate-200 bg-white rounded-xl border border-slate-200 overflow-hidden">
                  {data.flagged.map((item, i) => (
                    <div key={i} className="p-2.5 flex items-center justify-between text-xs gap-3">
                      <div>
                        <span className="font-semibold text-slate-800">{item.studentName}</span>
                        <span className="text-slate-400 text-[11px] ml-1.5 font-mono">({item.studentEmail})</span>
                        <div className="text-[11px] text-slate-500 font-medium">{item.testTitle}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md font-bold text-red-700 bg-red-50 border border-red-200 text-xs shrink-0">
                        Flagged
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
