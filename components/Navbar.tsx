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
  Home
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { LanguageToggle } from '@/components/LanguageToggle';
import {
  DesktopNavLinks,
  NavbarProfileDropdown,
  MobileNavDrawer
} from '@/components/navbar';

export function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { t } = useLanguage();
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
    { name: t('nav.home'), href: '/', exact: true, icon: Home },
    { name: t('nav.quests'), href: '/quests', exact: false, icon: Compass },
    ...(isEducator ? [{ name: t('nav.educator'), href: '/educator', exact: false, icon: GraduationCap }] : []),
    ...(isAdmin ? [{ name: t('nav.admin'), href: '/admin', exact: false, icon: Shield }] : []),
  ];

  const handleSignOut = () => {
    signOut({ callbackUrl: '/' });
  };

  return (
    <header className="sticky top-0 z-50 bg-primary text-white border-b border-primary/90 shadow-md" id="main-navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Brand Logo & Navigation */}
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-3 group" id="navbar-brand-logo">
              <div className="w-9 h-9 bg-white rounded-xl flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <div className="w-5 h-5 bg-primary rounded-md rotate-45"></div>
              </div>
              <span className="text-2xl font-black tracking-tight italic text-white">questify</span>
            </Link>

            {/* Desktop Navigation Links */}
            <DesktopNavLinks navLinks={navLinks} pathname={pathname || ''} />
          </div>

          {/* Right: Consolidated Profile, Language Switcher & Workspace Switcher (Desktop) */}
          <div className="hidden md:flex items-center gap-3">
            <LanguageToggle variant="navbar" />

            {status === 'loading' ? (
              <div className="text-xs text-white/80 animate-pulse">Loading...</div>
            ) : session?.user ? (
              <NavbarProfileDropdown
                session={session}
                role={role}
                isEducator={isEducator}
                isAdmin={isAdmin}
                pathname={pathname || ''}
                dropdownOpen={profileDropdownOpen}
                setDropdownOpen={setProfileDropdownOpen}
                dropdownRef={dropdownRef}
                onSignOut={handleSignOut}
              />
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  href="/signin"
                  id="navbar-signin-btn"
                  className="px-4 py-2 bg-white text-primary text-xs font-black rounded-xl hover:bg-slate-50 shadow-sm transition-all"
                >
                  {t('nav.signIn')}
                </Link>
                <Link
                  href="/signup"
                  id="navbar-signup-btn"
                  className="px-4 py-2 bg-black/20 hover:bg-black/30 text-white text-xs font-black rounded-xl border border-white/20 transition-all"
                >
                  {t('nav.signUp')}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Header Actions (Language Toggle + Hamburger) */}
          <div className="flex md:hidden items-center gap-2">
            <LanguageToggle variant="navbar" />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
              id="navbar-mobile-toggle-btn"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <MobileNavDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        navLinks={navLinks}
        pathname={pathname || ''}
        session={session}
        status={status}
        role={role}
        onSignOut={handleSignOut}
      />
    </header>
  );
}
