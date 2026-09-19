'use client';

import { useState, useEffect } from 'react';
import { QuestionFilters } from '@/components/admin/QuestionFilters';
import { QuestionTable } from '@/components/admin/QuestionTable';
import { AddQuestionModal } from '@/components/educator/AddQuestionModal';
import { SmartQuestionUploadModal } from '@/components/educator/SmartQuestionUploadModal';

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Pagination & Filtering
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedTestId, setSelectedTestId] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [availableLevels, setAvailableLevels] = useState<string[]>([]);
  const [availableTypes, setAvailableTypes] = useState<string[]>([]);
  const [testOptions, setTestOptions] = useState<Array<{ id: string; title: string }>>([]);

  // Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSmartUploadModal, setShowSmartUploadModal] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1); // Reset page on new search
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Data fetching effect
  useEffect(() => {
    let ignore = false;

    const params = new URLSearchParams({
      page: page.toString(),
      limit: '10',
    });
    if (debouncedSearch) params.append('search', debouncedSearch);
    if (selectedTestId) params.append('testId', selectedTestId);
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
            if (data.testOptions) setTestOptions(data.testOptions);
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
  }, [debouncedSearch, page, selectedTestId, selectedType, refreshTrigger]);

  const handleTestIdChange = (level: string) => {
    setSelectedTestId(level);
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
    const qTest = newQuestion.testId || newQuestion.levelId;
    if (qTest && !availableLevels.includes(qTest)) {
      setAvailableLevels((prev) => [...prev, qTest].sort());
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-full">
      <QuestionFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        selectedTestId={selectedTestId}
        onTestChange={handleTestIdChange}
        selectedType={selectedType}
        onTypeChange={handleTypeChange}
        availableLevels={availableLevels}
        availableTypes={availableTypes}
        testOptions={testOptions}
        onNewQuestion={() => setShowAddModal(true)}
        onSmartUpload={() => setShowSmartUploadModal(true)}
      />

      <QuestionTable
        questions={questions}
        loading={loading}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        onDeleteQuestion={handleDeleteQuestion}
        testOptions={testOptions}
      />

      {/* Add Question Modal */}
      <AddQuestionModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        availableLevels={availableLevels}
        testOptions={testOptions}
        defaultLevelId={selectedTestId || (testOptions.length > 0 ? testOptions[0].id : (availableLevels.length > 0 ? availableLevels[0] : 'level1_gm_1'))}
        isAdmin={true}
        onQuestionAdded={handleQuestionAdded}
      />

      {/* Smart Question Upload Modal */}
      <SmartQuestionUploadModal
        isOpen={showSmartUploadModal}
        onClose={() => setShowSmartUploadModal(false)}
        isAdmin={true}
        availableLevels={availableLevels}
        targetTestId={selectedTestId || undefined}
        onUploadSuccess={() => {
          setRefreshTrigger((prev) => prev + 1);
        }}
      />
    </div>
  );
}

