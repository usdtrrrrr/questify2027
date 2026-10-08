import type { Metadata } from 'next';
import './globals.css'; // Global styles
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Providers } from './providers';
import { GlobalAnnouncement } from '@/components/GlobalAnnouncement';
import { MaintenanceGate } from '@/components/MaintenanceGate';

export const metadata: Metadata = {
  title: 'Questify - Digital Skills Assessment Platform',
  description: 'Interactive digital skills assessment platform with educator test creation, multiple question formats, and detailed performance analytics.',
  openGraph: {
    title: 'Questify - Digital Skills Assessment Platform',
    description: 'Interactive digital skills assessment platform with educator test creation, multiple question formats, and detailed performance analytics.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Questify - Digital Skills Assessment Platform',
    description: 'Interactive digital skills assessment platform with educator test creation, multiple question formats, and detailed performance analytics.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <body suppressHydrationWarning className="min-h-screen flex flex-col font-sans bg-paper text-ink">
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
      </body>
    </html>
  );
}
