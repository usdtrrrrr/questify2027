export interface LoadBalanceConfig {
  isPrimary: boolean;
  backupUrls: string[];
  redirectPercent: number;
}

export type LoadBalanceEnv = Record<string, string | undefined>;

export function parseIsPrimary(raw?: string): boolean {
  if (typeof raw !== 'string') return false;
  return raw.trim().toLowerCase() === 'true';
}

export function parseBackupUrls(raw?: string): string[] {
  if (typeof raw !== 'string') return [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' || !parsed.hostname) {
        continue;
      }

      const normalized = parsed.toString().replace(/\/+$/, '');
      if (!seen.has(normalized)) {
        seen.add(normalized);
        result.push(normalized);
      }
    } catch {
      // Ignore invalid URL entries
    }
  }

  return result;
}

export function parseRedirectPercent(raw?: string): number {
  if (typeof raw !== 'string') return 0;

  const trimmed = raw.trim();
  if (!trimmed) return 0;

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return 0;

  const clamped = Math.min(100, Math.max(0, parsed));
  return clamped === 0 ? 0 : clamped;
}

export function getLoadBalanceConfig(env: LoadBalanceEnv = process.env): LoadBalanceConfig {
  return {
    isPrimary: parseIsPrimary(env.IS_PRIMARY),
    backupUrls: parseBackupUrls(env.BACKUP_URLS),
    redirectPercent: parseRedirectPercent(env.REDIRECT_PERCENT),
  };
}
