'use client';

import React, { useEffect, useCallback } from 'react';
import {
  School,
  GraduationCap,
  BookOpen,
  Users,
  ChevronDown,
  Lock
} from 'lucide-react';
import { PRESET_SCHOOLS, PRESET_CLASSES, PRESET_SUBJECTS } from './presets';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface GroupOption {
  id: string;
  name: string;
  schoolName?: string;
  gradeLevel?: string;
}

interface CohortFieldsSectionProps {
  role: 'user' | 'educator' | 'admin';
  isEducatorTemplate: boolean;
  schoolName: string;
  setSchoolName: (val: string) => void;
  customSchool: string;
  setCustomSchool: (val: string) => void;
  gradeLevel: string;
  setGradeLevel: (val: string) => void;
  customGrade: string;
  setCustomGrade: (val: string) => void;
  subjectSpecialty: string;
  setSubjectSpecialty: (val: string) => void;
  customSubject: string;
  setCustomSubject: (val: string) => void;
  groups: GroupOption[];
  selectedGroupId: string;
  setSelectedGroupId: (id: string) => void;
}

export function CohortFieldsSection({
  role,
  isEducatorTemplate,
  schoolName,
  setSchoolName,
  customSchool,
  setCustomSchool,
  gradeLevel,
  setGradeLevel,
  customGrade,
  setCustomGrade,
  subjectSpecialty,
  setSubjectSpecialty,
  customSubject,
  setCustomSubject,
  groups,
  selectedGroupId,
  setSelectedGroupId
}: CohortFieldsSectionProps) {
  const { locale } = useLanguage();
  const isVi = locale === 'vi';

  // Find currently selected group
  const selectedGroup = role === 'user' && selectedGroupId
    ? groups.find((g) => g.id === selectedGroupId)
    : null;

  const isSchoolLocked = Boolean(selectedGroup && selectedGroup.schoolName && selectedGroup.schoolName.trim().length > 0);
  const isGradeLocked = Boolean(selectedGroup && selectedGroup.gradeLevel && selectedGroup.gradeLevel.trim().length > 0);

  // Sync school and grade when selectedGroupId changes and matches a group
  const applyGroupDefaults = useCallback((group: GroupOption) => {
    if (group.schoolName && group.schoolName.trim().length > 0) {
      const trimmedSchool = group.schoolName.trim();
      if (PRESET_SCHOOLS.includes(trimmedSchool)) {
        setSchoolName(trimmedSchool);
        setCustomSchool('');
      } else {
        setSchoolName('__custom__');
        setCustomSchool(trimmedSchool);
      }
    }

    if (group.gradeLevel && group.gradeLevel.trim().length > 0) {
      const trimmedGrade = group.gradeLevel.trim();
      if (PRESET_CLASSES.includes(trimmedGrade)) {
        setGradeLevel(trimmedGrade);
        setCustomGrade('');
      } else {
        setGradeLevel('__custom__');
        setCustomGrade(trimmedGrade);
      }
    }
  }, [setSchoolName, setCustomSchool, setGradeLevel, setCustomGrade]);

  // Handle group change directly
  const handleGroupChange = (newGroupId: string) => {
    setSelectedGroupId(newGroupId);
    if (!newGroupId) return;

    const matched = groups.find((g) => g.id === newGroupId);
    if (matched) {
      applyGroupDefaults(matched);
    }
  };

  // Sync on initial mount or when selectedGroupId/groups change externally
  useEffect(() => {
    if (!selectedGroupId || role !== 'user') return;
    const matched = groups.find((g) => g.id === selectedGroupId);
    if (matched) {
      applyGroupDefaults(matched);
    }
  }, [selectedGroupId, groups, role, applyGroupDefaults]);

  return (
    <>
      {/* Assign to Group (Optional) - User/Student only */}
      {role === 'user' && (
        <div className="pt-1">
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="cohort-select-group"
              className="text-xs font-bold text-slate-700 flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5 text-[#4F46E5]" />
              <span>{isVi ? 'Gán vào Nhóm / Lớp học (Tùy chọn)' : 'Assign to Group / Cohort (Optional)'}</span>
            </label>
            {selectedGroup && (
              <span className="text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2 py-0.5 rounded-md flex items-center gap-1">
                <span>{isVi ? 'Đã chọn nhóm:' : 'Active group:'}</span>
                <strong className="font-semibold">{selectedGroup.name}</strong>
              </span>
            )}
          </div>

          <div className="relative">
            <select
              id="cohort-select-group"
              value={selectedGroupId}
              onChange={(e) => handleGroupChange(e.target.value)}
              className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all shadow-2xs cursor-pointer hover:border-slate-400"
            >
              <option value="">{isVi ? '-- Không gán nhóm --' : '-- No group --'}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                  {g.schoolName || g.gradeLevel
                    ? ` (${[g.schoolName, g.gradeLevel].filter(Boolean).join(' - ')})`
                    : ''}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400">
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
        </div>
      )}

      {/* School Name & Class / Grade Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        {/* School Selector */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="cohort-select-school"
              className="text-xs font-bold text-slate-700 flex items-center gap-1.5"
            >
              <School className="w-3.5 h-3.5 text-slate-500" />
              <span>{isVi ? 'Trường học / Đơn vị' : 'School / Institution'}</span>
            </label>
            {isSchoolLocked && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2 py-0.5 rounded-md">
                <Lock className="w-3 h-3 text-indigo-600" />
                <span>{isVi ? 'Khóa theo nhóm' : 'Locked by group'}</span>
              </span>
            )}
          </div>

          <div className="relative">
            <select
              id="cohort-select-school"
              value={schoolName}
              disabled={isSchoolLocked}
              onChange={(e) => setSchoolName(e.target.value)}
              className={`w-full appearance-none pl-3.5 pr-10 py-2.5 rounded-xl text-sm font-medium transition-all shadow-2xs ${
                isSchoolLocked
                  ? 'bg-slate-100 text-slate-600 border border-slate-200 cursor-not-allowed select-none'
                  : 'bg-white border border-slate-300 text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] cursor-pointer hover:border-slate-400'
              }`}
            >
              <option value="">{isVi ? '-- Chọn Trường học --' : '-- Select School --'}</option>
              {PRESET_SCHOOLS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
              <option value="__custom__">
                {isVi ? '+ Nhập tên trường khác...' : '+ Enter Custom School...'}
              </option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400">
              {isSchoolLocked ? <Lock className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </div>

          {schoolName === '__custom__' && (
            <input
              id="cohort-input-custom-school"
              type="text"
              placeholder={isVi ? 'Nhập tên trường học...' : 'Type custom school name...'}
              value={customSchool}
              readOnly={isSchoolLocked}
              disabled={isSchoolLocked}
              onChange={(e) => setCustomSchool(e.target.value)}
              className={`mt-2 w-full px-3.5 py-2 rounded-xl text-sm font-medium transition-all shadow-2xs ${
                isSchoolLocked
                  ? 'bg-slate-100 text-slate-600 border border-slate-200 cursor-not-allowed'
                  : 'bg-white border border-slate-300 text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]'
              }`}
            />
          )}
        </div>

        {/* Class / Grade Selector */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="cohort-select-class"
              className="text-xs font-bold text-slate-700 flex items-center gap-1.5"
            >
              <GraduationCap className="w-3.5 h-3.5 text-slate-500" />
              <span>{isVi ? 'Khối lớp / Niên khóa' : 'Class / Grade Cohort'}</span>
            </label>
            {isGradeLocked && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2 py-0.5 rounded-md">
                <Lock className="w-3 h-3 text-indigo-600" />
                <span>{isVi ? 'Khóa theo nhóm' : 'Locked by group'}</span>
              </span>
            )}
          </div>

          <div className="relative">
            <select
              id="cohort-select-class"
              value={gradeLevel}
              disabled={isGradeLocked}
              onChange={(e) => setGradeLevel(e.target.value)}
              className={`w-full appearance-none pl-3.5 pr-10 py-2.5 rounded-xl text-sm font-medium transition-all shadow-2xs ${
                isGradeLocked
                  ? 'bg-slate-100 text-slate-600 border border-slate-200 cursor-not-allowed select-none'
                  : 'bg-white border border-slate-300 text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] cursor-pointer hover:border-slate-400'
              }`}
            >
              <option value="">{isVi ? '-- Chọn Khối / Lớp --' : '-- Select Class / Grade --'}</option>
              {PRESET_CLASSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="__custom__">
                {isVi ? '+ Nhập tên lớp khác...' : '+ Enter Custom Class...'}
              </option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400">
              {isGradeLocked ? <Lock className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </div>

          {gradeLevel === '__custom__' && (
            <input
              id="cohort-input-custom-class"
              type="text"
              placeholder={isVi ? 'Nhập tên lớp e.g. 10A1, 8-C...' : 'Type custom class e.g. Class 8-C...'}
              value={customGrade}
              readOnly={isGradeLocked}
              disabled={isGradeLocked}
              onChange={(e) => setCustomGrade(e.target.value)}
              className={`mt-2 w-full px-3.5 py-2 rounded-xl text-sm font-medium transition-all shadow-2xs ${
                isGradeLocked
                  ? 'bg-slate-100 text-slate-600 border border-slate-200 cursor-not-allowed'
                  : 'bg-white border border-slate-300 text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]'
              }`}
            />
          )}
        </div>
      </div>

      {/* Subject Specialty (Educators / Faculty) */}
      {(role === 'educator' || isEducatorTemplate) && (
        <div>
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

          {subjectSpecialty === '__custom__' && (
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
    </>
  );
}
