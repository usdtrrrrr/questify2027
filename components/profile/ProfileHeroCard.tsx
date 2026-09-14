'use client';

import { User, Mail } from 'lucide-react';
import { UserRoleBadge } from '@/components/UserRoleBadge';

interface ProfileHeroCardProps {
  previewInitials: string;
  displayName: string;
  username: string;
  email: string;
  role: string;
}

export function ProfileHeroCard({
  previewInitials,
  displayName,
  username,
  email,
  role
}: ProfileHeroCardProps) {
  return (
    <div className="bg-card rounded-3xl p-6 sm:p-8 border border-border shadow-sm mb-6 relative overflow-hidden" id="profile-hero-card">
      <div className="absolute top-0 right-0 -mt-8 -mr-8 w-48 h-48 bg-primary/10 rounded-full blur-2xl pointer-events-none" />
      
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 relative z-10">
        {/* Avatar Circle with Derived Initials */}
        <div className="relative group">
          <div 
            id="profile-avatar-circle"
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center font-black text-2xl sm:text-3xl shadow-md ring-4 ring-primary/10"
          >
            {previewInitials}
          </div>
          <div className="absolute -bottom-1.5 -right-1.5 p-1 bg-card rounded-lg shadow-sm border border-border">
            <User className="w-3.5 h-3.5 text-primary" />
          </div>
        </div>

        {/* User Title & Info */}
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight" id="profile-heading">
              {displayName || username || email.split('@')[0]}
            </h1>
            <UserRoleBadge role={role} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-muted-foreground font-medium">
            {username && (
              <span className="flex items-center gap-1 font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                <span>@{username}</span>
              </span>
            )}
            <p className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{email}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
