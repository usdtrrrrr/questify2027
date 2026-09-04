'use client';

import { useState, useRef, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import {
  Menu,
  X,
  Compass,
  Shield,
  GraduationCap,
  Home,
  LogOut,
  History,
  ChevronDown,
  User,
  Check,
  LayoutGrid
} from 'lucide-react';

export function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside or Esc
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Keep full-screen focus for active quest taking
  if (pathname?.startsWith('/quest/')) {
    return null;
  }

  const role = (session?.user as any)?.role;
  const isAdmin = role === 'admin';
  const isEducator = role === 'admin' || role === 'educator';

  const navLinks = [
    { name: 'Home', href: '/', exact: true, icon: Home },
    { name: 'Quests & Tests', href: '/quests', exact: false, icon: Compass },
    ...(isEducator ? [{ name: 'Educator Workspace', href: '/educator', exact: false, icon: GraduationCap }] : []),
    ...(isAdmin ? [{ name: 'Admin Panel', href: '/admin', exact: false, icon: Shield }] : []),
  ];

  const isLinkActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname?.startsWith(href) || false;
  };

  const getRoleBadgeStyle = (r: string) => {
    switch (r) {
      case 'admin':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'educator':
        return 'bg-amber-100 text-amber-900 border-amber-200';
      default:
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-[#4F46E5] text-white border-b border-[#4338CA] shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Left: Brand Logo & Navigation */}
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-9 h-9 bg-white rounded-xl flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <div className="w-5 h-5 bg-[#4F46E5] rounded-md rotate-45"></div>
              </div>
              <span className="text-2xl font-black tracking-tight italic text-white">questify</span>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center space-x-1">
              {navLinks.map((link) => {
                const active = isLinkActive(link.href, link.exact);
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-bold transition-all ${
                      active
                        ? 'bg-white/20 text-white shadow-inner'
                        : 'text-indigo-100 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <link.icon className="w-4 h-4 opacity-80" />
                    <span>{link.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: Consolidated Profile & Workspace Switcher (Desktop) */}
          <div className="hidden md:flex items-center gap-4">
            {status === 'loading' ? (
              <div className="text-xs text-indigo-200 animate-pulse">Loading...</div>
            ) : session?.user ? (
              <div className="relative" ref={dropdownRef}>
                {/* Profile Trigger Button */}
                <button
                  type="button"
                  onClick={() => setProfileDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-2.5 pl-2.5 pr-3 py-1.5 bg-indigo-900/40 hover:bg-indigo-900/60 border border-indigo-400/30 rounded-xl transition-all text-left focus:outline-hidden focus:ring-2 focus:ring-white/40 cursor-pointer"
                  aria-expanded={profileDropdownOpen}
                  aria-haspopup="true"
                >
                  <div className="w-7 h-7 rounded-lg bg-white text-[#4F46E5] font-black text-xs flex items-center justify-center shadow-2xs">
                    {(session.user as any)?.avatarInitials || (session.user.email ? session.user.email.substring(0, 2).toUpperCase() : 'U')}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-white max-w-[130px] truncate leading-tight">
                      {(session.user as any)?.displayName || ((session.user as any)?.username ? `@${(session.user as any).username}` : session.user.email)}
                    </span>
                    <span className="text-[10px] text-indigo-200 font-medium capitalize">
                      {role || 'User'}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-indigo-200 transition-transform duration-200 ${
                      profileDropdownOpen ? 'rotate-180 text-white' : ''
                    }`}
                  />
                </button>

                {/* Consolidated Profile & Workspace Switcher Dropdown */}
                {profileDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 text-gray-800 animate-in fade-in zoom-in-95 duration-150">
                    {/* User Info Header */}
                    <div className="px-4 py-3 border-b border-gray-100">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Signed in as</span>
                        <span className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-md border ${getRoleBadgeStyle(role)}`}>
                          {role || 'User'}
                        </span>
                      </div>
                      <p className="text-sm font-black text-[#1E1B4B] truncate" title={(session.user as any)?.displayName || session.user.email || ''}>
                        {(session.user as any)?.displayName || session.user.email}
                      </p>
                      {(session.user as any)?.username && (
                        <p className="text-xs font-bold text-indigo-600 truncate">
                          @{(session.user as any).username}
                        </p>
                      )}
                      {session.user.email && (
                        <p className="text-xs text-gray-500 truncate" title={session.user.email}>
                          {session.user.email}
                        </p>
                      )}
                    </div>

                    {/* Workspace Switcher Section */}
                    <div className="px-2 py-2">
                      <div className="px-2 py-1 text-[11px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <LayoutGrid className="w-3 h-3 text-gray-400" />
                        <span>Workspaces & Views</span>
                      </div>

                      <div className="space-y-0.5 mt-1">
                        {/* Student / Public Quests */}
                        <Link
                          href="/quests"
                          onClick={() => setProfileDropdownOpen(false)}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                            pathname?.startsWith('/quests')
                              ? 'bg-indigo-50 text-[#4F46E5]'
                              : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                              <Compass className="w-3.5 h-3.5" />
                            </div>
                            <span>Student Quests Hub</span>
                          </div>
                          {pathname?.startsWith('/quests') && <Check className="w-3.5 h-3.5 text-[#4F46E5]" />}
                        </Link>

                        {/* Educator Workspace (if educator or admin) */}
                        {isEducator && (
                          <Link
                            href="/educator"
                            onClick={() => setProfileDropdownOpen(false)}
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
                              <span>Educator Workspace</span>
                            </div>
                            {pathname?.startsWith('/educator') && <Check className="w-3.5 h-3.5 text-amber-700" />}
                          </Link>
                        )}

                        {/* Admin Control Panel (if admin) */}
                        {isAdmin && (
                          <Link
                            href="/admin"
                            onClick={() => setProfileDropdownOpen(false)}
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
                              <span>Admin Control Panel</span>
                            </div>
                            {pathname?.startsWith('/admin') && <Check className="w-3.5 h-3.5 text-purple-700" />}
                          </Link>
                        )}

                        {/* My Profile */}
                        <Link
                          href="/profile"
                          id="navbar-my-profile-link"
                          onClick={() => setProfileDropdownOpen(false)}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                            pathname?.startsWith('/profile')
                              ? 'bg-indigo-50 text-[#4F46E5]'
                              : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                              <User className="w-3.5 h-3.5" />
                            </div>
                            <span>My Profile</span>
                          </div>
                          {pathname?.startsWith('/profile') && <Check className="w-3.5 h-3.5 text-[#4F46E5]" />}
                        </Link>

                        {/* My History */}
                        <Link
                          href="/results/history"
                          id="navbar-my-history-link"
                          onClick={() => setProfileDropdownOpen(false)}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                            pathname?.startsWith('/results')
                              ? 'bg-indigo-50 text-[#4F46E5]'
                              : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                              <History className="w-3.5 h-3.5" />
                            </div>
                            <span>My History & Progress</span>
                          </div>
                          {pathname?.startsWith('/results') && <Check className="w-3.5 h-3.5 text-[#4F46E5]" />}
                        </Link>
                      </div>
                    </div>

                    {/* Sign Out Button */}
                    <div className="pt-2 mt-1 border-t border-gray-100 px-2">
                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          signOut({ callbackUrl: '/' });
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 text-rose-500" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  href="/signin"
                  className="px-4 py-2 bg-white text-[#4F46E5] text-xs font-black rounded-xl hover:bg-indigo-50 shadow-sm transition-all"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="px-4 py-2 bg-indigo-700/50 hover:bg-indigo-700 text-white text-xs font-black rounded-xl border border-indigo-400/40 transition-all"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle Button */}
          <div className="flex md:hidden items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-indigo-200 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#4338CA] border-t border-indigo-700 px-4 pt-3 pb-5 space-y-3">
          <nav className="space-y-1">
            {navLinks.map((link) => {
              const active = isLinkActive(link.href, link.exact);
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'text-indigo-100 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <link.icon className="w-4 h-4 opacity-80" />
                  <span>{link.name}</span>
                </Link>
              );
            })}
            {session?.user && (
              <>
                <Link
                  href="/profile"
                  id="mobile-nav-profile-link"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                    pathname?.startsWith('/profile')
                      ? 'bg-white/20 text-white'
                      : 'text-indigo-100 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <User className="w-4 h-4 opacity-80" />
                  <span>My Profile</span>
                </Link>
                <Link
                  href="/results/history"
                  id="mobile-nav-history-link"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                    pathname?.startsWith('/results')
                      ? 'bg-white/20 text-white'
                      : 'text-indigo-100 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <History className="w-4 h-4 opacity-80" />
                  <span>My History</span>
                </Link>
              </>
            )}
          </nav>

          <div className="pt-3 border-t border-indigo-700/80">
            {status === 'loading' ? (
              <div className="text-xs text-indigo-200 py-2">Loading...</div>
            ) : session?.user ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold truncate text-white" title={session.user.email || ''}>
                    {session.user.email}
                  </span>
                  <span className="px-2 py-0.5 bg-[#FCD34D] text-[#1E1B4B] text-[10px] font-black uppercase tracking-wider rounded-md">
                    {role || 'User'}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    signOut({ callbackUrl: '/' });
                  }}
                  className="w-full text-left px-3 py-2 text-xs font-bold text-indigo-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  href="/signin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center px-4 py-2.5 bg-white text-[#4F46E5] text-sm font-black rounded-xl hover:bg-indigo-50 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center px-4 py-2.5 bg-indigo-700/60 text-white border border-indigo-400/40 text-sm font-black rounded-xl hover:bg-indigo-700 transition-colors"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
