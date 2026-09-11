/**
 * AdminNav Component
 *
 * Backward-compatible proxy exporting the NavigationTabs component
 * for administrative sub-portal navigation.
 *
 * Props: None.
 *
 * Render Logic:
 * - Delegates rendering to the High-Contrast Monolith NavigationTabs.
 */

'use client';

import React from 'react';
import { NavigationTabs } from '@/components/admin/NavigationTabs';

export default function AdminNav() {
  return <NavigationTabs />;
}
