'use client';

import React from 'react';
import {
  AlertTriangle,
  AlertCircle,
  GraduationCap,
  Trash2,
  Loader2,
  X
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
interface DeleteEducatorTestModalProps {
  test: { id: string; title: string; _id?: string } | null;
  isOpen: boolean;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteEducatorTestModal({
  test,
  isOpen,
  isDeleting,
  onClose,
  onConfirm
}: DeleteEducatorTestModalProps) {
  const { t } = useLanguage();
  const [step, setStep] = React.useState<1 | 2>(1);

  React.useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStep(1);
    }
  }, [isOpen]);

  if (!isOpen || !test) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) {
          onClose();
        }
      }}
      id="delete-educator-test-modal"
    >
      <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${step === 1 ? 'bg-amber-50 border border-amber-200 text-amber-600' : 'bg-rose-50 border border-rose-100 text-rose-600'}`}>
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  Bước {step}/2
                </span>
                <h3 className="text-lg font-extrabold text-[#1E1B4B]">
                  {step === 1 ? t('educator.deleteTestTitle') : t('educator.deleteTestStep2Title')}
                </h3>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                {step === 1 ? 'Bước 1: Kiểm tra & Cảnh báo an toàn' : 'Bước 2: Xác nhận xóa lần cuối'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!isDeleting) onClose();
            }}
            disabled={isDeleting}
            className="text-gray-400 hover:text-gray-600 p-1.5 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 break-words flex items-center gap-2.5">
            <GraduationCap className="w-4 h-4 text-gray-400 shrink-0" />
            <span className="truncate">{test.title}</span>
          </div>

          {step === 1 ? (
            <>
              {/* Prominent safe question preservation warning */}
              <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-950 text-xs shadow-xs space-y-1.5">
                <div className="flex items-center gap-2 font-black text-emerald-800 text-sm">
                  <span>🛡️</span>
                  <span>{t('educator.deleteTestWarningSafe')}</span>
                </div>
                <p className="text-emerald-700 leading-relaxed font-medium">
                  {t('educator.deleteTestStep1Notice')}
                </p>
              </div>

              <p className="text-xs text-gray-600 leading-relaxed">
                {t('educator.deleteTestDesc')}
              </p>
            </>
          ) : (
            <>
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-2xl flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  {t('educator.deleteTestStep2Desc')}
                </p>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-xl font-medium">
                ⚠️ Hành động này sẽ gỡ bỏ đề thi khỏi danh sách hiển thị, nhưng các câu hỏi vẫn được bảo tồn trọn vẹn trong kho câu hỏi.
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          {step === 1 ? (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={isDeleting}
                className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold text-xs hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-colors shadow-xs inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{t('educator.proceedToStep2')}</span>
                <span>→</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={isDeleting}
                className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold text-xs hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer"
              >
                ← Quay lại
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={isDeleting}
                className="px-5 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 active:bg-rose-800 transition-colors shadow-xs inline-flex items-center gap-2 disabled:opacity-75 disabled:cursor-wait cursor-pointer"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>{t('educator.confirmFinalDelete')}</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
