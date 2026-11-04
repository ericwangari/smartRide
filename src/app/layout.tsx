import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ShuleRide — Kenyan School Transport & QR Boarding Tracker',
  description: 'Multi-Tenant School Transport Logistics & Student QR Attendance System',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-yellow-400 selection:text-slate-900">
        {children}
      </body>
    </html>
  );
}
