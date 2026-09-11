'use client';

import { useSyncExternalStore, useCallback, useEffect } from 'react';

export interface AnnouncementData {
  enabled: boolean;
  title?: string;
  message: string;
  type: 'info' | 'warning' | 'alert' | 'success';
  dismissible: boolean;
  linkUrl?: string;
  linkLabel?: string;
  startDate?: string;
  endDate?: string;
}

export interface SiteConfigData {
  siteName: string;
  siteTagline?: string;
  supportEmail: string;
  footerText?: string;
  maintenanceMode: boolean;
  maintenanceTitle: string;
  maintenanceMessage: string;
  maintenanceAllowedRoles: string[];
  maintenanceEstimatedEndTime?: string;
  allowRegistration?: boolean;
  allowGuestPractice?: boolean;
  announcement?: AnnouncementData;
  defaultPassingThreshold?: number;
  defaultDurationMinutes?: number;
}

interface SiteConfigStoreState {
  config: SiteConfigData | null;
  loading: boolean;
  error: string | null;
}

let storeState: SiteConfigStoreState = {
  config: null,
  loading: true,
  error: null
};

let inFlightRequest: Promise<SiteConfigData | null> | null = null;
const subscribers = new Set<() => void>();

function notify() {
  subscribers.forEach((callback) => callback());
}

async function fetchSiteConfig(): Promise<SiteConfigData | null> {
  if (inFlightRequest) {
    return inFlightRequest;
  }

  inFlightRequest = (async () => {
    try {
      const res = await fetch('/api/site-config');
      if (!res.ok) {
        throw new Error(`Failed to fetch site config: ${res.status}`);
      }
      const data: SiteConfigData = await res.json();
      storeState = {
        config: data,
        loading: false,
        error: null
      };
      notify();
      return data;
    } catch (err: any) {
      storeState = {
        config: storeState.config,
        loading: false,
        error: err?.message || 'Error fetching site config'
      };
      notify();
      return storeState.config;
    } finally {
      inFlightRequest = null;
    }
  })();

  return inFlightRequest;
}

function subscribe(callback: () => void) {
  subscribers.add(callback);
  return () => {
    subscribers.delete(callback);
  };
}

function getSnapshot(): SiteConfigStoreState {
  return storeState;
}

const SERVER_SNAPSHOT: SiteConfigStoreState = {
  config: null,
  loading: true,
  error: null
};

function getServerSnapshot(): SiteConfigStoreState {
  return SERVER_SNAPSHOT;
}

/**
 * useSiteConfig
 *
 * Deduplicates network requests to /api/site-config across multiple layout components
 * (such as MaintenanceGate and GlobalAnnouncement) via useSyncExternalStore.
 */
export function useSiteConfig() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!state.config && !inFlightRequest) {
      fetchSiteConfig();
    }
  }, [state.config]);

  const refetch = useCallback(async () => {
    storeState = {
      ...storeState,
      loading: true
    };
    notify();
    return fetchSiteConfig();
  }, []);

  const { config, loading, error } = state;

  return {
    config,
    loading,
    error,
    refetch,
    maintenance: {
      isActive: Boolean(config?.maintenanceMode),
      title: config?.maintenanceTitle || 'System Maintenance',
      message: config?.maintenanceMessage || 'Platform is undergoing scheduled maintenance.',
      allowedRoles: config?.maintenanceAllowedRoles || ['admin'],
      estimatedEndTime: config?.maintenanceEstimatedEndTime,
      supportEmail: config?.supportEmail || 'support@assessment.internal',
      siteName: config?.siteName || 'Assessment Platform'
    },
    announcement: config?.announcement || null
  };
}
