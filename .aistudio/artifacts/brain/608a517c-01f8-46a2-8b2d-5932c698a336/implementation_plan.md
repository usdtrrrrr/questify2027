# Implementation Plan: (Part 1/2) Vô Hiệu Hóa & Ẩn Flag & Question Navigator ở Perfect Mode

Yêu cầu: Ở **Perfect Mode (Chế độ Hoàn Hảo)**, người dùng bắt buộc phải làm tuần tự từng câu hỏi một cách nghiêm ngặt. Do đó:
- **Ẩn / Vô hiệu hóa tính năng Đánh Flag** câu hỏi.
- **Ẩn / Vô hiệu hóa Bảng mục lục (Table of Contents / Question Navigator / Jump-to-question)** — không cho nhảy câu, không cho xem trước danh sách câu hỏi.
- **Giữ nguyên Train Mode và Test Mode**: không thay đổi tính năng flag và bảng mục lục ở hai chế độ này.
- **Không thay đổi cấu trúc dữ liệu ngầm**: Chỉ can thiệp ở tầng giao diện UI và chặn action trigger.

---

## 1. Phân Tích & Các Điểm Cần Sửa

### A. Giao Diện Làm Bài (`app/quest/[testId]/page.tsx`)
1. **Nút Menu Bảng Mục Lục (TOC / Sidebar Button)**:
   - Hiện tại: Nút `<button onClick={() => setIsSidebarOpen(true)}><Menu className="w-4 h-4" /></button>` hiển thị ở header cho mọi chế độ.
   - Thay đổi: Chỉ render nút này khi `activeMode !== 'perfect'`.
2. **Nút Đánh Dấu Cờ (Flag Button)**:
   - Hiện tại: Nút `<button onClick={() => toggleFlag(currentQ.id)}><Flag ... /></button>` hiển thị góc trên bên phải của card câu hỏi.
   - Thay đổi: Chỉ render nút Flag khi `activeMode !== 'perfect'`.
3. **Sidebar Bảng Mục Lục (`QuestSidebar`)**:
   - Chỉ mở và render khi `isSidebarOpen && activeMode !== 'perfect'`.
4. **Nút Quay Lại Câu Trước (Previous Button)**:
   - Ở Perfect Mode, bắt buộc làm tuần tự tiến tới hoặc reset khi sai; vô hiệu hóa nút Prev khi `activeMode === 'perfect'` (`disabled={currentIndex === 0 || activeMode === 'perfect'}`).

### B. Hook `useQuizEngine` (`hooks/useQuizEngine.ts`)
- Bảo vệ `toggleFlag`: Nếu `activeMode === 'perfect'` thì bỏ qua không cập nhật state flagged (chặn action trigger).
- Bảo vệ `setCurrentIndex`: Nếu có lời gọi gián tiếp nào trong Perfect Mode, đảm bảo không thể nhảy sang các câu tùy ý.

---

## 2. Kế Hoạch Kiểm Thử & Xác Minh
1. **Kiểm tra Perfect Mode**:
   - Không có nút menu mở bảng mục lục trên header.
   - Không có nút cờ đánh dấu flag trên câu hỏi.
   - Không thể mở sidebar hay jump đến câu hỏi bất kỳ.
   - Chỉ có thể trả lời câu hiện tại và bấm Tiếp tục (Next) hoặc Làm lại từ đầu (Reset) khi sai.
2. **Kiểm tra Train Mode & Test Mode**:
   - Nút Menu mở Bảng mục lục hoạt động bình thường, mở danh sách câu hỏi và nhảy câu chính xác.
   - Nút Đánh dấu cờ (Flag) hoạt động bình thường, hiển thị cờ trên câu hỏi và trong bảng mục lục.
3. **Kiểm tra Build & TypeScript**:
   - Chạy kiểm tra TypeScript và Build để đảm bảo code sạch sẽ, không có lỗi runtime.
