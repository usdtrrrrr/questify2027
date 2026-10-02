'use client';

import React, { useState } from 'react';
import { User, Sparkles, AlertCircle, LogIn, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import Link from 'next/link';

interface GuestNameModalProps {
  isOpen: boolean;
  testTitle: string;
  onConfirm: (name: string) => void;
  onClose?: () => void;
}

export function GuestNameModal({
  isOpen,
  testTitle,
  onConfirm,
  onClose
}: GuestNameModalProps) {
  const { t } = useLanguage();
  const [nameInput, setNameInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nameInput.trim();
    if (!clean || clean.length < 2) {
      setErrorMsg(t('quests.guestNameRequired') || 'Vui lòng nhập họ và tên (tối thiểu 2 ký tự)');
      return;
    }
    setErrorMsg('');
    onConfirm(clean);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200"
      id="guest-name-modal"
    >
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900 leading-snug">
              {t('quests.guestModalTitle') || 'Tham gia với tư cách Khách'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[260px]">
              {testTitle}
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-600 mb-4 leading-relaxed">
          {t('quests.guestModalSubtitle') || 'Vui lòng nhập họ và tên của bạn để bắt đầu làm bài:'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
              {t('quests.guestNameLabel') || 'Họ và tên của bạn'} <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder={t('quests.guestNamePlaceholder') || 'Ví dụ: Nguyễn Văn A'}
                autoFocus
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
            </div>
            {errorMsg && (
              <p className="text-xs font-medium text-rose-500 mt-1.5 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </p>
            )}
          </div>

          {/* Mode information notice for guests */}
          <div className="space-y-2 p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-[11px] text-slate-600">
            <div className="flex items-start gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span>{t('quests.guestNoticeTrain') || 'Chế độ Luyện tập (Train) & Thử thách (Perfect) mở tự do cho khách.'}</span>
            </div>
            <div className="flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
              <span>{t('quests.guestNoticeTestBlocked') || 'Chế độ Thi Thử (Test Mode) bắt buộc đăng nhập tài khoản để lưu bảng điểm học tập.'}</span>
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <button
              type="submit"
              className="w-full py-3.5 px-4 bg-primary hover:bg-primary/95 text-white font-bold rounded-2xl shadow-lg shadow-primary/25 hover:shadow-primary/35 active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
            >
              <span>{t('quests.guestStartBtn') || 'Bắt đầu làm bài'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <Link
              href="/auth/signin"
              className="w-full py-2.5 px-4 text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all flex items-center justify-center gap-1.5"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{t('quests.guestSignInInstead') || 'Hoặc Đăng nhập tài khoản'}</span>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
