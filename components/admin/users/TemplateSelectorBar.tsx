'use client';

import { Sparkles, GraduationCap, Briefcase, ShieldAlert, Building2 } from 'lucide-react';
import type { TemplateType } from './useCreateUserForm';

interface TemplateSelectorBarProps {
  selectedTemplate: TemplateType;
  onSelectTemplate: (tpl: TemplateType) => void;
  onApplyCohortPreset: (school: string, grade: string) => void;
}

export function TemplateSelectorBar({
  selectedTemplate,
  onSelectTemplate,
  onApplyCohortPreset
}: TemplateSelectorBarProps) {
  return (
    <div className="p-6 bg-slate-50 border-b border-gray-200">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" />
          Select Provisioning Template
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
            Student / Class
          </div>
          <p className="text-[11px] text-gray-400 mt-1 leading-tight">
            School & class presets for test takers.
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
            Educator Faculty
          </div>
          <p className="text-[11px] text-gray-400 mt-1 leading-tight">
            Subject specialty & test authoring access.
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
            Administrator
          </div>
          <p className="text-[11px] text-gray-400 mt-1 leading-tight">
            Full platform control & user management.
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
            Custom Blank
          </div>
          <p className="text-[11px] text-gray-400 mt-1 leading-tight">
            Custom fields and manual configurations.
          </p>
        </button>
      </div>

      {/* Quick Cohort Preset Chips (when in student or educator template) */}
      {(selectedTemplate === 'student' || selectedTemplate === 'educator') && (
        <div className="mt-3.5 pt-3 border-t border-gray-200/80 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-gray-400 mr-1">Quick Cohorts:</span>
          <button
            type="button"
            onClick={() => onApplyCohortPreset('Lincoln High School', 'Grade 10 - Class A')}
            className="text-[11px] px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-gray-700 hover:border-indigo-400 hover:text-indigo-600 font-medium transition-colors cursor-pointer"
          >
            Lincoln • 10-A
          </button>
          <button
            type="button"
            onClick={() => onApplyCohortPreset('Oakridge Academy', 'Grade 11 - AP STEM')}
            className="text-[11px] px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-gray-700 hover:border-indigo-400 hover:text-indigo-600 font-medium transition-colors cursor-pointer"
          >
            Oakridge • 11-STEM
          </button>
          <button
            type="button"
            onClick={() => onApplyCohortPreset('Westlake STEM Institute', 'Grade 12 - Honors Senior')}
            className="text-[11px] px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-gray-700 hover:border-indigo-400 hover:text-indigo-600 font-medium transition-colors cursor-pointer"
          >
            Westlake • 12-Honors
          </button>
        </div>
      )}
    </div>
  );
}
