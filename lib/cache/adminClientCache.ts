/**
 * Module: lib/cache/adminClientCache.ts
 *
 * In-memory client-side cache supporting Stale-While-Revalidate (SWR).
 * Ensures instant 0ms tab transitions across Admin and Educator workspaces
 * without jarring loading screens, while keeping data fresh via silent
 * background revalidation.
 */

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

class AdminClientCache {
  private cache: Map<string, CacheEntry<any>> = new Map();
  private subscribers: Map<string, Set<(data: any) => void>> = new Map();

  /**
   * Retrieves cached entry for a given key.
   * Returns null if missing.
   */
  get<T>(key: string): CacheEntry<T> | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    return entry as CacheEntry<T>;
  }

  /**
   * Reads just the data from cache if present.
   */
  getData<T>(key: string): T | null {
    const entry = this.get<T>(key);
    return entry ? entry.data : null;
  }

  /**
   * Checks if an entry exists in the cache.
   */
  has(key: string): boolean {
    return this.cache.has(key);
  }

  /**
   * Stores data in cache and notifies any registered subscribers.
   */
  set<T>(key: string, data: T): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });

    const listeners = this.subscribers.get(key);
    if (listeners) {
      listeners.forEach((callback) => {
        try {
          callback(data);
        } catch (err) {
          console.error(`Error notifying cache subscriber for "${key}":`, err);
        }
      });
    }
  }

  /**
   * Checks whether the cached entry is fresh within a given TTL (in ms).
   * Default TTL is 45 seconds.
   */
  isFresh(key: string, ttlMs: number = 45000): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;
    return Date.now() - entry.timestamp < ttlMs;
  }

  /**
   * Removes a single cache entry.
   */
  invalidate(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Removes all cache entries whose key starts with the given prefix.
   * Useful for invalidating e.g. "admin:questions" or "admin:tests".
   */
  invalidatePrefix(prefix: string): void {
    for (const key of Array.from(this.cache.keys())) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Clears the entire in-memory cache.
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Subscribes to updates for a specific cache key.
   */
  subscribe<T>(key: string, callback: (data: T) => void): () => void {
    if (!this.subscribers.has(key)) {
      this.subscribers.set(key, new Set());
    }
    const set = this.subscribers.get(key)!;
    set.add(callback);

    return () => {
      set.delete(callback);
      if (set.size === 0) {
        this.subscribers.delete(key);
      }
    };
  }
}

// Export singleton instance for the browser runtime
export const adminClientCache = new AdminClientCache();
export const clientCache = adminClientCache;
