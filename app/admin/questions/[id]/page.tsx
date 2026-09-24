'use client';

import { use } from 'react';
import { ArrowLeft, Save, Tag } from 'lucide-react';
import Link from 'next/link';
import { AnswerConfigurationEditor } from '@/components/AnswerConfigurationEditor';
import { QuestionMetadataForm } from '@/components/admin/QuestionMetadataForm';
import { AlertModal } from '@/components/shared/AlertModal';
import { useQuestionEditor } from '@/hooks/useQuestionEditor';

export default function EditQuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const {
    loading,
    saving,
    error,
    formData,
    setFormData,
    handleChange,
    handleSave,
    alertModal,
    setAlertModal,
    closeAlertModal
  } = useQuestionEditor(id);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-gray-500">
        <div className="w-6 h-6 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin mr-3"></div>
        Loading question editor...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link 
            href="/admin/questions" 
            className="p-2 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-gray-600 shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-2xl font-bold text-[#1E1B4B]">Edit Question</h1>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          {saving ? (
            <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Changes
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-6">
        {/* Read-only Question Type & Test Header */}
        <div className="p-6 border-b border-gray-200 bg-gray-50 flex flex-wrap gap-6 items-center">
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Question Type</p>
            <span className="inline-flex items-center px-3 py-1 bg-indigo-100 text-indigo-700 rounded-lg text-sm font-bold capitalize">
              {formData.question_type.replace(/_/g, ' ')}
            </span>
          </div>
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Associated Test</p>
            <span className="inline-flex items-center px-3 py-1 bg-gray-200 text-gray-800 rounded-lg text-sm font-bold font-mono">
              {formData.testId || formData.levelId || 'None'}
            </span>
          </div>
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Tags</p>
            {formData.tags && formData.tags.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {formData.tags.map((t) => (
                  <span key={t} className="inline-flex items-center px-2.5 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-md text-xs font-bold">
                    #{t}
                  </span>
                ))}
                <a
                  href="#question-tags-section"
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-bold underline ml-1 cursor-pointer"
                >
                  Edit Tags
                </a>
              </div>
            ) : (
              <a
                href="#question-tags-section"
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                <Tag className="w-3 h-3 text-amber-600" />
                <span>+ Add Tags</span>
              </a>
            )}
          </div>
          <div className="ml-auto text-right self-center text-xs text-gray-500 italic">
            Note: Question Type and Test assignment cannot be changed here.
          </div>
        </div>

        {/* Shared Question Metadata Form */}
        <QuestionMetadataForm
          formData={formData}
          onChange={handleChange}
          onTagsChange={(newTags) => setFormData(prev => ({ ...prev, tags: newTags }))}
          answerData={{
            question_type: formData.question_type,
            options: formData.options,
            correct_answer: formData.correct_answer,
            statements: formData.statements,
            matching_pairs: formData.matching_pairs,
            zones: formData.zones
          }}
          onExplanationGenerated={(exp) => setFormData(prev => ({ ...prev, explanation: exp }))}
          onAiError={(errMsg) =>
            setAlertModal({
              isOpen: true,
              title: 'Error',
              message: errMsg,
              type: 'error'
            })
          }
        />
      </div>

      {/* Answer Configuration Editor */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden p-6 mb-6">
        <h3 className="text-lg font-bold text-[#1E1B4B] mb-4">Answer Configuration</h3>
        <AnswerConfigurationEditor
          data={formData}
          onChange={(updates) => setFormData(prev => ({ ...prev, ...updates }))}
        />
      </div>

      {/* Alert / Feedback Modal */}
      {alertModal && (
        <AlertModal
          isOpen={alertModal.isOpen}
          title={alertModal.title}
          message={alertModal.message}
          type={alertModal.type || 'info'}
          onClose={closeAlertModal}
        />
      )}
    </div>
  );
}
