// components/shared/PasscodeTabSection.tsx — Passcode management tab component for ManageAccessModal
'use client';

import { useState } from 'react';
import { Key, Sparkles, Loader2, Check, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface PasscodeTabSectionProps {
  initialPasscode: string;
  endpoint: string;
  onPasscodeUpdated?: (newCode: string) => void;
}

export function PasscodeTabSection({
  initialPasscode,
  endpoint,
  onPasscodeUpdated
}: PasscodeTabSectionProps) {
  const { locale, t } = useLanguage();
  const isVi = locale === 'vi';

  const [passcode, setPasscode] = useState(initialPasscode);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/tests/generate-passcode');
      const data = await res.json();
      if (data.passcode) {
        setPasscode(data.passcode);
      }
    } catch {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      setPasscode(code);
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async (codeToSave: string) => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    const cleanCode = codeToSave.trim().toUpperCase();

    try {
      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updatePasscode', accessCode: cleanCode })
      });
      const data = await res.json();
      if (res.ok) {
        setPasscode(cleanCode);
        setSuccess(t('educator.passcodeSavedSuccess', undefined, isVi ? 'Cập nhật mã truy cập thành công!' : 'Passcode updated successfully!'));
        if (onPasscodeUpdated) {
          onPasscodeUpdated(cleanCode);
        }
      } else {
        setError(data.error || t('educator.passcodeInUse', undefined, isVi ? 'Passcode đã được dùng, chọn mã khác' : 'Passcode is already in use, please choose another code'));
      }
    } catch (err: any) {
      setError(err?.message || 'Error updating passcode');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col space-y-4 py-2" id="passcode-tab-section">
      <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-3.5 text-xs text-amber-950 leading-relaxed shrink-0">
        <div className="flex items-center gap-2 font-bold mb-1 text-amber-900">
          <Key className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{t('educator.managePasscode', undefined, isVi ? 'Mã truy cập bài thi' : 'Passcode Access')}</span>
        </div>
        <p className="text-[11px] text-amber-800 leading-normal">
          {t('educator.managePasscodeDesc', undefined, isVi
            ? 'Thiết lập mã truy cập duy nhất mà học sinh phải nhập để mở đề thi. Hệ thống yêu cầu mỗi bài thi phải có passcode riêng biệt (không trùng lặp).'
            : 'Set a unique passcode required for students to unlock this test. Each test must have a unique passcode across the system.')}
        </p>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-800 flex items-center gap-2.5 animate-in fade-in duration-150 shrink-0">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-2.5 animate-in fade-in duration-150 shrink-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="space-y-2 shrink-0">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-gray-700">
            {isVi ? 'Mã passcode hiện tại:' : 'Current passcode:'}
          </label>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating || saving}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-amber-800 hover:text-amber-950 bg-amber-100/70 hover:bg-amber-100 rounded-lg border border-amber-300/80 transition-colors cursor-pointer disabled:opacity-50"
            title={t('educator.generatePasscodeTooltip', undefined, isVi ? 'Tự động tạo mã ngẫu nhiên chưa tồn tại' : 'Generate a unique random access passcode')}
          >
            {generating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            )}
            <span>{generating ? t('educator.generatingPasscode', undefined, isVi ? 'Đang tạo...' : 'Generating...') : t('educator.generatePasscode', undefined, isVi ? 'Tạo mã ngẫu nhiên' : 'Generate Code')}</span>
          </button>
        </div>

        <input
          type="text"
          value={passcode}
          onChange={(e) => {
            setPasscode(e.target.value.toUpperCase());
            setError(null);
            setSuccess(null);
          }}
          placeholder={isVi ? 'Để trống nếu muốn bài thi Public (không cần mã)' : 'Leave empty for public access (no code required)'}
          className="w-full px-4 py-2.5 bg-white text-gray-900 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none font-mono text-sm font-bold tracking-wider uppercase placeholder:normal-case placeholder:tracking-normal placeholder:font-normal"
        />
        <p className="text-[11px] text-gray-500">
          {isVi
            ? 'Để trống và nhấn "Lưu Passcode" nếu muốn đưa bài thi về chế độ Công khai (Public).'
            : 'Leave blank and click "Save Passcode" to make this test Public.'}
        </p>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-gray-100 shrink-0">
        {passcode ? (
          <button
            type="button"
            onClick={() => {
              setPasscode('');
              handleSave('');
            }}
            disabled={saving}
            className="text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer disabled:opacity-50 transition-colors"
          >
            {isVi ? 'Gỡ bỏ mã (Chuyển sang Public)' : 'Remove Code (Make Public)'}
          </button>
        ) : <div />}

        <button
          type="button"
          onClick={() => handleSave(passcode)}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition-colors shadow-sm cursor-pointer disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Check className="w-4 h-4" />
          )}
          <span>{saving ? (isVi ? 'Đang lưu...' : 'Saving...') : (isVi ? 'Lưu Passcode' : 'Save Passcode')}</span>
        </button>
      </div>
    </div>
  );
}
