import type { Metadata } from 'next';
import './globals.css'; // Global styles
import { AppShell } from '@/components/AppShell';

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
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
