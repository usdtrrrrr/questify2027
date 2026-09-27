# Implementation Plan: Khắc Phục Lỗi Lặp Request PATCH Cập Nhật Attempt

## 1. Kết Quả Điều Tra & Nguyên Nhân Gốc Rễ

Endpoint trả về `{"success": true, "message": "Attempt updated successfully"}` chính là:
`PATCH /api/quest/attempts/[attemptId]` (được định nghĩa trong `app/api/quest/attempts/[attemptId]/route.ts`).

Qua điều tra mã nguồn trong `hooks/useQuizEngine.ts`, phát hiện **3 nguyên nhân chính** dẫn đến việc 3-4 request PATCH bị bắn liên tiếp cho cùng 1 tương tác người dùng:

1. **Trùng lặp giữa `useEffect` auto-save và hàm `handleNext`**:
   - Trong `handleNext` (ở cả chế độ `train` và `perfect`), khi làm đến câu cuối cùng, code tự gọi thủ công `fetch('/api/quest/attempts/${currentAttemptId}', { method: 'PATCH', body: JSON.stringify({ status: 'completed' }) })`.
   - Ngay sau đó gọi `setTrainFinished(true)`.
   - Việc `trainFinished` thay đổi kích hoạt tiếp `useEffect` hoàn thành (dòng 304), dẫn đến bắn thêm 1 request PATCH nữa với cùng nội dung `{ status: 'completed', answers }`.

2. **`useEffect` auto-save thiếu Guard so sánh nội dung (`lastSavedAnswersRef`)**:
   - `useEffect` auto-save phụ thuộc vào state `answers`. Khi người dùng chọn đáp án hoặc tương tác với câu hỏi nhiều thành phần (matching, multiple choice, text input), mỗi thay đổi nhỏ tạo ra tham chiếu object `answers` mới.
   - Không có cơ chế so sánh dữ liệu thực tế đã lưu (`JSON.stringify(answers)`), khiến timer debounce bị kích hoạt liên tục và gửi dữ liệu ngay cả khi nội dung đáp án không thực sự thay đổi.

3. **Dependency `answers` nằm trong effect đánh dấu `completed`**:
   - `useEffect` hoàn thành có `answers` trong dependency array `[trainFinished, currentAttemptId, activeMode, answers]`. Do đó, nếu sau khi kết thúc mà bất kỳ re-render hay cập nhật nào xảy ra đối với `answers`, nó lại tiếp tục bắn thêm request PATCH.

---

## 2. Kế Hoạch Khắc Phục (Fix Strategy)

1. **Thêm `lastSavedAnswersRef` & `completedAttemptRef` (Guard chống gọi thừa)**:
   - Sử dụng `useRef<string>('')` để lưu chuỗi JSON của `answers` đã lưu thành công lên server.
   - Chỉ kích hoạt debounce lưu nháp khi `JSON.stringify(answers) !== lastSavedAnswersRef.current`.
   - Sử dụng `useRef<string | null>(null)` để đảm bảo mỗi `attemptId` chỉ được gửi PATCH đánh dấu `completed` duy nhất **1 lần**.

2. **Dọn dẹp các lệnh gọi PATCH thủ công trùng lặp trong `handleNext`**:
   - Xóa bỏ các lệnh gọi `fetch('/api/quest/attempts/...', { method: 'PATCH' })` phân tán bên trong `handleNext` của mode `train` và `perfect`.
   - Gom toàn bộ việc cập nhật trạng thái hoàn thành vào 1 effect duy nhất có guard chặt chẽ.

3. **Tối ưu hóa Debounce**:
   - Debounce lưu nháp 800ms – 1000ms khi người dùng đang làm bài (chế độ `test`).
   - Hủy ngay lập tức các timer đang chờ khi người dùng submit bài hoặc hoàn thành bài thi.

---

## 3. Bằng Chứng & Đoạn Mã Trước / Sau Khi Fix

### Trước khi Fix (`hooks/useQuizEngine.ts`):
```typescript
// ❌ Effect 1: Auto-save không so sánh dữ liệu thực tế
useEffect(() => {
  if (!currentAttemptId || Object.keys(answers).length === 0 || trainFinished) return;
  if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
  saveTimeoutRef.current = setTimeout(() => {
    fetch(`/api/quest/attempts/${encodeURIComponent(currentAttemptId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers })
    });
  }, 600);
}, [answers, currentAttemptId, trainFinished]);

// ❌ Effect 2: Chứa dependency answers nên bị trigger lặp lại
useEffect(() => {
  if (!trainFinished || !currentAttemptId || (activeMode !== 'train' && activeMode !== 'perfect')) return;
  fetch(`/api/quest/attempts/${encodeURIComponent(currentAttemptId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'completed', answers })
  });
}, [trainFinished, currentAttemptId, activeMode, answers]);

// ❌ handleNext: Tự gọi fetch trùng lặp thêm lần nữa
if (currentIndex === questions.length - 1) {
  if (currentAttemptId) {
    fetch(`/api/quest/attempts/${currentAttemptId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'completed' })
    });
  }
  setTrainFinished(true);
}
```

### Sau khi Fix:
```typescript
// ✅ Chuẩn hóa: Dùng Ref chống trùng lặp dữ liệu và chỉ hoàn thành 1 lần duy nhất
const lastSavedAnswersRef = useRef<string>('');
const completedAttemptRef = useRef<string | null>(null);

// ✅ Effect 1: Chỉ auto-save khi nội dung câu trả lời thực sự khác với lần lưu trước
useEffect(() => {
  if (!currentAttemptId || Object.keys(answers).length === 0 || trainFinished) return;
  const serialized = JSON.stringify(answers);
  if (serialized === lastSavedAnswersRef.current) return;

  if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
  saveTimeoutRef.current = setTimeout(() => {
    fetch(`/api/quest/attempts/${encodeURIComponent(currentAttemptId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers })
    }).then(res => {
      if (res.ok) lastSavedAnswersRef.current = serialized;
    }).catch(err => {
      console.error('Failed to autosave intermediate answers:', err);
    });
  }, 800);

  return () => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
  };
}, [answers, currentAttemptId, trainFinished]);

// ✅ Effect 2: Chỉ chạy đúng 1 lần khi kết thúc bài luyện tập / perfect
useEffect(() => {
  if (!trainFinished || !currentAttemptId || (activeMode !== 'train' && activeMode !== 'perfect')) return;
  if (completedAttemptRef.current === currentAttemptId) return;
  completedAttemptRef.current = currentAttemptId;

  if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

  fetch(`/api/quest/attempts/${encodeURIComponent(currentAttemptId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'completed', answers })
  }).then(res => {
    if (res.ok) lastSavedAnswersRef.current = JSON.stringify(answers);
  }).catch(err => {
    console.error('Failed to mark attempt as completed:', err);
  });
}, [trainFinished, currentAttemptId, activeMode]);
```

---

## 4. Kế Hoạch Kiểm Tra
1. **Kiểm tra TypeScript & Linter**: Xác nhận không có lỗi type hoặc lint.
2. **Kiểm tra Network Request**:
   - Khi chọn đáp án hoặc thay đổi lựa chọn: Chỉ có tối đa 1 request debounced sau khi người dùng dừng thao tác.
   - Khi hoàn thành bài: Chỉ có chính xác 1 request PATCH `status: 'completed'`.
