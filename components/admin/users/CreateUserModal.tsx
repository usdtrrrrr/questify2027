'use client';

import { useState, useEffect } from 'react';
import {
  X,
  UserPlus,
  School,
  GraduationCap,
  Briefcase,
  ShieldAlert,
  Sparkles,
  KeyRound,
  Eye,
  EyeOff,
  RefreshCw,
  Building2,
  BookOpen
} from 'lucide-react';
import { UserItem } from './types';

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUserCreated: (user: UserItem, message: string) => void;
}

type TemplateType = 'student' | 'educator' | 'admin' | 'custom';

// Curated school presets with option for custom entry
const PRESET_SCHOOLS = [
  'Lincoln High School',
  'Oakridge Academy',
  'Westlake STEM Institute',
  'St. Jude Collegiate',
  'Metro Science High School',
  'Pacific Horizon Academy',
  'Summit Valley High School'
];

// Curated class / grade level presets
const PRESET_CLASSES = [
  'Grade 9 - Class A',
  'Grade 9 - Class B',
  'Grade 10 - Class A',
  'Grade 10 - Class B',
  'Grade 11 - AP STEM',
  'Grade 11 - Humanities',
  'Grade 12 - Honors Senior',
  'Class 10-A',
  'Class 10-B',
  'Class 11-A',
  'Class 12-A'
];

// Curated educator subject specialties
const PRESET_SUBJECTS = [
  'Information Management',
  'Computer Science & AI',
  'Advanced Mathematics',
  'Natural Sciences & Physics',
  'Engineering & Robotics',
  'Language Arts & Literature',
  'Social Studies & History'
];

export function CreateUserModal({ isOpen, onClose, onUserCreated }: CreateUserModalProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>('student');

  // Form State
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('Student2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<'user' | 'educator' | 'admin'>('user');
  const [displayName, setDisplayName] = useState('');
  const [schoolName, setSchoolName] = useState('Lincoln High School');
  const [customSchool, setCustomSchool] = useState('');
  const [gradeLevel, setGradeLevel] = useState('Grade 10 - Class A');
  const [customGrade, setCustomGrade] = useState('');
  const [subjectSpecialty, setSubjectSpecialty] = useState('');
  const [customSubject, setCustomSubject] = useState('');
  const [bio, setBio] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generate a random secure password
  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    let res = '';
    for (let i = 0; i < 10; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(res);
  };

  // Apply template defaults when template type changes
  const applyTemplate = (tpl: TemplateType) => {
    setSelectedTemplate(tpl);
    setError(null);

    if (tpl === 'student') {
      setRole('user');
      setPassword('Student2026!');
      setSchoolName('Lincoln High School');
      setGradeLevel('Grade 10 - Class A');
      setSubjectSpecialty('');
      setBio('Enrolled in standard academic track.');
    } else if (tpl === 'educator') {
      setRole('educator');
      setPassword('Educator2026!');
      setSchoolName('Lincoln High School');
      setGradeLevel('');
      setSubjectSpecialty('Information Management');
      setBio('Faculty educator and curriculum coordinator.');
    } else if (tpl === 'admin') {
      setRole('admin');
      setPassword('AdminPass2026!');
      setSchoolName('');
      setGradeLevel('');
      setSubjectSpecialty('');
      setBio('Platform administrator with full governance access.');
    } else {
      // custom
      setPassword('');
      setSchoolName('');
      setGradeLevel('');
      setSubjectSpecialty('');
      setBio('');
    }
  };

  // Preset quick cohort chips
  const applyCohortPreset = (school: string, grade: string) => {
    setSchoolName(school);
    setGradeLevel(grade);
    setCustomSchool('');
    setCustomGrade('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    const effectiveSchool = schoolName === '__custom__' ? customSchool.trim() : schoolName.trim();
    const effectiveGrade = gradeLevel === '__custom__' ? customGrade.trim() : gradeLevel.trim();
    const effectiveSubject = subjectSpecialty === '__custom__' ? customSubject.trim() : subjectSpecialty.trim();

    setLoading(true);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          username: username.trim().toLowerCase(),
          password,
          role,
          displayName: displayName.trim(),
          schoolName: effectiveSchool,
          gradeLevel: effectiveGrade,
          subjectSpecialty: effectiveSubject,
          bio: bio.trim()
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to create user account.');
        setLoading(false);
        return;
      }

      onUserCreated(
        data.user,
        `Account for ${data.user.email} (${data.user.role.toUpperCase()}) created successfully!`
      );
      onClose();
    } catch (err: any) {
      setError(err.message || 'Network error while creating user account.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-gray-100 overflow-hidden my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1E1B4B] to-[#312E81] text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-gray-300 hover:text-white p-1 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/30 border border-indigo-400/30 flex items-center justify-center text-indigo-200">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Create New User Account</h3>
              <p className="text-xs text-indigo-200 mt-0.5">
                Quickly provision accounts manually or use standardized school & class templates.
              </p>
            </div>
          </div>
        </div>

        {/* Template Selector Bar */}
        <div className="p-6 bg-slate-50 border-b border-gray-200">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" />
              Select Provisioning Template
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {/* Student Template */}
            <button
              type="button"
              onClick={() => applyTemplate('student')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                selectedTemplate === 'student'
                  ? 'bg-white border-[#4F46E5] ring-2 ring-[#4F46E5]/20 shadow-xs'
                  : 'bg-white/70 border-gray-200 hover:bg-white text-gray-600'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-xs text-[#1E1B4B]">
                <GraduationCap className="w-4 h-4 text-indigo-600" />
                Student / Class
              </div>
              <p className="text-[11px] text-gray-400 mt-1 leading-tight">
                School & class presets for test takers.
              </p>
            </button>

            {/* Educator Template */}
            <button
              type="button"
              onClick={() => applyTemplate('educator')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                selectedTemplate === 'educator'
                  ? 'bg-white border-amber-500 ring-2 ring-amber-500/20 shadow-xs'
                  : 'bg-white/70 border-gray-200 hover:bg-white text-gray-600'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-xs text-[#1E1B4B]">
                <Briefcase className="w-4 h-4 text-amber-600" />
                Educator Faculty
              </div>
              <p className="text-[11px] text-gray-400 mt-1 leading-tight">
                Subject specialty & test authoring access.
              </p>
            </button>

            {/* Admin Template */}
            <button
              type="button"
              onClick={() => applyTemplate('admin')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                selectedTemplate === 'admin'
                  ? 'bg-white border-purple-500 ring-2 ring-purple-500/20 shadow-xs'
                  : 'bg-white/70 border-gray-200 hover:bg-white text-gray-600'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-xs text-[#1E1B4B]">
                <ShieldAlert className="w-4 h-4 text-purple-600" />
                Administrator
              </div>
              <p className="text-[11px] text-gray-400 mt-1 leading-tight">
                Full platform control & user management.
              </p>
            </button>

            {/* Custom Blank */}
            <button
              type="button"
              onClick={() => applyTemplate('custom')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                selectedTemplate === 'custom'
                  ? 'bg-white border-slate-700 ring-2 ring-slate-700/20 shadow-xs'
                  : 'bg-white/70 border-gray-200 hover:bg-white text-gray-600'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-xs text-[#1E1B4B]">
                <Building2 className="w-4 h-4 text-slate-600" />
                Custom Blank
              </div>
              <p className="text-[11px] text-gray-400 mt-1 leading-tight">
                Custom fields and manual configurations.
              </p>
            </button>
          </div>

          {/* Quick Cohort Preset Chips (when in student or educator template) */}
          {(selectedTemplate === 'student' || selectedTemplate === 'educator') && (
            <div className="mt-3.5 pt-3 border-t border-gray-200/80 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-gray-400 mr-1">Quick Cohorts:</span>
              <button
                type="button"
                onClick={() => applyCohortPreset('Lincoln High School', 'Grade 10 - Class A')}
                className="text-[11px] px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-gray-700 hover:border-indigo-400 hover:text-indigo-600 font-medium transition-colors cursor-pointer"
              >
                Lincoln • 10-A
              </button>
              <button
                type="button"
                onClick={() => applyCohortPreset('Oakridge Academy', 'Grade 11 - AP STEM')}
                className="text-[11px] px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-gray-700 hover:border-indigo-400 hover:text-indigo-600 font-medium transition-colors cursor-pointer"
              >
                Oakridge • 11-STEM
              </button>
              <button
                type="button"
                onClick={() => applyCohortPreset('Westlake STEM Institute', 'Grade 12 - Honors Senior')}
                className="text-[11px] px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-gray-700 hover:border-indigo-400 hover:text-indigo-600 font-medium transition-colors cursor-pointer"
              >
                Westlake • 12-Honors
              </button>
            </div>
          )}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Email, Username & Display Name Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                placeholder="student@school.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center justify-between">
                <span>Username</span>
                <span className="text-[10px] text-gray-400 font-normal">Optional</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 font-bold text-xs">
                  @
                </span>
                <input
                  type="text"
                  placeholder="handle"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                  className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all lowercase font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Full / Display Name
              </label>
              <input
                type="text"
                placeholder="Jordan Miller"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all"
              />
            </div>
          </div>

          {/* Password & Role Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-gray-700 flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-gray-400" />
                  Password <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={generatePassword}
                  className="text-[11px] text-[#4F46E5] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Auto-Generate
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full pl-3.5 pr-10 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Account Role <span className="text-rose-500">*</span>
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm font-semibold text-gray-700 focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none cursor-pointer bg-white"
              >
                <option value="user">User / Student (Standard Test Taker)</option>
                <option value="educator">Educator (Test Author & Analytics)</option>
                <option value="admin">Administrator (Full Access)</option>
              </select>
            </div>
          </div>

          {/* School Name & Class / Grade Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* School Selector */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                <School className="w-3.5 h-3.5 text-gray-400" />
                School / Institution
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
                Class / Grade Cohort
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
          {(role === 'educator' || selectedTemplate === 'educator') && (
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

          {/* Optional Bio */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Bio / Account Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Add optional notes or background information..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none resize-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-gray-200 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-bold bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl shadow-xs transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {loading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  Creating Account...
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  Create User
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
