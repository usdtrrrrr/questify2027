// components/auth/StudentLoginForm.tsx — Student login page with school dropdown, class dropdown, autocomplete name, 6-char code & rate limiter
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  School,
  Users,
  UserCheck,
  KeyRound,
  ArrowRight,
  Search,
  Loader2,
  ShieldAlert,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  CheckCircle2,
  X,
  Clock
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface SchoolItem {
  name: string;
  classCount: number;
  studentCount: number;
}

export interface ClassItem {
  id: string;
  name: string;
  gradeLevel: string;
  studentCount: number;
}

export interface StudentItem {
  id: string;
  displayName: string;
  username: string;
  avatarInitials: string;
}

export function StudentLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();

  // Selections
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [selectedSchool, setSelectedSchool] = useState<string>('');

  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [studentQuery, setStudentQuery] = useState<string>('');
  const [isAutocompleteOpen, setIsAutocompleteOpen] = useState<boolean>(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentItem | null>(null);

  // 6-character alphanumeric code
  const [loginCode, setLoginCode] = useState<string>('');
  const [showCode, setShowCode] = useState<boolean>(false);

  // Loading & error
  const [loadingSchools, setLoadingSchools] = useState<boolean>(true);
  const [loadingClasses, setLoadingClasses] = useState<boolean>(false);
  const [loadingStudents, setLoadingStudents] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Rate-limiting countdown timer
  const [lockoutSeconds, setLockoutSeconds] = useState<number>(0);

  const autocompleteRef = useRef<HTMLDivElement>(null);

  // 1. Fetch classes when school changes
  const handleSchoolChange = (schoolName: string) => {
    setSelectedSchool(schoolName);
    setSelectedClassId('');
    setClasses([]);
    setSelectedStudent(null);
    setStudentQuery('');
    setLoginCode('');
    setErrorMessage(null);

    if (!schoolName) return;

    setLoadingClasses(true);
    fetch(`/api/auth/student-login/roster?action=classes&schoolName=${encodeURIComponent(schoolName)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.classes)) {
          setClasses(data.classes);
        }
      })
      .catch((e) => console.error('Failed to load classes:', e))
      .finally(() => setLoadingClasses(false));
  };

  // 2. Fetch students when class changes
  const handleClassChange = (classId: string) => {
    setSelectedClassId(classId);
    setSelectedStudent(null);
    setStudentQuery('');
    setStudents([]);
    setLoginCode('');
    setErrorMessage(null);

    if (!classId) return;

    setLoadingStudents(true);
    fetch(`/api/auth/student-login/roster?action=students&groupId=${encodeURIComponent(classId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.students)) {
          setStudents(data.students);
        }
      })
      .catch((e) => console.error('Failed to load students roster:', e))
      .finally(() => setLoadingStudents(false));
  };

  // 3. Fetch schools on mount
  useEffect(() => {
    let ignore = false;

    fetch('/api/auth/student-login/roster?action=schools')
      .then((res) => res.json())
      .then((data) => {
        if (!ignore && data?.success && Array.isArray(data.schools)) {
          setSchools(data.schools);
        }
      })
      .catch((e) => console.error('Failed to load schools:', e))
      .finally(() => {
        if (!ignore) setLoadingSchools(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  // Click outside autocomplete to dismiss
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(e.target as Node)) {
        setIsAutocompleteOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Countdown timer for lockout
  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const interval = setInterval(() => {
      setLockoutSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setErrorMessage(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutSeconds]);

  // Filter students based on autocomplete query
  const matchingStudents = students.filter((s) => {
    if (!studentQuery.trim()) return true;
    const q = studentQuery.toLowerCase().trim();
    return s.displayName.toLowerCase().includes(q) || s.username.toLowerCase().includes(q);
  });

  const handleSelectStudent = (student: StudentItem) => {
    setSelectedStudent(student);
    setStudentQuery('');
    setIsAutocompleteOpen(false);
    setErrorMessage(null);
  };

  const handleClearSelectedStudent = () => {
    setSelectedStudent(null);
    setStudentQuery('');
    setLoginCode('');
    setErrorMessage(null);
  };

  // Submit student login
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0) return;

    if (!selectedSchool) {
      setErrorMessage('Vui lòng chọn Trường học.');
      return;
    }
    if (!selectedClassId) {
      setErrorMessage('Vui lòng chọn Lớp học.');
      return;
    }
    if (!selectedStudent) {
      setErrorMessage('Vui lòng chọn tên của bạn.');
      return;
    }
    const cleanCode = loginCode.trim().toUpperCase();
    if (!cleanCode || cleanCode.length < 4) {
      setErrorMessage('Vui lòng nhập mã đăng nhập của bạn (6 ký tự).');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await signIn('credentials', {
        redirect: false,
        authType: 'student-code',
        userId: selectedStudent.id,
        username: selectedStudent.username,
        loginCode: cleanCode
      });

      if (res?.error) {
        if (res.error.startsWith('RateLimited:')) {
          const seconds = parseInt(res.error.split(':')[1] || '60', 10);
          setLockoutSeconds(seconds);
          setErrorMessage(
            t('auth.studentRateLimited', { seconds: String(seconds) }) ||
              `Bạn đã nhập sai mã 5 lần liên tiếp. Tạm thời bị khóa trong ${seconds} giây.`
          );
        } else if (res.error.startsWith('AccountSuspended:')) {
          setErrorMessage(t('auth.signInSuspended'));
        } else if (res.error.startsWith('AccountInactive:')) {
          setErrorMessage(t('auth.signInInactive'));
        } else {
          setErrorMessage(
            t('auth.loginCodeInvalid') ||
              'Mã đăng nhập không đúng. Vui lòng kiểm tra lại hoặc nhờ giáo viên cấp mã mới.'
          );
        }
      } else {
        const rawCallback = searchParams.get('callbackUrl');
        let destination = '/quests';
        if (rawCallback) {
          try {
            if (rawCallback.startsWith('http://') || rawCallback.startsWith('https://')) {
              const parsed = new URL(rawCallback);
              destination = parsed.pathname + parsed.search;
            } else if (rawCallback.startsWith('/')) {
              destination = rawCallback;
            }
          } catch {
            destination = '/quests';
          }
        }
        window.location.href = destination;
      }
    } catch {
      setErrorMessage(t('auth.signInGenericError') || 'Đã xảy ra lỗi khi đăng nhập.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-lg bg-white p-6 sm:p-8 rounded-3xl shadow-xl border border-slate-200/90 relative overflow-hidden">
      {/* Decorative gradient glow */}
      <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600"></div>

      {/* Header */}
      <div className="text-center mb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold mb-2">
          <GraduationCap className="w-4 h-4" />
          <span>{t('auth.studentLoginTitle')}</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          questify
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-sm mx-auto">
          {t('auth.studentLoginSubtitle')}
        </p>
      </div>

      {/* Error / Lockout Banner */}
      {errorMessage && (
        <div
          className={`p-3.5 mb-5 rounded-2xl border text-xs font-semibold flex items-center gap-2.5 animate-in fade-in ${
            lockoutSeconds > 0
              ? 'bg-amber-50 border-amber-300 text-amber-900'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {lockoutSeconds > 0 ? (
            <Clock className="w-4 h-4 text-amber-600 shrink-0 animate-pulse" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span className="flex-1 leading-relaxed">{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Step 1: Select School (Dropdown with appearance-none + custom chevron per RULES.md) */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <School className="w-3.5 h-3.5 text-indigo-600" />
              <span>1. {t('auth.stepSchool')}</span>
            </span>
            {loadingSchools && <Loader2 className="w-3 h-3 animate-spin text-slate-400" />}
          </label>
          <div className="relative">
            <select
              value={selectedSchool}
              disabled={loadingSchools || schools.length === 0}
              onChange={(e) => handleSchoolChange(e.target.value)}
              className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none transition-all cursor-pointer disabled:opacity-60"
            >
              <option value="">{t('auth.selectSchoolPlaceholder')}</option>
              {schools.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name} ({s.classCount} {t('auth.classesCount', { count: String(s.classCount) })})
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400">
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Step 2: Select Class (Dropdown filtered by school) */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              <span>2. {t('auth.stepClass')}</span>
            </span>
            {loadingClasses && <Loader2 className="w-3 h-3 animate-spin text-slate-400" />}
          </label>
          <div className="relative">
            <select
              value={selectedClassId}
              disabled={!selectedSchool || loadingClasses}
              onChange={(e) => handleClassChange(e.target.value)}
              className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none transition-all cursor-pointer disabled:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <option value="">{t('auth.selectClassPlaceholder')}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.gradeLevel ? `(${c.gradeLevel})` : ''} — {c.studentCount} {t('auth.studentsCount', { count: String(c.studentCount) })}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400">
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
          {selectedSchool && classes.length === 0 && !loadingClasses && (
            <p className="text-[11px] text-amber-600 mt-1">
              {t('auth.noClassesForSchool')}
            </p>
          )}
        </div>

        {/* Step 3: Autocomplete Student Name (Only within the selected class!) */}
        <div ref={autocompleteRef} className="relative">
          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
              <span>3. {t('auth.stepStudent')}</span>
            </span>
            {loadingStudents && <Loader2 className="w-3 h-3 animate-spin text-slate-400" />}
          </label>

          {/* If already selected, display student card with change button */}
          {selectedStudent ? (
            <div className="flex items-center justify-between p-3 bg-indigo-50/70 border border-indigo-200 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                  {selectedStudent.avatarInitials || 'HS'}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 leading-tight">
                    {selectedStudent.displayName}
                  </h4>
                  <p className="text-[11px] text-slate-500 font-mono">
                    @{selectedStudent.username}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearSelectedStudent}
                className="px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-lg cursor-pointer transition-colors"
              >
                {t('auth.changeStudent')}
              </button>
            </div>
          ) : (
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                disabled={!selectedClassId || loadingStudents}
                value={studentQuery}
                onFocus={() => setIsAutocompleteOpen(true)}
                onChange={(e) => {
                  setStudentQuery(e.target.value);
                  setIsAutocompleteOpen(true);
                }}
                placeholder={t('auth.searchStudentAutocomplete')}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-medium text-slate-800 focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 outline-none transition-all disabled:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed"
              />

              {/* Autocomplete Dropdown List */}
              {isAutocompleteOpen && selectedClassId && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl z-30 max-h-56 overflow-y-auto divide-y divide-slate-100 animate-in fade-in">
                  {matchingStudents.length > 0 ? (
                    matchingStudents.map((st) => (
                      <div
                        key={st.id}
                        onClick={() => handleSelectStudent(st)}
                        className="p-2.5 px-3.5 flex items-center gap-3 hover:bg-indigo-50/70 cursor-pointer transition-colors"
                      >
                        <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {st.avatarInitials || 'HS'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {st.displayName}
                          </p>
                          <p className="text-[10px] text-slate-500 font-mono truncate">
                            @{st.username}
                          </p>
                        </div>
                        <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider shrink-0">
                          Chọn →
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-xs text-slate-400">
                      {t('auth.noMatchingStudentInClass', { query: studentQuery })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 4: Login Code (6-character alphanumeric) */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
              <span>4. {t('auth.loginCodeLabel')}</span>
            </span>
          </label>
          <div className="relative">
            <input
              type={showCode ? 'text' : 'password'}
              maxLength={6}
              disabled={!selectedStudent || lockoutSeconds > 0}
              value={loginCode}
              onChange={(e) => setLoginCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              placeholder={t('auth.loginCodePlaceholder')}
              className="w-full pl-3.5 pr-11 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-base font-mono font-bold tracking-widest text-slate-900 focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 uppercase outline-none transition-all disabled:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed"
            />
            <button
              type="button"
              disabled={!selectedStudent}
              onClick={() => setShowCode(!showCode)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              aria-label={showCode ? (t('auth.hideCode') || 'Ẩn mã') : (t('auth.showCode') || 'Hiện mã')}
            >
              {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Mã gồm 6 ký tự chữ hoặc số được cấp bởi giáo viên (ví dụ: <code>8K2M9X</code>).
          </p>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={submitting || !selectedStudent || !loginCode.trim() || lockoutSeconds > 0}
          className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md hover:shadow-indigo-600/20 active:scale-[0.99] transition-all"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t('auth.signingIn')}</span>
            </>
          ) : lockoutSeconds > 0 ? (
            <>
              <Clock className="w-4 h-4" />
              <span>{t('auth.studentLockedNotice', { seconds: String(lockoutSeconds) })}</span>
            </>
          ) : (
            <>
              <span>{t('auth.signInBtn')}</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Navigation link back to /login */}
      <div className="mt-6 pt-4 border-t border-slate-100 text-center">
        <Link
          href="/signin"
          className="text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors inline-flex items-center gap-1"
        >
          <span>{t('auth.teacherAdminLoginLink')}</span>
        </Link>
      </div>
    </div>
  );
}
