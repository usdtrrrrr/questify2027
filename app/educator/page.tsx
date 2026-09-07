'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  Plus,
  Search,
  MoreVertical,
  Edit3,
  Trash2,
  Copy,
  Share2,
  Eye,
  Shield,
  GraduationCap,
  Users,
  HelpCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  BookOpen,
  Code2,
  FlaskConical,
  Calculator,
  Globe2,
  Sparkles,
  Layers,
  X,
  Loader2,
  Check,
  ToggleLeft,
  ToggleRight,
  BarChart3,
  Activity
} from 'lucide-react';
import { ManageAccessModal } from '@/components/shared/ManageAccessModal';

interface TestItem {
  _id: string;
  id: string;
  title: string;
  description?: string;
  category?: string;
  difficulty?: string;
  duration?: string;
  passing_threshold?: number;
  is_published?: boolean;
  allowedUsers?: string[];
  allowedModes?: string[];
  questionCount?: number;
  submissionCount?: number;
  createdBy?: string;
  creatorEmail?: string;
  createdAt?: string | Date;
}

export default function EducatorDashboardPage() {
  const { data: session, status } = useSession();
  const [tests, setTests] = useState<TestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'submissions' | 'questions' | 'title'>('newest');

  // Active Dropdown Menu state for Kebab Menus
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Modals state
  const [testToDelete, setTestToDelete] = useState<{ id: string; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [accessModalTest, setAccessModalTest] = useState<{ id: string; _id: string; title: string } | null>(null);
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);

  // Toast feedback state
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Close kebab menu on outside click or Esc
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (activeMenuId && !(e.target as HTMLElement).closest('.kebab-menu-container')) {
        setActiveMenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveMenuId(null);
        if (testToDelete && !isDeleting) setTestToDelete(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeMenuId, testToDelete, isDeleting]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Fetch tests
  useEffect(() => {
    if (!session?.user) return;
    let isMounted = true;

    const loadData = async () => {
      try {
        const res = await fetch('/api/educator/tests');
        const data = await res.json();
        if (!isMounted) return;
        if (res.ok && data.tests) {
          setTests(data.tests);
        } else {
          setToast({ type: 'error', message: data.error || 'Failed to fetch tests' });
        }
      } catch (err: any) {
        if (!isMounted) return;
        setToast({ type: 'error', message: err.message || 'Network error fetching tests' });
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [session]);

  const refreshTests = async () => {
    try {
      const res = await fetch('/api/educator/tests');
      const data = await res.json();
      if (res.ok && data.tests) {
        setTests(data.tests);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle Publish Status
  const handleTogglePublish = async (testId: string, currentStatus: boolean, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActiveMenuId(null);
    setActionInProgressId(testId);

    const newStatus = !currentStatus;
    // Optimistic update
    setTests((prev) =>
      prev.map((t) => (t._id === testId || t.id === testId ? { ...t, is_published: newStatus } : t))
    );

    try {
      const res = await fetch(`/api/educator/tests/${testId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_published: newStatus })
      });
      const data = await res.json();
      if (res.ok) {
        setToast({
          type: 'success',
          message: `Test is now ${newStatus ? 'Published & Live' : 'saved as Draft'}.`
        });
      } else {
        setToast({ type: 'error', message: data.error || 'Failed to update publication status' });
        refreshTests();
      }
    } catch (err: any) {
      setToast({ type: 'error', message: err.message || 'Error updating test' });
      refreshTests();
    } finally {
      setActionInProgressId(null);
    }
  };

  // Duplicate Test
  const handleDuplicate = async (testId: string) => {
    setActiveMenuId(null);
    setActionInProgressId(testId);

    try {
      const res = await fetch(`/api/educator/tests/${testId}/duplicate`, {
        method: 'POST'
      });
      const data = await res.json();
      if (res.ok && data.test) {
        setToast({ type: 'success', message: `Test "${data.test.title}" duplicated successfully!` });
        refreshTests();
      } else {
        setToast({ type: 'error', message: data.error || 'Failed to duplicate test.' });
      }
    } catch (err: any) {
      setToast({ type: 'error', message: err.message || 'Error duplicating test' });
    } finally {
      setActionInProgressId(null);
    }
  };

  // Delete Test Execution
  const executeDeleteTest = async () => {
    if (!testToDelete) return;
    setIsDeleting(true);

    try {
      const res = await fetch(`/api/educator/tests/${testToDelete.id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok) {
        setTests((prev) => prev.filter((t) => t._id !== testToDelete.id && t.id !== testToDelete.id));
        setToast({ type: 'success', message: `Test "${testToDelete.title}" deleted successfully.` });
        setTestToDelete(null);
      } else {
        setToast({ type: 'error', message: data.error || 'Failed to delete test.' });
      }
    } catch (err: any) {
      setToast({ type: 'error', message: err.message || 'Network error deleting test.' });
    } finally {
      setIsDeleting(false);
    }
  };

  // Copy Test Link
  const handleCopyLink = (testLevelId: string, testTitle: string) => {
    setActiveMenuId(null);
    const link = `${window.location.origin}/quest/${testLevelId}`;
    navigator.clipboard.writeText(link);
    setToast({ type: 'success', message: `Share link for "${testTitle}" copied to clipboard!` });
  };

  // Filter & Sort Logic
  const filteredAndSortedTests = useMemo(() => {
    return tests
      .filter((t) => {
        // Status filter
        if (statusFilter === 'published' && !t.is_published) return false;
        if (statusFilter === 'draft' && t.is_published) return false;

        // Search filter
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        return (
          t.title?.toLowerCase().includes(q) ||
          t.category?.toLowerCase().includes(q) ||
          t.id?.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'submissions') {
          return (b.submissionCount || 0) - (a.submissionCount || 0);
        }
        if (sortBy === 'questions') {
          return (b.questionCount || 0) - (a.questionCount || 0);
        }
        if (sortBy === 'title') {
          return (a.title || '').localeCompare(b.title || '');
        }
        // default 'newest'
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });
  }, [tests, statusFilter, searchTerm, sortBy]);

  const totalCount = tests.length;
  const publishedCount = tests.filter((t) => t.is_published).length;
  const draftCount = totalCount - publishedCount;

  const summaryStats = useMemo(() => {
    const totalSubmissions = tests.reduce((sum, t) => sum + (t.submissionCount || 0), 0);
    const totalQuestions = tests.reduce((sum, t) => sum + (t.questionCount || 0), 0);
    return {
      totalSubmissions,
      totalQuestions,
      avgQuestions: tests.length > 0 ? (totalQuestions / tests.length).toFixed(1) : '0'
    };
  }, [tests]);

  // Category Theme Generator
  const getCategoryTheme = (category?: string) => {
    const cat = (category || '').toLowerCase();
    if (cat.includes('tech') || cat.includes('code') || cat.includes('dev') || cat.includes('computer')) {
      return {
        bg: 'from-indigo-600 to-blue-700',
        badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        icon: Code2,
        accent: 'text-indigo-600'
      };
    }
    if (cat.includes('science') || cat.includes('physic') || cat.includes('chem') || cat.includes('bio')) {
      return {
        bg: 'from-emerald-600 to-teal-700',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: FlaskConical,
        accent: 'text-emerald-600'
      };
    }
    if (cat.includes('math') || cat.includes('stat') || cat.includes('logic')) {
      return {
        bg: 'from-violet-600 to-purple-700',
        badge: 'bg-violet-50 text-violet-700 border-violet-200',
        icon: Calculator,
        accent: 'text-violet-600'
      };
    }
    if (cat.includes('history') || cat.includes('social') || cat.includes('geo') || cat.includes('law')) {
      return {
        bg: 'from-amber-600 to-orange-700',
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        icon: Globe2,
        accent: 'text-amber-600'
      };
    }
    return {
      bg: 'from-slate-700 to-indigo-800',
      badge: 'bg-slate-100 text-slate-700 border-slate-200',
      icon: BookOpen,
      accent: 'text-indigo-600'
    };
  };

  if (status === 'loading') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#4F46E5]" />
          <p className="text-sm font-bold text-gray-500">Loading Educator Workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
      {/* Toast Feedback Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 p-4 rounded-2xl text-sm font-semibold flex items-center gap-3 border shadow-lg transition-all animate-in slide-in-from-bottom-5 duration-200 ${
            toast.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-rose-50 text-rose-900 border-rose-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Section (Directly Aligned with Content Grid) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
              <GraduationCap className="w-5 h-5" />
            </span>
            <span className="text-xs font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200/60">
              Educator Workspace
            </span>
          </div>
          <h1 className="text-3xl font-black text-[#1E1B4B] tracking-tight">Educator Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Create, configure, and monitor interactive assessments, test access permissions, and student progress.
          </p>
        </div>

        <Link
          href="/educator/tests/new"
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#4F46E5] text-white font-extrabold rounded-2xl hover:bg-[#4338CA] active:scale-95 transition-all shadow-md hover:shadow-lg text-sm shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Create New Test</span>
        </Link>
      </div>

      {/* Aggregate Educator Statistics Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="educator-aggregate-stats">
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-gray-400">Total Assessments</p>
            <div className="text-2xl font-black text-[#1E1B4B] mt-1">{totalCount}</div>
            <p className="text-xs font-semibold text-gray-500 mt-1">
              <span className="text-emerald-600 font-bold">{publishedCount} active</span> • {draftCount} draft
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-gray-400">Total Submissions</p>
            <div className="text-2xl font-black text-[#1E1B4B] mt-1">{summaryStats.totalSubmissions}</div>
            <p className="text-xs font-semibold text-gray-500 mt-1">Student attempts logged</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-gray-400">Curriculum Questions</p>
            <div className="text-2xl font-black text-[#1E1B4B] mt-1">{summaryStats.totalQuestions}</div>
            <p className="text-xs font-semibold text-gray-500 mt-1">Questions across all tests</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <HelpCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-gray-400">Avg Questions / Test</p>
            <div className="text-2xl font-black text-[#1E1B4B] mt-1">{summaryStats.avgQuestions}</div>
            <p className="text-xs font-semibold text-gray-500 mt-1">Curriculum depth</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Search & Filtering Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Left: Search Input */}
        <div className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search tests by title, category, or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 bg-gray-50/80 border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] focus:bg-white outline-none transition-all"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Center/Right: Status Filters & Sort */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Status Filter Tabs */}
          <div className="flex items-center p-1 bg-gray-100/80 rounded-xl border border-gray-200 text-xs font-bold text-gray-600">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'all'
                  ? 'bg-white text-[#1E1B4B] shadow-2xs font-extrabold'
                  : 'hover:text-gray-900'
              }`}
            >
              All ({totalCount})
            </button>
            <button
              onClick={() => setStatusFilter('published')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'published'
                  ? 'bg-white text-emerald-700 shadow-2xs font-extrabold'
                  : 'hover:text-emerald-700'
              }`}
            >
              Published ({publishedCount})
            </button>
            <button
              onClick={() => setStatusFilter('draft')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'draft'
                  ? 'bg-white text-amber-700 shadow-2xs font-extrabold'
                  : 'hover:text-amber-700'
              }`}
            >
              Drafts ({draftCount})
            </button>
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-3 py-2 rounded-xl text-xs font-bold text-gray-700">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="bg-transparent outline-none cursor-pointer font-bold text-xs"
            >
              <option value="newest">Newest First</option>
              <option value="submissions">Most Submissions</option>
              <option value="questions">Most Questions</option>
              <option value="title">Title (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Grid or Empty States */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs animate-pulse space-y-4">
              <div className="h-28 bg-gray-100 rounded-xl"></div>
              <div className="h-5 bg-gray-200 rounded-md w-3/4"></div>
              <div className="h-4 bg-gray-100 rounded-md w-full"></div>
              <div className="h-10 bg-gray-50 rounded-xl pt-4 border-t border-gray-100"></div>
            </div>
          ))}
        </div>
      ) : totalCount === 0 ? (
        /* Empty State: Zero tests ever created */
        <div className="bg-white p-12 sm:p-16 rounded-3xl border border-gray-200/80 shadow-sm text-center max-w-2xl mx-auto my-8">
          <div className="w-20 h-20 bg-indigo-50 border border-indigo-100 rounded-3xl flex items-center justify-center mx-auto mb-6 text-[#4F46E5] shadow-xs">
            <GraduationCap className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-black text-[#1E1B4B] tracking-tight mb-2">No tests created yet</h2>
          <p className="text-gray-500 font-medium text-sm leading-relaxed mb-8 max-w-md mx-auto">
            You haven&apos;t created any tests yet. Click &apos;Create New Test&apos; to get started building assessments, defining question banks, and setting passing thresholds.
          </p>
          <Link
            href="/educator/tests/new"
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#4F46E5] text-white font-extrabold rounded-2xl hover:bg-[#4338CA] transition-all shadow-md hover:shadow-lg text-sm"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Create New Test</span>
          </Link>
        </div>
      ) : filteredAndSortedTests.length === 0 ? (
        /* Empty State: Search or filter matched 0 items */
        <div className="bg-white p-12 rounded-3xl border border-gray-200 text-center max-w-xl mx-auto my-8 shadow-xs">
          <div className="w-14 h-14 bg-gray-50 border border-gray-200 rounded-2xl flex items-center justify-center mx-auto mb-4 text-gray-400">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-[#1E1B4B] mb-1">No matching tests found</h3>
          <p className="text-gray-500 text-xs font-medium mb-6">
            We couldn&apos;t find any tests matching &quot;{searchTerm || statusFilter}&quot;. Try adjusting your search query or filters.
          </p>
          <button
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('all');
            }}
            className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs transition-colors"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        /* Test Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAndSortedTests.map((test) => {
            const theme = getCategoryTheme(test.category);
            const Icon = theme.icon;
            const isMenuOpen = activeMenuId === (test._id || test.id);
            const isBusy = actionInProgressId === (test._id || test.id);

            return (
              <div
                key={test._id || test.id}
                className="bg-white rounded-3xl border border-gray-200 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all duration-200 flex flex-col overflow-hidden group relative"
              >
                {/* Visual Header Banner */}
                <div className={`h-24 bg-gradient-to-r ${theme.bg} p-4 text-white relative flex flex-col justify-between overflow-hidden`}>
                  <div className="absolute -right-4 -bottom-6 opacity-15 pointer-events-none transform rotate-12">
                    <Icon className="w-32 h-32" />
                  </div>

                  <div className="flex items-center justify-between z-10">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/25 backdrop-blur-xs text-[11px] font-bold text-white tracking-wide uppercase">
                      <Icon className="w-3.5 h-3.5" />
                      {test.category || 'General'}
                    </span>

                    {/* Kebab Action Menu (⋮) */}
                    <div className="relative kebab-menu-container">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuId(isMenuOpen ? null : (test._id || test.id));
                        }}
                        className="w-8 h-8 rounded-xl bg-black/20 hover:bg-black/40 text-white flex items-center justify-center transition-colors focus:outline-hidden"
                        title="More options"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {isMenuOpen && (
                        <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-1.5 z-40 text-gray-700 animate-in fade-in zoom-in-95 duration-150">
                          {/* Edit Questions & Manage */}
                          <Link
                            href={`/educator/tests/${test._id || test.id}`}
                            onClick={() => setActiveMenuId(null)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors"
                          >
                            <BarChart3 className="w-4 h-4 text-indigo-600" />
                            <span>View Statistics & Results</span>
                          </Link>

                          <Link
                            href={`/educator/tests/${test._id || test.id}`}
                            onClick={() => setActiveMenuId(null)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors"
                          >
                            <Edit3 className="w-4 h-4 text-violet-600" />
                            <span>Edit Test & Questions</span>
                          </Link>

                          {/* Manage Access */}
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuId(null);
                              setAccessModalTest({
                                id: test.id,
                                _id: test._id,
                                title: test.title || test.id
                              });
                            }}
                            className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors"
                          >
                            <Shield className="w-4 h-4 text-purple-600" />
                            <span>Manage Student Access</span>
                          </button>

                          {/* Duplicate Test */}
                          <button
                            type="button"
                            onClick={() => handleDuplicate(test._id || test.id)}
                            className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors"
                          >
                            <Copy className="w-4 h-4 text-amber-600" />
                            <span>Duplicate Test</span>
                          </button>

                          {/* Copy Share Link */}
                          <button
                            type="button"
                            onClick={() => handleCopyLink(test.id, test.title)}
                            className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors"
                          >
                            <Share2 className="w-4 h-4 text-blue-600" />
                            <span>Copy Quiz Link</span>
                          </button>

                          {/* Preview as Student */}
                          <Link
                            href={`/quest/${test.id}`}
                            onClick={() => setActiveMenuId(null)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors"
                          >
                            <Eye className="w-4 h-4 text-emerald-600" />
                            <span>Preview as Student</span>
                          </Link>

                          {/* Toggle Status */}
                          <button
                            type="button"
                            onClick={(e) => handleTogglePublish(test._id || test.id, !!test.is_published, e)}
                            className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold hover:bg-gray-50 text-gray-800 transition-colors"
                          >
                            {test.is_published ? (
                              <>
                                <ToggleLeft className="w-4 h-4 text-gray-500" />
                                <span>Revert to Draft</span>
                              </>
                            ) : (
                              <>
                                <ToggleRight className="w-4 h-4 text-emerald-600" />
                                <span>Publish Test Live</span>
                              </>
                            )}
                          </button>

                          <div className="border-t border-gray-100 my-1"></div>

                          {/* Delete Action */}
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuId(null);
                              setTestToDelete({ id: test._id || test.id, title: test.title || test.id });
                            }}
                            className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4 text-rose-500" />
                            <span>Delete Test</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Duration and passing score badge */}
                  <div className="flex items-center gap-2 z-10 text-[11px] font-medium text-white/90">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {test.duration || '40m'}
                    </span>
                    <span>•</span>
                    <span>Pass: {test.passing_threshold ?? 75}%</span>
                  </div>
                </div>

                {/* Card Content Body */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Status Badge & Mode Pills */}
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <button
                        onClick={(e) => handleTogglePublish(test._id || test.id, !!test.is_published, e)}
                        disabled={isBusy}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold tracking-wide uppercase transition-all ${
                          test.is_published
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                        }`}
                        title="Click to toggle publish status"
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${test.is_published ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`}
                        ></span>
                        {test.is_published ? 'Published' : 'Draft'}
                      </button>

                      <span className="text-[11px] font-bold text-gray-400 capitalize">
                        {test.difficulty || 'Medium'}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="text-base font-extrabold text-[#1E1B4B] leading-snug line-clamp-2 group-hover:text-[#4F46E5] transition-colors mb-1.5">
                      {test.title || 'Untitled Assessment'}
                    </h3>

                    {/* Description */}
                    <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed font-medium mb-4">
                      {test.description || 'No description provided for this assessment.'}
                    </p>
                  </div>

                  {/* Operational Metrics Bar */}
                  <div>
                    <div className="grid grid-cols-2 gap-2 p-3 bg-gray-50 rounded-2xl border border-gray-100 text-xs mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-indigo-100/60 text-indigo-700 flex items-center justify-center shrink-0">
                          <HelpCircle className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Questions</p>
                          <p className="font-black text-gray-900 leading-tight">
                            {test.questionCount ?? 0} Questions
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-emerald-100/60 text-emerald-700 flex items-center justify-center shrink-0">
                          <Users className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Attempts</p>
                          <p className="font-black text-gray-900 leading-tight">
                            {test.submissionCount ?? 0} Submissions
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Card Footer CTAs */}
                    <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                      <Link
                        href={`/educator/tests/${test._id || test.id}`}
                        className="flex-1 py-2.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold rounded-xl text-center transition-colors shadow-2xs flex items-center justify-center gap-1.5"
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span>Manage & Stats</span>
                      </Link>

                      <Link
                        href={`/quest/${test.id}`}
                        className="px-3 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors inline-flex items-center justify-center"
                        title="Preview test in student view"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Link>

                      <button
                        type="button"
                        onClick={() =>
                          setAccessModalTest({
                            id: test.id,
                            _id: test._id,
                            title: test.title || test.id
                          })
                        }
                        className="px-3 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors inline-flex items-center justify-center"
                        title="Manage test permissions"
                      >
                        <Shield className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Custom Styled Delete Test Confirmation Modal Dialog */}
      {testToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeleting) {
              setTestToDelete(null);
            }
          }}
        >
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                  <AlertTriangle className="w-6 h-6 text-rose-600" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-[#1E1B4B]">Delete Assessment</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Permanent test deletion</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isDeleting) setTestToDelete(null);
                }}
                disabled={isDeleting}
                className="text-gray-400 hover:text-gray-600 p-1.5 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="mt-5 space-y-4">
              <p className="text-sm text-gray-600 leading-relaxed">
                Are you sure you want to permanently delete this assessment?
              </p>

              <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 break-words flex items-center gap-2.5">
                <GraduationCap className="w-4 h-4 text-gray-400 shrink-0" />
                <span>{testToDelete.title}</span>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold leading-relaxed">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>
                  This action cannot be undone. All questions within this test and any student progress records will be permanently removed.
                </span>
              </div>
            </div>

            {/* Actions / Footer */}
            <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setTestToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDeleteTest}
                disabled={isDeleting}
                className="px-5 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-sm hover:bg-rose-700 active:bg-rose-800 transition-colors shadow-xs inline-flex items-center gap-2 disabled:opacity-75 disabled:cursor-wait cursor-pointer"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Test</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Access Modal */}
      {accessModalTest && (
        <ManageAccessModal
          test={accessModalTest}
          isOpen={true}
          onClose={() => setAccessModalTest(null)}
          onAllowedUsersUpdated={(newUserIds) => {
            setTests((prev) =>
              prev.map((t) => (t._id === accessModalTest._id ? { ...t, allowedUsers: newUserIds } : t))
            );
          }}
          apiEndpoint={`/api/educator/tests/${accessModalTest._id || accessModalTest.id}/access`}
        />
      )}
    </div>
  );
}
