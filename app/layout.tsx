import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';
import { BottomNav } from '@/components/ui/BottomNav';

const geist = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'バドミントン集合場所探し',
  description: 'みんなが集まりやすい体育館を見つけよう',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={`${geist.variable} h-full`}>
      <body className="min-h-full bg-gray-50 font-sans antialiased">
        <div className="mx-auto max-w-md min-h-screen pb-16">{children}</div>
        <BottomNav />
      </body>
    </html>
  );
}
