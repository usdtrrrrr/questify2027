'use client';

import { Shield, GraduationCap, User as UserIcon } from 'lucide-react';

export function UserRoleBadge({ role }: { role: string }) {
  switch (role) {
    case 'admin':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
          <Shield className="w-3.5 h-3.5" />
          Admin
        </span>
      );
    case 'educator':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <GraduationCap className="w-3.5 h-3.5" />
          Educator
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
          <UserIcon className="w-3.5 h-3.5" />
          Student / User
        </span>
      );
  }
}
