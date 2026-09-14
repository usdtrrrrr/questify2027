'use client';

import Link from 'next/link';
import { LucideIcon, LogOut, User, History } from 'lucide-react';
import { UserRoleBadge } from '@/components/UserRoleBadge';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface NavLinkItem {
  name: string;
  href: string;
  exact: boolean;
  icon: LucideIcon;
}

interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  navLinks: NavLinkItem[];
  pathname: string;
  session: any;
  status: 'loading' | 'authenticated' | 'unauthenticated';
  role?: string;
  onSignOut: () => void;
}

export function MobileNavDrawer({
  isOpen,
  onClose,
  navLinks,
  pathname,
  session,
  status,
  role,
  onSignOut
}: MobileNavDrawerProps) {
  const { t } = useLanguage();

  if (!isOpen) return null;

  const isLinkActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname?.startsWith(href) || false;
  };

  return (
    <div className="md:hidden bg-primary border-t border-primary/90 px-4 pt-3 pb-5 space-y-3" id="mobile-nav-drawer">
      <nav className="space-y-1">
        {navLinks.map((link) => {
          const active = isLinkActive(link.href, link.exact);
          return (
            <Link
              key={link.name}
              href={link.href}
              onClick={onClose}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                active
                  ? 'bg-white/20 text-white'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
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
              onClick={onClose}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                pathname?.startsWith('/profile')
                  ? 'bg-white/20 text-white'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <User className="w-4 h-4 opacity-80" />
              <span>{t('nav.profile')}</span>
            </Link>
            <Link
              href="/results/history"
              id="mobile-nav-history-link"
              onClick={onClose}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                pathname?.startsWith('/results')
                  ? 'bg-white/20 text-white'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <History className="w-4 h-4 opacity-80" />
              <span>{t('nav.history')}</span>
            </Link>
          </>
        )}
      </nav>

      <div className="pt-3 border-t border-white/20">
        {status === 'loading' ? (
          <div className="text-xs text-white/80 py-2">Loading...</div>
        ) : session?.user ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold truncate text-white" title={session.user.email || ''}>
                {session.user.email}
              </span>
              <UserRoleBadge role={role} size="xs" />
            </div>
            <button
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="w-full text-left px-3 py-2 text-xs font-bold text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              {t('nav.signOut')}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 pt-1">
            <Link
              href="/signin"
              onClick={onClose}
              className="w-full text-center px-4 py-2.5 bg-white text-primary text-sm font-black rounded-xl hover:bg-slate-50 transition-colors"
            >
              {t('nav.signIn')}
            </Link>
            <Link
              href="/signup"
              onClick={onClose}
              className="w-full text-center px-4 py-2.5 bg-black/20 text-white border border-white/20 text-sm font-black rounded-xl hover:bg-black/30 transition-colors"
            >
              {t('nav.signUp')}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
