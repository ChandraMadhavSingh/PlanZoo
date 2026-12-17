import type { Metadata, Viewport } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import MobileNav from '@/components/MobileNav';
import BackendHealthGate from '@/components/BackendHealthGate';
import { AuthProvider } from '@/lib/auth';
import { LanguageProvider } from '@/lib/language';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: 'PlanZoo — Event Services Marketplace | Customer Portal',
  description:
    'Discover, plan, compare, book, and celebrate. PlanZoo is the luxury event-services marketplace for venues, photographers, caterers, decorators, DJs, and makeup artists.',
  keywords: [
    'event planning',
    'wedding marketplace',
    'book wedding venue',
    'wedding photographers',
    'catering services',
    'event decorators',
    'PlanZoo customer portal',
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning className="font-sans">
        <LanguageProvider>
          <AuthProvider>
            <BackendHealthGate>
              <Navbar />
              <main>{children}</main>
              <MobileNav />
            </BackendHealthGate>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
