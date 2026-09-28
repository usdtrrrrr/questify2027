# Implementation Plan: Bổ sung excludeFlagged vào AdminResultsFilter & Sửa Lỗi Build

## 1. Mục tiêu & Nguyên nhân
- **Nguyên nhân lỗi build**:
  - Tại `lib/repository/results-repository.ts:603`, code kiểm tra `if (filter?.excludeFlagged !== false)`.
  - Tuy nhiên, interface `AdminResultsFilter` (tại `lib/repository/results-repository.ts:70`) chưa khai báo trường `excludeFlagged?: boolean`.
  - TypeScript compiler báo lỗi property `excludeFlagged` does not exist on type `AdminResultsFilter`.
- **Yêu cầu**:
  - Bổ sung `excludeFlagged?: boolean` vào `AdminResultsFilter`.
  - Giữ mặc định loại bỏ attempt flagged, chỉ khi truyền `excludeFlagged: false` mới hiển thị.
  - Hỗ trợ tham số `excludeFlagged` tại `app/api/admin/results/route.ts` (khi admin truyền `?excludeFlagged=false`).
  - Grep kiểm tra mọi nơi khác sử dụng `excludeFlagged` và `isOfficial` để đảm bảo type khớp, không còn lỗi tương tự.
  - Không thay đổi logic khác.
  - Bằng chứng: paste `npm run build` output sạch 0 lỗi, và kết quả grep.

---

## 2. Các bước triển khai chi tiết

### Bước 1: Cập nhật `AdminResultsFilter` trong `lib/repository/results-repository.ts`
- Thêm thuộc tính `excludeFlagged?: boolean;` vào `interface AdminResultsFilter`.
- Đảm bảo logic truy vấn tại line 603 giữ nguyên:
  ```typescript
  if (filter?.excludeFlagged !== false) {
    resultsQuery.flagged = { $ne: true };
    resultsQuery.isOfficial = { $ne: false };
  }
  ```

### Bước 2: Cập nhật endpoint `app/api/admin/results/route.ts`
- Đọc tham số `searchParams.get('excludeFlagged')`:
  ```typescript
  const excludeFlaggedParam = searchParams.get('excludeFlagged');
  const excludeFlagged = excludeFlaggedParam !== null ? excludeFlaggedParam !== 'false' : undefined;
  ```
- Truyền `excludeFlagged` vào đối tượng filter của `listResultsAdmin`.

### Bước 3: Rà soát toàn bộ dự án qua Grep
- Chạy grep kiểm tra `excludeFlagged` và `isOfficial` trên toàn bộ codebase để đảm bảo tính nhất quán về kiểu dữ liệu.

### Bước 4: Kiểm tra & Xác thực Build (Literal Evidence)
- Chạy `npm run build` xác nhận không còn lỗi type hay compile error nào (0 lỗi).
- Cung cấp kết quả output thật của `npm run build` và kết quả grep.
