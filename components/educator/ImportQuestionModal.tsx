'use client';

import React from 'react';

export interface ImportQuestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  testId: string;
  onQuestionsImported?: (questions: any) => void;
}

export function ImportQuestionModal({ isOpen, onClose }: ImportQuestionModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-card rounded-2xl p-6 max-w-md w-full shadow-xl border border-border">
        <h3 className="text-lg font-bold text-foreground mb-2">Import Questions</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Question Bank import feature modal placeholder.
        </p>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-primary text-primary-foreground font-semibold rounded-xl text-sm transition-all duration-200 hover:bg-primary/90"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default ImportQuestionModal;
