// components/admin/users/BulkCreateUsersModal.tsx — Admin bulk student account creation with preview and CSV export
'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Users,
  Loader2,
  Trash2,
  Download,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import type { GroupOption } from './CohortFieldsSection';

export interface BulkStudentRow {
  id: string;
  displayName: string;
  username: string;
  password: string;
  loginCode: string;
}

interface BulkCreateUsersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUsersCreated: (message: string) => void;
}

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

function nameToUsername(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .replace(/[^a-z0-9]/g, '')
    .trim() || 'student';
}

export function BulkCreateUsersModal({ isOpen, onClose, onUsersCreated }: BulkCreateUsersModalProps) {
  const [namesText, setNamesText] = useState('');
  const [groups, setGroups] = useState<GroupOption[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [rows, setRows] = useState<BulkStudentRow[]>([]);
  const [step, setStep] = useState<'input' | 'preview' | 'completed'>('input');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdSummary, setCreatedSummary] = useState<any[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/groups?all=true')
      .then((res) => res.json())
      .then((data) => {
        if (data?.groups && Array.isArray(data.groups)) {
          setGroups(
            data.groups.map((g: any) => ({
              id: g.id || g._id || '',
              name: g.name || 'Unnamed Group',
              schoolName: g.schoolName || '',
              gradeLevel: g.gradeLevel || '',
              studentEmails: Array.isArray(g.studentEmails) ? g.studentEmails : [],
              description: g.description || ''
            }))
          );
        }
      })
      .catch((e) => console.error('Failed to load groups:', e));
  }, [isOpen]);

  if (!isOpen) return null;

  const handleGeneratePreview = () => {
    setError(null);
    const lines = namesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      setError('Vui lòng nhập ít nhất một họ tên học sinh.');
      return;
    }

    const seenUsernames = new Map<string, number>();
    const previewRows: BulkStudentRow[] = lines.map((name, index) => {
      const base = nameToUsername(name);
      let count = seenUsernames.get(base) || 0;
      let uname = count === 0 ? base : `${base}${count}`;
      seenUsernames.set(base, count + 1);

      return {
        id: `row-${index}-${Date.now()}`,
        displayName: name,
        username: uname,
        password: `${uname}@123`,
        loginCode: generateAlphaCode()
      };
    });

    setRows(previewRows);
    setStep('preview');
  };

  const handleUpdateRow = (id: string, field: keyof BulkStudentRow, val: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: val } : r))
    );
  };

  const handleRegenerateCode = (id: string) => {
    handleUpdateRow(id, 'loginCode', generateAlphaCode());
  };

  const handleDeleteRow = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleConfirmSubmit = async () => {
    if (rows.length === 0) {
      setError('Danh sách học sinh trống.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const selectedGroup = groups.find((g) => g.id === selectedGroupId);
      const res = await fetch('/api/admin/users/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          users: rows,
          groupId: selectedGroupId || undefined,
          schoolName: selectedGroup?.schoolName,
          gradeLevel: selectedGroup?.gradeLevel
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to bulk create users');
      }

      setCreatedSummary(data.users || []);
      setStep('completed');
      onUsersCreated(`Đã tạo thành công ${data.count || rows.length} tài khoản học sinh!`);
    } catch (err: any) {
      setError(err.message || 'Lỗi khi tạo danh sách học sinh.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadCsv = () => {
    const listToExport = createdSummary.length > 0 ? createdSummary : rows;
    const selectedGroup = groups.find((g) => g.id === selectedGroupId);
    const groupName = selectedGroup?.name || 'Chưa gán lớp';

    const headers = ['Họ tên', 'Tên đăng nhập', 'Mật khẩu', 'Mã đăng nhập (6 ký tự)', 'Lớp / Nhóm', 'Email'];
    const csvLines = [headers.join(',')];

    for (const item of listToExport) {
      const row = [
        `"${(item.displayName || '').replace(/"/g, '""')}"`,
        `"${(item.username || '').replace(/"/g, '""')}"`,
        `"${(item.password || '').replace(/"/g, '""')}"`,
        `"${(item.loginCode || '').replace(/"/g, '""')}"`,
        `"${groupName.replace(/"/g, '""')}"`,
        `"${(item.email || `${item.username}@school.edu`).replace(/"/g, '""')}"`
      ];
      csvLines.push(row.join(','));
    }

    // Include UTF-8 BOM (\uFEFF) so Vietnamese names render properly in Excel
    const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `danh_sach_hoc_sinh_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleResetAndClose = () => {
    setNamesText('');
    setRows([]);
    setStep('input');
    setCreatedSummary([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div
        className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-gray-100 overflow-hidden my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white p-6 relative">
          <button
            type="button"
            onClick={handleResetAndClose}
            className="absolute top-5 right-5 text-indigo-300 hover:text-white transition-colors cursor-pointer p-1.5 rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/30 border border-indigo-400/30 flex items-center justify-center text-indigo-200">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Tạo hàng loạt tài khoản học sinh (Bulk Create)</h3>
              <p className="text-xs text-indigo-200 mt-0.5">
                Dán danh sách tên, tự động sinh username, mật khẩu, và mã đăng nhập 6 ký tự.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="m-6 mb-0 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: INPUT NAMES & GROUP */}
        {step === 'input' && (
          <div className="p-6 space-y-5">
            {/* Cohort selection */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Chọn Lớp / Nhóm (Cohort) áp dụng chung cho cả danh sách
              </label>
              <div className="relative">
                <select
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none cursor-pointer"
                >
                  <option value="">-- Không gán lớp (Tạo độc lập) --</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} {g.schoolName ? `— ${g.schoolName}` : ''} {g.gradeLevel ? `(${g.gradeLevel})` : ''}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-gray-400">
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Names Textarea */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-gray-700">
                  Danh sách họ tên (mỗi dòng 1 tên) <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-gray-400">
                  {namesText.split('\n').filter((l) => l.trim()).length} học sinh
                </span>
              </div>
              <textarea
                rows={9}
                value={namesText}
                onChange={(e) => setNamesText(e.target.value)}
                placeholder="Lê Văn An&#10;Trần Thị Bình&#10;Nguyễn Văn Cường&#10;Phạm Hoàng Dung"
                className="w-full p-4 border border-gray-300 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none transition-all placeholder:text-gray-400"
              />
              <p className="text-[11px] text-gray-500 mt-1">
                Hệ thống tự động bỏ dấu tiếng Việt, nối liền viết thường để sinh username (vd: <em>Lê Văn An</em> → <em>levanan</em>), tạo mật khẩu dạng <em>&lt;username&gt;@123</em> và mã đăng nhập 6 ký tự.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-4 py-2.5 text-xs font-semibold text-gray-600 hover:text-gray-900 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleGeneratePreview}
                disabled={!namesText.trim()}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>Xem trước danh sách (Preview)</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: PREVIEW TABLE */}
        {step === 'preview' && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-gray-900">
                  Bảng xem trước ({rows.length} tài khoản dự kiến)
                </h4>
                <p className="text-xs text-gray-500">
                  Bạn có thể chỉnh sửa trực tiếp hoặc xóa bớt trước khi bấm Xác nhận tạo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep('input')}
                className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                ← Quay lại sửa danh sách
              </button>
            </div>

            <div className="max-h-[50vh] overflow-y-auto border border-gray-200 rounded-2xl">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-gray-50 border-b border-gray-200 font-bold text-gray-600 uppercase text-[10px] tracking-wider sticky top-0">
                  <tr>
                    <th className="px-3.5 py-3 w-10">#</th>
                    <th className="px-3.5 py-3">Họ và tên</th>
                    <th className="px-3.5 py-3">Username</th>
                    <th className="px-3.5 py-3">Mật khẩu</th>
                    <th className="px-3.5 py-3">Mã đăng nhập (6 ký tự)</th>
                    <th className="px-3.5 py-3 text-right">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {rows.map((row, idx) => (
                    <tr key={row.id} className="hover:bg-indigo-50/40 transition-colors">
                      <td className="px-3.5 py-2 text-gray-400 font-mono">{idx + 1}</td>
                      <td className="px-3.5 py-2">
                        <input
                          type="text"
                          value={row.displayName}
                          onChange={(e) => handleUpdateRow(row.id, 'displayName', e.target.value)}
                          className="px-2 py-1 border border-gray-200 rounded-lg text-xs w-44 font-semibold text-gray-800"
                        />
                      </td>
                      <td className="px-3.5 py-2">
                        <input
                          type="text"
                          value={row.username}
                          onChange={(e) => handleUpdateRow(row.id, 'username', e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                          className="px-2 py-1 border border-gray-200 rounded-lg text-xs font-mono w-36 text-indigo-700 bg-white"
                        />
                      </td>
                      <td className="px-3.5 py-2">
                        <input
                          type="text"
                          value={row.password}
                          onChange={(e) => handleUpdateRow(row.id, 'password', e.target.value)}
                          className="px-2 py-1 border border-gray-200 rounded-lg text-xs font-mono w-36 text-gray-700 bg-white"
                        />
                      </td>
                      <td className="px-3.5 py-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            maxLength={6}
                            value={row.loginCode}
                            onChange={(e) => handleUpdateRow(row.id, 'loginCode', e.target.value.toUpperCase())}
                            className="px-2 py-1 border border-indigo-200 rounded-lg text-xs font-mono font-bold w-24 text-indigo-900 bg-indigo-50/50 uppercase"
                          />
                          <button
                            type="button"
                            onClick={() => handleRegenerateCode(row.id)}
                            title="Đổi mã ngẫu nhiên"
                            className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-indigo-600 transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-3.5 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          className="p-1 text-gray-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                          title="Xóa dòng này"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-gray-100">
              <span className="text-xs text-gray-500">
                Tổng cộng: <strong className="text-gray-900">{rows.length}</strong> học sinh
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep('input')}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-900 cursor-pointer"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSubmit}
                  disabled={loading || rows.length === 0}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm transition-all"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang tạo tài khoản...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Xác nhận tạo {rows.length} tài khoản</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: COMPLETED WITH IMMEDIATE CSV DOWNLOAD */}
        {step === 'completed' && (
          <div className="p-8 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-xl font-bold text-gray-900">
                Tạo thành công {createdSummary.length || rows.length} tài khoản học sinh!
              </h3>
              <p className="text-xs text-gray-500 mt-1.5 max-w-md mx-auto">
                Tài khoản đã được lưu vào hệ thống và mã đăng nhập đã được băm an toàn trong cơ sở dữ liệu.
              </p>
            </div>

            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-left max-w-lg mx-auto">
              <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                Lưu ý quan trọng: Tải file CSV ngay bây giờ
              </p>
              <p className="text-[11px] text-amber-800 mt-1 leading-relaxed">
                Mật khẩu và mã đăng nhập được băm (hash) một chiều trong cơ sở dữ liệu. Sau khi đóng cửa sổ này, bạn sẽ không thể xem lại mật khẩu ban đầu và chỉ có thể cấp mã mới.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Tải file CSV danh sách học sinh (Mật khẩu &amp; Mã)</span>
              </button>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full sm:w-auto px-5 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold cursor-pointer transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
