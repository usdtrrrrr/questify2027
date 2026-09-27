# Implementation Plan: Chuẩn Hóa Streak & Điểm Cố Định (+10 pts)

Quy tắc: **Streak (số câu đúng liên tiếp) CHỈ dùng để hiển thị hiệu ứng giao diện** (đếm streak, badge `🔥 x{streak}`, tăng cường độ animation Float-up theo chuỗi đúng liên tiếp). **Điểm mỗi câu đúng cố định là +10 pts, KHÔNG có streak bonus**. Khi trả lời sai, streak lập tức reset về 0 (chỉ ảnh hưởng hiệu ứng, không trừ hay ảnh hưởng điểm đã tích lũy).

---

## 1. Nguyên Tắc & Quy Ước Thiết Kế

1. **Điểm số (Scoring)**:
   - Mỗi câu trả lời đúng được cộng cố định **+10 điểm** (`points = 10`).
   - Tuyệt đối không có hệ số nhân điểm (multiplier) hoặc điểm cộng thưởng từ streak (`streak bonus = 0`).
   - Tổng điểm bài thi = (Số câu đúng) × 10 (hoặc tổng điểm cố định của từng câu hỏi).

2. **Streak & Hiệu Ứng (Visual Effects)**:
   - **Tăng Streak**: Khi người dùng chọn đáp án và trả lời đúng, `streak` tăng thêm 1 (`streak = streak + 1`).
   - **Reset Streak**: Khi người dùng trả lời sai, `streak` lập tức reset về 0 (`streak = 0`).
   - **Khi bắt đầu / đổi chế độ / làm lại**: `streak` được khởi tạo bằng 0.
   - **Hiệu ứng giao diện (UI Visuals)**:
     - **Float-up Animation (`StreakFloatUp`)**: Hiển thị popup bay lên báo điểm cố định `+10 pts`. Cường độ hiệu ứng (độ phóng đại, hào quang, màu gradient, particle lửa, nhãn `ON FIRE! 🔥`) tăng dần theo các mốc streak (`x2`, `x3`, `x4+`).
     - **Streak Badge trên Header / Explanation**: Hiển thị huy hiệu `🔥 x{streak}` cạnh điểm số và trên thanh điều hướng khi streak ≥ 2.

---

## 2. Chi Tiết Các File & Thành Phần

### A. Component `StreakFloatUp` (`components/quest/StreakFloatUp.tsx`)
- Hiển thị thông báo nhận điểm `+10 pts` cố định.
- Cung cấp 4 cấp độ trực quan theo streak:
  - **Streak 1**: Badge xanh ngọc lục bảo tinh tế (`+10 pts`).
  - **Streak 2**: Badge hổ phách + icon `🔥 x2` (`+10 pts`).
  - **Streak 3**: Badge cam rực rỡ + icon `🔥 x3` (`+10 pts`).
  - **Streak 4+**: Gradient đa sắc hoàng hôn đỏ cam rực lửa + hào quang ánh sáng + nhãn `ON FIRE! 🔥` (`+10 pts`).

### B. Logic Quản Lý Trạng Thái Quiz Engine (`hooks/useQuizEngine.ts`)
- Quản lý state `streak: number`.
- Cập nhật streak khi chấm câu hỏi đơn lẻ (`handleCheckAnswer`):
  - `isCorrect === true` $\rightarrow$ `setStreak(s => s + 1)`.
  - `isCorrect === false` $\rightarrow$ `setStreak(0)`.
- Reset `streak = 0` trong các hành động:
  - Khi làm sai ở chế độ Hoàn Hảo (*Perfect Mode*).
  - Khi chọn lại chế độ (*Mode Picker*).
  - Khi bấm làm lại bài thực hành (*Restart Practice*).
  - Khi chuyển từ luyện tập sang thi lấy điểm (*Start Graded Test*).

### C. Giao Diện Làm Bài (`app/quest/[testId]/page.tsx`)
- Header: Hiển thị badge `🔥 x{streak}` động cạnh huy hiệu chế độ khi `streak > 0`.
- Thanh giải thích câu hỏi: Hiển thị badge `🔥 x{streak}` cạnh `+10 pts` cố định.
- Tích hợp `StreakFloatUp` kích hoạt mỗi khi trả lời đúng một câu.

### D. Server-Side Grading Logic & API Routes
- Đảm bảo API chấm điểm (`/api/grade`, `/api/grade/question`) áp dụng điểm cố định cho từng câu đúng (mặc định 10 điểm), không tính toán hay lưu trữ điểm thưởng từ streak vào cơ sở dữ liệu.

---

## 3. Kế Hoạch Xác Minh & Kiểm Thử
1. **Kiểm tra TypeScript & Build**: Đảm bảo toàn bộ project compile sạch sẽ không có lỗi kiểu dữ liệu.
2. **Kiểm tra luồng Streak**:
   - Trả lời đúng liên tiếp 3 câu $\rightarrow$ Streak hiển thị x1 $\rightarrow$ x2 $\rightarrow$ x3, điểm tăng đều +10 pts mỗi câu.
   - Trả lời sai ở câu 4 $\rightarrow$ Streak về 0 ngay lập tức, điểm nhận 0 pts, tổng điểm trước đó không bị ảnh hưởng.
