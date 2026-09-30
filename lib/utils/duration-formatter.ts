// lib/utils/duration-formatter.ts — Standardized i18n test duration formatting helper

/**
 * Parses raw duration strings like "40m", "40mm", "40", 40, "45 phút"
 * and extracts the numeric minute value.
 */
export function parseDurationMinutes(rawDuration: string | number | undefined | null): number {
  if (rawDuration === undefined || rawDuration === null) return 45;
  if (typeof rawDuration === 'number') return Math.max(1, Math.round(rawDuration));
  
  const str = String(rawDuration).trim();
  const matched = str.match(/^(\d+)/);
  if (matched && matched[1]) {
    const val = parseInt(matched[1], 10);
    return isNaN(val) || val <= 0 ? 45 : val;
  }
  return 45;
}

/**
 * Formats a duration into standard i18n strings:
 * - English ('en'): "45m", "40m"
 * - Vietnamese ('vi'): "45 phút", "40 phút"
 */
export function formatTestDuration(
  rawDuration: string | number | undefined | null,
  locale: string = 'vi'
): string {
  const minutes = parseDurationMinutes(rawDuration);
  if (locale === 'en') {
    return `${minutes}m`;
  }
  return `${minutes} phút`;
}

/**
 * Formats seconds into MM:SS or HH:MM:SS format for timers and summary views.
 */
export function formatSecondsToTime(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const remainingSec = sec % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(remainingSec).padStart(2, '0');

  if (hours > 0) {
    const hh = String(hours).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

/**
 * Standard alias for formatSecondsToTime
 */
export const formatDurationMMSS = formatSecondsToTime;

/**
 * Human-readable duration in "X phút Y giây" (vi) or "Xm Ys" (en)
 */
export function formatDurationHuman(
  totalSeconds: number | undefined | null,
  locale: string = 'vi'
): string {
  if (totalSeconds === undefined || totalSeconds === null || isNaN(totalSeconds)) {
    return locale === 'en' ? '0s' : '0 giây';
  }
  const sec = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(sec / 60);
  const remainingSec = sec % 60;

  if (locale === 'en') {
    if (minutes > 0) {
      return remainingSec > 0 ? `${minutes}m ${remainingSec}s` : `${minutes}m`;
    }
    return `${remainingSec}s`;
  }

  // Vietnamese default: "X phút Y giây"
  if (minutes > 0) {
    return remainingSec > 0 ? `${minutes} phút ${remainingSec} giây` : `${minutes} phút`;
  }
  return `${remainingSec} giây`;
}
