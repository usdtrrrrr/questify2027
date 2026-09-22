'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';

interface QuestErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function QuestError({ error, reset: _reset }: QuestErrorProps) {
  useEffect(() => {
    console.error('Quest Error Boundary caught error:', error);
  }, [error]);

  return (
    <div className="w-full max-w-3xl mx-auto self-center flex flex-col my-auto py-12" id="access-restricted-container">
      <div className="p-8 text-center bg-white rounded-3xl border border-slate-200/90 shadow-xs" id="access-restricted-card">
        <div className="w-16 h-16 bg-danger/10 text-danger rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl font-black">
          <Lock className="w-8 h-8 text-danger" />
        </div>
        <h2 className="text-2xl font-black text-ink mb-2" id="access-restricted-heading">
          Không thể mở bài làm này
        </h2>
        <p className="text-slate-600 font-medium max-w-md mx-auto mb-6" id="access-restricted-reason">
          Đường link này có thể đã hết hạn, thuộc về tài khoản khác, hoặc bạn cần đăng nhập đúng tài khoản đã bắt đầu làm bài.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/signin"
            id="access-restricted-signin-btn"
            className="px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-md"
          >
            Đăng nhập
          </Link>
          <Link
            href="/quests"
            id="access-restricted-back-btn"
            className="px-6 py-3 bg-primary/10 text-primary font-bold rounded-xl hover:bg-primary/20 transition-colors"
          >
            ← Quay lại danh sách đề thi
          </Link>
        </div>

        {error.digest && (
          <p className="mt-6 text-[11px] font-mono text-slate-400" id="access-error-digest">
            Digest: {error.digest}
          </p>
        )}
      </div>
    </div>
  );
}
