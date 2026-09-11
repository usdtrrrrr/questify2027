/**
 * AdminRecentSubmissionsTable Component
 *
 * Proxy wrapper delegating to RecentHistory for backward compatibility.
 *
 * Props:
 * - submissions: Array of recent submission entities.
 *
 * Render Logic:
 * - Delegates directly to the RecentHistory High-Contrast Monolith component.
 */

'use client';

import React from 'react';
import { RecentHistory, RecentHistoryProps } from './RecentHistory';

export function AdminRecentSubmissionsTable(props: RecentHistoryProps) {
  return <RecentHistory {...props} />;
}
