'use client';

import { useState, useEffect } from 'react';
import { X, Plus, CheckCircle2, XCircle, Loader2, ChevronDown } from 'lucide-react';

interface CreateResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableTests: { id: string; title: string }[];
  onCreate: (data: any) => Promise<boolean>;
  loading: boolean;
}

export function CreateResultModal({
  isOpen,
  onClose,
  availableTests,
  onCreate,
  loading
}: CreateResultModalProps) {
  const [usersList, setUsersList] = useState<{ id: string; email: string; name?: string }[]>([]);
  const [loadingUsers, setLoadingUsers] = useState<boolean>(true);

  const [selectedUserType, setSelectedUserType] = useState<'select' | 'custom'>('select');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [customUserId, setCustomUserId] = useState<string>('');

  const [selectedTestType, setSelectedTestType] = useState<'select' | 'custom'>('select');
  const [selectedLevelId, setSelectedLevelId] = useState<string>(() => availableTests[0]?.id || '');
  const [customLevelId, setCustomLevelId] = useState<string>('');

  const [totalScore, setTotalScore] = useState<number>(85);
  const [maxPossibleScore, setMaxPossibleScore] = useState<number>(100);
  const [mode, setMode] = useState<string>('test');
  const [passOverride, setPassOverride] = useState<'auto' | 'pass' | 'fail'>('auto');
  const [notes, setNotes] = useState<string>('');
  const [submissionDate, setSubmissionDate] = useState<string>(
    new Date().toISOString().slice(0, 16)
  );

  // Fetch users when modal opens
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let ignore = false;

    fetch('/api/admin/users?limit=50')
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          const list = (data.users || []).map((u: any) => ({
            id: u.email || u._id,
            email: u.email,
            name: u.displayName || u.username || u.email
          }));
          setUsersList(list);
          setSelectedUserId((current) => current || (list.length > 0 ? list[0].id : ''));
          setLoadingUsers(false);
        }
      })
      .catch((err) => {
        console.error(err);
        if (!ignore) setLoadingUsers(false);
      });

    return () => {
      ignore = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const targetUserId = selectedUserType === 'select' ? selectedUserId : customUserId;
  const targetLevelId = selectedTestType === 'select' ? selectedLevelId : customLevelId;

  const calculatedPercentage = maxPossibleScore > 0
    ? Math.round((totalScore / maxPossibleScore) * 100)
    : 0;

  const threshold = 70;
  const isAutoPassed = calculatedPercentage >= threshold;
  const finalPassed = passOverride === 'auto'
    ? isAutoPassed
    : passOverride === 'pass';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!targetUserId.trim()) {
      setValidationError('Please specify a student identifier or select an existing user.');
      return;
    }

    if (!targetLevelId.trim()) {
      setValidationError('Please select or specify an assessment ID.');
      return;
    }

    const payload: any = {
      userId: targetUserId.trim(),
      testId: targetLevelId.trim(),
      levelId: targetLevelId.trim(),
      mode,
      totalScore: Number(totalScore),
      maxPossibleScore: Number(maxPossibleScore),
      submittedAt: new Date(submissionDate),
      notes: notes.trim(),
      isPassedOverride:
        passOverride === 'auto'
          ? null
          : passOverride === 'pass'
    };

    const success = await onCreate(payload);
    if (success) {
      // Reset defaults
      setTotalScore(85);
      setMaxPossibleScore(100);
      setNotes('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-gray-100 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div>
            <h2 className="text-xl font-black text-[#1E1B4B]">Record Assessment Result</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Manually insert a quiz or examination grade into student records.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close dialog"
            className="p-2 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto max-h-[75vh]">
          {/* Student Selector */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-gray-700">
                Student / User
              </label>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSelectedUserType('select')}
                  className={`font-bold transition-colors ${
                    selectedUserType === 'select' ? 'text-[#4F46E5] underline' : 'text-gray-400'
                  }`}
                >
                  Select Existing
                </button>
                <span className="text-gray-300">•</span>
                <button
                  type="button"
                  onClick={() => setSelectedUserType('custom')}
                  className={`font-bold transition-colors ${
                    selectedUserType === 'custom' ? 'text-[#4F46E5] underline' : 'text-gray-400'
                  }`}
                >
                  Custom ID / Email
                </button>
              </div>
            </div>

            {selectedUserType === 'select' ? (
              <div className="relative">
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  disabled={loadingUsers}
                  className="w-full appearance-none pl-3 pr-8 py-2 text-xs font-semibold bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none cursor-pointer"
                  required
                >
                  {loadingUsers && <option value="">Loading users...</option>}
                  {usersList.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            ) : (
              <input
                type="text"
                placeholder="e.g. student@example.com or user_123"
                value={customUserId}
                onChange={(e) => setCustomUserId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none font-medium"
                required
              />
            )}
          </div>

          {/* Assessment Selector */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-gray-700">
                Assessment / Test
              </label>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSelectedTestType('select')}
                  className={`font-bold transition-colors ${
                    selectedTestType === 'select' ? 'text-[#4F46E5] underline' : 'text-gray-400'
                  }`}
                >
                  Select Existing
                </button>
                <span className="text-gray-300">•</span>
                <button
                  type="button"
                  onClick={() => setSelectedTestType('custom')}
                  className={`font-bold transition-colors ${
                    selectedTestType === 'custom' ? 'text-[#4F46E5] underline' : 'text-gray-400'
                  }`}
                >
                  Custom Level ID
                </button>
              </div>
            </div>

            {selectedTestType === 'select' ? (
              <div className="relative">
                <select
                  value={selectedLevelId}
                  onChange={(e) => setSelectedLevelId(e.target.value)}
                  className="w-full appearance-none pl-3 pr-8 py-2 text-xs font-semibold bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none cursor-pointer"
                  required
                >
                  {availableTests.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.id})
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            ) : (
              <input
                type="text"
                placeholder="e.g. digital-literacy-1 or test_id"
                value={customLevelId}
                onChange={(e) => setCustomLevelId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none font-medium font-mono"
                required
              />
            )}
          </div>

          {/* Scores Row */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Score Earned
              </label>
              <input
                type="number"
                min={0}
                value={totalScore}
                onChange={(e) => setTotalScore(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none font-bold text-[#1E1B4B]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Max Possible Score
              </label>
              <input
                type="number"
                min={1}
                value={maxPossibleScore}
                onChange={(e) => setMaxPossibleScore(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none font-bold text-[#1E1B4B]"
                required
              />
            </div>
          </div>

          {/* Live Accuracy & Pass Status Preview */}
          <div
            className={`p-3.5 rounded-xl border flex items-center justify-between transition-colors ${
              finalPassed
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-rose-50/70 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold">
              {finalPassed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>Result: {finalPassed ? 'Passed' : 'Failed'}</span>
            </div>
            <span className="text-sm font-black tracking-tight">
              {calculatedPercentage}%
            </span>
          </div>

          {/* Mode & Date Row */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Assessment Mode
              </label>
              <div className="relative">
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  className="w-full appearance-none pl-3 pr-8 py-2 text-xs font-semibold bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none cursor-pointer"
                >
                  <option value="test">Timed Assessment</option>
                  <option value="train">Practice Mode</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Submission Date & Time
              </label>
              <input
                type="datetime-local"
                value={submissionDate}
                onChange={(e) => setSubmissionDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none font-medium"
              />
            </div>
          </div>

          {/* Pass Override */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Pass / Fail Override
            </label>
            <div className="relative">
              <select
                value={passOverride}
                onChange={(e) => setPassOverride(e.target.value as any)}
                className="w-full appearance-none pl-3 pr-8 py-2 text-xs font-semibold bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none cursor-pointer"
              >
                <option value="auto">Automatic (Based on score ≥70%)</option>
                <option value="pass">Force Pass</option>
                <option value="fail">Force Fail</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Admin Notes */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Admin Remarks / Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Proctored in-class exam or transferred grade..."
              className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none resize-none font-medium placeholder:text-gray-400"
            />
          </div>

          {validationError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
              {validationError}
            </div>
          )}

          {/* Actions */}
          <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-xl transition-colors shadow-xs disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Recording...
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  Save Result
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
