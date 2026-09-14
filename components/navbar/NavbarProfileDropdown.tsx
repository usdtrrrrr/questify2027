'use client';

import Link from 'next/link';
import {
  ChevronDown,
  Compass,
  GraduationCap,
  Shield,
  User,
  History,
  Check,
  LayoutGrid,
  LogOut
} from 'lucide-react';
import { UserRoleBadge } from '@/components/UserRoleBadge';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface NavbarProfileDropdownProps {
  session: any;
  role?: string;
  isEducator: boolean;
  isAdmin: boolean;
  pathname: string;
  dropdownOpen: boolean;
  setDropdownOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  dropdownRef: React.RefObject<HTMLDivElement | null>;
  onSignOut: () => void;
}

export function NavbarProfileDropdown({
  session,
  role,
  isEducator,
  isAdmin,
  pathname,
  dropdownOpen,
  setDropdownOpen,
  dropdownRef,
  onSignOut
}: NavbarProfileDropdownProps) {
  const { t } = useLanguage();

  const user = session?.user;
  const avatarInitials = user?.avatarInitials || (user?.email ? user.email.substring(0, 2).toUpperCase() : 'U');
  const userTitle = user?.displayName || (user?.username ? `@${user.username}` : user?.email);

  return (
    <div className="relative" ref={dropdownRef} id="navbar-profile-dropdown-container">
      {/* Profile Trigger Button */}
      <button
        type="button"
        id="navbar-profile-trigger"
        onClick={() => setDropdownOpen((prev) => !prev)}
        className="flex items-center gap-2.5 pl-2.5 pr-3 py-1.5 bg-black/20 hover:bg-black/30 border border-white/20 rounded-xl transition-all text-left focus:outline-hidden focus:ring-2 focus:ring-white/40 cursor-pointer"
        aria-expanded={dropdownOpen}
        aria-haspopup="true"
      >
        <div className="w-7 h-7 rounded-lg bg-white text-primary font-black text-xs flex items-center justify-center shadow-2xs">
          {avatarInitials}
        </div>
        <div className="flex flex-col">
          <span className="text-xs font-bold text-white max-w-[130px] truncate leading-tight">
            {userTitle}
          </span>
          <span className="text-[10px] text-white/80 font-medium capitalize">
            {role || 'User'}
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-white/80 transition-transform duration-200 ${
            dropdownOpen ? 'rotate-180 text-white' : ''
          }`}
        />
      </button>

      {/* Consolidated Profile & Workspace Switcher Dropdown */}
      {dropdownOpen && (
        <div 
          id="navbar-profile-dropdown-menu"
          className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 text-gray-800 animate-in fade-in zoom-in-95 duration-150"
        >
          {/* User Info Header */}
          <div className="px-4 py-3 border-b border-gray-100">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('nav.signedInAs')}</span>
              <UserRoleBadge role={role} size="xs" />
            </div>
            <p className="text-sm font-black text-ink truncate" title={user?.displayName || user?.email || ''}>
              {user?.displayName || user?.email}
            </p>
            {user?.username && (
              <p className="text-xs font-bold text-primary truncate">
                @{user.username}
              </p>
            )}
            {user?.email && (
              <p className="text-xs text-gray-500 truncate" title={user.email}>
                {user.email}
              </p>
            )}
          </div>

          {/* Workspace Switcher Section */}
          <div className="px-2 py-2">
            <div className="px-2 py-1 text-[11px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <LayoutGrid className="w-3 h-3 text-gray-400" />
              <span>{t('nav.workspaces')}</span>
            </div>

            <div className="space-y-0.5 mt-1">
              {/* Student / Public Quests */}
              <Link
                href="/quests"
                onClick={() => setDropdownOpen(false)}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                  pathname?.startsWith('/quests')
                    ? 'bg-primary/10 text-primary'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                    <Compass className="w-3.5 h-3.5" />
                  </div>
                  <span>{t('nav.studentHub')}</span>
                </div>
                {pathname?.startsWith('/quests') && <Check className="w-3.5 h-3.5 text-primary" />}
              </Link>

              {/* Educator Workspace (if educator or admin) */}
              {isEducator && (
                <Link
                  href="/educator"
                  onClick={() => setDropdownOpen(false)}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    pathname?.startsWith('/educator')
                      ? 'bg-amber-50 text-amber-800'
                      : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                      <GraduationCap className="w-3.5 h-3.5" />
                    </div>
                    <span>{t('nav.educator')}</span>
                  </div>
                  {pathname?.startsWith('/educator') && <Check className="w-3.5 h-3.5 text-amber-700" />}
                </Link>
              )}

              {/* Admin Control Panel (if admin) */}
              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setDropdownOpen(false)}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    pathname?.startsWith('/admin')
                      ? 'bg-purple-50 text-purple-800'
                      : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
                      <Shield className="w-3.5 h-3.5" />
                    </div>
                    <span>{t('nav.admin')}</span>
                  </div>
                  {pathname?.startsWith('/admin') && <Check className="w-3.5 h-3.5 text-purple-700" />}
                </Link>
              )}

              {/* My Profile */}
              <Link
                href="/profile"
                id="navbar-my-profile-link"
                onClick={() => setDropdownOpen(false)}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                  pathname?.startsWith('/profile')
                    ? 'bg-primary/10 text-primary'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                    <User className="w-3.5 h-3.5" />
                  </div>
                  <span>{t('nav.profile')}</span>
                </div>
                {pathname?.startsWith('/profile') && <Check className="w-3.5 h-3.5 text-primary" />}
              </Link>

              {/* My History */}
              <Link
                href="/results/history"
                id="navbar-my-history-link"
                onClick={() => setDropdownOpen(false)}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                  pathname?.startsWith('/results')
                    ? 'bg-primary/10 text-primary'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                    <History className="w-3.5 h-3.5" />
                  </div>
                  <span>{t('nav.history')}</span>
                </div>
                {pathname?.startsWith('/results') && <Check className="w-3.5 h-3.5 text-primary" />}
              </Link>
            </div>
          </div>

          {/* Sign Out Button */}
          <div className="pt-2 mt-1 border-t border-gray-100 px-2">
            <button
              onClick={() => {
                setDropdownOpen(false);
                onSignOut();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-danger hover:bg-danger/10 rounded-xl transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-danger" />
              <span>{t('nav.signOut')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
