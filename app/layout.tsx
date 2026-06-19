import './globals.css';
import type { Metadata } from 'next';
import { Playfair_Display, Montserrat } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-montserrat',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Antigravity Atelier — Control Room',
  description:
    'Private control room for the Antigravity wilderness library. Manage products, categories, and orders aligned with the live Supabase catalog.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${playfair.variable} ${montserrat.variable}`}>
      <body className="bg-midnight text-cream font-sans antialiased min-h-screen">
        {children}
        <Toaster theme="dark" position="top-right" />

      </body>
    </html>
  );
}
