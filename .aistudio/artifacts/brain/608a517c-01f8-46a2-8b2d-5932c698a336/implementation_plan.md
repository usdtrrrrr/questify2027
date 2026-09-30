# Kế hoạch Triển khai: Hoàn thiện Hệ thống Timer cho Test Mode, Train Mode & Perfect Mode

---

## 1. Hiện trạng Hệ thống Timer hiện có trong Codebase

### A. Phân tích hiện trạng từng Mode
1. **Hook chính (`hooks/useQuizEngine.ts`)**:
   - Hiện chưa có hook tính giờ chuyên biệt hoặc timer độc lập gắn với `startedAt` từ server attempt.
   - Khi refresh trang hoặc mở lại tab mới, trạng thái đồng hồ chưa được đồng bộ từ `startedAt` được lưu trong DB `attempts`.
2. **Giao diện Runner (`app/quest/[testId]/page.tsx`)**:
   - Header hiển thị badge các chế độ (`Train`, `Perfect`, `Test`) và thanh tiến độ, nhưng chưa có widget đồng hồ đếm ngược/đếm xuôi trực quan.
   - Chưa có cơ chế cảnh báo thị giác khi dưới 2 phút (< 120s) và chưa có listener kích hoạt `auto-submit` khi đồng hồ về 00:00.
3. **Backend chấm bài & Hạn chót (`app/api/grade/route.ts`)**:
   - Chưa kiểm tra hạn chót nộp bài (`startedAt + timeLimitMinutes + 5s grace period`) ở server-side để chặn các lượt submit quá giờ.
4. **Chế độ Perfect Mode**:
   - Chưa đo thời gian tích lũy `totalTimeSeconds` xuyên suốt các lần reset và chưa hiển thị tổng thời gian hoàn thành tại màn hình kết quả Perfect Mode.
5. **Nhãn thời lượng trên thẻ đề thi (`AdminTestCard`, `QuestCard`, v.v.)**:
   - Xuất hiện chuỗi `"40mm"`, `"15mm"` do nối chuỗi thủ công `${test.duration}m` khi chuỗi gốc đã chứa ký tự `'m'`.

---

## 2. Thiết kế Kiến trúc & Giải pháp Đề xuất

### Part 1: Test Mode — Server-Anchored Countdown Timer
- **Cơ chế tính giờ**:
  - Hạn chót ($Deadline$) = `new Date(attempt.startedAt).getTime() + timeLimitMinutes * 60 * 1000`.
  - Thời gian còn lại ($RemainingSeconds$) = `Math.max(0, Math.floor((deadline - Date.now()) / 1000))`.
  - Đồng bộ liên tục mỗi giây qua `setInterval`. Khi người dùng refresh trang hoặc mở tab mới, timer tự tính toán lại theo mốc $Deadline$ cố định từ server, không bị mất hoặc reset thời gian.
- **Cảnh báo thị giác (Under 2 Minutes Warning)**:
  - Khi $RemainingSeconds < 120$: Badge chuyển sang màu đỏ rực rỡ (`bg-red-500/10 text-red-600 border-red-500/30`), kèm hiệu ứng nhấp nháy cảnh báo (`animate-pulse`) và icon đồng hồ cảnh báo.
- **Tự động Nộp bài (Auto-Submit on Expiry)**:
  - Khi $RemainingSeconds \le 0$: Kích hoạt tức thì `handleSubmit(true)` nộp toàn bộ đáp án hiện có lên `/api/grade`.
- **Server-Side Deadline Enforcement (`/api/grade/route.ts`)**:
  - Server lấy `attempt.startedAt` và `test.duration` từ MongoDB.
  - Cho phép độ trễ mạng tối đa **5 giây** ($Grace Period = 5000ms$).
  - Nếu `now > deadline + 5000ms`: Từ chối nộp bài với mã lỗi `400/403` (`Test submission time limit exceeded`).

---

### Part 2: Train Mode & Perfect Mode — Stopwatch Count-Up & i18n Duration Label
- **Train Mode**:
  - Stopwatch đếm lên từ 0 (`00:00`), phong cách hiển thị trung tính nhẹ nhàng (Slate/Indigo badge), không giới hạn thời gian, không auto-submit.
- **Perfect Mode**:
  - Stopwatch đếm lên liên tục, lưu giữ tổng thời gian `totalTimeSeconds` chạy xuyên suốt cả các lần reset câu hỏi.
  - Khi hoàn thành bài thi với 100% điểm: Lưu `totalTimeSeconds` và `resetCount` vào bản ghi `attempts`, đồng thời hiển thị huy hiệu vinh danh thời gian tại `PerfectModeResult`.
- **Chuẩn hóa nhãn thời lượng đề thi (i18n Duration Format)**:
  - Xây dựng hàm tiện ích `formatTestDuration(duration, locale)`:
    - Tiếng Việt (`vi`): `"40 phút"`, `"15 phút"`, `"45 phút"`
    - Tiếng Anh (`en`): `"40m"`, `"15m"`, `"45m"`
  - Loại bỏ hoàn toàn lỗi hiển thị `"40mm"` / `"15mm"`.

---

## 3. Danh sách File Tạo Mới & Chỉnh Sửa

1. `hooks/useQuestTimer.ts` *(Tạo mới)*: Hook quản lý timer đa chế độ (Countdown cho Test Mode, Stopwatch cho Train/Perfect Mode, lưu persistent time).
2. `components/quest/QuestTimer.tsx` *(Tạo mới)*: Component hiển thị đồng hồ chuẩn tokens, hỗ trợ badge cảnh báo nhấp nháy đỏ khi dưới 2 phút.
3. `lib/utils/duration-formatter.ts` *(Tạo mới)*: Hàm format thời lượng đề thi theo i18n (`vi` -> `phút`, `en` -> `m`).
4. `hooks/useQuizEngine.ts` *(Chỉnh sửa)*: Tích hợp `useQuestTimer`, xử lý auto-submit khi hết giờ, truyền `totalTimeSeconds` cho Perfect Mode.
5. `app/quest/[testId]/page.tsx` *(Chỉnh sửa)*: Render `QuestTimer` trên thanh Header, kết nối sự kiện hết giờ.
6. `components/quest/QuestTrainSummary.tsx` & Result views *(Chỉnh sửa)*: Hiển thị `totalTimeSeconds` cho Perfect Mode.
7. `app/api/grade/route.ts` *(Chỉnh sửa)*: Bổ sung logic kiểm tra deadline + 5s grace period ở server.
8. `components/quests/QuestCard.tsx`, `components/admin/tests/AdminTestCard.tsx`, `components/educator/EducatorTestCard.tsx` *(Chỉnh sửa)*: Áp dụng `formatTestDuration`.

---

## 4. Kế hoạch Kiểm thử & Bằng chứng Nghiệm thu
1. **Kiểm thử Countdown & Refresh Test Mode**: Tạo bài thi Test Mode, ghi nhận countdown đếm chuẩn, refresh trang kiểm tra đồng hồ giữ nguyên thời gian thực.
2. **Kiểm thử Cảnh báo dưới 2 phút**: Test trường hợp thời gian còn dưới 120 giây -> xác minh badge màu đỏ nhấp nháy.
3. **Kiểm thử Auto-Submit khi hết giờ**: Giả lập timer về 0 -> kiểm tra log Network tự động gửi request nộp bài thành công.
4. **Kiểm thử Server Deadline Rejection**: Gửi request submit sau hạn chót + 5 giây -> xác nhận server từ chối `400`.
5. **Kiểm thử Perfect Mode Stopwatch**: Chạy bài thi Perfect, reset sai 1 lần -> xác nhận stopwatch tiếp tục đếm cộng dồn và lưu `totalTimeSeconds`.
6. **Kiểm thử Nhãn i18n**: Kiểm tra hiển thị thẻ đề thi ở 2 ngôn ngữ `vi` ("45 phút") và `en` ("45m").
