'use client';

import { useState, useEffect } from 'react';
import { Search, Trash2, Edit2, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import Link from 'next/link';

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Pagination & Filtering
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  const [availableLevels, setAvailableLevels] = useState<string[]>([]);
  const [availableTypes, setAvailableTypes] = useState<string[]>([]);

  // Modal state
  const [questionToDelete, setQuestionToDelete] = useState<{ id: string, text: string } | null>(null);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1); // Reset page on new search
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
      });
      if (debouncedSearch) params.append('search', debouncedSearch);
      if (selectedLevel) params.append('levelId', selectedLevel);
      if (selectedType) params.append('type', selectedType);

      const res = await fetch(`/api/admin/questions?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setQuestions(data.questions);
        setTotalPages(data.pages);
        // We only want to set these once on initial load (or keep them updated if new ones appear)
        if (availableLevels.length === 0) setAvailableLevels(data.availableLevels || []);
        if (availableTypes.length === 0) setAvailableTypes(data.availableTypes || []);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchQuestions();
  }, [debouncedSearch, page, selectedLevel, selectedType]);

  const handleDelete = async () => {
    if (!questionToDelete) return;
    
    try {
      const res = await fetch(`/api/admin/questions/${questionToDelete.id}`, {
        method: 'DELETE'
      });
      
      if (res.ok) {
        setQuestions(questions.filter(q => q._id !== questionToDelete.id));
      } else {
        alert('Failed to delete question');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setQuestionToDelete(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-full">
      <div className="p-6 border-b border-gray-200 flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center bg-gray-50/50">
        <h2 className="text-xl font-bold text-[#1E1B4B]">Question Bank</h2>
        
        <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search text..."
              className="pl-10 pr-4 py-2 w-full sm:w-64 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all text-sm bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex gap-3">
            <select
              value={selectedLevel}
              onChange={(e) => { setSelectedLevel(e.target.value); setPage(1); }}
              className="px-4 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none bg-white min-w-[120px]"
            >
              <option value="">All Levels</option>
              {availableLevels.map(lvl => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>

            <select
              value={selectedType}
              onChange={(e) => { setSelectedType(e.target.value); setPage(1); }}
              className="px-4 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] outline-none bg-white min-w-[150px] capitalize"
            >
              <option value="">All Types</option>
              {availableTypes.map(t => (
                <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 sticky top-0">
            <tr>
              <th className="px-6 py-4 font-bold w-1/3">Question</th>
              <th className="px-6 py-4 font-bold">Type</th>
              <th className="px-6 py-4 font-bold">Category</th>
              <th className="px-6 py-4 font-bold">Level</th>
              <th className="px-6 py-4 font-bold text-center">Points</th>
              <th className="px-6 py-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && questions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                  <div className="flex justify-center items-center gap-2">
                    <div className="w-4 h-4 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin"></div>
                    Loading questions...
                  </div>
                </td>
              </tr>
            ) : questions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-400">No questions found matching criteria.</td>
              </tr>
            ) : (
              questions.map(q => (
                <tr key={q._id} className="hover:bg-gray-50 transition-colors group">
                  <td className="px-6 py-4">
                    <p className="font-medium text-[#1E1B4B] truncate max-w-sm" title={q.text}>
                      {q.text}
                    </p>
                    <p className="text-xs text-gray-400 font-mono mt-1">ID: {q._id}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5] bg-indigo-50 px-2 py-1 rounded-md">
                      {q.type.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                      {q.category}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs font-bold rounded-md">
                      {q.levelId}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center font-bold text-gray-700">
                    {q.points}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <Link 
                        href={`/admin/questions/${q._id}`}
                        className="p-2 text-gray-400 hover:text-[#4F46E5] hover:bg-indigo-50 rounded-lg transition-colors"
                        title="Edit question"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => setQuestionToDelete({ id: q._id, text: q.text })}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete question"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="p-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between text-sm bg-gray-50 mt-auto">
        <div className="text-gray-500 mb-4 sm:mb-0">
          Page <span className="font-bold text-[#1E1B4B]">{page}</span> of <span className="font-bold text-[#1E1B4B]">{totalPages}</span>
        </div>
        <div className="flex gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
            className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage(p => p + 1)}
            className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {questionToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl">
            <h3 className="text-xl font-bold text-[#1E1B4B] mb-2">Delete Question?</h3>
            <p className="text-gray-600 mb-6 leading-relaxed">
              Are you sure you want to delete this question?
              <br/><br/>
              <span className="italic text-gray-500 border-l-4 border-gray-200 pl-3 block my-2">"{questionToDelete.text}"</span>
              <br/>
              <span className="text-sm text-red-600 font-medium">This is a direct document delete. It will automatically be removed from any dashboard aggregations counting it.</span>
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setQuestionToDelete(null)}
                className="px-4 py-2 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
