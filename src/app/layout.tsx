import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

import EmergencyWidget from '@/components/EmergencyWidget';
import Script from 'next/script';

const inter = Inter({ subsets: ['latin'] });
export const metadata: Metadata = {
  title: 'BlaBlaBike - Your Bike Ride-Sharing Platform',
  description: 'Share your bike rides and travel costs with BlaBlaBike.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-50 flex flex-col overflow-x-hidden`}>
        <Navbar />
        <main className="flex-grow pt-20">
          {children}
        </main>
        <Footer />
        
        {/* Help Center Emergency Widgets button view render align panel */}
        <EmergencyWidget />

        {/* Google Translate Integration scripts support layout configure framework wrapper setup */}
        <Script id="google-translate-init" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: `
          window.googleTranslateElementInit = function() {
            new google.translate.TranslateElement({
              pageLanguage: 'en',
              includedLanguages: 'en,hi,mr,bn,gu,ta,te,kn,ml,pa'
            }, 'google_translate_element');
          }

        ` }} />
        <Script src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit" strategy="lazyOnload" />

        {/* Extreme Selection & Interaction Block Script with Extension Overlay Suppression */}
        <Script id="global-errors-prevention" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: `
          // 1. Suppress Next.js Overlay for Chrome Extension Errors
          window.addEventListener('error', (event) => {
            if (event.filename && event.filename.includes('chrome-extension://')) {
              event.stopImmediatePropagation();
            }
          });

          // 2. Prevent selection & interaction unless on API Docs
          if (!window.location.pathname.startsWith('/api-docs')) {
            const block = (e) => { e.preventDefault(); return false; };
            document.addEventListener('selectstart', block);
            document.addEventListener('copy', block);
            document.addEventListener('dragstart', block);
            document.oncontextmenu = block;
          }
        ` }} />

      </body>
    </html>
  );
}
