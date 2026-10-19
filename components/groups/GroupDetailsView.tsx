'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Users,
  BookOpen,
  BarChart3,
  GraduationCap,
  School,
  Loader2,
  AlertCircle,
  Shield
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { GroupMembersTab } from './GroupMembersTab';
import { GroupAssignedTestsTab } from './GroupAssignedTestsTab';
import { GroupResultsTab } from './GroupResultsTab';
import { AddMemberModal } from './AddMemberModal';
import { AssignTestModal } from './AssignTestModal';
import {
  GroupMemberItem,
  GroupAssignedTestItem,
  GroupResultItem,
  NeedsAttentionData
} from '@/app/api/groups/[groupId]/details/route';

interface GroupDetailsViewProps {
  groupId: string;
  isAdmin?: boolean;
}

export function GroupDetailsView({ groupId, isAdmin = false }: GroupDetailsViewProps) {
  const router = useRouter();
  const { locale } = useLanguage();
  const isVi = locale === 'vi';

  const [activeTab, setActiveTab] = useState<'members' | 'tests' | 'results'>('members');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Group Details Data
  const [group, setGroup] = useState<any>(null);
  const [members, setMembers] = useState<GroupMemberItem[]>([]);
  const [assignedTests, setAssignedTests] = useState<GroupAssignedTestItem[]>([]);
  const [results, setResults] = useState<GroupResultItem[]>([]);
  const [needsAttention, setNeedsAttention] = useState<NeedsAttentionData>({
    neverLoggedIn: [],
    noAttempts: [],
    belowThreshold: [],
    flagged: []
  });
  const [availableTests, setAvailableTests] = useState<any[]>([]);

  // Modals state
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isAssignTestOpen, setIsAssignTestOpen] = useState(false);

  const fetchGroupDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/groups/${groupId}/details`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch group details');
      }

      setGroup(data.group);
      setMembers(data.members || []);
      setAssignedTests(data.assignedTests || []);
      setResults(data.results || []);
      setNeedsAttention(
        data.needsAttention || {
          neverLoggedIn: [],
          noAttempts: [],
          belowThreshold: [],
          flagged: []
        }
      );
      setAvailableTests(data.availableTests || []);
    } catch (err: any) {
      console.error('Error fetching group details:', err);
      setError(err?.message || (isVi ? 'Không thể tải thông tin nhóm' : 'Failed to load group details'));
    } finally {
      setLoading(false);
    }
  }, [groupId, isVi]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchGroupDetails();
  }, [fetchGroupDetails]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 p-16 text-center">
        <div className="flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          <p className="text-sm font-semibold text-slate-600">
            {isVi ? 'Đang tải dữ liệu chi tiết nhóm...' : 'Loading cohort analytics...'}
          </p>
        </div>
      </div>
    );
  }

  if (error || !group) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center max-w-xl mx-auto">
        <AlertCircle className="w-10 h-10 text-rose-600 mx-auto mb-3" />
        <h3 className="text-base font-bold text-rose-900">{error || 'Không tìm thấy nhóm'}</h3>
        <button
          onClick={() => router.push(isAdmin ? '/admin/groups' : '/educator/groups')}
          className="mt-4 px-4 py-2 text-xs sm:text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          {isVi ? 'Quay lại danh sách nhóm' : 'Back to Groups'}
        </button>
      </div>
    );
  }

  const assignedTestOptions = assignedTests.map((t) => ({ testId: t.testId, title: t.title }));

  return (
    <div className="w-full space-y-6">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <button
              type="button"
              onClick={() => router.push(isAdmin ? '/admin/groups' : '/educator/groups')}
              className="p-2 text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer shrink-0 mt-0.5"
              title={isVi ? 'Quay lại danh sách nhóm' : 'Back to groups'}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <Link
                  href={isAdmin ? '/admin/groups' : '/educator/groups'}
                  className="text-xs font-bold text-indigo-600 hover:underline"
                >
                  {isVi ? 'Quản lý Nhóm' : 'Groups'}
                </Link>
                <span className="text-slate-300 text-xs">/</span>
                {group.gradeLevel && (
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/80 inline-flex items-center gap-1">
                    <GraduationCap className="w-3 h-3 text-indigo-600" />
                    <span>{group.gradeLevel}</span>
                  </span>
                )}
                {group.schoolName && (
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-50 text-slate-700 border border-slate-200 inline-flex items-center gap-1">
                    <School className="w-3 h-3 text-slate-500" />
                    <span>{group.schoolName}</span>
                  </span>
                )}
                {isAdmin && (
                  <span className="text-xs px-2 py-0.5 font-semibold bg-purple-50 text-purple-700 border border-purple-200 rounded-md inline-flex items-center gap-1">
                    <Shield className="w-3 h-3 text-purple-600" />
                    {isVi ? 'Chế độ Quản trị' : 'Admin View'}
                  </span>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {group.name}
              </h1>
              {group.description && (
                <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
                  {group.description}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Primary 3-Tab Navigation Switcher */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all inline-flex items-center gap-2 cursor-pointer shrink-0 ${
              activeTab === 'members'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{isVi ? 'Thành viên' : 'Members'}</span>
            <span
              className={`px-2 py-0.2 rounded-full text-[11px] ${
                activeTab === 'members'
                  ? 'bg-indigo-500 text-white'
                  : 'bg-slate-200/80 text-slate-700'
              }`}
            >
              {members.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tests')}
            className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all inline-flex items-center gap-2 cursor-pointer shrink-0 ${
              activeTab === 'tests'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{isVi ? 'Bài thi được giao' : 'Assigned Tests'}</span>
            <span
              className={`px-2 py-0.2 rounded-full text-[11px] ${
                activeTab === 'tests'
                  ? 'bg-indigo-500 text-white'
                  : 'bg-slate-200/80 text-slate-700'
              }`}
            >
              {assignedTests.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('results')}
            className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all inline-flex items-center gap-2 cursor-pointer shrink-0 ${
              activeTab === 'results'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>{isVi ? 'Kết quả' : 'Results'}</span>
            <span
              className={`px-2 py-0.2 rounded-full text-[11px] ${
                activeTab === 'results'
                  ? 'bg-indigo-500 text-white'
                  : 'bg-slate-200/80 text-slate-700'
              }`}
            >
              {results.length}
            </span>
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      {activeTab === 'members' && (
        <GroupMembersTab
          groupId={groupId}
          groupName={group.name}
          members={members}
          onOpenAddModal={() => setIsAddMemberOpen(true)}
          onRefresh={fetchGroupDetails}
          isVi={isVi}
        />
      )}

      {activeTab === 'tests' && (
        <GroupAssignedTestsTab
          groupId={groupId}
          groupName={group.name}
          tests={assignedTests}
          onOpenAssignModal={() => setIsAssignTestOpen(true)}
          onRefresh={fetchGroupDetails}
          isVi={isVi}
        />
      )}

      {activeTab === 'results' && (
        <GroupResultsTab
          results={results}
          needsAttention={needsAttention}
          assignedTestOptions={assignedTestOptions}
          groupName={group.name}
          isVi={isVi}
        />
      )}

      {/* Modals */}
      <AddMemberModal
        isOpen={isAddMemberOpen}
        groupId={groupId}
        groupName={group.name}
        onClose={() => setIsAddMemberOpen(false)}
        onSuccess={() => {
          fetchGroupDetails();
        }}
        isVi={isVi}
      />

      <AssignTestModal
        isOpen={isAssignTestOpen}
        groupId={groupId}
        groupName={group.name}
        availableTests={availableTests}
        onClose={() => setIsAssignTestOpen(false)}
        onSuccess={() => {
          fetchGroupDetails();
          setIsAssignTestOpen(false);
        }}
        isVi={isVi}
      />
    </div>
  );
}
