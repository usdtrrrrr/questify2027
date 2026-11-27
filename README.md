# Questify

A Next.js, TypeScript, and Tailwind CSS application for running structured quests/quizzes.

## Architecture & Structure
- `/app`: Application routes.
  - `/(quest-select)/page.tsx`: Quest selection landing page.
  - `/quest/[levelId]/page.tsx`: The active quest interface placeholder.
  - `/results/page.tsx`: Quest completion placeholder.
- `/lib/repository`: Data access layer. Uses a JSON-backed repository pattern that implements the `QuestionRepository` interface. Designed to be swapped seamlessly for a MongoDB or other database implementation later.
- `/lib/types`: TypeScript definitions, including discriminated unions for the specific `Question` shapes (`matching`, `multiple_true_false`, `multiple_choice`, `single_choice`).
- `/data`: Static JSON data serving as the initial question database payload.
- `/components`: Reusable UI components (currently pending).

## Core Requirements Implemented
- Strict structure only (no question runner or scoring logic).
- Repository interface `getQuestions()`, `getQuestionsByLevel()`, `getQuestionsByCategory()`.
- Discriminated union types capturing exact shapes required by the provided data structure.

## Documentation & Guidelines
- **UI/UX Design System Specification**: See [`SYSTEM_DESIGN_STYLE.md`](./SYSTEM_DESIGN_STYLE.md) for the Bento & Modern Elevated style rules, color tokens, card patterns, progress bar guidelines, and component contracts.

## Scripts
- **CSV Normalization**: We include a utility to safely parse and validate new quest payloads.
  1. Drop your raw CSV file into `/data/raw/level1_gm_1.csv`
  2. Run `npm run normalize`
  3. The script parses defensively, ignoring malformed JSON and skipping invalid rows. Valid rows matching the `Question` type exactly are exported to `/data/level1_gm_1.json`, while bad rows are logged to `/data/raw/normalize-errors.log`.

## Cấu hình cân bằng tải (Load Balancing)
Cấu hình được đọc tập trung qua `lib/load-balance-config.ts` từ 3 biến môi trường (xem `.env.example`):

- `IS_PRIMARY`: Mặc định `false`. Đặt `true` trên bản triển khai chính (Primary); giữ `false` trên các bản dự phòng (Backup) để tránh vòng lặp chuyển hướng.
- `BACKUP_URLS`: Danh sách URL các bản dự phòng cách nhau bằng dấu phẩy (ví dụ: `https://backup1.example.com,https://backup2.example.com`). Hệ thống tự `trim`, bỏ mục rỗng, chỉ giữ URL hợp lệ dùng `https://` và bỏ dấu `/` ở cuối.
- `REDIRECT_PERCENT`: Tỷ lệ `%` lưu lượng chuyển hướng sang các bản dự phòng, tự động kẹp trong khoảng `0–100` (mặc định `0`; giá trị trống hoặc sai định dạng đều về `0`).

Ví dụ cấu hình trên Primary:
```env
IS_PRIMARY="true"
BACKUP_URLS="https://backup1.example.com,https://backup2.example.com"
REDIRECT_PERCENT="30"
```

