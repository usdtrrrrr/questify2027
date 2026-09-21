'use client';

import React from 'react';
import {
  Users,
  School,
  GraduationCap,
  BookOpen,
  ChevronDown,
  Link2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { PRESET_SUBJECTS } from './presets';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface GroupOption {
  id: string;
  name: string;
  schoolName?: string;
  gradeLevel?: string;
  studentEmails?: string[];
  description?: string;
}

interface CohortFieldsSectionProps {
  role: 'user' | 'educator' | 'admin';
  isEducatorTemplate?: boolean;
  groups: GroupOption[];
  selectedGroupId: string;
  onSelectGroup: (groupId: string) => void;
  linkedSchoolName?: string;
  linkedGradeLevel?: string;
  subjectSpecialty?: string;
  setSubjectSpecialty?: (val: string) => void;
  customSubject?: string;
  setCustomSubject?: (val: string) => void;
}

export function CohortFieldsSection({
  role,
  isEducatorTemplate = false,
  groups,
  selectedGroupId,
  onSelectGroup,
  linkedSchoolName = '',
  linkedGradeLevel = '',
  subjectSpecialty = '',
  setSubjectSpecialty,
  customSubject = '',
  setCustomSubject
}: CohortFieldsSectionProps) {
  const { locale } = useLanguage();
  const isVi = locale === 'vi';

  // Find currently selected group
  const selectedGroup = selectedGroupId ? groups.find((g) => g.id === selectedGroupId) : null;

  return (
    <div className="space-y-3.5">
      {/* Group / Cohort Selector */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="cohort-select-group"
            className="text-xs font-bold text-slate-700 flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5 text-[#4F46E5]" />
            <span>{isVi ? 'Nhóm / Lớp học (Group / Cohort)' : 'Group / Cohort Class'}</span>
          </label>
          {selectedGroup && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>{isVi ? 'Đã liên kết' : 'Linked'}</span>
            </span>
          )}
        </div>

        <div className="relative">
          <select
            id="cohort-select-group"
            value={selectedGroupId}
            onChange={(e) => onSelectGroup(e.target.value)}
            className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all shadow-2xs cursor-pointer hover:border-slate-400"
          >
            <option value="">{isVi ? '-- Không gán nhóm (Không liên kết trường/lớp) --' : '-- No Group (Unlinked) --'}</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
                {g.schoolName || g.gradeLevel
                  ? ` (${[g.schoolName, g.gradeLevel].filter(Boolean).join(' • ')})`
                  : ''}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Auto-Linked Information Preview */}
      {selectedGroup ? (
        <div className="p-3.5 bg-indigo-50/70 border border-indigo-100 rounded-xl space-y-2.5 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>{isVi ? 'Thông tin tự động liên kết từ nhóm' : 'Auto-Linked Group Information'}</span>
            </span>
            <span className="text-[10px] font-medium text-indigo-600 bg-white border border-indigo-200/60 px-2 py-0.5 rounded-full">
              {selectedGroup.studentEmails?.length ?? 0} {isVi ? 'học viên' : 'students'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {/* School Box */}
            <div className="bg-white/90 border border-indigo-100/80 rounded-lg p-2.5 flex items-start gap-2.5 shadow-2xs">
              <div className="p-1.5 rounded-md bg-indigo-50 text-indigo-600 shrink-0 mt-0.5">
                <School className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  {isVi ? 'Trường học' : 'School'}
                </div>
                <div className="font-semibold text-slate-800 truncate text-xs mt-0.5">
                  {linkedSchoolName || selectedGroup.schoolName || (
                    <span className="text-slate-400 italic">
                      {isVi ? 'Chưa thiết lập trong nhóm' : 'Not set in group'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Grade / Class Box */}
            <div className="bg-white/90 border border-indigo-100/80 rounded-lg p-2.5 flex items-start gap-2.5 shadow-2xs">
              <div className="p-1.5 rounded-md bg-indigo-50 text-indigo-600 shrink-0 mt-0.5">
                <GraduationCap className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  {isVi ? 'Khối lớp / Niên khóa' : 'Class / Grade Cohort'}
                </div>
                <div className="font-semibold text-slate-800 truncate text-xs mt-0.5">
                  {linkedGradeLevel || selectedGroup.gradeLevel || (
                    <span className="text-slate-400 italic">
                      {isVi ? 'Chưa thiết lập trong nhóm' : 'Not set in group'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-indigo-700/80 leading-relaxed">
            {isVi
              ? 'Tài khoản sẽ được tự động thêm vào nhóm và đồng bộ trường học & khối lớp.'
              : 'User will be automatically enrolled in this group with school and grade synced.'}
          </p>
        </div>
      ) : (
        <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center gap-2.5 text-xs text-slate-500">
          <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" />
          <span>
            {isVi
              ? 'Chưa chọn nhóm. Chọn một nhóm bên trên để tự động liên kết trường học và khối lớp.'
              : 'No group selected. Pick a group above to automatically link school and class cohort.'}
          </span>
        </div>
      )}

      {/* Subject Specialty (Educators / Faculty) */}
      {(role === 'educator' || isEducatorTemplate) && setSubjectSpecialty && (
        <div className="pt-2 border-t border-slate-100">
          <label
            htmlFor="cohort-select-subject"
            className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-500" />
            <span>{isVi ? 'Tổ Bộ Môn / Chuyên Khoa' : 'Subject Specialty (Department)'}</span>
          </label>

          <div className="relative">
            <select
              id="cohort-select-subject"
              value={subjectSpecialty}
              onChange={(e) => setSubjectSpecialty(e.target.value)}
              className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all shadow-2xs cursor-pointer hover:border-slate-400"
            >
              <option value="">{isVi ? '-- Chọn Tổ Bộ Môn --' : '-- Select Subject Department --'}</option>
              {PRESET_SUBJECTS.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
              <option value="__custom__">
                {isVi ? '+ Nhập bộ môn khác...' : '+ Enter Custom Department...'}
              </option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400">
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>

          {subjectSpecialty === '__custom__' && setCustomSubject && (
            <input
              id="cohort-input-custom-subject"
              type="text"
              placeholder={isVi ? 'Nhập tên bộ môn chuyên môn...' : 'Type subject specialty...'}
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value)}
              className="mt-2 w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all shadow-2xs"
            />
          )}
        </div>
      )}
    </div>
  );
}
