// components/admin/users/BulkCreateUsersModal.tsx — Admin bulk student account creation with preview and CSV export using ModalShell
'use client';

import React, { useState, useEffect } from 'react';
import {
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
import { ModalShell } from '@/components/shared/ModalShell';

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
    const fetchGroups = async () => {
      try {
        const res = await fetch('/api/admin/groups');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.groups)) {
            setGroups(data.groups);
          }
        }
      } catch (err) {
        console.error('Error fetching cohorts:', err);
      }
    };
    fetchGroups();
  }, [isOpen]);

  const handleGeneratePreview = () => {
    setError(null);
    const lines = namesText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => Boolean(l));

    if (lines.length === 0) {
      setError('Vui lòng nhập ít nhất một họ và tên học sinh.');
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
      };
    });

    setRows(generated);
    setStep('preview');
  };

  const handleUpdateRow = (id: string, field: keyof BulkStudentRow, value: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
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

  const handleConfirmSubmit = async () => {
    setError(null);
    if (rows.length === 0) {
      setError('Danh sách tài khoản trống.');
      return;
    }

    const uniqueUsernames = new Set(rows.map((r) => r.username.trim()));
    if (uniqueUsernames.size !== rows.length) {
      setError('Có username bị trùng lặp trong danh sách xem trước. Vui lòng kiểm tra lại.');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch('/api/admin/users/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          students: rows.map((r) => ({
            displayName: r.displayName.trim(),
            username: r.username.trim(),
            password: r.password,
            loginCode: r.loginCode.trim(),
          })),
          groupId: selectedGroupId || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Tạo tài khoản hàng loạt thất bại.');
      }

      setCreatedSummary(data.users || rows);
      setStep('completed');
      onUsersCreated(`Đã tạo thành công ${data.createdCount || rows.length} tài khoản.`);
    } catch (err: any) {
      setError(err.message || 'Lỗi hệ thống khi tạo tài khoản hàng loạt.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadCsv = () => {
    const listToExport = createdSummary.length > 0 ? createdSummary : rows;
    if (listToExport.length === 0) return;

    const headers = ['STT', 'Họ và tên', 'Username', 'Mật khẩu ban đầu', 'Mã đăng nhập (6 ký tự)'];
    const csvRows = [headers.join(',')];

    listToExport.forEach((item, idx) => {
      const row = [
        idx + 1,
        `"${(item.displayName || '').replace(/"/g, '""')}"`,
        `"${(item.username || '').replace(/"/g, '""')}"`,
        `"${(item.password || '').replace(/"/g, '""')}"`,
        `"${(item.loginCode || '').replace(/"/g, '""')}"`,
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
    setCreatedSummary([]);
    onClose();
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={handleResetAndClose}
      maxWidth="3xl"
      icon={<Users className="w-5 h-5 text-indigo-600" />}
      title="Tạo hàng loạt tài khoản học sinh (Bulk Create)"
      description="Dán danh sách tên, tự động sinh username, mật khẩu, và mã đăng nhập 6 ký tự."
      footer={
        <div className="w-full">
          {step === 'input' && (
            <div className="flex items-center justify-end gap-3 w-full">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer"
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
          )}

          {step === 'preview' && (
            <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 w-full">
              <span className="text-xs text-slate-500">
                Tổng cộng: <strong className="text-slate-900 dark:text-slate-100">{rows.length}</strong> học sinh
              </span>
              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => setStep('input')}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer"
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
          )}

          {step === 'completed' && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="w-full sm:w-auto px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Tải file CSV danh sách học sinh (Mật khẩu &amp; Mã)</span>
              </button>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold cursor-pointer transition-colors"
              >
                Đóng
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
                Chọn Lớp / Nhóm (Cohort) áp dụng chung cho cả danh sách
              </label>
              <div className="relative">
                <select
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none cursor-pointer"
                >
                  <option value="">-- Không gán lớp (Tạo độc lập) --</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} {g.schoolName ? `— ${g.schoolName}` : ''} {g.gradeLevel ? `(${g.gradeLevel})` : ''}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400">
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Names Textarea */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Danh sách họ tên (mỗi dòng 1 tên) <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400">
                  {namesText.split('\n').filter((l) => l.trim()).length} học sinh
                </span>
              </div>
              <textarea
                rows={8}
                value={namesText}
                onChange={(e) => setNamesText(e.target.value)}
                placeholder="Lê Văn An&#10;Trần Thị Bình&#10;Nguyễn Văn Cường&#10;Phạm Hoàng Dung"
                className="w-full p-3.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none transition-all placeholder:text-slate-400 text-slate-800 dark:text-slate-200"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Hệ thống tự động bỏ dấu tiếng Việt, nối liền viết thường để sinh username (vd: <em>Lê Văn An</em> → <em>levanan</em>), tạo mật khẩu dạng <em>&lt;username&gt;@123</em> và mã đăng nhập 6 ký tự.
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
                  Bảng xem trước ({rows.length} tài khoản dự kiến)
                </h4>
                <p className="text-xs text-slate-500">
                  Bạn có thể chỉnh sửa trực tiếp hoặc xóa bớt trước khi bấm Xác nhận tạo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep('input')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                ← Quay lại sửa danh sách
              </button>
            </div>

            <div className="max-h-[45vh] overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-2xl">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300 uppercase text-[10px] tracking-wider sticky top-0">
                  <tr>
                    <th className="px-3 py-2.5 w-10">#</th>
                    <th className="px-3 py-2.5">Họ và tên</th>
                    <th className="px-3 py-2.5">Username</th>
                    <th className="px-3 py-2.5">Mật khẩu</th>
                    <th className="px-3 py-2.5">Mã đăng nhập (6 ký tự)</th>
                    <th className="px-3 py-2.5 text-right">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {rows.map((row, idx) => (
                    <tr key={row.id} className="hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 transition-colors">
                      <td className="px-3 py-1.5 text-slate-400 font-mono">{idx + 1}</td>
                      <td className="px-3 py-1.5">
                        <input
                          type="text"
                          value={row.displayName}
                          onChange={(e) => handleUpdateRow(row.id, 'displayName', e.target.value)}
                          className="px-2 py-1 border border-slate-200 dark:border-slate-700 rounded-lg text-xs w-44 font-semibold text-slate-800 dark:text-slate-100 dark:bg-slate-800"
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <input
                          type="text"
                          value={row.username}
                          onChange={(e) => handleUpdateRow(row.id, 'username', e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                          className="px-2 py-1 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono w-36 text-indigo-700 dark:text-indigo-300 bg-white dark:bg-slate-800"
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <input
                          type="text"
                          value={row.password}
                          onChange={(e) => handleUpdateRow(row.id, 'password', e.target.value)}
                          className="px-2 py-1 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono w-36 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800"
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            maxLength={6}
                            value={row.loginCode}
                            onChange={(e) => handleUpdateRow(row.id, 'loginCode', e.target.value.toUpperCase())}
                            className="px-2 py-1 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs font-mono font-bold w-24 text-indigo-900 dark:text-indigo-200 bg-indigo-50/50 dark:bg-indigo-950/50 uppercase"
                          />
                          <button
                            type="button"
                            onClick={() => handleRegenerateCode(row.id)}
                            title="Đổi mã ngẫu nhiên"
                            className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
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
                Tạo thành công {createdSummary.length || rows.length} tài khoản học sinh!
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Tài khoản đã được lưu vào hệ thống và mã đăng nhập đã được băm an toàn trong cơ sở dữ liệu.
              </p>
            </div>

            <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl text-left max-w-lg mx-auto">
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                Lưu ý quan trọng: Tải file CSV ngay bây giờ
              </p>
              <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-1 leading-relaxed">
                Mật khẩu và mã đăng nhập được băm (hash) một chiều trong cơ sở dữ liệu. Sau khi đóng cửa sổ này, bạn sẽ không thể xem lại mật khẩu ban đầu và chỉ có thể cấp mã mới.
              </p>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

export default BulkCreateUsersModal;
