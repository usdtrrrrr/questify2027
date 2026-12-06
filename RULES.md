# Questify — Coding Rules

## Quy tắc bắt buộc trước khi báo cáo hoàn thành
- Phải chạy `npm run build` thành công (0 lỗi) sau mọi thay đổi code, không chỉ chạy lint — lint không bắt lỗi type/reference như gọi hàm chưa định nghĩa.
- Không được báo cáo một task là hoàn thành nếu `npm run build` đang lỗi, kể cả khi task đó có vẻ không liên quan đến lỗi.
- Hàm/helper dùng chung nhiều nơi (ví dụ theme màu, format dữ liệu) phải định nghĩa 1 lần ở file dùng chung và import, không viết/gọi tên hàm theo trí nhớ ở từng file riêng lẻ — đây là nguyên nhân phổ biến gây lỗi "Cannot find name".

## File & Module Organization
- One exported component/hook per file. If a component grows past ~250 lines or contains more than 1 modal, extract each modal into its own file in the same folder.
- Never duplicate the same fetch/logic in two places (e.g. a useCallback AND a separate useEffect doing the same fetch) — write it once, call it from both.

## Naming
- `testId` is the only identifier allowed in props, API request/response bodies, and UI-facing code. `levelId` may only exist inside repository files (`lib/repository/*.ts`) as an internal Mongo field alias.

## i18n
- Any new `t('namespace.key')` call MUST have its key added to both `lib/i18n/locales/en/<namespace>.ts` and `vi/<namespace>.ts` in the SAME prompt. Never rely on `t()`'s fallback behavior in production UI.

## Access Control
- Any field that affects who can access a test/resource must be checked server-side in `checkTestAccessAsync` (or equivalent). Never trust a client-only check.

## UI Consistency
- Never leave a raw native `<select>` unstyled. Always use `appearance-none` + a custom chevron icon, matching existing patterns (see `CohortFieldsSection.tsx`).

## Reporting
- Every report file must be created inside `report/` with a timestamp-first filename (`report/<YYYY-MM-DDTHH-MM-SSZ>-<slug>.md`) and must never overwrite existing report files.
- Every report must include literal evidence: real `npm run build`/lint output (not "build succeeded"), real `git diff --stat` against the previous commit (`git diff --stat HEAD~1` when a parent commit exists), or real pasted JSON/network response — never a paraphrased summary claiming success.
- State what's done, what's next, and flag anything uncertain instead of guessing.

## Git Workflow
- Commit after each completed task with a clear, descriptive commit message.
- Never stage or commit secrets (`.env*` other than `.env.example`), build artifacts, logs, or ignored `report/` / `backups/` outputs.
