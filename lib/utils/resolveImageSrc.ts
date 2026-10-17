/**
 * lib/utils/resolveImageSrc.ts
 *
 * Hàm dùng chung phân giải đường dẫn ảnh câu hỏi:
 * - Nếu giá trị bắt đầu bằng http://, https:// hoặc data: thì giữ nguyên như cũ.
 * - Nếu là tên file hoặc đường dẫn tương đối thì ghép thành /images/questions/<tên>.
 * - Giữ nguyên nếu đã có tiền tố /images/questions/.
 * - Trả về chuỗi rỗng nếu giá trị rỗng/null/undefined.
 */

export function resolveImageSrc(src?: string | null): string {
  if (!src) return '';
  const trimmed = src.trim();
  if (!trimmed) return '';

  // 1. Giữ nguyên nếu là URL tuyệt đối hoặc Data URI
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  // 2. Giữ nguyên nếu đã bắt đầu bằng /images/questions/
  if (trimmed.startsWith('/images/questions/')) {
    return trimmed;
  }

  // 3. Loại bỏ ký tự "./", "../", hoặc "/" ở đầu nếu có để ghép sạch đẹp
  const cleanName = trimmed.replace(/^(\.\.?\/|\/)+/, '');

  return `/images/questions/${cleanName}`;
}

export default resolveImageSrc;
