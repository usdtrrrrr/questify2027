/**
 * AdminLayout Component
 *
 * Root layout structure for the entire Administrative workspace.
 * Implements the High-Contrast Monolith design with solid dark canvas,
 * zero borders, and integrated header with navigation tabs.
 *
 * Props:
 * - children: Sub-page or dashboard view nodes.
 *
 * Render Logic:
 * - bg-black canvas with full viewport coverage.
 * - Composes AdminHeader and NavigationTabs at top level.
 */

import React from 'react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { NavigationTabs } from '@/components/admin/NavigationTabs';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-black text-neutral-300 w-full">
      <div className="max-w-7xl mx-auto w-full p-4 sm:p-6 md:p-8 space-y-6">
        <AdminHeader />
        <NavigationTabs />
        <main>{children}</main>
      </div>
    </div>
  );
}
