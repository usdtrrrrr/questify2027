'use client';

import { useState, useEffect } from 'react';
import { QuestionFilters } from '@/components/admin/QuestionFilters';
import { QuestionTable } from '@/components/admin/QuestionTable';
import { AddQuestionModal } from '@/components/educator/AddQuestionModal';
import { SmartQuestionUploadModal } from '@/components/educator/SmartQuestionUploadModal';
import { CsvImportGuideModal } from '@/components/educator/CsvImportGuideModal';
import { adminClientCache } from '@/lib/cache/adminClientCache';

interface CachedQuestionsData {
  questions: any[];
  pages: number;
  total: number;
  availableLevels: string[];
  availableTypes: string[];
  testOptions: Array<{ id: string; title: string }>;
}

const DEFAULT_CACHE_KEY = 'admin:questions:page=1&limit=10';

export default function AdminQuestionsPage() {
  const cachedInitial = adminClientCache.getData<CachedQuestionsData>(DEFAULT_CACHE_KEY);

  const [questions, setQuestions] = useState<any[]>(() => cachedInitial?.questions || []);
  const [loading, setLoading] = useState(() => !cachedInitial);
  const [isRevalidating, setIsRevalidating] = useState(false);

  // Pagination & Filtering
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedTestId, setSelectedTestId] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedExplanationStatus, setSelectedExplanationStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(() => cachedInitial?.pages || 1);
  const [totalCount, setTotalCount] = useState(() => cachedInitial?.total || 0);

  const [availableLevels, setAvailableLevels] = useState<string[]>(() => cachedInitial?.availableLevels || []);
  const [availableTypes, setAvailableTypes] = useState<string[]>(() => cachedInitial?.availableTypes || []);
  const [testOptions, setTestOptions] = useState<Array<{ id: string; title: string }>>(() => cachedInitial?.testOptions || []);

  // Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSmartUploadModal, setShowSmartUploadModal] = useState(false);
  const [showCsvGuideModal, setShowCsvGuideModal] = useState(false);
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
      limit: limit.toString(),
    });
    if (debouncedSearch) params.append('search', debouncedSearch);
    if (selectedTestId) params.append('testId', selectedTestId);
    if (selectedType) params.append('type', selectedType);
    if (selectedExplanationStatus) params.append('explanationStatus', selectedExplanationStatus);

    const cacheKey = `admin:questions:${params.toString()}`;
    const cachedEntry = adminClientCache.getData<CachedQuestionsData>(cacheKey);

    Promise.resolve().then(() => {
      if (!ignore) {
        if (cachedEntry) {
          setQuestions(cachedEntry.questions);
          setTotalPages(cachedEntry.pages);
          setTotalCount(cachedEntry.total);
          if (cachedEntry.availableLevels) setAvailableLevels(cachedEntry.availableLevels);
          if (cachedEntry.availableTypes) setAvailableTypes(cachedEntry.availableTypes);
          if (cachedEntry.testOptions) setTestOptions(cachedEntry.testOptions);
          setLoading(false);
          setIsRevalidating(true);
        } else {
          setLoading(true);
        }
      }
    });

    fetch(`/api/admin/questions?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.questions) {
            const cachePayload: CachedQuestionsData = {
              questions: data.questions,
              pages: data.pages || 1,
              total: data.total || data.questions.length,
              availableLevels: data.availableLevels || [],
              availableTypes: data.availableTypes || [],
              testOptions: data.testOptions || []
            };
            adminClientCache.set(cacheKey, cachePayload);

            setQuestions(data.questions);
            setTotalPages(data.pages || 1);
            setTotalCount(data.total || data.questions.length);
            if (data.availableLevels) setAvailableLevels(data.availableLevels);
            if (data.availableTypes) setAvailableTypes(data.availableTypes);
            if (data.testOptions) setTestOptions(data.testOptions);
          }
          setLoading(false);
          setIsRevalidating(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error('Failed to load questions:', err);
          setLoading(false);
          setIsRevalidating(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [debouncedSearch, page, limit, selectedTestId, selectedType, selectedExplanationStatus, refreshTrigger]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setSelectedTestId('');
    setSelectedType('');
    setSelectedExplanationStatus('');
    setPage(1);
    adminClientCache.invalidatePrefix('admin:questions');
  };

  const handleTestIdChange = (level: string) => {
    setSelectedTestId(level);
    setPage(1);
  };

  const handleTypeChange = (type: string) => {
    setSelectedType(type);
    setPage(1);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
  };

  const handleDeleteQuestion = (deletedId: string) => {
    setQuestions((prev) => {
      const updated = prev.filter((q) => q._id !== deletedId);
      adminClientCache.invalidatePrefix('admin:questions');
      adminClientCache.invalidate('admin:tests');
      return updated;
    });
    setTotalCount((prev) => Math.max(0, prev - 1));
  };

  const handleQuestionAdded = (newQuestion: any) => {
    adminClientCache.invalidatePrefix('admin:questions');
    adminClientCache.invalidate('admin:tests');
    setRefreshTrigger((prev) => prev + 1);
    const qTest = newQuestion.testId || newQuestion.levelId;
    if (qTest && !availableLevels.includes(qTest)) {
      setAvailableLevels((prev) => [...prev, qTest].sort());
    }
  };

  const handleExplanationUpdated = (updatedQuestion: any) => {
    setQuestions((prev) =>
      prev.map((q) => (q._id === updatedQuestion._id || q.id === updatedQuestion.id ? { ...q, explanation: updatedQuestion.explanation } : q))
    );
    adminClientCache.invalidatePrefix('admin:questions');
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
        selectedExplanationStatus={selectedExplanationStatus}
        onExplanationStatusChange={(status) => {
          setSelectedExplanationStatus(status);
          setPage(1);
        }}
        availableLevels={availableLevels}
        availableTypes={availableTypes}
        testOptions={testOptions}
        totalCount={totalCount}
        onResetFilters={handleResetFilters}
        onNewQuestion={() => setShowAddModal(true)}
        onSmartUpload={() => setShowSmartUploadModal(true)}
        onOpenGuide={() => setShowCsvGuideModal(true)}
      />

      <QuestionTable
        questions={questions}
        loading={loading}
        page={page}
        totalPages={totalPages}
        totalCount={totalCount}
        limit={limit}
        onPageChange={setPage}
        onLimitChange={handleLimitChange}
        onDeleteQuestion={handleDeleteQuestion}
        onExplanationUpdated={handleExplanationUpdated}
        testOptions={testOptions}
        onResetFilters={handleResetFilters}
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
          adminClientCache.invalidatePrefix('admin:questions');
          adminClientCache.invalidate('admin:tests');
          setRefreshTrigger((prev) => prev + 1);
        }}
      />

      {/* CSV Import Template Guide Modal */}
      <CsvImportGuideModal
        isOpen={showCsvGuideModal}
        onClose={() => setShowCsvGuideModal(false)}
        onSelectSample={() => {
          setShowCsvGuideModal(false);
          setShowSmartUploadModal(true);
        }}
      />
    </div>
  );
}

