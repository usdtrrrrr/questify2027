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

## Cổng điều hướng máy chủ (`/go`)
Trang tĩnh `/go` (không gọi DB, không cần đăng nhập) đọc danh sách máy chủ từ biến môi trường `NEXT_PUBLIC_SERVER_LIST` (các URL `https://` cách nhau bằng dấu phẩy, tự `trim`, bỏ mục rỗng):

- Ghi nhớ máy chủ đã chọn trong `localStorage` 8 giờ; nếu hết hạn hoặc chưa chọn thì phân phối ngẫu nhiên đều.
- Kiểm tra máy chủ còn sống qua `fetch /favicon.ico` (timeout 2 giây), tự động chuyển sang máy chủ kế tiếp nếu không phản hồi.
- Hỗ trợ `?to=/duong-dan` (mặc định `/`, giữ nguyên các query khác) và `?s=2` để ép chọn máy chủ thứ 2. Danh sách trống thì chuyển về `/`.

```env
NEXT_PUBLIC_SERVER_LIST="https://s1.example.com,https://s2.example.com"
```
