'use client';

import { useState, useEffect, useCallback } from 'react';
import { QuestionFilters } from '@/components/admin/QuestionFilters';
import { QuestionTable } from '@/components/admin/QuestionTable';
import { AddQuestionModal } from '@/components/educator/AddQuestionModal';
import { BulkQuestionImportModal } from '@/components/educator/BulkQuestionImportModal';
import { downloadQuestionsAsCSV } from '@/lib/import-export/question-csv';
import { downloadQuestionsAsJSON } from '@/lib/import-export/question-json';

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

  // Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1); // Reset page on new search
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchQuestions = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({
      page: page.toString(),
      limit: '10',
    });
    if (debouncedSearch) params.append('search', debouncedSearch);
    if (selectedLevel) params.append('levelId', selectedLevel);
    if (selectedType) params.append('type', selectedType);

    fetch(`/api/admin/questions?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.questions) {
          setQuestions(data.questions);
          setTotalPages(data.pages || 1);
          if (data.availableLevels) setAvailableLevels(data.availableLevels);
          if (data.availableTypes) setAvailableTypes(data.availableTypes);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load questions:', err);
        setLoading(false);
      });
  }, [debouncedSearch, page, selectedLevel, selectedType]);

  // Data fetching effect
  useEffect(() => {
    let ignore = false;

    const params = new URLSearchParams({
      page: page.toString(),
      limit: '10',
    });
    if (debouncedSearch) params.append('search', debouncedSearch);
    if (selectedLevel) params.append('levelId', selectedLevel);
    if (selectedType) params.append('type', selectedType);

    fetch(`/api/admin/questions?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.questions) {
            setQuestions(data.questions);
            setTotalPages(data.pages || 1);
            if (data.availableLevels) setAvailableLevels(data.availableLevels);
            if (data.availableTypes) setAvailableTypes(data.availableTypes);
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error('Failed to load questions:', err);
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [debouncedSearch, page, selectedLevel, selectedType, refreshTrigger]);

  const handleLevelChange = (level: string) => {
    setSelectedLevel(level);
    setPage(1);
  };

  const handleTypeChange = (type: string) => {
    setSelectedType(type);
    setPage(1);
  };

  const handleDeleteQuestion = (deletedId: string) => {
    setQuestions((prev) => prev.filter((q) => q._id !== deletedId));
  };

  const handleQuestionAdded = (newQuestion: any) => {
    setRefreshTrigger((prev) => prev + 1);
    if (newQuestion.levelId && !availableLevels.includes(newQuestion.levelId)) {
      setAvailableLevels((prev) => [...prev, newQuestion.levelId].sort());
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-full">
      <QuestionFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        selectedLevel={selectedLevel}
        onLevelChange={handleLevelChange}
        selectedType={selectedType}
        onTypeChange={handleTypeChange}
        availableLevels={availableLevels}
        availableTypes={availableTypes}
        onNewQuestion={() => setShowAddModal(true)}
        onBulkImport={() => setShowBulkImportModal(true)}
        onExportCSV={() => downloadQuestionsAsCSV(questions, `admin-questions-page-${page}.csv`)}
        onExportJSON={() => downloadQuestionsAsJSON(questions, `admin-questions-page-${page}.json`)}
      />

      <QuestionTable
        questions={questions}
        loading={loading}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        onDeleteQuestion={handleDeleteQuestion}
      />

      {/* Add Question Modal */}
      <AddQuestionModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        availableLevels={availableLevels}
        defaultLevelId={selectedLevel || (availableLevels.length > 0 ? availableLevels[0] : 'level1_gm_1')}
        isAdmin={true}
        onQuestionAdded={handleQuestionAdded}
      />

      {/* Bulk Question Import Modal */}
      <BulkQuestionImportModal
        isOpen={showBulkImportModal}
        onClose={() => setShowBulkImportModal(false)}
        apiEndpoint="/api/admin/questions/bulk"
        availableLevels={availableLevels}
        defaultLevelId={selectedLevel || (availableLevels.length > 0 ? availableLevels[0] : 'level1_gm_1')}
        onImportSuccess={() => {
          setRefreshTrigger((prev) => prev + 1);
        }}
      />
    </div>
  );
}

