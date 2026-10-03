# Admin & Creator Preview Mode for Unpublished Tests

Enable administrators and test creators to safely preview, test-drive, and verify unpublished or draft tests (`is_published: false` / `isLive: false`) directly inside the interactive test runner via `?preview=true` without exposing unpublished tests to regular students.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following decisions were confirmed through interactive clarification and will guide the technical implementation:
>
> - **Confirmed Decision 1**: An amber preview notification banner (`Preview Mode: Test is unpublished`) will be displayed prominently at the top of the test runner to inform Admins/Educators that they are viewing a draft version.
> - **Confirmed Decision 2**: Any attempt generated in preview mode will be tagged with `isPreview: true` to isolate test-run scores from official student analytics, class rankings, and teacher reporting dashboards.
> - **Security Invariant**: Normal students and guests attempting to access an unpublished test (even if appending `?preview=true` to the URL) will be rejected with `HTTP 403 / TEST_NOT_LIVE`.

---

## 1. Overview & Core Concept

### What It Does
Teachers, educators, and system admins who build tests in Questify need to preview the complete end-to-end question experience (timers, question types, scoring, hot-spots, matching) before publishing the test live for students. This feature introduces a secure, authorized preview pathway:

1. **Authorization Gate**: Validates that the requesting user has the `admin` role or is the test `creator` (`createdBy` matches `userId` or `creatorEmail` matches `userEmail`).
2. **Preview Mode Flag (`?preview=true`)**: Allows authorized users to load unpublished tests in `/quest/[testId]?preview=true`.
3. **Isolated Testing Record**: Attempts created in preview mode are tagged `isPreview: true` so test author experimentation does not alter classroom leaderboards.

### Target Audience & Value
- **Educators & Authors**: Test drafts and question formats with zero risk of students stumbling upon half-finished questions.
- **System Administrators**: Audit content quality and system configuration before activating school-wide tests.

---

## 2. User Experience & Visual Design

```
┌────────────────────────────────────────────────────────────────────────┐
│  ⚠️  CHẾ ĐỘ XEM TRƯỚC (PREVIEW MODE) · BÀI THI CHƯA XUẤT BẢN          │
│  Bạn đang xem bài thi với tư cách Quản trị viên / Tác giả đề thi.      │
└────────────────────────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────────────────────────┐
│  IC3 GS6 Level 1 - Bài Ôn Tập (Bản Nháp)        [PREVIEW] [DUAL MODE]  │
│  Câu 1/25  ·  Thời gian: 45:00                                         │
└────────────────────────────────────────────────────────────────────────┘
```

### Key User Flows
1. **Educator Clicks "Preview Test"**: From the educator test builder or test management list, clicking "Preview" opens `/quest/[testId]?preview=true`.
2. **Server Access Validation**:
   - The server verifies `preview=true` combined with Admin/Creator identity.
   - Access is granted and quest data is returned.
3. **Runner Presentation**:
   - An amber preview banner appears at the top: `Chế độ Xem trước: Bài thi đang tạm ẩn (chưa Live)`.
   - The test runner functions identically to live mode (all 7 question types interact smoothly).
4. **Student Access Defense**:
   - If a student or unauthenticated guest visits `/quest/[testId]?preview=true`, the server evaluates the 6-layer hierarchy, identifies that the user is neither Admin nor Creator, and returns a clean error screen: `"Đề thi hiện đang tạm ẩn (chưa Live). Vui lòng quay lại sau."`.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Server-Authoritative Preview Validation**
  - *Chosen Approach*: `evaluateTestAccess` in `lib/repository/test-repository.ts` inspects the user session and explicitly checks `(isAdmin || isCreator) && (isLive || options?.preview === true)`.
  - *Why*: Prevents students from bypassing publication locks by simply tampering with client URL parameters.
- **Decision 2: Analytics Isolation via `isPreview: true`**
  - *Chosen Approach*: Pass `preview` through `/api/quest/start` to store `isPreview: true` in the `attempts` and `results` MongoDB collections.
  - *Why*: Keeps educator test runs from polluting class metrics and student ranking distributions.

---

## 4. Technical Architecture & Data Flow

```
   Client Browser (/quest/[testId]?preview=true)
              │
              ▼
   Server Actions & API Routes
   ├── getQuestData(testId, attemptId, code, preview)
   └── POST /api/quest/start { testId, mode, code, preview: true }
              │
              ▼
   lib/repository/test-repository.ts (checkTestAccessAsync / evaluateTestAccess)
   ┌────────────────────────────────────────────────────────────────────────┐
   │ Layer 1: Live & Preview Authorization Gate                             │
   │   - If is_published === false || isLive === false:                     │
   │     - IF (isAdmin || isCreator): ALLOWED with preview tag              │
   │     - ELSE: BLOCKED with reason 'test_not_live'                        │
   └────────────────────────────────────────────────────────────────────────┘
              │
              ▼
   lib/repository/results-repository.ts
   └── createAttempt({ ..., isPreview: isPreviewAttempt })
```

---

## 5. Verification & Testing Strategy

1. **Automated Integration Test**:
   - Create a draft test (`is_published: false`).
   - Verify non-admin / non-creator requests to `evaluateTestAccess` with `preview=true` are **BLOCKED** with `test_not_live`.
   - Verify Admin and Creator requests with `preview=true` are **ALLOWED**.
   - Verify attempt created has `isPreview: true`.
2. **Static Code Validation**:
   - Run `npx tsc --noEmit` to ensure type safety.
   - Run `npm run lint` to guarantee clean code.
   - Ensure all refactored files remain strictly $\le 250$ lines according to `RULES.md`.
