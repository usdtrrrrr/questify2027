'use client';

import {
  School,
  GraduationCap,
  BookOpen,
  Users
} from 'lucide-react';
import { PRESET_SCHOOLS, PRESET_CLASSES, PRESET_SUBJECTS } from './presets';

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
  groups?: Array<{ id: string; name: string }>;
  selectedGroupId?: string;
  setSelectedGroupId?: (id: string) => void;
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
  groups = [],
  selectedGroupId = '',
  setSelectedGroupId = () => {}
}: CohortFieldsSectionProps) {
  return (
    <>
      {/* Assign to Group (Optional) - User/Student only */}
      {role === 'user' && (
        <div className="pt-1">
          <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-indigo-500" />
            Assign to Group (Optional)
          </label>
          <select
            value={selectedGroupId}
            onChange={(e) => setSelectedGroupId(e.target.value)}
            className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm text-gray-700 focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none bg-white cursor-pointer"
          >
            <option value="">-- No group --</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* School Name & Class / Grade Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        {/* School Selector */}
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
            <School className="w-3.5 h-3.5 text-gray-400" />
            School/Institution (note only)
          </label>
          <select
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm text-gray-700 focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none bg-white cursor-pointer"
          >
            <option value="">-- Select School --</option>
            {PRESET_SCHOOLS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
            <option value="__custom__">+ Enter Custom School...</option>
          </select>

          {schoolName === '__custom__' && (
            <input
              type="text"
              placeholder="Type custom school name..."
              value={customSchool}
              onChange={(e) => setCustomSchool(e.target.value)}
              className="mt-2 w-full px-3.5 py-1.5 border border-indigo-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
          )}
        </div>

        {/* Class / Grade Selector */}
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
            <GraduationCap className="w-3.5 h-3.5 text-gray-400" />
            Class/Grade Cohort (note only)
          </label>
          <select
            value={gradeLevel}
            onChange={(e) => setGradeLevel(e.target.value)}
            className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm text-gray-700 focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none bg-white cursor-pointer"
          >
            <option value="">-- Select Class / Grade --</option>
            {PRESET_CLASSES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="__custom__">+ Enter Custom Class...</option>
          </select>

          {gradeLevel === '__custom__' && (
            <input
              type="text"
              placeholder="Type custom class e.g. Class 8-C..."
              value={customGrade}
              onChange={(e) => setCustomGrade(e.target.value)}
              className="mt-2 w-full px-3.5 py-1.5 border border-indigo-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
          )}
        </div>
      </div>

      {/* Subject Specialty (Educators / Faculty) */}
      {(role === 'educator' || isEducatorTemplate) && (
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-amber-500" />
            Subject Specialty (Educator Department)
          </label>
          <select
            value={subjectSpecialty}
            onChange={(e) => setSubjectSpecialty(e.target.value)}
            className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm text-gray-700 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none bg-white cursor-pointer"
          >
            <option value="">-- Select Subject Department --</option>
            {PRESET_SUBJECTS.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
            <option value="__custom__">+ Enter Custom Department...</option>
          </select>

          {subjectSpecialty === '__custom__' && (
            <input
              type="text"
              placeholder="Type subject specialty..."
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value)}
              className="mt-2 w-full px-3.5 py-1.5 border border-amber-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 outline-none"
            />
          )}
        </div>
      )}
    </>
  );
}
