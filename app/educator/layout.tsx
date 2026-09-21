/**
 * EducatorLayout Component
 *
 * Root layout structure for the Educator workspace.
 * Implements navigation tabs between Assessments (/educator) and Groups (/educator/groups).
 */

import React from 'react';
import { EducatorNavigationTabs } from '@/components/educator/EducatorNavigationTabs';

export default function EducatorLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full text-ink">
      <div className="w-full space-y-6">
        <EducatorNavigationTabs />
        <div>{children}</div>
      </div>
    </div>
  );
}
