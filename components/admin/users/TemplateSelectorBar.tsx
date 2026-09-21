'use client';

import { Sparkles, GraduationCap, Briefcase, ShieldAlert, Building2, Users } from 'lucide-react';
import type { TemplateType } from './useCreateUserForm';
import type { GroupOption } from './CohortFieldsSection';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface TemplateSelectorBarProps {
  selectedTemplate: TemplateType;
  onSelectTemplate: (tpl: TemplateType) => void;
  groups?: GroupOption[];
  selectedGroupId?: string;
  onSelectGroup?: (groupId: string) => void;
}

export function TemplateSelectorBar({
  selectedTemplate,
  onSelectTemplate,
  groups = [],
  selectedGroupId = '',
  onSelectGroup
}: TemplateSelectorBarProps) {
  const { locale } = useLanguage();
  const isVi = locale === 'vi';

  return (
    <div className="p-6 bg-slate-50 border-b border-gray-200">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" />
          {isVi ? 'Mẫu khởi tạo tài khoản nhanh' : 'Select Provisioning Template'}
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* Student Template */}
        <button
          type="button"
          onClick={() => onSelectTemplate('student')}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
            selectedTemplate === 'student'
              ? 'bg-white border-[#4F46E5] ring-2 ring-[#4F46E5]/20 shadow-xs'
              : 'bg-white/70 border-gray-200 hover:bg-white text-gray-600'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold text-xs text-[#1E1B4B]">
            <GraduationCap className="w-4 h-4 text-indigo-600" />
            {isVi ? 'Học sinh / Lớp' : 'Student / Class'}
          </div>
          <p className="text-[11px] text-gray-400 mt-1 leading-tight">
            {isVi ? 'Gán nhóm & làm bài thi.' : 'Assign group & take tests.'}
          </p>
        </button>

        {/* Educator Template */}
        <button
          type="button"
          onClick={() => onSelectTemplate('educator')}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
            selectedTemplate === 'educator'
              ? 'bg-white border-amber-500 ring-2 ring-amber-500/20 shadow-xs'
              : 'bg-white/70 border-gray-200 hover:bg-white text-gray-600'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold text-xs text-[#1E1B4B]">
            <Briefcase className="w-4 h-4 text-amber-600" />
            {isVi ? 'Giáo viên bộ môn' : 'Educator Faculty'}
          </div>
          <p className="text-[11px] text-gray-400 mt-1 leading-tight">
            {isVi ? 'Ra đề & quản lý lớp học.' : 'Test authoring & classes.'}
          </p>
        </button>

        {/* Admin Template */}
        <button
          type="button"
          onClick={() => onSelectTemplate('admin')}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
            selectedTemplate === 'admin'
              ? 'bg-white border-purple-500 ring-2 ring-purple-500/20 shadow-xs'
              : 'bg-white/70 border-gray-200 hover:bg-white text-gray-600'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold text-xs text-[#1E1B4B]">
            <ShieldAlert className="w-4 h-4 text-purple-600" />
            {isVi ? 'Quản trị viên' : 'Administrator'}
          </div>
          <p className="text-[11px] text-gray-400 mt-1 leading-tight">
            {isVi ? 'Toàn quyền quản trị hệ thống.' : 'Full system governance.'}
          </p>
        </button>

        {/* Custom Blank */}
        <button
          type="button"
          onClick={() => onSelectTemplate('custom')}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
            selectedTemplate === 'custom'
              ? 'bg-white border-slate-700 ring-2 ring-slate-700/20 shadow-xs'
              : 'bg-white/70 border-gray-200 hover:bg-white text-gray-600'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold text-xs text-[#1E1B4B]">
            <Building2 className="w-4 h-4 text-slate-600" />
            {isVi ? 'Tùy chỉnh trống' : 'Custom Blank'}
          </div>
          <p className="text-[11px] text-gray-400 mt-1 leading-tight">
            {isVi ? 'Điền thông tin thủ công.' : 'Manual configurations.'}
          </p>
        </button>
      </div>

      {/* Quick Group Selection Pills (if groups are available) */}
      {groups.length > 0 && onSelectGroup && selectedTemplate === 'student' && (
        <div className="mt-3.5 pt-3 border-t border-gray-200/80 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-gray-400 mr-1 flex items-center gap-1">
            <Users className="w-3 h-3 text-indigo-500" />
            {isVi ? 'Chọn nhanh nhóm:' : 'Quick Groups:'}
          </span>
          {groups.slice(0, 5).map((g) => {
            const isSelected = selectedGroupId === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => onSelectGroup(isSelected ? '' : g.id)}
                className={`text-[11px] px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-2xs border border-indigo-600'
                    : 'bg-white border border-gray-200 text-gray-700 hover:border-indigo-400 hover:text-indigo-600'
                }`}
              >
                {g.name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
