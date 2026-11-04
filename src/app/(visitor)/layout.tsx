import type { Metadata, Viewport } from 'next';
import 'leaflet/dist/leaflet.css';
import { SyncStatusBar } from '@/features/visitor/components/SyncStatusBar';
import { ServiceWorkerRegister } from '@/features/visitor/components/ServiceWorkerRegister';
import { PRIVATE_ROBOTS } from '@/lib/seo';
import { AppInteractionProviders } from '@/components/layout/AppInteractionProviders';

export const metadata: Metadata = {
  title: 'رکار ویزیتور',
  description: 'پنل ویزیتور رکار - ثبت سفارش حضوری',
  manifest: '/visitor-manifest.json',
  robots: PRIVATE_ROBOTS,
  appleWebApp: {
    capable: true,
    title: 'رکار ویزیتور',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: '#15803d',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function VisitorRouteGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AppInteractionProviders />
      <div
        className="min-h-dvh bg-[var(--bg-secondary)] text-[var(--text-primary)]"
        dir="rtl"
      >
        <ServiceWorkerRegister />
        <SyncStatusBar />
        {children}
      </div>
    </>
  );
}
