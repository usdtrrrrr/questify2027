// app/student-login/page.tsx — Dedicated fast PIN login page for students
'use client';

import React, { Suspense } from 'react';
import { StudentLoginForm } from '@/components/auth/StudentLoginForm';

export default function StudentLoginPage() {
  return (
    <div className="min-h-full flex-1 flex items-center justify-center py-10 px-4 bg-slate-50/50">
      <Suspense
        fallback={
          <div className="w-full max-w-xl bg-white p-8 rounded-3xl shadow-xl border border-slate-200/80 text-center text-slate-400 py-16">
            Đang tải trang đăng nhập học sinh...
          </div>
        }
      >
        <StudentLoginForm />
      </Suspense>
    </div>
  );
}
