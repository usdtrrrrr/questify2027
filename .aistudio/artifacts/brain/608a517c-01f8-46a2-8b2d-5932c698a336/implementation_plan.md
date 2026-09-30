# Question Explanation Audit & Fill Workflow (Admin & Educator)

This feature empowers administrators and educators to instantly inspect the explanation status across all questions in the Question Bank and individual tests, filter by missing explanations, and manually fill or edit explanations with a focused modal.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Based on your answers during Phase 1:
> - **Visual Representation**: Status indicators and clean badges (e.g. `Has Explanation` vs `Missing Explanation`) embedded in question tables for Admin and Educator.
> - **Editing Method**: Manual text editing modal only (allowing educators/admins to write and save explanations directly with full question context).

---

## 1. Overview & Core Concept

- **What It Delivers**:
  1. **Explanation Status Indicators**: Clear visual tags in the Question Bank and Test editor displaying whether a question has an explanation or is empty.
  2. **One-Click Explanation Filter**: Quick filter option (`All`, `Has Explanation`, `Missing Explanation`) in Question Bank and Test Question Manager so staff can instantly view only questions that need attention.
  3. **Explanation Audit Metric**: Summary badge showing total questions missing explanations (e.g. `14 questions need explanation`) with quick-filter shortcut.
  4. **Focused Manual Edit Modal**: Streamlined editing dialog with clear question text, options/correct answer preview, and an auto-expanding Markdown-friendly Explanation editor.

- **Target Audience**:
  - **Administrators**: Auditing the entire 800+ question bank across all categories and tests.
  - **Educators**: Checking and writing detailed explanations for their specific tests and classroom cohorts.

---

## 2. User Experience & Visual Design

### Key User Flows

```
┌────────────────────────────────────────────────────────────────────────┐
│ Question Bank / Test Detail View                                       │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ Filters: [All Tests ▼] [All Types ▼] [Explanation: Missing (14) ▼] │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│ Questions Table:                                                       │
│ ┌───────┬───────────────────────────────┬────────────────┬───────────┐ │
│ │ ID    │ Question Text                 │ Explanation    │ Actions   │ │
│ ├───────┼───────────────────────────────┼────────────────┼───────────┤ │
│ │ GM0101│ Loại bộ nhớ nào lưu trữ...?   │ ⚠️ Missing     │ [✏️ Fill] │ │
│ │ GM0102│ Những thiết bị nào sau đây... │ ✅ Complete    │ [✏️ Edit] │ │
│ └───────┴───────────────────────────────┴────────────────┴───────────┘ │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Click "[✏️ Fill / Edit]"
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Edit Explanation Modal                                                 │
│                                                                        │
│ Question: Loại bộ nhớ nào lưu trữ dữ liệu tạm thời CPU cần xử lý?      │
│ Correct Answer: RAM                                                    │
│                                                                        │
│ Explanation:                                                           │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ RAM (Random Access Memory) là bộ nhớ tạm thời lưu dữ liệu đang...  │ │
│ └────────────────────────────────────────────────────────────────────┘ │
│                                                [Cancel] [💾 Save & Next]│
└────────────────────────────────────────────────────────────────────────┘
```

### Visual Identity & Theme Tokens
- **Explanation Status Badges**:
  - **Complete**: Emerald indicator dot (`bg-emerald-500`) with subtle text `Có giải thích` / `Has Explanation`.
  - **Missing**: Amber/Rose indicator (`bg-amber-50 text-amber-800 border-amber-200`) with alert icon `Chưa có giải thích` / `Missing Explanation`.
- **Audit Metric Banner**:
  - Sits quietly in the filter toolbar: `Tổng: 815 câu · 14 chưa có giải thích (1.7%)`.
- **Modal Design**:
  - Clean card surface with single elevation, high-contrast readable inputs, Vietnamese/English bilingual labels (`i18n`).

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Direct Filter Integration vs Dedicated Audit Page**
  - *Chosen Approach*: Seamlessly add the Explanation status column and filter into existing Question Bank and Test Question tables, rather than splitting into an isolated separate page.
  - *Why*: Allows educators and admins to manage explanations directly where they already search, tag, edit, and organize questions without extra navigation friction.

- **Decision 2: Manual Editing with "Save & Next" Flow**
  - *Chosen Approach*: Modal includes a standard "Save" and a convenient "Save & Next Unfilled" button.
  - *Why*: Allows an educator/admin auditing a 45-question test to rapidly cycle through all missing explanations in minutes without closing and reopening the modal.

---

## 4. Technical Architecture & Data Strategy

```
┌─────────────────────────────────────────────────────────────────────────┐
│ Client UI Components                                                    │
│                                                                         │
│  ├─ components/admin/QuestionFilters.tsx (Adds Explanation Filter)      │
│  ├─ components/admin/QuestionTable.tsx (Adds Status Badge & Action)     │
│  ├─ components/educator/TestQuestionBankModal.tsx (Adds Status Badge)   │
│  └─ components/modals/EditExplanationModal.tsx (Focused Editor Dialog)  │
└──────────────────────────────────┬──────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Server Endpoints & Database Layer                                       │
│                                                                         │
│  ├─ GET  /api/admin/questions?explanationStatus=missing|has|all         │
│  ├─ GET  /api/educator/tests/[id]/questions                             │
│  └─ PUT  /api/admin/questions/[id] (Updates `explanation` field)        │
│                                                                         │
│  Database Collection: `questions`                                       │
│  - Field: `explanation?: string` (checked via `$exists` / `$ne: ""`)   │
└─────────────────────────────────────────────────────────────────────────┘
```

### Data Model & Validation
- **MongoDB Query Filter**:
  - `has_explanation`: `{ explanation: { $exists: true, $type: "string", $gt: "" } }`
  - `missing_explanation`: `{ $or: [{ explanation: { $exists: false } }, { explanation: null }, { explanation: "" }, { explanation: { $regex: /^\s*$/ } }] }`
- **i18n Keys**:
  - Full translations for `admin.explanationStatus`, `admin.missingExplanation`, `admin.hasExplanation`, `admin.fillExplanation`, `admin.saveAndNext`.
