'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Providers } from '@/app/providers';
import { GlobalAnnouncement } from '@/components/GlobalAnnouncement';
import { Navbar } from '@/components/Navbar';
import { MaintenanceGate } from '@/components/MaintenanceGate';
import { Footer } from '@/components/Footer';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isGatewayRoute = pathname === '/go' || pathname?.startsWith('/go/');

  // /go is a static, zero-DB, zero-auth gateway: bypass SessionProvider, site-config, navbar, and footer
  if (isGatewayRoute) {
    return <>{children}</>;
  }

  return (
    <Providers>
      <GlobalAnnouncement />
      <Navbar />
      <MaintenanceGate>
        <main suppressHydrationWarning className="flex-1 flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
      </MaintenanceGate>
      <Footer />
    </Providers>
  );
}
