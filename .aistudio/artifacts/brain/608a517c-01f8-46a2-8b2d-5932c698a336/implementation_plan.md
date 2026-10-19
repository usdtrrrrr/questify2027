# Nâng Cấp Toàn Diện Trang Cài Đặt Hệ Thống (i18n, Khung Điều Hướng & Tinh Chỉnh Nghiệp Vụ)

Bản kế hoạch này hợp nhất ba giai đoạn nâng cấp trang Cài đặt Hệ thống của Questify: chuyển đổi toàn bộ chuỗi văn bản sang hệ thống đa ngôn ngữ (`vi` / `en`), tái cấu trúc bố cục sang khung điều hướng dọc kèm thanh lưu nổi theo dõi thay đổi toàn trang, và hoàn thiện chi tiết nghiệp vụ của 5 phân mục cùng phần chân trang (Footer) toàn cục.

---

### Quyết Định Đã Xác Nhận Từ Người Dùng

> [!IMPORTANT]
> Các quyết định dưới đây đã được xác nhận trực tiếp và sẽ được áp dụng chính xác khi triển khai:

- **Hộp thoại xác nhận khi chuyển mục có thay đổi chưa lưu**: Cung cấp hai lựa chọn rõ ràng là **Bỏ thay đổi để chuyển mục** (khôi phục về trạng thái đã lưu gần nhất và chuyển sang mục mới) hoặc **Ở lại** (tiếp tục chỉnh sửa ở mục hiện tại).
- **Kiểm tra tùy chọn Guest Quest Practice & Public Self-Registration**: Báo cáo chi tiết kết quả kiểm tra bằng `grep` trên mã nguồn thực tế, giữ nguyên hành vi làm bài hiện tại của khách mà không tự ý thay đổi luồng API làm bài.
- **Xác nhận khi bật Chế độ Bảo trì**: Hiển thị hộp thoại xác nhận (`ModalShell`) cả khi người quản trị gạt công tắc bật bảo trì trực tiếp lẫn khi bấm vào một trong các nút mẫu cài sẵn (vì các nút mẫu này cũng kích hoạt trạng thái bảo trì).

---

### 1. Tổng Quan & Mục Tiêu Cốt Lõi

- **Chức năng chính**: Cung cấp bảng điều khiển cấu hình hệ thống hoàn chỉnh bằng tiếng Việt và tiếng Anh, giao diện hai cột hiện đại (thanh mục dọc bên trái trên máy tính, thanh chip cuộn ngang trên thiết bị di động), cơ chế bảo vệ dữ liệu đang sửa (thanh lưu nổi ở đáy và cảnh báo khi chuyển mục), cùng các cải tiến hiển thị và đồng bộ dữ liệu thực tế cho từng mục cài đặt.
- **Đối tượng sử dụng**: Quản trị viên hệ thống (Administrators) vận hành nền tảng thi và đánh giá kỹ năng số.
- **Giá trị mang lại**: Loại bỏ hoàn toàn chữ cứng tiếng Anh, tối ưu không gian màn hình bằng việc bỏ thẻ tiêu đề lớn dư thừa, ngăn ngừa mất mát cấu hình do chuyển tab nhầm, giảm độ chói thị giác cho thông báo khẩn cấp, và đồng bộ tức thời thông tin thương hiệu xuống chân trang toàn hệ thống.

---

### 2. Trải Nghiệm Người Dùng & Thiết Kế Giao Diện

- **Luồng Tương Tác Chính**:
  1. **Điều hướng phân mục**: Trên màn hình lớn, quản trị viên chọn giữa 5 mục (*Bảo trì*, *Thông báo*, *Đăng ký & Truy cập*, *Mặc định bài thi*, *Thương hiệu*) qua thanh danh mục dọc bên trái có chỉ báo trạng thái hoạt động. Trên màn hình nhỏ (mobile), danh mục hiển thị dạng dải chip cuộn ngang mượt mà.
  2. **Theo dõi thay đổi & Thanh lưu nổi**: Ngay khi bất kỳ trường nào khác với bản gốc đã lưu từ máy chủ, thanh công cụ nổi sẽ trượt lên từ đáy màn hình (hiệu ứng chuyển động 250ms, tự động tắt hiệu ứng nếu thiết bị bật `prefers-reduced-motion`). Thanh nổi gồm nút **Hoàn tác** (khôi phục dữ liệu về bản đã lưu) và **Lưu thay đổi**.
  3. **Bảo vệ khi chuyển mục**: Nếu đang có thay đổi chưa lưu mà người dùng bấm sang mục khác, hộp thoại xác nhận (`ModalShell`) sẽ xuất hiện để hỏi người dùng muốn **Ở lại** hay **Bỏ thay đổi để chuyển mục**.
  4. **Thông báo toàn hệ thống**: Khung xem trước trực tiếp (Live Preview) phản ánh tức thời tiêu đề, nội dung, nhãn nút và đường dẫn đang gõ. Khi chọn loại **Khẩn cấp (Alert)**, khung xem trước và thanh thông báo dùng nền hồng/đỏ nhạt (`bg-rose-50`, viền `border-rose-200`, chữ `text-rose-900`) đảm bảo độ tương phản cao mà không gây chói mắt như nền đỏ đặc cũ.
  5. **Chế độ Bảo trì**: Khi công tắc bảo trì đang tắt và quản trị viên gạt bật (hoặc bấm một trong 3 mẫu bảo trì nhanh), hệ thống mở hộp thoại xác nhận nêu rõ tác động đối với học sinh và khách trước khi áp dụng trạng thái bật. Khi tắt bảo trì thì thực hiện ngay không cần hỏi lại.
  6. **Mặc định bài thi**: Thanh trượt ngưỡng điểm đạt mặc định (`min = 10%`, `max = 100%`) được căn chỉnh lại các mốc nhãn bên dưới theo đúng tỷ lệ vị trí thực tế trên thanh trượt (`10%` ở đầu trái, `50%` tại vị trí `44.4%`, `70%` tại vị trí `66.7%`, và `100%` ở đầu phải) hoặc chia mốc chuẩn xác để con chạy luôn khớp với nhãn phần trăm bên dưới.
  7. **Đăng ký & Truy cập**: Do hệ thống xác thực hiện tại đăng nhập bằng tên tài khoản (`username`) hoặc mã học sinh + PIN chứ không đăng nhập bằng email, mục giới hạn tên miền email (`Allowed Email Domains`) được ẩn khỏi giao diện để tránh gây hiểu nhầm cho quản trị viên.
  8. **Thương hiệu & Chân trang (Footer)**: Phần chân trang toàn cục đọc trực tiếp tên thương hiệu (`siteName`), khẩu hiệu (`siteTagline`) và dòng bản quyền (`footerText`) từ cấu hình hệ thống; khi quản trị viên lưu cài đặt mới, bộ nhớ đệm cấu hình sẽ làm mới để chân trang cập nhật ngay lập tức.

- **Định Hướng Thẩm Mỹ & Bố Cục**:
  - *Phong cách*: Bảng điều khiển SaaS chuẩn mực, bề mặt phẳng sắc nét với viền mảnh `1px`, phân cấp thị giác rõ ràng và sử dụng số liệu dạng `tabular-nums` cho các chỉ số phần trăm/thời gian.
  - *Chuyển động & Trợ năng*: Mọi công tắc gạt (toggle switch) và thanh lưu nổi ở đáy sử dụng chuyển động mượt `duration-200` / `duration-300 ease-out` kèm `motion-reduce:transition-none` để tôn trọng thiết lập `prefers-reduced-motion` của hệ điều hành.

---

### 3. Các Quyết Định Sản Phẩm & Đánh Đổi Kỹ Thuật

- **Quyết định 1: So sánh trạng thái thay đổi (Dirty State) toàn trang**
  - *Cách tiếp cận*: Lưu một bản chụp chuẩn (`savedSettings`) mỗi khi tải dữ liệu từ máy chủ hoặc sau khi lưu thành công, và so sánh sâu (deep comparison) với trạng thái đang chỉnh sửa (`settings`).
  - *Lý do*: Đảm bảo thanh lưu nổi chỉ xuất hiện khi thực sự có điểm khác biệt; nếu người dùng sửa một trường rồi trả lại giá trị cũ, thanh lưu nổi sẽ tự động ẩn đi chính xác.
- **Quyết định 2: Căn chỉnh nhãn mốc trên thanh trượt ngưỡng điểm đạt (`10%` – `100%`)**
  - *Cách tiếp cận*: Định vị các nhãn mốc (`10%`, `50%`, `70%`, `100%`) theo đúng tọa độ phần trăm thực tế trên dải `10..100` (`(val - 10) / 90 * 100%`) thay vì dùng `flex justify-between` chia đều khoảng cách.
  - *Lý do*: Trước đây `flex justify-between` đặt 4 nhãn cách đều nhau (`0%`, `33.3%`, `66.7%`, `100%` chiều rộng), khiến khi kéo thanh trượt đến `50%` (nằm ở `44.4%` chiều rộng) con chạy bị lệch hẳn so với chữ `50%`. Định vị theo tỷ lệ thực giúp vị trí con chạy khớp tuyệt đối với nhãn hiển thị.
- **Quyết định 3: Đồng bộ tức thời cấu hình Thương hiệu với Footer**
  - *Cách tiếp cận*: Kết nối component chân trang với store cấu hình chung (`useSiteConfig`) và gọi làm mới (`refetch`) ngay sau khi trang Cài đặt lưu thành công.
  - *Lý do*: Tận dụng cơ chế `useSyncExternalStore` sẵn có mà không tạo thêm truy vấn mạng trùng lặp, đồng thời giúp quản trị viên thấy ngay tên hệ thống và dòng bản quyền mới ở chân trang sau khi bấm Lưu.

---

### 4. Kiến Trúc Kỹ Thuật & Luồng Dữ Liệu

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                        Khung Trang Cài Đặt Hệ Thống                          │
│        (Quản lý: settings, savedSettings, isDirty, activeTab, saving)        │
└───────────────┬──────────────────────────────────────────────┬───────────────┘
                │                                              │
                ▼                                              ▼
┌───────────────────────────────┐              ┌───────────────────────────────┐
│   Thanh Điều Hướng Phân Mục   │              │    Khung Nội Dung Phân Mục    │
│  • Desktop: Cột dọc bên trái  │              │  1. Mục Bảo Trì               │
│  • Mobile: Thanh chip ngang   │              │     └─► Hộp Xác Nhận Bảo Trì  │
│  • Kiểm tra isDirty khi bấm   │              │  2. Mục Thông Báo Toàn Cục    │
└───────────────┬───────────────┘              │     └─► Xem Trước (Nền Nhạt)  │
                │                              │  3. Mục Đăng Ký & Truy Cập    │
                ▼                              │     └─► Ẩn Email Domains      │
┌───────────────────────────────┐              │  4. Mục Mặc Định Bài Thi      │
│  Hộp Xác Nhận Chuyển Phân Mục │              │     └─► Thanh Trượt Khớp Mốc  │
│  • Ở lại chỉnh sửa            │              │  5. Mục Thương Hiệu           │
│  • Bỏ thay đổi & Chuyển mục   │              └───────────────┬───────────────┘
└───────────────────────────────┘                              │
                                                               ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                 Thanh Lưu Nổi Đáy Màn Hình (Khi isDirty = true)              │
│             [ Hoàn tác (Khôi phục savedSettings) ]   [ Lưu thay đổi ]        │
└──────────────────────────────────────────────┬───────────────────────────────┘
                                               │
                                               ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│              Store Cấu Hình Toàn Cục (useSiteConfig) ──► Chân Trang (Footer) │
│                     Cập nhật siteName, siteTagline, footerText               │
└──────────────────────────────────────────────────────────────────────────────┘
```

- **Ánh xạ trạng thái và tương tác**:
  - **Từ điển Đa ngôn ngữ (`vi` & `en`)**: Bổ sung nhánh cấu trúc lồng nhau đầy đủ cho toàn bộ 5 phân mục, trạng thái, nút hành động, nhãn, gợi ý ô nhập (placeholder), chú thích (tooltip), thông báo thành công/lỗi và các hộp thoại xác nhận.
  - **Kiểm toán `allowRegistration` & `allowGuestPractice`**:
    - `allowRegistration` (*Public Self-Registration*): Được đọc và kiểm tra chặn ở API đăng ký tài khoản (`POST /api/auth/signup`), trả về mã lỗi `403` khi bị tắt.
    - `allowGuestPractice` (*Guest Quest Practice*): Hiện chỉ được lưu trữ và trả về qua API cấu hình chung, chưa có lệnh đọc kiểm tra trong API khởi tạo lượt làm bài. Báo cáo kèm kết quả `grep` nguyên văn theo đúng yêu cầu.
