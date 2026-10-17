# HƯỚNG DẪN ĐẶT ẢNH CÂU HỎI (QUESTION IMAGES)

1. Vị trí lưu trữ:
   Đặt tất cả các file ảnh minh họa cho câu hỏi vào thư mục này:
   public/images/questions/

2. Quy tắc đặt tên file:
   - Viết liền không dấu, KHÔNG chứa khoảng trắng (spaces).
   - Dùng chữ thường, phân cách bằng dấu gạch ngang (-) hoặc gạch dưới (_).
   - Ví dụ hợp lệ:
     + tam_giac_vuong_01.png
     + mach_dien_cau_3.jpg
     + graph-quadratic-curve.webp
     + chemical-reaction.svg
   - Tránh đặt: "hinh tam giac.png" hay "câu hỏi 1.jpg".

3. Định dạng hỗ trợ:
   - PNG, JPG, JPEG, WEBP, SVG, GIF.

4. Cách dùng trong đề thi / ngân hàng câu hỏi:
   - Chỉ cần điền tên file ảnh (ví dụ: `tam_giac_vuong_01.png`), hàm resolveImageSrc sẽ tự động gắn đường dẫn thành `/images/questions/tam_giac_vuong_01.png`.
   - Nếu dùng URL ngoài (bắt đầu bằng http://, https://, hoặc data:), hệ thống vẫn giữ nguyên URL cũ.
