# Implementation Plan: testCategory Field, Shared Selector, DB Migration & 2-Step /quests Catalog

Introduce a dedicated `testCategory` field on tests (e.g., "Level 1", "Level 2", "Level 3"), add a shared custom-styled dropdown selector for both Admin and Educator forms, migrate existing tests based on Level tags, and revamp the `/quests` catalog into a dynamic two-step level navigation experience.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The following decisions were confirmed through interactive clarification and will guide the technical implementation:
>
> - **Confirmed Decision 1**: The test category selector in the test editor will provide predefined standard levels ("Level 1", "Level 2", "Level 3") while supporting an inline custom input option so authors can create and assign arbitrary new test categories.
> - **Confirmed Decision 2**: In Step 1 on `/quests`, the large category cards will feature distinctive accent colors and iconography for each level (e.g. Emerald for Level 1, Azure for Level 2, Purple for Level 3, and Neutral Slate for "Khác"), dynamically sourced from existing database values.
> - **Schema Invariant**: The new field `testCategory` belongs strictly to the test document schema, completely separated from the existing `category` field on question documents (no question document or category field will be modified).
> - **RULES.md Invariant**: No raw unstyled `<select>` elements will be used; the selector will follow the custom styled pattern with `appearance-none` + custom chevron icon. All files will remain $\le 250$ lines.

---

## 1. Overview & Core Concept

### What It Delivers
1. **Schema Extension (`testCategory`)**:
   - Explicit classification of tests into curriculum tiers (e.g., "Level 1", "Level 2", "Level 3"), independent of subject tags or question categories.
2. **Shared Custom Selector (`TestCategorySelect.tsx`)**:
   - Reusable across both Admin and Educator test creation and edit forms.
   - Combines standard quick-select options with custom category creation.
3. **One-Time Data Migration Script (`scripts/migrate-test-categories.ts`)**:
   - Automatically detects level tags (`Level 1`, `Level 2`, `Level 3`, `LV1`, `LV2`, `LV3`, `#Level ...`) on existing tests and populates `testCategory`.
   - Tests without level tags remain unassigned (`""` or unset).
4. **Two-Step Dynamic Quests Experience (`/quests`)**:
   - **Step 1 (Level / Category Selection)**: Large interactive cards for each distinct `testCategory` present in the database + an isolated card for "Khác" (Uncategorized). Displays test counts and distinctive accent styling.
   - **Step 2 (Filtered Catalog)**: Accessible via query param `?category=Level%201`. Displays the test grid, search bar, sort options, and tag filters (with Level tags automatically stripped out since the level is already filtered). Includes a prominent "Quay lại" (Back to Step 1) button.

---

## 2. User Experience & Visual Design

```
STEP 1: LEVEL SELECTION (/quests)
┌────────────────────────────────────────────────────────────────────────┐
│  Digital Skills Quests Catalog · Khám phá theo Cấp độ                   │
└────────────────────────────────────────────────────────────────────────┘
┌───────────────────────┐ ┌───────────────────────┐ ┌───────────────────────┐
│ 🟢 Level 1            │ │ 🔵 Level 2            │ │ 🟣 Level 3            │
│ Căn bản Công nghệ     │ │ Nền tảng Kỹ thuật số  │ │ Cuộc sống Số          │
│ 6 bài thi             │ │ 9 bài thi             │ │ 8 bài thi             │
└───────────────────────┘ └───────────────────────┘ └───────────────────────┘
┌───────────────────────┐
│ ⚪ Khác (Uncategorized)│
│ 2 bài thi             │
└───────────────────────┘

STEP 2: FILTERED CATALOG (/quests?category=Level%201)
┌────────────────────────────────────────────────────────────────────────┐
│  ← Quay lại chọn Cấp độ   |  Đang xem: Level 1 (6 bài thi)              │
├────────────────────────────────────────────────────────────────────────┤
│  [ 🔍 Tìm kiếm bài thi... ]   [ Bộ lọc tag (đã bỏ tag Level) ] [ Sắp xếp ]│
│                                                                        │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐      │
│  │ LEVEL 1 - GM 1   │  │ LEVEL 1 - GM 2   │  │ LEVEL 1 - ÔN TẬP │      │
│  │ 45 phút · 35 câu │  │ 45 phút · 35 câu │  │ 40 phút · 30 câu │      │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘      │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: URL Query State Synchronization (`?category=...`)**
  - *Chosen Approach*: Sync Step 1 $\leftrightarrow$ Step 2 using the query parameter `?category=Level%201` via Next.js `useSearchParams` and `router.push`.
  - *Why*: Enables direct link sharing, browser back/forward navigation support, and deep linking from emails or classroom assignments.
- **Decision 2: Dynamic Grouping vs Hardcoded Levels**
  - *Chosen Approach*: Derive categories dynamically from `testCategory` values in the tests returned by the repository.
  - *Why*: Allows schools and administrators to introduce new levels (e.g. "Level 4", "Bồi dưỡng HSG", "Cơ bản") without needing frontend code changes.
- **Decision 3: Level Tag Deduplication in Step 2**
  - *Chosen Approach*: In Step 2, filter out tags matching `/^(level\s*\d+|lv\d+|#level\s*\d+)/i` from the tag pill filter bar.
  - *Why*: Prevents redundant, confusing filter buttons when the catalog is already filtered by that exact level.

---

## 4. Technical Architecture & File Modifications

```
                              Database (MongoDB)
                                     │
                                     ▼
                lib/repository/index.ts & test-repository.ts
                       (adds testCategory to schema)
                                     │
          ┌──────────────────────────┴──────────────────────────┐
          ▼                                                     ▼
   Test Management Forms                               Quests Catalog (/quests)
   ├── components/shared/TestCategorySelect.tsx        ├── components/quests/LevelCategoryCards.tsx (Step 1)
   ├── app/educator/tests/new/page.tsx                 ├── components/quests/QuestsCatalogView.tsx (Step 2)
   ├── components/educator/EditTestSettingsForm.tsx    └── components/QuestsListClient.tsx (orchestrator)
   └── app/api/educator/tests/[id]/route.ts
```

### Affected Files
1. **Schema & Types**:
   - `lib/repository/index.ts`: Add `testCategory?: string` to `TestSummary` and `LevelSummary`.
   - `lib/repository/test-repository.ts`: Map `testCategory` in `listLevels`, `listTests`, `getTestById`, `createTest`, `updateTest`.
2. **API Routes**:
   - `app/api/educator/tests/route.ts`: Support `testCategory` on POST.
   - `app/api/educator/tests/[id]/route.ts`: Support `testCategory` on GET & PATCH.
   - `app/api/admin/tests/route.ts` & `app/api/admin/tests/[id]/route.ts`: Support `testCategory`.
3. **Form Component**:
   - `components/shared/TestCategorySelect.tsx`: Reusable, fully-styled dropdown with custom option input.
   - `app/educator/tests/new/page.tsx`: Integrate `TestCategorySelect`.
   - `components/educator/EditTestSettingsForm.tsx`: Integrate `TestCategorySelect`.
4. **Migration Script**:
   - `scripts/migrate-test-categories.ts`: Deduces `testCategory` from Level tags and updates database once.
5. **Quests Catalog (Step 1 & Step 2)**:
   - `components/quests/LevelCategoryCards.tsx`: Step 1 large category cards with test count and visual accents.
   - `components/QuestsListClient.tsx`: Two-step view switching, query parameter sync (`?category=...`), Level tag filtering, and back button.
6. **i18n**:
   - `lib/i18n/locales/vi/quests.ts` & `en/quests.ts`: Add keys for Step 1 title, test count, back to levels button, other category label, etc.

---

## 5. Verification & Evidence Plan

1. **Migration Evidence**:
   - Output JSON of tests before and after running the migration script.
2. **Form Evidence**:
   - Programmatic verification or render verification of `TestCategorySelect` in Educator/Admin forms.
3. **Catalog Flow Evidence**:
   - Test script or end-to-end curl/render testing Step 1 categories, test counts, Step 2 query filtering (`?category=Level%201`), and Level tag omission.
4. **Code Quality**:
   - Run `npx tsc --noEmit` (0 errors).
   - Run `npm run lint` (0 errors).
   - Verify all modified files remain $\le 250$ lines according to `RULES.md`.
