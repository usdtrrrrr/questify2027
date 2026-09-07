'use client';

import { Search, Trash2, Shield } from 'lucide-react';
import { ManageAccessModal } from '@/components/shared/ManageAccessModal';
import { useAdminTests } from '@/hooks/useAdminTests';

export default function AdminTestsPage() {
  const {
    loading,
    searchTerm,
    setSearchTerm,
    filteredTests,
    testToDelete,
    setTestToDelete,
    accessModalTest,
    setAccessModalTest,
    handleTogglePublish,
    handleToggleMode,
    handleDelete,
    openAccessModal,
    handleAllowedUsersUpdated
  } = useAdminTests();

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden relative">
      <div className="p-6 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1E1B4B]">Test Management</h2>
          <p className="text-xs text-gray-500 mt-0.5">Manage published status, access controls, and test configurations.</p>
        </div>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search tests..."
            className="pl-10 pr-4 py-2 w-full sm:w-64 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-500">
            <tr>
              <th className="px-6 py-4 font-bold">Title & Level ID</th>
              <th className="px-6 py-4 font-bold">Difficulty</th>
              <th className="px-6 py-4 font-bold">Questions</th>
              <th className="px-6 py-4 font-bold">Allowed Modes</th>
              <th className="px-6 py-4 font-bold">Access Control</th>
              <th className="px-6 py-4 font-bold">Created By</th>
              <th className="px-6 py-4 font-bold">Published</th>
              <th className="px-6 py-4 font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-6 py-8 text-center text-gray-400">Loading tests...</td>
              </tr>
            ) : filteredTests.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-8 text-center text-gray-400">No tests found.</td>
              </tr>
            ) : (
              filteredTests.map((test) => {
                const userCount = Array.isArray(test.allowedUsers) ? test.allowedUsers.length : 0;
                const isRestricted = userCount > 0;
                const currentModes: string[] = Array.isArray(test.allowedModes) && test.allowedModes.length > 0
                  ? test.allowedModes
                  : ['test'];

                return (
                  <tr key={test._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-[#1E1B4B]">{test.title || 'Untitled'}</p>
                      <p className="text-xs text-gray-500">{test.id}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                        {test.difficulty || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-black text-[#4F46E5]">
                      {test.questionCount}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1.5" id={`allowed-modes-group-${test._id}`}>
                        <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700 select-none">
                          <input
                            type="checkbox"
                            id={`train-mode-${test._id}`}
                            checked={currentModes.includes('train')}
                            onChange={() => handleToggleMode(test._id, 'train', currentModes)}
                            className="w-4 h-4 rounded text-[#4F46E5] focus:ring-[#4F46E5] border-gray-300 cursor-pointer accent-[#4F46E5]"
                          />
                          <span>Train Mode</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700 select-none">
                          <input
                            type="checkbox"
                            id={`test-mode-${test._id}`}
                            checked={currentModes.includes('test')}
                            onChange={() => handleToggleMode(test._id, 'test', currentModes)}
                            className="w-4 h-4 rounded text-[#4F46E5] focus:ring-[#4F46E5] border-gray-300 cursor-pointer accent-[#4F46E5]"
                          />
                          <span>Test Mode</span>
                        </label>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {isRestricted ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200/80">
                          <Shield className="w-3 h-3 text-amber-600" />
                          Restricted ({userCount})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          Public
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {test.creatorEmail === 'System' ? (
                        <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs font-bold rounded-md">System</span>
                      ) : (
                        <span className="text-gray-700">{test.creatorEmail}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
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
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openAccessModal(test)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg transition-colors border border-indigo-100 shadow-sm"
                          title="Manage test access"
                        >
                          <Shield className="w-3.5 h-3.5" />
                          Manage Access
                        </button>
                        <button
                          onClick={() => setTestToDelete({ id: test._id, title: test.title || test.id || 'Test' })}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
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

      {/* Delete Confirmation Modal */}
      {testToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl">
            <h3 className="text-xl font-bold text-[#1E1B4B] mb-2">Delete Test?</h3>
            <p className="text-gray-600 mb-6 leading-relaxed text-sm">
              Are you sure you want to delete <span className="font-bold text-gray-900">&quot;{testToDelete.title}&quot;</span>? 
              <br/><br/>
              <span className="text-xs text-red-600 font-medium">Note: Deleting this test record will NOT delete its associated questions from the database.</span>
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setTestToDelete(null)}
                className="px-4 py-2 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors text-sm"
              >
                Cancel
              </button>
              <button 
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors text-sm"
              >
                Delete Test
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
