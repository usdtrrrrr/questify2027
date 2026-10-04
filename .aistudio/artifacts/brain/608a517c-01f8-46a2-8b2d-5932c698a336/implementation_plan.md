# Implementation Plan: Question Explanation Status Fix, Bulb Light UI, & User Creation Verification

## 1. Problem Analysis & Root Cause

1. **Explanation Status Data Mismatch**: In `lib/repository/question-bank-repository.ts` within `listQuestionsAdmin()`, the projection mapping `safeQuestions` omitted `explanation: q.explanation`. As a result, the frontend received `undefined` for `explanation` on every question row, causing `hasExp` to always evaluate to `false` and render "Missing Explanation" even when explanation data was present in MongoDB.
2. **UI Simplification**: Replace the text status badge with a colored Lightbulb indicator button:
   - **Has Explanation**: Warm amber / golden yellow bulb icon with subtle background and tooltip preview.
   - **Missing Explanation**: Muted gray bulb icon with prompt to add explanation.
   - **Interactivity**: Clicking either status bulb immediately opens `EditExplanationModal` to view, fill, or update the explanation.
3. **Admin User Management Features (Part 3 & Part 4 Verification)**:
   - Quick single user creation: Auto-suggest username (Vietnamese unaccented, lowercase, alphanumeric check), default password `<username>@123`, random password generator, 6-character student login code, manual editing before submit.
   - Bulk user creation: Textarea name list, group assignment, editable preview table with deduplication, batch database creation, and immediate CSV export containing `(Tên đăng nhập, Mật khẩu, Họ tên, Mã đăng nhập, Nhóm)`.

---

## 2. Proposed Implementation Steps

### Step 1: Fix Explanation Data Mapping in Repository & API
- Update `lib/repository/question-bank-repository.ts` -> `listQuestionsAdmin()` to return `explanation: q.explanation || q.explaination || ''`.
- Ensure all question types properly retain and return explanation fields.

### Step 2: Update QuestionTable UI with Colored Lightbulb Indicator
- In `components/admin/QuestionTable.tsx`:
  - Update the "Explanation" table header and column.
  - Render an interactive Lightbulb button:
    - If `hasExp`: Warm amber theme (`text-amber-500 bg-amber-50 border-amber-200 hover:bg-amber-100`), with filled icon styling and title containing explanation snippet.
    - If `!hasExp`: Muted slate theme (`text-slate-400 bg-slate-100 hover:text-amber-600 hover:bg-amber-50 border-slate-200`), with tooltip "Click to add explanation".
  - Clean up redundant icon in the Actions column to avoid duplicate action buttons.
  - Maintain full i18n support in `lib/i18n/locales/en/admin.ts` and `vi/admin.ts`.

### Step 3: Verify & Solidify Admin User Creation & Bulk CSV Export
- Test username generation with Vietnamese names (e.g. `"Lê Văn An"` -> `"levanan"` or `"levanan1"` if exists).
- Test bulk user generation with group association and CSV export.
- Verify 6-character alphanumeric student login code generation and hashing.

### Step 4: Verification & Literal Evidence
- Run `npm run lint` and `npm run build` to verify zero errors.
- Test endpoint responses and provide literal API JSON evidence.

---

## 3. Review & Approval
Please click **Proceed** below to begin executing this plan.
