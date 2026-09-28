# Implementation Plan: Xáo đáp án có Seed & Tích hợp Perfect Mode, Pinned Options

## 1. Mục tiêu & Yêu cầu nghiệp vụ
- **Part 1/2**:
  - Viết hàm xáo có seed dùng chung `shuffleQuestionOptions(question, seed)` đặt trong `lib/shuffle-options.ts`.
  - Công thức seed: `seed = attemptId + questionId + (resetCount > 0 ? '_reset_' + resetCount : '')`.
  - Áp dụng cho: `single_choice`, `multiple_choice`, `multiple_true_false` (xáo dòng statements), và `matching` (chỉ xáo cột phải `shuffledDefinitions`).
  - Bỏ qua: `ordering`, `hotspot`, `svg_coloring`, `drag_drop_classification`.
  - Phương án có `pinned: true` hoặc nội dung dạng "Tất cả đáp án trên", "Cả A và B", "All of the above" luôn luôn ở cuối danh sách.
  - Áp dụng cho cả 3 chế độ (`train`, `perfect`, `test`).
  - Kiểm tra và đổi việc so đáp án theo index sang id/text (đặc biệt là True/False) để `correctAnswerHash` và chấm điểm server không bị lệch thứ tự.
- **Part 2/2**:
  - Tích hợp hàm xáo vào `useQuizEngine.ts` và các renderer câu hỏi.
  - Perfect Mode: mỗi lần reset về câu 1, tăng biến đếm reset `perfectResetCount` để đổi seed, giúp xáo lại thứ tự khác lần trước.
  - Bổ sung trường `pinned` vào schema option và thêm nút bật/tắt ghim (Pin) trong form soạn câu hỏi `ChoiceEditor.tsx` cho Admin/Educator.
  - Đảm bảo `correctAnswerHash` và `handleCheckAnswer` chấm đúng 100% sau khi xáo.

---

## 2. Các bước thực hiện chi tiết

### Bước 1: Tạo module xáo đáp án có seed (`lib/shuffle-options.ts`)
- Tạo bộ sinh số giả ngẫu nhiên có seed (Mulberry32 PRNG kết hợp FNV-1a hash).
- Triển khai thuật toán Fisher-Yates shuffle có seed: cùng seed luôn trả về cùng thứ tự 100%.
- Nhận diện phương án cần ghim (`isOptionPinned`):
  - Kiểm tra cờ `opt.pinned === true` hoặc `pinned_options.includes(text)`.
  - Regex nhận diện nội dung: `/(tất cả|cả [a-d]|all of the above|none of the above|cả hai|cả 2 đáp án)/i`.
- Xáo riêng các phương án không ghim, sau đó nối các phương án ghim vào cuối danh sách.

### Bước 2: Chuyển đổi so khớp True/False từ Index sang Statement Text
- Cập nhật `MultipleTrueFalseInput.tsx`: Lưu trữ câu trả lời theo cấu trúc mapping `Record<statementText, value>` thay vì mảng index vị trí hiển thị.
- Cập nhật `lib/question-types.ts`:
  - `extractQuestionCorrectAnswer`: Tạo mapping `{ [statement]: correctVal }`.
  - `evaluateQuestionAnswer`: Đối chiếu từng statement theo nội dung text, độc lập hoàn toàn với vị trí dòng hiển thị.
- Cập nhật `lib/answer-hash.ts`: Sắp xếp các key statement theo thứ tự chữ cái trước khi băm chuỗi hex. Nhờ đó, cả Client và Server đều tạo ra hash giống hệt nhau dù câu hỏi được xáo như thế nào.

### Bước 3: Thêm tính năng Pinned Option vào Question Editor
- Cập nhật `lib/types/index.ts`: Bổ sung `pinned_options?: string[]` và interface `QuestionOption`.
- Cập nhật `components/editor/ChoiceEditor.tsx`: Thêm nút icon `Pin` cạnh mỗi phương án để Educator/Admin dễ dàng ghim phương án xuống cuối.

### Bước 4: Tích hợp vào `useQuizEngine.ts` & Perfect Mode Reshuffle
- Thêm state `perfectResetCount` trong `useQuizEngine.ts`.
- Khi câu hỏi được tải về hoặc khi reset Perfect mode: áp dụng `shuffleQuestionOptions(q, seed)` để sinh ra danh sách câu hỏi xáo vị trí.
- Khi làm sai ở Perfect Mode và reset về câu 1: tăng `perfectResetCount` -> đổi seed -> các phương án tự động xáo lại thứ tự mới.

### Bước 5: Kiểm thử & Cung cấp bằng chứng nghiệm thu (Literal Evidence)
- Chạy test kiểm chứng:
  1. Cùng 1 seed chạy 2 lần cho ra cùng thứ tự.
  2. Hai lượt reset Perfect Mode khác nhau cho ra thứ tự đáp án khác nhau.
  3. Phương án ghim (pinned) luôn ở cuối cùng.
  4. Response chấm điểm `/api/grade/question` và client hash trả về `correct: true` chuẩn xác khi chọn đúng phương án đã bị xáo.
- Chạy `npm run lint` xác nhận 0 lỗi.
