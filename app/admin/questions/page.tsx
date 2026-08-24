'use client';

import { useState, useEffect } from 'react';
import { QuestionFilters } from '@/components/admin/QuestionFilters';
import { QuestionTable } from '@/components/admin/QuestionTable';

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

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1); // Reset page on new search
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Single data fetching effect with ignore/cleanup pattern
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
  }, [debouncedSearch, page, selectedLevel, selectedType]);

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
      />

      <QuestionTable
        questions={questions}
        loading={loading}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        onDeleteQuestion={handleDeleteQuestion}
      />
    </div>
  );
}
