'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import { Menu, X, Compass, Shield, GraduationCap, Home, LogOut, History } from 'lucide-react';

export function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    ...(session?.user ? [{ name: 'My History', href: '/results/history', exact: false, icon: History }] : []),
    ...(isAdmin ? [{ name: 'Admin Panel', href: '/admin', exact: false, icon: Shield }] : []),
    ...(isEducator ? [{ name: 'Educator Workspace', href: '/educator', exact: false, icon: GraduationCap }] : []),
  ];

  const isLinkActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname?.startsWith(href) || false;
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

          {/* Right: Auth / Profile Controls (Desktop) */}
          <div className="hidden md:flex items-center gap-4">
            {status === 'loading' ? (
              <div className="text-xs text-indigo-200 animate-pulse">Loading...</div>
            ) : session?.user ? (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2.5 pl-3 pr-2 py-1.5 bg-indigo-900/40 border border-indigo-400/30 rounded-xl">
                  <span className="text-xs font-semibold text-indigo-100 max-w-[160px] truncate" title={session.user.email || ''}>
                    {session.user.email}
                  </span>
                  <span className="px-2 py-0.5 bg-[#FCD34D] text-[#1E1B4B] text-[10px] font-black uppercase tracking-wider rounded-md">
                    {role || 'User'}
                  </span>
                </div>
                <button
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-100 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                  title="Sign out of your account"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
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
