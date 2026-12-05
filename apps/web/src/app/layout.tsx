import type { Metadata } from 'next';
import { Cormorant_Garamond, Noto_Sans_Ethiopic, Plus_Jakarta_Sans } from 'next/font/google';
import { LanguageProvider } from '@/lib/i18n';
import './globals.css';

const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600', '700'],
});

const serif = Cormorant_Garamond({
  subsets: ['latin'],
  variable: '--font-serif',
  weight: ['500', '600', '700'],
});

const ethiopic = Noto_Sans_Ethiopic({
  subsets: ['ethiopic'],
  variable: '--font-ethiopic',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'WAKA — Ethiopian Orthodox Cultural & Digital Education',
  description:
    'A calm, centralized learning sanctuary for Zema, Kine, Kidase, Yekal Timhert, and traditional sacred instruments.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${ethiopic.variable}`}>
      <body className="min-h-screen bg-[#FAF8F2] text-[#292D29] antialiased">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
