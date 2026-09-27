# Implementation Plan: Instant Client-Side Hash Verification & Cross-Validation Flagging

Kế hoạch triển khai giải pháp xác thực tức thì (0ms latency) bằng `correctAnswerHash` và xác thực chéo ngầm trên Server (Part 1, 2, 3):

---

## 1. Chi Tiết Các Phần Triển Khai

### Part 1/3 (Backend - Hashing & Schema)
1. **Module `lib/answer-hash.ts`**:
   - Khởi tạo hàm chuẩn hóa dữ liệu `normalizeAnswerForHash(questionType, answer)` và hàm băm SHA-256 `computeAnswerHash(questionType, answer)`.
   - Sử dụng salt cố định server/client (`ANSWER_SALT = 'questify_salt_2026_v1'`).
   - Xử lý đầy đủ mọi `questionType` (single_choice, multiple_choice, multiple_true_false, matrix_choice, matching, ordering, hotspot, svg_coloring, drag_drop_classification).
2. **Schema & Stripping (`lib/types/index.ts`)**:
   - Bổ sung `correctAnswerHash?: string` vào `BaseQuestion`.
   - Trong `stripAnswerKey(question)`: Tính toán `correctAnswerHash` từ đáp án gốc trước khi xóa `correct_answer`, trả về object câu hỏi có sẵn `correctAnswerHash` cho client.

### Part 2/3 (Client - 0ms Instant Feedback & Background Sync)
1. **Hook `hooks/useQuizEngine.ts`**:
   - Trong `handleCheckAnswer`:
     - Băm đáp án người dùng chọn: `const clientHash = computeAnswerHash(currentQ.question_type, answers[currentQ.id])`.
     - So sánh tức thì: `const isCorrect = (clientHash === currentQ.correctAnswerHash)`.
     - Cập nhật state UI **ngay lập tức** (0ms latency, không chờ fetch): `streak`, `evaluations`, `StreakFloatUp` (+10 pts).
     - Gửi ngầm (fire-and-forget) request POST tới `/api/grade/question` kèm `{ clientEvaluatedCorrect: isCorrect }` để server ghi nhận và trả về lời giải thích chi tiết (*explanation*).

### Part 3/3 (Server - Cross-Validation & Mismatch Flagging)
1. **Repository `lib/repository/results-repository.ts`**:
   - Bổ sung các trường `flagged?: boolean`, `flaggedAt?: Date`, `flaggedQuestionId?: string`, `flagReason?: string` vào `AttemptRecord`.
   - Viết method `flagAttempt(attemptId, details)`.
   - Loại bỏ các attempt có `flagged === true` khỏi danh sách kết quả / bảng xếp hạng chính thức.
2. **Endpoint `app/api/grade/question/route.ts`**:
   - Khi nhận request, đối chiếu kết quả server chấm `correct` với `clientEvaluatedCorrect`.
   - Nếu phát hiện không khớp (client optimistic `true` nhưng server chấm `false`), server âm thầm gọi `resultsRepo.flagAttempt(...)` để đánh dấu attempt này bị flag.
3. **Bằng chứng kiểm thử**:
   - Tạo kịch bản mô phỏng kiểm tra JSON của attempt bị flag khi có mismatch và attempt bình thường không bị flag.

---

## 2. Kế Hoạch Kiểm Tra & Xác Minh
1. **Kiểm tra TypeScript & Linter**: Xác nhận toàn bộ codebase không có lỗi compile.
2. **Kiểm tra UX Check Answer**: Khi click "Kiểm tra", kết quả và hiệu ứng Float-up hiện lên ngay lập tức mà không có độ trễ mạng.
3. **Kiểm tra Logging & DB Flag**: Ghi nhận chính xác cờ `flagged: true` khi có hành vi sai lệch.
