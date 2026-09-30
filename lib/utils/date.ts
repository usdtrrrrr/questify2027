/**
 * lib/utils/date.ts
 *
 * Canonical date and time formatting utilities.
 * Provides unified human-readable relative time calculations (e.g. 'Just now', '5m ago', '2h ago')
 * and short calendar date representations.
 */

/**
 * Formats a Date object or ISO date string into a concise relative time string.
 *
 * @param dateInput - The target Date or date string to format.
 * @returns Human-readable relative time (e.g., 'Just now', '5m ago', '3h ago', '2d ago', or 'Sep 10').
 */
export function formatTimeAgo(dateInput?: Date | string): string {
  if (!dateInput) return 'Recently';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return 'Recently';

  const now = new Date();
  const diffSecs = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSecs < 60) return 'Just now';
  const diffMins = Math.floor(diffSecs / 60);
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Returns both relative and full localized date strings.
 * Useful for tables, tooltips, and audit logs.
 */
export function formatDateParts(dateInput?: Date | string): { relative: string; full: string } {
  if (!dateInput) {
    return { relative: 'N/A', full: 'N/A' };
  }
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) {
    return { relative: 'Invalid date', full: 'Invalid date' };
  }

  const full = d.toLocaleString();
  const relative = formatTimeAgo(d);

  return { relative, full };
}

/**
 * Formats date and time strictly in Vietnam timezone (Asia/Ho_Chi_Minh - UTC+7)
 * Output format: DD/MM/YYYY, HH:mm:ss
 */
export function formatVietnamDateTime(dateInput?: Date | string | null): string {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '—';

  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(d);
}
