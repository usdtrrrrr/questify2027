# Mobile-First Responsive Optimization Plan for Questify

Comprehensive responsive architecture and UI transformation ensuring optimal ergonomic experience, readable layouts, and fluid performance across smartphone viewports (375px–430px) for all Questify pages.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following user preferences were confirmed during Phase 1 interactive clarification and govern the mobile layout architecture:

- **Confirmed Scope**: Toàn bộ các phân hệ trong hệ thống Questify (Educator Analytics & Test Management, Student Quest Taking, Public Quests Directory, Profile & Admin Consoles).
- **Confirmed Data Table Strategy**: Chuyển đổi toàn bộ các bảng dữ liệu phức tạp (Question Analytics Table, Submissions Log, Question Bank Tables) sang **Dạng Thẻ Di Động Xếp Dọc (Mobile Cards)** trên màn hình nhỏ (< 768px), thay vì ép thanh cuộn ngang gây mỏi mắt.
- **Confirmed Filter & Action Bar Strategy**: Thanh tác vụ trên cùng và bộ lọc tìm kiếm sẽ được xếp chồng dọc tự nhiên, các bộ lọc đa tiêu chí được tinh giản vào nút bộ lọc popover / sheet trượt tiện lợi với vùng bấm tối thiểu 44px.

---

## 1. Overview & Core Concept

- **What It Does**: Nâng cấp toàn diện giao diện Questify từ desktop-centric sang mô hình **Responsive Adaptive Layout**, giúp toàn bộ người dùng (học sinh làm bài thi trên điện thoại, giảng viên theo dõi thống kê và duyệt câu hỏi khi di chuyển, quản trị viên kiểm tra hệ thống) có trải nghiệm mượt mà, không bị tràn màn hình, không bị che khuất nút bấm hoặc kẹt chữ.
- **Target Audience & Context**:
  - *Học sinh (Students)*: Làm bài tập, luyện thi trắc nghiệm và tương tác các dạng câu hỏi đặc thù (Matrix Choice, Matching, Ordering, Hotspot) trên điện thoại di động (iOS Safari / Android Chrome) với một tay.
  - *Giảng viên (Educators)*: Xem nhanh thống kê hiệu suất bài thi (Test Statistics & Analytics), rà soát tỷ lệ làm sai theo từng câu hỏi, duyệt kết quả học sinh mọi lúc mọi nơi.
  - *Quản trị viên (Admins)*: Kiểm tra bảng điều khiển, người dùng và ngân hàng đề thi trên thiết bị cầm tay.
- **Key Value**: Loại bỏ 100% tình trạng vỡ layout (horizontal overflow, text clipping, sticky footer che khuất nội dung), mang lại giao diện di động chuẩn mực chuẩn WCAG AA và ergonomic touch target $\ge 44\text{px}$.

---

## 2. User Experience & Visual Design

### Key User Flows & Screen Transformations

```
DESKTOP (>= 1024px)                     MOBILE (< 768px)
┌────────────────────────────────┐      ┌─────────────────────────┐
│ Header: Breadcrumb + 3 Actions │      │ [Logo]         [Menu ☰] │
├─────────────────┬──────────────┤      ├─────────────────────────┤
│ Left Card (2/3) │ Right (1/3)  │      │ Stacked Card 1 (100%)   │
│ Score Dist      │ Blueprint    │      ├─────────────────────────┤
├─────────────────┴──────────────┤      │ Stacked Card 2 (100%)   │
│ Dense Data Table (7 columns)   │  ──> ├─────────────────────────┤
│ [Q#][Text][Type][Err%][TopErr] │      │ Search & Filter (Full W)│
│                                │      ├─────────────────────────┤
│                                │      │ Mobile Card Item 1      │
│                                │      │ [Type Badge] [Err Rate] │
│                                │      │ Question Summary Text   │
│                                │      │ Top Errors: Expandable  │
│                                │      ├─────────────────────────┤
│                                │      │ Mobile Card Item 2      │
└────────────────────────────────┘      └─────────────────────────┘
```

1. **Top Bar & Navigation Experience**:
   - *Desktop*: Thanh điều hướng ngang đầy đủ với link và avatar.
   - *Mobile*: Thanh top bar cố định cao 56px (`sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b`), gồm logo Questify, tiêu đề ngữ cảnh rút gọn (`truncate max-w-[180px]`) và nút hamburger mở drawer trượt mượt mà.
2. **Educator Test Analytics (`TestStatisticsView` & `QuestionAnalyticsTable`)**:
   - *Top Action Bar*: Các nút "Share Quest", "Preview Mode", "Copy Link" tự động dàn hàng full-width, nút bấm có chiều cao $44\text{px}$ tiện bấm bằng ngón tay cái.
   - *Score Distribution & Assessment Blueprint Grid*: Chuyển từ `lg:grid-cols-3` sang xếp chồng 1 cột (`grid-cols-1`). 4 khối phân vị điểm hiển thị thành lưới $2 \times 2$ thoáng đãng.
   - *Question Error Analytics*: Trên mobile, chuyển bảng dữ liệu 7 cột thành danh sách thẻ câu hỏi di động (`Mobile Question Error Card`):
     - Dòng 1: Mã câu hỏi, nhãn loại câu, tỷ lệ sai hiển thị dạng thanh tiến trình nhỏ.
     - Dòng 2: Nội dung tóm tắt câu hỏi (tối đa 2 dòng kèm nút bấm mở rộng "Xem thêm").
     - Dòng 3: Top 3 đáp án sai / mệnh đề sai phổ biến nhất được xếp dọc rõ ràng với số lượt học sinh chọn sai.
   - *Student Submissions Log Table*: Chuyển thành thẻ học sinh ngắn gọn gồm Tên, Ngày giờ nộp, Trạng thái Đạt/Không đạt, Điểm số to rõ, và nút xem chi tiết bài làm.
3. **Student Quest Interface (`/quest/[id]`)**:
   - *Vùng câu hỏi*: Tự động co giãn theo chiều dọc, câu hỏi nhiều đáp án hiển thị nút chọn với khoảng cách padding `py-3 px-4` đạt chuẩn ngón tay cái $\ge 44\text{px}$.
   - *Các loại câu hỏi đặc thù trên mobile*:
     - **Matrix Choice**: Mỗi mệnh đề hiển thị thành 1 khối thẻ nhỏ độc lập với 2 nút bấm chuyển đổi "Đúng" / "Sai" rõ ràng, không bị ép thành bảng ma trận cột ngang bị co rúm chữ.
     - **Ordering**: Nút kéo thả kèm nút mũi tên Lên/Xuống bổ trợ để học sinh dễ điều chỉnh thứ tự bằng 1 chạm mà không lo trượt tay.
     - **Matching**: Hiển thị dạng danh sách ghép cặp 2 bước chạm (chạm chọn vế trái -> chạm chọn vế phải).
   - *Bottom Action Bar*: Nút "Câu trước", "Câu tiếp theo" và "Nộp bài" ghim cố định ở đáy màn hình với `pb-safe`, chiều cao thanh ghim $\le 64\text{px}$ (đảm bảo không vượt quá 15% chiều cao viewport theo quy tắc thiết kế di động).

### Visual Identity, Typography & Touch Standards

- **Touch Hitbox Discipline**: Mọi nút bấm, tab chọn, ô nhập và checkbox đều có kích thước tương tác tối thiểu **$44 \times 44\text{px}$**.
- **Ergonomic Thumb Zones**:
  - *Vùng tiếp cận tự nhiên (Bottom 40%)*: Nút chuyển câu, nút nộp bài, phân trang, các nút thao tác chính.
  - *Vùng nội dung (Middle 30%)*: Thân câu hỏi, danh sách lựa chọn, thẻ thống kê.
  - *Vùng trên cùng (Top 30%)*: Thanh tiến độ làm bài, đồng hồ đếm ngược, tiêu đề bài test.
- **Typography & Font Scaling**:
  - Display Title: 20px–24px font bold trên mobile (`text-xl font-black`), giảm kích thước từ 32px trên desktop để tránh rớt dòng thừa.
  - Body Text: 14px–15px với line-height 1.6 (`leading-relaxed`) đảm bảo mắt không bị mỏi khi đọc câu hỏi dài.
  - Numbers & Metrics: Sử dụng `font-mono tabular-nums` cho toàn bộ điểm số, thời gian đếm ngược và tỷ lệ %.
- **Safe Area Insets**: Bổ sung `pb-safe` và `pt-safe` cho các thiết bị có tai thỏ (iPhone notch / Dynamic Island) và thanh điều hướng ảo Android.

---

## 3. Key Product Decisions & Trade-Offs

### Decision 1: Chuyển đổi Bảng Dữ Liệu Lớn sang Mobile Cards thay vì Giữ cuộn ngang

- **Chosen Approach**: Dưới breakpoint `md` (768px), tự động ẩn thẻ `<table className="hidden md:table">` và hiển thị `<div className="md:hidden space-y-3">` với các component Mobile Card chuyên biệt.
- **Why**: Bảng cuộn ngang trên màn hình điện thoại (375px) làm mất ngữ cảnh (cột cố định chiếm gần hết màn hình, người dùng phải vuốt qua lại liên tục để xem tỷ lệ sai và đáp án sai). Mobile Card gom thông tin theo từng đối tượng trực quan, vuốt dọc tự nhiên theo hành vi lướt web trên smartphone.
- **Alternative Considered**: Giữ nguyên `overflow-x-auto` cho bảng — Bị loại vì trải nghiệm vụng về, dễ gây trượt ngang nhầm lẫn khi người dùng muốn vuốt dọc trang.

### Decision 2: Thiết kế Mobile Cards cho Matrix Choice trong màn hình làm bài của học sinh

- **Chosen Approach**: Tách từng mệnh đề thành thẻ độc lập với nút bấm trạng thái phân đoạn (Segmented Toggle: Đúng / Sai) to bản.
- **Why**: Bảng ma trận nhiều cột là "kẻ thù" lớn nhất của màn hình hẹp di động (thường gây vỡ chữ, tràn khung hoặc nút radio bị thu nhỏ li ti khó bấm). Thẻ phân đoạn đảm bảo 100% tỷ lệ bấm chính xác không cần phóng to màn hình.

### Decision 3: Gom nhóm bộ lọc và thanh tìm kiếm thành Responsive Filter Bar

- **Chosen Approach**: Thanh tìm kiếm chiếm 100% chiều rộng ở hàng đầu tiên, bên dưới là nút popover / bottom sheet "Bộ lọc" kèm số lượng điều kiện đang chọn (badge đếm).
- **Why**: Giữ khu vực đầu trang gọn gàng, chừa tối đa diện tích hiển thị nội dung thực tế.

---

## 4. Technical Architecture & Component Strategy

### System Layout & Viewport Hierarchy

```
┌──────────────────────────────────────────────────────────────┐
│                    Root Responsive Layout                    │
│           (Viewport Meta + Tailwind Responsive Theme)        │
└──────────────────────────────┬───────────────────────────────┘
                               │
       ┌───────────────────────┴───────────────────────┐
       ▼                                               ▼
┌─────────────────────────────┐         ┌─────────────────────────────┐
│    Educator / Admin Views   │         │    Student / Public Views   │
├─────────────────────────────┤         ├─────────────────────────────┤
│ • TestStatisticsView        │         │ • QuestQuestionCard         │
│   - items-start grid        │         │   - Matrix / Matching / Ord │
│   - Mobile Metrics 2x2      │         │ • QuestBottomBar (Fixed)    │
│ • QuestionAnalyticsTable    │         │ • QuestHeader & Progress    │
│   - Desktop: Table          │         │ • QuestsListClient          │
│   - Mobile: QuestionCards   │         │   - Grid 1 col (<640px)     │
│ • StudentSubmissionsLog     │         │   - Grid 2 col (640-1023px) │
│   - Desktop: Table          │         │   - Grid 3 col (>=1024px)   │
│   - Mobile: SubmissionCards │         │ • MobileNavDrawer           │
└─────────────────────────────┘         └─────────────────────────────┘
```

### Component Implementation Mapping

1. **`components/educator/QuestionAnalyticsTable.tsx`**:
   - Thêm view `<div className="md:hidden divide-y divide-gray-100">` render từng `QuestionMobileCard`.
   - Mỗi card có thanh phần trăm tỷ lệ sai thu gọn, nhãn loại câu hỏi và danh sách xếp hạng top 3 câu trả lời sai.
2. **`components/educator/TestStatisticsView.tsx`**:
   - Khối `Score Range`: chuyển từ `col-span-2 sm:col-span-1` sang hiển thị dạng thẻ ngang linh hoạt trên mobile.
   - Thẻ `Score Distribution` và `Assessment Blueprint`: tiếp tục duy trì `items-start`, trên mobile hiển thị 1 cột giãn cách `space-y-6`.
3. **`components/renderers/MatrixChoiceInput.tsx`**:
   - Thêm lớp CSS responsive: desktop hiển thị lưới bảng (`hidden md:table`), mobile hiển thị dạng khối thẻ danh sách (`md:hidden space-y-2.5`).
4. **`components/renderers/MatchingInput.tsx`**:
   - Tối ưu kích thước thẻ thuật ngữ và định nghĩa, hỗ trợ chạm 2 bước trên thiết bị cảm ứng thay vì chỉ dựa vào rê chuột.
5. **`components/quest/QuestBottomBar.tsx`**:
   - Ghim đáy màn hình với `z-30 backdrop-blur-md pb-safe`, khoảng cách nút bấm đảm bảo vừa vặn ngón cái.

---

## 5. Execution Stages & Verification Plan

1. **Giai đoạn 1: Tối ưu Phân hệ Thống kê & Phân tích Test của Giảng viên (Educator Analytics)**
   - Nâng cấp `TestStatisticsView.tsx` (Lưới chỉ số 2x2, nút tác vụ full-width trên mobile).
   - Nâng cấp `QuestionAnalyticsTable.tsx` (Chuyển đổi bảng sang Mobile Card View).
   - Nâng cấp Bảng Lịch sử Nộp bài của Học sinh (`Student Submissions Log`).
2. **Giai đoạn 2: Tối ưu Giao diện Làm bài Thi của Học sinh (Quest Taking Experience)**
   - Nâng cấp `QuestHeader`, `QuestBottomBar` và thanh điều hướng câu hỏi.
   - Nâng cấp các dạng câu hỏi đặc thù: `MatrixChoiceInput`, `MatchingInput`, `OrderingInput`.
3. **Giai đoạn 3: Tối ưu Danh sách Đề thi, Trang chủ và Admin Consoles**
   - Nâng cấp lưới hiển thị Quest (`QuestsListClient` từ grid 3 cột sang 1 cột trên điện thoại).
   - Kiểm tra `MobileNavDrawer` và menu điều hướng người dùng.
4. **Xác minh & Đảm bảo Chất lượng**:
   - Kiểm tra trên các viewport chuẩn: iPhone SE (375px), iPhone 14/15 (393px), Samsung Galaxy (412px), iPad Mini (768px).
   - Chạy `npm run build` xác minh 0 lỗi type/lint trước khi bàn giao theo đúng quy định `RULES.md`.
