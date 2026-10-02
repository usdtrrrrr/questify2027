# Kế Hoạch Triển Khai: Tối Ưu Quyền Truy Cập (checkTestAccessAsync), Rate Limit Passcode & Luồng Khách (Guest Mode)

Tài liệu này xác định kiến trúc và các bước thực hiện chi tiết nhằm tối ưu thứ tự kiểm tra quyền truy cập bài thi, thiết lập cơ chế khóa bảo vệ mã passcode chống dò quét (Brute Force Rate-limiting), hỗ trợ chế độ xem trước (Preview) cho Admin/Giáo viên, và xây dựng luồng làm bài dành cho Khách (Guest) không cần đăng nhập với các ràng buộc bảo mật.

---

## 1. Tổng Quan & Kiến Trúc Kiểm Tra Quyền Truy Cập (Part 1)

### Thứ tự đánh giá quyền (Access Evaluation Hierarchy)

Hàm `checkTestAccessAsync` sẽ được tái cấu trúc theo thứ tự nghiêm ngặt sau:

```
┌─────────────────────────────────────────────────────────────┐
│ 1. Trạng Thái Live / Xuất Bản (?preview=true cho Admin)      │
│    - Nếu Test chưa Live (is_published: false):             │
│      + Chỉ Admin / Creator kèm preview=true mới được vào    │
│      + Người dùng thường / Học sinh -> Bị chặn ngay lập tức │
└──────────────────────────────┬──────────────────────────────┘
                               │ (Đã Live hoặc Admin Preview)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. Quyền Sở Hữu (Admin & Creator)                           │
│    - Admin hệ thống hoặc Creator (createdBy / creatorEmail)  │
│      -> Toàn quyền truy cập ngay lập tức                    │
└──────────────────────────────┬──────────────────────────────┘
                               │ (Không phải Creator/Admin)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. Danh Sách Chỉ Định (allowedUsers)                        │
│    - Kiểm tra userId / userEmail / username                 │
│      -> Cho phép nếu có trong danh sách                     │
└──────────────────────────────┬──────────────────────────────┘
                               │ (Không thuộc allowedUsers)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. Nhóm / Lớp Học (allowedGroupIds / allowedGroups)         │
│    - Kiểm tra danh sách lớp / nhóm của học sinh             │
│      -> Cho phép nếu khớp nhóm được phân quyền              │
└──────────────────────────────┬──────────────────────────────┘
                               │ (Không thuộc nhóm phân quyền)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. Mã Truy Cập (Access Code / Passcode) + RATE LIMIT        │
│    - Khóa IP + testId nếu nhập sai quá 5 lần (Lock 60s)     │
│    - Kiểm tra mã hợp lệ & thời hạn sử dụng                  │
└──────────────────────────────┬──────────────────────────────┘
                               │ (Không có passcode hợp lệ)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ 6. Công Khai (Public Access)                                │
│    - visibility === 'public' / accessControl === 'public'   │
└─────────────────────────────────────────────────────────────┘
```

### Cơ chế Rate-Limiting cho Passcode
- **Key định danh**: `rate_limit:${clientIp}:${testId}`.
- **Quy tắc**:
  - Tối đa **5 lần nhập sai** liên tiếp.
  - Khi vượt ngưỡng 5 lần: Khóa tạm thời **60 giây**.
  - Nếu tiếp tục sai sau khi hết hạn khóa: Tăng thời gian phạt theo cấp số nhân (120s, 300s).
  - Khi nhập đúng: Reset bộ đếm số lần sai về 0.
- **Lưu trữ**: Bảng bộ nhớ đệm `passcode_rate_limits` có TTL tự động giải phóng tài nguyên.

---

## 2. Kiến Trúc Luồng Khách (Guest Mode Flow - Part 2)

```
                       ┌───────────────────────┐
                       │ Người dùng chưa Login │
                       │ vào Test Public/Code  │
                       └───────────┬───────────┘
                                   │
                                   ▼
                       ┌───────────────────────┐
                       │ Form Bắt Buộc Nhập Tên│
                       │ (Guest Identification)│
                       └───────────┬───────────┘
                                   │
                                   ▼
                       ┌───────────────────────┐
                       │ Sinh guestSessionId   │
                       │ (Random Secure Cookie)│
                       └───────────┬───────────┘
                                   │
                    ┌──────────────┴──────────────┐
                    │                             │
                    ▼                             ▼
        [ Train / Perfect Mode ]          [ Test Mode (Chính Thức) ]
                    │                             │
                    ▼                             ▼
        ┌───────────────────────┐     ┌───────────────────────┐
        │ Cho phép làm bài      │     │ Chặn truy cập (403)   │
        │ Lưu isGuest: true     │     │ Bắt buộc đăng nhập    │
        │ Tên: guestName        │     │ Thông báo lý do rõ    │
        └───────────────────────┘     └───────────────────────┘
```

### Các thành phần kỹ thuật của Guest Mode:
1. **Modal/Form định danh khách**:
   - Hiển thị pop-up yêu cầu khách nhập họ và tên trước khi bắt đầu bài thi.
   - Lưu tên vào `localStorage` và sinh `guestSessionId` qua cookie HttpOnly / crypto token ngẫu nhiên.
2. **Attempt của khách (`attempts`)**:
   - `isGuest: true`
   - `guestName: "Nguyễn Văn A"`
   - `guestSessionId: "guest_..."`
   - `userId: null`
3. **Phân quyền chế độ thi**:
   - **Train Mode** & **Perfect Mode**: Cho phép khách tham gia thực hành.
   - **Test Mode**: Chặn khách kèm thông báo: *"Chế độ Thi Thử (Test Mode) yêu cầu đăng nhập để đảm bảo tính xác thực và lưu kết quả vào hồ sơ học tập."*
4. **Báo cáo & Analytics**:
   - Gắn nhãn `[GUEST]` trong bảng kết quả quản trị viên.
   - Bộ lọc riêng biệt giữa tài khoản chính thức và khách, không làm sai lệch xếp hạng lớp học.

---

## 3. Kế Hoạch Thực Hiện Chi Tiết

1. **Part 1.1**: Cập nhật `lib/repository/test-repository.ts` tái cấu trúc hàm `checkTestAccessAsync` theo 6 tầng kiểm tra và tích hợp tham số `preview=true`.
2. **Part 1.2**: Xây dựng module `lib/rate-limiter.ts` quản lý bộ đếm passcode và xử lý thời gian khóa theo IP + testId.
3. **Part 2.1**: Cập nhật API `/api/quest/start` và `/api/grade` hỗ trợ session khách, kiểm tra cấm Test Mode đối với guest.
4. **Part 2.2**: Bổ sung giao diện `GuestNameModal.tsx` trên trang Quest và các bản dịch song ngữ EN/VI theo đúng RULES.md.
5. **Part 2.3**: Cập nhật trang quản trị và kết quả hiển thị nhãn Guest.
6. **Kiểm thử & Bằng chứng**:
   - Chạy test tự động 6 lần nhập sai passcode để chứng minh kích hoạt khóa 60s.
   - Chạy test guest tạo attempt Train mode thành công và bị chặn tại Test mode.
