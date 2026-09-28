# Implementation Plan: Chuẩn hóa Hashing với Web Crypto (Client) và Node Crypto (Server)

## 1. Mục tiêu & Nguyên nhân
- **Vấn đề**: File `lib/answer-hash.ts` đang sử dụng thuật toán SHA-256 tự viết tay (bitwise math), dễ phát sinh lỗi build/runtime hoặc không tương thích hoàn toàn chuẩn mã hóa.
- **Giải pháp**:
  - Xóa bỏ toàn bộ phần hàm `sha256Sync` tự viết.
  - Giữ nguyên hàm chuẩn hóa `normalizeAnswerForHash` và salt `ANSWER_SALT`.
  - Cung cấp 2 hàm băm:
    1. **Client**: `computeAnswerHashClient(questionType, answer): Promise<string>` sử dụng `crypto.subtle.digest('SHA-256')` (async).
    2. **Server**: `computeAnswerHashServer(questionType, answer): string` sử dụng module `crypto.createHash('sha256')` của Node.js (sync).
    - Cả 2 bản đều chuẩn hóa qua cùng hàm và cùng salt, đảm bảo cùng đầu vào sẽ sinh ra chuỗi hex 64 ký tự giống hệt nhau 100%.
  - Cập nhật nơi gọi ở Client (`hooks/useQuizEngine.ts`) sang dạng `async/await`.
  - Giữ nguyên các logic nghiệp vụ khác.

---

## 2. Các bước triển khai chi tiết

### Bước 1: Viết lại `lib/answer-hash.ts`
- Xóa hàm `sha256Sync` thủ công.
- Export hàm chuẩn hóa `normalizeAnswerForHash` và hằng số `ANSWER_SALT`.
- Triển khai `computeAnswerHashServer`:
  - Dùng `crypto.createHash('sha256')` của Node.js.
  - Tránh lỗi webpack bundling trên trình duyệt bằng cách chỉ nạp `crypto` khi ở môi trường server (`typeof window === 'undefined'`).
  - Export thêm alias `computeAnswerHash = computeAnswerHashServer` để tương thích với `lib/types/index.ts`.
- Triển khai `computeAnswerHashClient`:
  - Dùng Web Crypto API: `(window.crypto || globalThis.crypto).subtle.digest('SHA-256', data)`.
  - Convert `ArrayBuffer` sang chuỗi hex (`pad(2, '0')`).

### Bước 2: Cập nhật `hooks/useQuizEngine.ts`
- Import `computeAnswerHashClient` từ `@/lib/answer-hash`.
- Cập nhật `handleCheckAnswer` thành `async`:
  ```typescript
  const clientHash = await computeAnswerHashClient(currentQ.question_type, submittedAns);
  const isCorrect = !!currentQ.correctAnswerHash && clientHash === currentQ.correctAnswerHash;
  ```
- Giữ nguyên logic cập nhật optimistic UI, streak, và fire-and-forget sync ngầm tới `/api/grade/question`.

### Bước 3: Cập nhật `lib/types/index.ts`
- Đảm bảo `stripAnswerKey` tiếp tục gọi `computeAnswerHashServer` (hoặc alias `computeAnswerHash`) một cách đồng bộ khi serialize câu hỏi trả về từ server action / API.

---

## 3. Kế hoạch Kiểm tra & Bằng chứng nghiệm thu
1. **Kiểm tra tính tương thích Hex Output**:
   - Viết script kiểm tra chạy trên Node.js (hỗ trợ cả `crypto.createHash` và `crypto.subtle.digest`).
   - Hash cùng các mẫu câu hỏi (single_choice, multiple_choice, matching, v.v.).
   - In chuỗi hex thật của cả client và server để đối chiếu từng ký tự.
2. **Kiểm tra Build**:
   - Chạy `npm run build` xác nhận quá trình biên dịch Next.js hoàn toàn sạch (0 lỗi).
