'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search, Trash2, Shield, Edit3, CheckCircle2, AlertCircle, X, Loader2, BookOpen, Award, KeyRound, Copy, Check } from 'lucide-react';
import { ManageAccessModal } from '@/components/shared/ManageAccessModal';
import { useAdminTests } from '@/hooks/useAdminTests';
import { useLanguage } from '@/lib/i18n/LanguageContext';

const formatTestId = (id?: string) => (id?.startsWith('custom_') ? id.replace('custom_', '') : (id || ''));

export default function AdminTestsPage() {
  const { t } = useLanguage();
  const {
    loading,
    searchTerm,
    setSearchTerm,
    filteredTests,
    testToDelete,
    setTestToDelete,
    isDeleting,
    toast,
    setToast,
    accessModalTest,
    setAccessModalTest,
    handleTogglePublish,
    handleToggleMode: baseHandleToggleMode,
    handleDelete,
    openAccessModal,
    handleAllowedUsersUpdated
  } = useAdminTests();

  const [togglingModeKey, setTogglingModeKey] = useState<string | null>(null);
  const [copiedCodeKey, setCopiedCodeKey] = useState<string | null>(null);

  const handleCopyCode = async (code: string, testId: string) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeKey(testId);
      setToast({ type: 'success', message: `Đã sao chép mã truy cập: ${code}` });
      setTimeout(() => {
        setCopiedCodeKey((prev) => (prev === testId ? null : prev));
      }, 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  const handleToggleMode = async (testId: string, mode: 'train' | 'test', currentModes: string[]) => {
    setTogglingModeKey(`${testId}-${mode}`);
    try {
      await baseHandleToggleMode(testId, mode, currentModes);
    } finally {
      setTogglingModeKey(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden relative">
      <div className="p-6 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1E1B4B]">{t('admin.testManagementTitle')}</h2>
          <p className="text-xs text-gray-500 mt-0.5">{t('admin.testManagementSubtitle')}</p>
        </div>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder={t('admin.searchTestsPlaceholder')}
            className="pl-10 pr-4 py-2 w-full sm:w-64 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="overflow-x-auto w-full pb-4">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-500">
            <tr>
              <th className="px-3.5 py-3.5 font-bold whitespace-nowrap">{t('admin.tableTitleLevel')}</th>
              <th className="px-3.5 py-3.5 font-bold whitespace-nowrap">{t('admin.tableDifficulty')}</th>
              <th className="px-3.5 py-3.5 font-bold whitespace-nowrap">{t('admin.tableQuestions')}</th>
              <th className="px-3.5 py-3.5 font-bold whitespace-nowrap">{t('admin.tableAllowedModes')}</th>
              <th className="px-3.5 py-3.5 font-bold whitespace-nowrap">{t('admin.tableAccessControl')}</th>
              <th className="px-3.5 py-3.5 font-bold whitespace-nowrap">{t('admin.tableCreatedBy')}</th>
              <th className="px-3.5 py-3.5 font-bold whitespace-nowrap">{t('admin.tablePublished')}</th>
              <th className="px-3.5 py-3.5 font-bold whitespace-nowrap">{t('admin.tableActions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-3.5 py-8 text-center text-gray-400">{t('admin.loadingTests')}</td>
              </tr>
            ) : filteredTests.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-3.5 py-8 text-center text-gray-400">{t('admin.noTestsMatch')}</td>
              </tr>
            ) : (
              filteredTests.map((test) => {
                const userCount = Array.isArray(test.allowedUsers) ? test.allowedUsers.length : 0;
                const rawCode = test.accessCode || (Array.isArray(test.accessCodes) && test.accessCodes.length > 0 ? test.accessCodes[0]?.code : '');
                const cleanCode = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';
                const isExplicitPublic = test.visibility === 'public' || test.accessControl === 'public' || test.isPublic === true;
                const isPublic = isExplicitPublic || (!cleanCode && userCount === 0);
                const currentModes: string[] = Array.isArray(test.allowedModes) && test.allowedModes.length > 0
                  ? test.allowedModes
                  : ['test'];

                return (
                  <tr key={test._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-3.5 py-3.5 align-top">
                      <div className="max-w-[220px] sm:max-w-[280px]">
                        <Link
                          href={`/educator/tests/${test._id || test.id}`}
                          className="font-bold text-[#1E1B4B] hover:text-[#4F46E5] hover:underline whitespace-normal leading-snug transition-colors inline-block"
                          title="Click to edit test & questions"
                        >
                          {test.title || 'Untitled'}
                        </Link>
                        {Array.isArray(test.tags) && test.tags.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1 mt-1">
                            {test.tags.map((tag) => (
                              <span
                                key={tag}
                                className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded text-[10px] font-bold"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="text-xs text-gray-500 truncate block mt-1" title={test.id}>
                          {formatTestId(test.id)}
                        </p>
                      </div>
                    </td>
                    <td className="px-3.5 py-3.5 whitespace-nowrap">
                      <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                        {test.difficulty || 'N/A'}
                      </span>
                    </td>
                    <td className="px-3.5 py-3.5 whitespace-nowrap font-black text-[#4F46E5]">
                      {test.questionCount}
                    </td>
                    <td className="px-3.5 py-3.5 whitespace-nowrap">
                      {(() => {
                        const isTrainLoading = togglingModeKey === `${test._id}-train`;
                        const isTestLoading = togglingModeKey === `${test._id}-test`;

                        return (
                          <div className="flex flex-row items-center gap-2" id={`allowed-modes-group-${test._id}`}>
                            <button
                              type="button"
                              disabled={isTrainLoading}
                              onClick={() => handleToggleMode(test._id, 'train', currentModes)}
                              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                                isTrainLoading ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'
                              } ${
                                currentModes.includes('train')
                                  ? 'bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]'
                                  : 'bg-slate-50 text-slate-400 border border-transparent hover:bg-slate-100 opacity-60 grayscale'
                              }`}
                            >
                              {isTrainLoading ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F46E5]" />
                              ) : (
                                <BookOpen className="w-3.5 h-3.5" />
                              )}
                              <span>Train</span>
                            </button>
                            <button
                              type="button"
                              disabled={isTestLoading}
                              onClick={() => handleToggleMode(test._id, 'test', currentModes)}
                              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                                isTestLoading ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'
                              } ${
                                currentModes.includes('test')
                                  ? 'bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]'
                                  : 'bg-slate-50 text-slate-400 border border-transparent hover:bg-slate-100 opacity-60 grayscale'
                              }`}
                            >
                              {isTestLoading ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F46E5]" />
                              ) : (
                                <Award className="w-3.5 h-3.5" />
                              )}
                              <span>Test</span>
                            </button>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-3.5 py-3.5 whitespace-nowrap">
                      {isPublic ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                          <span className="text-xs leading-none">🟢</span>
                          <span>Public</span>
                        </span>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300 shadow-2xs">
                            {cleanCode ? (
                              <>
                                <span className="text-amber-700 font-semibold">🔒 Code:</span>
                                <span className="font-mono font-black tracking-wider text-amber-950">{cleanCode}</span>
                              </>
                            ) : (
                              <>
                                <Shield className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span>🔒 Restricted {userCount > 0 ? `(${userCount})` : ''}</span>
                              </>
                            )}
                          </span>
                          {cleanCode && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyCode(cleanCode, test._id);
                              }}
                              className="p-1 text-amber-700 hover:text-amber-950 hover:bg-amber-100 rounded-lg transition-colors border border-amber-200 cursor-pointer flex items-center justify-center"
                              title={`Copy mã: ${cleanCode}`}
                              aria-label={`Copy access code: ${cleanCode}`}
                            >
                              {copiedCodeKey === test._id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-3.5 py-3.5">
                      {test.creatorEmail === 'System' ? (
                        <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs font-bold rounded-md">{t('admin.systemCreator')}</span>
                      ) : (
                        <div className="max-w-[170px] truncate" title={test.creatorEmail}>
                          <span className="px-2 py-1 bg-purple-50 text-purple-700 border border-purple-200 text-xs font-bold rounded-md inline-flex items-center gap-1">
                            🛡️ {test.creatorEmail?.includes('admin') || test.creatorEmail?.includes('dollar') || test.creatorEmail?.includes('truong') ? 'Admin' : test.creatorEmail}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-3.5 py-3.5 whitespace-nowrap">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          className="sr-only peer" 
                          checked={test.is_published}
                          onChange={() => handleTogglePublish(test._id, !!test.is_published)}
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#10B981]"></div>
                      </label>
                    </td>
                    <td className="px-3.5 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/educator/tests/${test._id || test.id}`}
                          className="p-2 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
                          title="Edit test & questions"
                        >
                          <Edit3 className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => openAccessModal(test)}
                          className="p-2 text-[#4F46E5] hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                          title="Manage student access"
                        >
                          <Shield className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setTestToDelete({ id: test._id, title: test.title || test.id || 'Test' })}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete test"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Manage Access Modal */}
      {accessModalTest && (
        <ManageAccessModal
          test={accessModalTest}
          isOpen={!!accessModalTest}
          onClose={() => setAccessModalTest(null)}
          onAllowedUsersUpdated={handleAllowedUsersUpdated}
          apiEndpoint={`/api/admin/tests/${accessModalTest._id}/access`}
        />
      )}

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
            className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {testToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl">
            <h3 className="text-xl font-bold text-[#1E1B4B] mb-2">{t('educator.deleteTestTitle')}</h3>
            <p className="text-gray-600 mb-6 leading-relaxed text-sm">
              {t('educator.deleteTestDesc')}
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                type="button"
                onClick={() => setTestToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors text-sm cursor-pointer disabled:opacity-50"
              >
                {t('common.cancel')}
              </button>
              <button 
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors text-sm cursor-pointer disabled:opacity-50 flex items-center gap-2"
              >
                {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
                {t('educator.deleteTest')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
