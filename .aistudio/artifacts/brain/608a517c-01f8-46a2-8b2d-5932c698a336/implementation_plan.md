# Implementation Plan: Part 3/3 - Xác thực chéo & Flagging trên Server

Kế hoạch triển khai cơ chế xác thực chéo (cross-validation) trong `grade/question`, tự động đánh dấu cờ gian lận/sai lệch mà không tiết lộ cho người dùng:

---

## 1. Mục tiêu & Luồng hoạt động
- **Client**: Khi người dùng kiểm tra câu hỏi ở Train/Perfect mode, Client gửi kèm `clientResult: isCorrect` (boolean) trong body request tới `/api/grade/question`.
- **Server (`/api/grade/question`)**:
  - Chấm câu hỏi độc lập từ ground-truth database (`gradeSingleQuestion`).
  - So sánh `clientResult` với kết quả server `correct`.
  - Nếu có sự khác biệt (`clientResult !== correct`): Server âm thầm gọi `resultsRepo.flagAttempt(...)` để lưu `flagged: true`, `flaggedAt`, `flaggedQuestionId`, `clientResult`, `serverResult`, `flagReason`.
  - **Bảo mật**: Server **không** gửi trường `flagged` về cho client để không đánh động user.
- **Loại bỏ khỏi kết quả chính thức**:
  - Khi lưu `resultDoc` ở `/api/grade`, nếu attempt đã bị `flagged: true` thì kết quả cũng được đánh dấu `flagged: true`.
  - Các hàm truy vấn kết quả cá nhân và bảng xếp hạng (`getResultsByUser`, các bộ lọc kết quả) sẽ tự động loại bỏ các bản ghi có `flagged: true`.
- **Bằng chứng**: Chạy script test tạo ra 1 attempt bình thường và 1 attempt giả lập mismatch, in JSON thực tế lấy từ MongoDB.

---

## 2. Các file sẽ chỉnh sửa

### 1. `lib/repository/results-repository.ts`
- Cập nhật interface `AttemptRecord`: bổ sung `clientResult?: boolean`, `serverResult?: boolean`.
- Cập nhật hàm `flagAttempt`:
  ```typescript
  async flagAttempt(attemptId: string, details: {
    flaggedQuestionId: string;
    clientResult?: boolean;
    serverResult?: boolean;
    reason?: string;
  }): Promise<boolean>
  ```
- Cập nhật `getResultsByUser`: lọc loại trừ kết quả có cờ `{ flagged: { $ne: true } }`.

### 2. `app/api/grade/question/route.ts`
- Nhận `clientResult` (và giữ `clientEvaluatedCorrect` làm fallback tương thích).
- So sánh `effectiveClientResult !== correct`.
- Nếu mismatch: gọi `resultsRepo.flagAttempt(...)`.
- Trả về response sạch `{ success: true, correct, correctAnswer, explanation }` mà **không** có trường `flagged`.

### 3. `app/api/grade/route.ts`
- Khi lưu `resultDoc`, sao chép trạng thái `flagged: attemptRecord?.flagged === true` và thông tin `flaggedAt`, `flaggedQuestionId`, `flagReason`.

### 4. `hooks/useQuizEngine.ts`
- Đảm bảo trong `handleCheckAnswer`, body gửi đi có trường `clientResult: isCorrect` (cùng `clientEvaluatedCorrect: isCorrect`).

---

## 3. Bằng chứng nghiệm thu (Literal Evidence)
- Chạy script kiểm thử `scripts/verify-cross-validation-flag.ts` kết nối MongoDB thật.
- In ra JSON thực tế của 1 attempt bình thường và 1 attempt bị flag khi có mismatch.
- Chạy `npm run lint` để đảm bảo codebase không có lỗi.
