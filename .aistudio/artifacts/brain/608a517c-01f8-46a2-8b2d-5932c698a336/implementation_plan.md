# Hệ Thống Xuất PDF Đề Thi, Đáp Án, Phiếu Điểm & Báo Cáo Lớp (Questify PDF Platform)

Hệ thống kết xuất tài liệu PDF chất lượng in ấn (A4, 15mm margin, chuẩn typography tiếng Việt) cho toàn bộ nền tảng Questify. Hỗ trợ 4 luồng nghiệp vụ cốt lõi: Đề thi in trắc nghiệm đa dạng câu hỏi không lộ đáp án, Đáp án chi tiết đồng bộ seed mã đề A/B/C/D, Phiếu kết quả cá nhân bảo mật, và Báo cáo tổng hợp lớp học tối ưu truy vấn aggregation.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Các quyết định cốt lõi đã được xác nhận từ giai đoạn làm rõ yêu cầu:

- **Bộ Font Tiếng Việt**: Nhúng font **Roboto Regular & Bold** (TrueType `.ttf`) tĩnh trực tiếp trong thư mục `public/fonts/`, đăng ký qua `Font.register()` của `@react-pdf/renderer` để đảm bảo 100% hiển thị chuẩn toàn bộ dấu thanh tiếng Việt (ă, â, ê, ô, ơ, ư, đ, hỏi, ngã, nặng) không lỗi glyph, không phụ thuộc font hệ thống máy in.
- **Phương thức Xuất & Tương tác**: Trả về trực tiếp dạng stream PDF trên tab mới của trình duyệt (`Content-Disposition: inline; filename="..."`) với MIME `application/pdf`, người dùng có thể xem trước tức thì, in trực tiếp hoặc lưu về máy theo nhu cầu.
- **Quy ước Mã Đề Thi (Test Variants)**: Thiết lập bộ 4 mã đề cố định chuẩn **A, B, C, D** (hoặc 101, 102, 103, 104) với seed sinh ngẫu nhiên xác định (deterministic PRNG Mulberry32) được bảo toàn nhất quán giữa bản Đề thi in và bản Đáp án giải thích.

---

## 1. Overview & Core Concept

- **Mục tiêu**: Cung cấp giải pháp in ấn đề thi giấy và báo cáo kết quả hoàn chỉnh cho giáo viên, quản trị viên và học sinh mà không cần dựa vào tính năng In (Ctrl+P) web thiếu ổn định.
- **Đối tượng sử dụng**:
  - **Giáo viên & Quản trị viên**: Xuất bản đề thi giấy đa mã đề cho học sinh làm bài trên lớp; xuất đáp án/giải thích để chấm thi; xuất báo cáo lớp tổng hợp để đánh giá chất lượng dạy học.
  - **Học sinh**: Xuất phiếu kết quả bài thi cá nhân lưu trữ hoặc nộp lại cho phụ huynh/nhà trường.
- **Phạm vi 5 Giai đoạn (Prompt 1/5 → 5/5)**:
  1. **Prompt 1/5 - PDF Foundation**: Cài `@react-pdf/renderer`, nhúng font tĩnh tiếng Việt trong `public/fonts`, tạo component khung trang chuẩn A4 (header tên bài, footer `Trang x/y`, mã đề, ngày giờ ICT), route thử nghiệm.
  2. **Prompt 2/5 - Đề Thi In**: Route server kiểm tra quyền admin/creator; tiêu đề Họ tên, Lớp, Ngày, thời gian, hướng dẫn; khung trả lời riêng cho từng loại câu hỏi (`single`, `multiple`, `multiple_true_false`, `matrix`, `matching`, `ordering`, `hotspot`, `svg_coloring`); ảnh xử lý qua `resolveImageSrc`; hoán vị câu & đáp án theo seed mã đề; **tuyệt đối không đọc hoặc xuất `correctAnswer`**.
  3. **Prompt 3/5 - Đáp Án & Giải Thích**: Trang 1 là bảng đáp án nhanh (Quick Answer Matrix), các trang tiếp theo là từng câu hỏi kèm đáp án đúng và lời giải thích; thứ tự câu hỏi khớp 100% với mã đề tương ứng.
  4. **Prompt 4/5 - Phiếu Kết Quả Cá Nhân**: Tái sử dụng chính xác logic chấm và phân loại (`computeQuestionBreakdownStats`, `resolveGradeBand`, `getQuestionReviewStatus`); bảng điểm, xếp loại, biểu đồ thanh danh mục, danh sách câu sai; kiểm soát quyền truy cập chặt chẽ (học sinh chỉ xem bài của mình, 403 nếu truy cập bài người khác).
  5. **Prompt 5/5 - Báo Cáo Lớp**: Thống kê số lượng tham gia, điểm TB, cao/thấp nhất; bảng danh sách điểm kèm trạng thái/cờ gian lận, danh sách học sinh chưa làm bài; truy vấn tối ưu MongoDB aggregation (loại bỏ `isSeedData`), nút xuất gắn tại trang chi tiết nhóm và trang bài thi.

---

## 2. User Experience & Visual Design

### 2.1. Quy chuẩn Khung Trang (Page Shell & Geometry)
- **Kích thước**: Khổ giấy `A4` chuẩn (`595.28 x 841.89 pt`).
- **Lề (Margins)**: `15mm` tương đương `42.5pt` đều 4 cạnh, tối ưu diện tích trình bày bài thi.
- **Header (Đầu trang)**:
  - Góc trái: Tên bài kiểm tra / kỳ thi (rút gọn nếu quá dài).
  - Góc phải: Mã đề (`Mã đề: [A/B/C/D]`) và nhãn phân loại tài liệu (`ĐỀ THI CHÍNH THỨC` / `ĐÁP ÁN & HƯỚNG DẪN CHẤM`).
  - Đường kẻ chỉ phân tách 0.5pt tinh tế màu xám nhạt (`#cbd5e1`).
- **Footer (Chân trang)**:
  - Góc trái: Hệ thống Questify · Ngày giờ xuất (theo múi giờ Việt Nam `ICT / GMT+7`, định dạng `DD/MM/YYYY HH:mm`).
  - Góc phải: Đánh số trang động dạng `Trang render(({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`)`.

### 2.2. Khung Trình Bày Câu Hỏi (Question Layout & Anti-Page-Break)
- Tôn trọng thuộc tính `wrap={false}` trên từng khối câu hỏi hoặc khối câu hỏi có kèm ảnh (`resolveImageSrc`), ngăn chặn việc câu hỏi bị ngắt ngang gây khó khăn cho học sinh khi làm bài giấy.
- Trình bày ô điền thông tin thí sinh trang nhã tại đầu Đề thi:
  ```text
  ┌────────────────────────────────────────────────────────────────────────┐
  │ HỌ VÀ TÊN: .......................................  LỚP: ............. │
  │ SỐ BÁO DANH: .....................................  NGÀY: ............ │
  │ Thời gian làm bài: 45 phút (không kể thời gian phát đề) · Số câu: 30   │
  └────────────────────────────────────────────────────────────────────────┘
  ```

---

## 3. Key Product Decisions & Trade-Offs

### 3.1. An Toàn Dữ Liệu & Chống Rò Rỉ Đáp Án (Prompt 2/5)
- **Vấn đề**: Route xuất đề thi in nếu vô tình trả về hoặc đọc trường `correctAnswer` có thể bị rò rỉ qua payload JSON hoặc cache.
- **Giải pháp**: Xây dựng hàm làm sạch dữ liệu `stripAnswersForPrint(questions)` tại server trước khi đưa vào component PDF. Toàn bộ các trường `correctAnswer`, `correctAnswers`, `explanation`, `scoringCriteria` bị loại bỏ triệt để. File PDF của đề thi in tuyệt đối không chứa dữ liệu đáp án.

### 3.2. Tính Nhất Quán Giữa Đề Thi và Bảng Đáp Án (Prompt 2/5 & 3/5)
- **Vấn đề**: Khi xáo đề (shuffle), nếu mã đề A và mã đề B dùng seed ngẫu nhiên khác nhau mỗi lần tải lại, giáo viên in đề A lần 1 sẽ khác đề A lần 2.
- **Giải pháp**: Sử dụng mã hash xác định kết hợp giữa `testId` và ký hiệu mã đề `variant` (`${testId}_variant_A`, `${testId}_variant_B`, ...) làm seed cho PRNG Mulberry32 (`lib/shuffle-options.ts`). Bất kỳ lúc nào xuất mã đề A thì thứ tự câu hỏi và thứ tự các đáp án lựa chọn luôn luôn trùng khớp tuyệt đối.

### 3.3. Tái Sử Dụng Hoàn Toàn Hàm Tính Điểm Của Kết Quả (Prompt 4/5)
- **Vấn đề**: Tránh xung đột kết quả (chênh lệch điểm, số câu đúng/sai/bỏ qua) giữa màn hình web `/results` và file PDF phiếu điểm.
- **Giải pháp**: Nhập và gọi trực tiếp `computeQuestionBreakdownStats`, `resolveGradeBand`, `getQuestionReviewStatus` từ `@/components/results/types`. Tuyệt đối không viết lại logic đếm hay phân loại điểm số.

### 3.4. Hiệu Năng Báo Cáo Lớp Với 50+ Học Sinh (Prompt 5/5)
- **Vấn đề**: Nếu truy vấn lần lượt 50 học sinh (N+1 queries), thời gian tạo PDF sẽ vượt ngưỡng timeout của serverless/Next.js.
- **Giải pháp**: Sử dụng một truy vấn MongoDB `$lookup` / `$facet` duy nhất gom nhóm toàn bộ học sinh trong group, kết hợp với các bài làm chính thức gần nhất (`isOfficial !== false`, `isSeedData !== true`), hoàn tất trong < 200ms trước khi đưa dữ liệu vào React-PDF stream.

---

## 4. Technical Architecture & Data Strategy

### 4.1. Sơ đồ Kiến trúc Hệ thống PDF

```
┌────────────────────────────────────────────────────────────────────────┐
│                          Questify Client UI                            │
│  - Trang Quests (Nút Xuất đề in / Đáp án cho Giáo viên)               │
│  - Trang Results (Nút Xuất phiếu kết quả cá nhân cho Học sinh)         │
│  - Trang Group Detail (Nút Xuất báo cáo lớp học cho Giáo viên/Admin)   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ window.open('/api/pdf/...', '_blank')
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                     Next.js API PDF Stream Routes                      │
│                                                                        │
│  ├── /api/pdf/preview-sample      (Prompt 1: Kiểm tra font & khung A4) │
│  ├── /api/pdf/test-exam           (Prompt 2: Đề thi in đa mã đề A/B/C) │
│  ├── /api/pdf/answer-key          (Prompt 3: Bảng đáp án & lời giải)   │
│  ├── /api/pdf/student-result      (Prompt 4: Phiếu điểm cá nhân)       │
│  └── /api/pdf/class-report        (Prompt 5: Báo cáo kết quả cả lớp)   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
    ┌───────────────────────────────┴───────────────────────────────┐
    ▼                                                               ▼
┌─────────────────────────────────────┐  ┌───────────────────────────────┐
│       Core Data & Security Layer    │  │       React-PDF Template      │
│  - checkTestAccessAsync (Auth/Role) │  │  - PdfPageShell (A4, ICT, 15m)│
│  - Seeded Shuffle (Mulberry32 PRNG) │  │  - QuestionPrintRenderer      │
│  - Results grading types reuse      │  │  - AnswerKeyTable & Explanati │
│  - Mongo Aggregation (Class Group)  │  │  - StudentScorecardTemplate   │
│  - resolveImageSrc URL conversion   │  │  - ClassRosterReportTemplate  │
└─────────────────────────────────────┘  └───────────────────────────────┘
```

### 4.2. Danh sách Files & Cấu trúc Thư mục

```text
public/
  fonts/
    Roboto-Regular.ttf             (Font tĩnh chuẩn tiếng Việt đầy đủ)
    Roboto-Bold.ttf                (Font đậm cho tiêu đề và câu hỏi)

lib/
  pdf/
    fonts.ts                       (Đăng ký Font.register với Roboto)
    PdfPageShell.tsx               (Khung trang A4, lề 15mm, header/footer ICT)
    variants.ts                    (Bộ seed và hoán vị mã đề A, B, C, D)
    renderers/
      SingleChoicePrint.tsx        (Trình bày câu hỏi 1 đáp án dạng chữ cái)
      MultipleChoicePrint.tsx      (Trình bày câu nhiều đáp án dạng ô kiểm)
      MultipleTrueFalsePrint.tsx   (Bảng Đúng/Sai 2 cột)
      MatrixChoicePrint.tsx        (Bảng ma trận hàng/cột)
      MatchingPrint.tsx            (2 cột nối đôi A-1, B-2)
      OrderingPrint.tsx            (Danh sách thứ tự ô trống)
      HotspotPrint.tsx             (Vùng đánh dấu trên hình ảnh)
      SvgColoringPrint.tsx         (Tranh nét viền đen trắng kèm bảng màu)

app/api/pdf/
  preview-sample/route.ts          (Prompt 1: Route test mẫu tiếng Việt có dấu)
  test-exam/route.ts               (Prompt 2: Route xuất đề thi in)
  answer-key/route.ts              (Prompt 3: Route xuất đáp án & giải thích)
  student-result/route.ts          (Prompt 4: Route xuất phiếu điểm học sinh)
  class-report/route.ts            (Prompt 5: Route xuất báo cáo lớp học)
```

### 4.3. Kế hoạch Thực hiện Tuần tự

- **Bước 1 (Prompt 1/5)**: Cài đặt `@react-pdf/renderer`, chuẩn bị font Roboto TTF tĩnh trong `public/fonts`, tạo `lib/pdf/fonts.ts`, `lib/pdf/PdfPageShell.tsx`, route `/api/pdf/preview-sample`, chạy `npm run build` xác thực biên dịch.
- **Bước 2 (Prompt 2/5)**: Xây dựng trình kết xuất câu hỏi không có đáp án, hàm hoán vị mã đề xác định A/B/C/D, route `/api/pdf/test-exam` có kiểm tra quyền admin/creator, bảo đảm không ngắt câu có ảnh, chạy grep chứng minh không đọc `correctAnswer`.
- **Bước 3 (Prompt 3/5)**: Xây dựng bảng ma trận đáp án nhanh trang 1 và các trang giải thích chi tiết, đồng bộ seed hoán vị của mã đề, route `/api/pdf/answer-key`.
- **Bước 4 (Prompt 4/5)**: Xây dựng phiếu điểm cá nhân, liên kết hàm tính điểm chuẩn của trang kết quả, chặn truy cập 403 nếu không phải chủ sở hữu hoặc giáo viên/admin phụ trách, route `/api/pdf/student-result`.
- **Bước 5 (Prompt 5/5)**: Xây dựng báo cáo lớp học với aggregation pipeline tốc độ cao cho nhóm 50 học sinh, thêm nút "Xuất PDF" vào UI trang nhóm và trang bài thi, kiểm thử toàn diện `npm run build`.
