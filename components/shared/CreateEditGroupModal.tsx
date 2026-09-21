'use client';

import React, { useState } from 'react';
import {
  X,
  Users,
  FolderPlus,
  Edit2,
  AlertCircle,
  School,
  GraduationCap,
  Check
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { PRESET_SCHOOLS, PRESET_CLASSES } from '@/components/admin/users/presets';
import { GroupItem } from './GroupsManager';

interface CreateEditGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (group: GroupItem, message: string) => void;
  existingGroup?: GroupItem | null;
}

interface GroupFormProps {
  existingGroup?: GroupItem | null;
  onClose: () => void;
  onSuccess?: (group: GroupItem, message: string) => void;
}

function GroupFormModalContent({ existingGroup, onClose, onSuccess }: GroupFormProps) {
  const { locale } = useLanguage();
  const isVi = locale === 'vi';
  const isEditing = Boolean(existingGroup);

  // Compute initial school values
  const initSchool = existingGroup?.schoolName || '';
  const isSchoolPreset = PRESET_SCHOOLS.includes(initSchool);
  const initialSchoolSelect = isSchoolPreset ? initSchool : (initSchool ? '__custom__' : '');
  const initialCustomSchool = isSchoolPreset ? '' : initSchool;

  // Compute initial class values
  const initClass = existingGroup?.gradeLevel || '';
  const isClassPreset = PRESET_CLASSES.includes(initClass);
  const initialClassSelect = isClassPreset ? initClass : (initClass ? '__custom__' : '');
  const initialCustomClass = isClassPreset ? '' : initClass;

  // Form states initialized synchronously from props
  const [name, setName] = useState(existingGroup?.name || '');
  const [schoolSelect, setSchoolSelect] = useState(initialSchoolSelect);
  const [customSchool, setCustomSchool] = useState(initialCustomSchool);
  const [classSelect, setClassSelect] = useState(initialClassSelect);
  const [customClass, setCustomClass] = useState(initialCustomClass);
  const [description, setDescription] = useState(existingGroup?.description || '');
  const [studentEmailsText, setStudentEmailsText] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(isVi ? 'Vui lòng nhập tên nhóm / lớp học' : 'Group name is required');
      return;
    }

    setLoading(true);
    setError(null);

    const finalSchool =
      schoolSelect === '__custom__'
        ? customSchool.trim()
        : schoolSelect.trim();

    const finalGradeLevel =
      classSelect === '__custom__'
        ? customClass.trim()
        : classSelect.trim();

    try {
      if (isEditing && existingGroup) {
        const groupId = existingGroup.id || existingGroup._id;
        const res = await fetch(`/api/groups/${groupId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            schoolName: finalSchool,
            gradeLevel: finalGradeLevel,
            description: description.trim()
          })
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to update group');
        }

        const successMsg = isVi ? 'Cập nhật nhóm thành công!' : 'Group updated successfully!';
        onSuccess?.(data.group || { ...existingGroup, name, schoolName: finalSchool, gradeLevel: finalGradeLevel, description }, successMsg);
        onClose();
      } else {
        // Create new group
        const emails = studentEmailsText
          .split(/[\n,;]+/)
          .map((em) => em.trim().toLowerCase())
          .filter((em) => em.length > 0);

        const res = await fetch('/api/groups', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            schoolName: finalSchool,
            gradeLevel: finalGradeLevel,
            description: description.trim(),
            studentEmails: emails
          })
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to create group');
        }

        const successMsg = isVi ? 'Tạo nhóm thành công!' : 'Group created successfully!';
        onSuccess?.(data.group, successMsg);
        onClose();
      }
    } catch (err: any) {
      console.error('Error submitting group form:', err);
      setError(err?.message || (isVi ? 'Đã xảy ra lỗi khi lưu nhóm' : 'An error occurred while saving the group'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      id="create-edit-group-modal-dialog"
      className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-gray-100 overflow-hidden my-8"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header with Gradient */}
      <div className="bg-gradient-to-r from-[#1E1B4B] to-[#312E81] text-white p-6 relative">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="absolute top-5 right-5 text-gray-300 hover:text-white p-1 rounded-xl hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/30 border border-indigo-400/30 flex items-center justify-center text-indigo-200">
            {isEditing ? <Edit2 className="w-5 h-5" /> : <FolderPlus className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="text-lg font-bold">
              {isEditing
                ? (isVi ? 'Chỉnh Sửa Nhóm / Lớp Học' : 'Edit Group / Cohort Details')
                : (isVi ? 'Tạo Nhóm / Lớp Học Mới' : 'Create New Group / Cohort')}
            </h3>
            <p className="text-xs text-indigo-200 mt-0.5">
              {isEditing
                ? (isVi ? 'Cập nhật tên nhóm, đơn vị trường học hoặc thông tin phân loại' : 'Update group title, school affiliation, and classification details')
                : (isVi ? 'Tổ chức học sinh theo lớp, trường hoặc câu lạc bộ để phân quyền đề thi' : 'Organize students by school, class, or cohort for targeted test assignment')}
            </p>
          </div>
        </div>
      </div>

      {/* Form Body */}
      <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Group Name (Required) */}
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">
            {isVi ? 'Tên Nhóm / Lớp Học' : 'Group Name'}{' '}
            <span className="text-rose-500">*</span>
          </label>
          <input
            id="input-group-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isVi ? 'Ví dụ: Lớp 10A1, Ôn thi HSG Tin học...' : 'e.g., Grade 10-A, Robotics Olympiad...'}
            className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all placeholder:text-gray-400 text-gray-800"
          />
        </div>

        {/* School & Grade Level Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* School Dropdown */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
              <School className="w-3.5 h-3.5 text-indigo-600" />
              <span>{isVi ? 'Trường / Đơn vị' : 'School / Institution'}</span>
            </label>
            <select
              id="select-group-school"
              value={schoolSelect}
              onChange={(e) => setSchoolSelect(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs sm:text-sm font-medium text-gray-700 focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none cursor-pointer bg-white"
            >
              <option value="">{isVi ? '-- Chọn trường học --' : '-- Select school --'}</option>
              {PRESET_SCHOOLS.map((school) => (
                <option key={school} value={school}>
                  {school}
                </option>
              ))}
              <option value="__custom__">{isVi ? '✏️ Tùy chỉnh khác...' : '✏️ Other / Custom...'}</option>
            </select>

            {schoolSelect === '__custom__' && (
              <input
                id="input-group-custom-school"
                type="text"
                placeholder={isVi ? 'Nhập tên trường tùy chỉnh...' : 'Enter custom school name...'}
                value={customSchool}
                onChange={(e) => setCustomSchool(e.target.value)}
                className="mt-2 w-full px-3 py-2 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none"
              />
            )}
          </div>

          {/* Class / Grade Level Dropdown */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
              <span>{isVi ? 'Lớp / Khối' : 'Class / Grade Level'}</span>
            </label>
            <select
              id="select-group-class"
              value={classSelect}
              onChange={(e) => setClassSelect(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs sm:text-sm font-medium text-gray-700 focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none cursor-pointer bg-white"
            >
              <option value="">{isVi ? '-- Chọn khối / lớp --' : '-- Select class/grade --'}</option>
              {PRESET_CLASSES.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
              <option value="__custom__">{isVi ? '✏️ Tùy chỉnh khác...' : '✏️ Other / Custom...'}</option>
            </select>

            {classSelect === '__custom__' && (
              <input
                id="input-group-custom-class"
                type="text"
                placeholder={isVi ? 'Nhập tên lớp tùy chỉnh (vd: 12 Lý)...' : 'Enter custom class/grade (e.g. 12-Physics)...'}
                value={customClass}
                onChange={(e) => setCustomClass(e.target.value)}
                className="mt-2 w-full px-3 py-2 border border-gray-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none"
              />
            )}
          </div>
        </div>

        {/* Description Textarea (Optional) */}
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center justify-between">
            <span>{isVi ? 'Mô tả / Ghi chú' : 'Description / Notes'}</span>
            <span className="text-[10px] text-gray-400 font-normal">{isVi ? 'Tùy chọn' : 'Optional'}</span>
          </label>
          <textarea
            id="textarea-group-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={isVi ? 'Ghi chú mục đích của nhóm hoặc thông tin lớp học...' : 'Add optional context, schedule, or notes for this cohort...'}
            className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none resize-none placeholder:text-gray-400 text-gray-800"
          />
        </div>

        {/* Initial Student Emails Textarea (Only for Create mode) */}
        {!isEditing && (
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center justify-between">
              <span>{isVi ? 'Email Học sinh Ban đầu' : 'Initial Student Emails'}</span>
              <span className="text-[10px] text-gray-400 font-normal">{isVi ? 'Tùy chọn' : 'Optional'}</span>
            </label>
            <textarea
              id="textarea-group-emails"
              rows={3}
              value={studentEmailsText}
              onChange={(e) => setStudentEmailsText(e.target.value)}
              placeholder={isVi ? 'Nhập danh sách email (cách nhau bởi dấu phẩy, dấu chấm phẩy hoặc xuống dòng)...' : 'Enter student emails separated by comma or newlines...'}
              className="w-full px-3.5 py-2 text-xs sm:text-sm font-mono border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none resize-none placeholder:text-gray-400 text-gray-800"
            />
            <p className="text-[11px] text-gray-500 mt-1">
              {isVi
                ? 'Bạn có thể bổ sung hoặc xóa thành viên bất kỳ lúc nào sau khi tạo nhóm.'
                : 'You can also add or remove student emails anytime after creation.'}
            </p>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-3 border-t border-gray-200 flex items-center justify-end gap-3">
          <button
            id="btn-group-modal-cancel"
            type="button"
            disabled={loading}
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            {isVi ? 'Hủy' : 'Cancel'}
          </button>
          <button
            id="btn-group-modal-submit"
            type="submit"
            disabled={loading}
            className="px-5 py-2 text-xs font-bold bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl shadow-xs transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            {loading ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>{isEditing ? (isVi ? 'Đang lưu...' : 'Saving Changes...') : (isVi ? 'Đang tạo...' : 'Creating Group...')}</span>
              </>
            ) : (
              <>
                {isEditing ? <Check className="w-3.5 h-3.5" /> : <FolderPlus className="w-3.5 h-3.5" />}
                <span>{isEditing ? (isVi ? 'Lưu Thay Đổi' : 'Save Changes') : (isVi ? 'Tạo Nhóm Mới' : 'Create Group')}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export function CreateEditGroupModal({
  isOpen,
  onClose,
  onSuccess,
  existingGroup
}: CreateEditGroupModalProps) {
  if (!isOpen) return null;

  const key = existingGroup?.id || existingGroup?._id || 'new_group_form';

  return (
    <div
      id="create-edit-group-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
    >
      <GroupFormModalContent
        key={key}
        existingGroup={existingGroup}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </div>
  );
}
