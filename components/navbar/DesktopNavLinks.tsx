'use client';

import Link from 'next/link';
import { LucideIcon } from 'lucide-react';

interface NavLinkItem {
  name: string;
  href: string;
  exact: boolean;
  icon: LucideIcon;
}

interface DesktopNavLinksProps {
  navLinks: NavLinkItem[];
  pathname: string;
}

export function DesktopNavLinks({ navLinks, pathname }: DesktopNavLinksProps) {
  const isLinkActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname?.startsWith(href) || false;
  };

  return (
    <nav className="hidden md:flex items-center space-x-1" id="desktop-nav-links">
      {navLinks.map((link) => {
        const active = isLinkActive(link.href, link.exact);
        return (
          <Link
            key={link.name}
            href={link.href}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-bold transition-all ${
              active
                ? 'bg-white/20 text-white shadow-inner'
                : 'text-white/80 hover:bg-white/10 hover:text-white'
            }`}
          >
            <link.icon className="w-4 h-4 opacity-80" />
            <span>{link.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
