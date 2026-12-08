import type { Metadata } from 'next';
import './globals.css';
import { BirthdayProvider } from '@/context/birthday-context';
import { AppShell } from '@/components/layout/app-shell';

export const metadata: Metadata = {
  title: 'Birthday Buddy — Personal Birthday Tracker & Gift Planner',
  description:
    'Your personal digital birthday assistant for tracking birthdays, smart age calculations, gift planning, wishes, and advance reminders.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <BirthdayProvider>
          <AppShell>{children}</AppShell>
        </BirthdayProvider>
      </body>
    </html>
  );
}
