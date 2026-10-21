import type { Metadata, Viewport } from 'next';
import { APP_METADATA } from '@/constants/app';
import { ThemeProvider } from '@/components/layout/ThemeProvider';
import { ServiceWorkerRegister } from '@/components/layout/ServiceWorkerRegister';
import { FormKeyboardNavigation } from '@/components/keyboard/FormKeyboardNavigation';
import { GlobalButtonShortcuts } from '@/components/keyboard/GlobalButtonShortcuts';
import { NumericInputGuard } from '@/components/keyboard/NumericInputGuard';
import { ConfirmDialogHost } from '@/components/ui/ConfirmDialog';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://rekar.ir'),
  title: {
    default: APP_METADATA.title.default,
    template: APP_METADATA.title.template,
  },
  description: APP_METADATA.description,
  manifest: '/manifest.webmanifest',
  applicationName: 'ریکار',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'ریکار',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48 64x64' },
      { url: '/favicon-16.png', type: 'image/png', sizes: '16x16' },
      { url: '/favicon-32.png', type: 'image/png', sizes: '32x32' },
      { url: '/favicon-48.png', type: 'image/png', sizes: '48x48' },
      { url: '/favicon-64.png', type: 'image/png', sizes: '64x64' },
      { url: '/icons/icon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: '/icons/apple-touch-icon.png',
    shortcut: '/favicon.ico',
  },
  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    title: APP_METADATA.title.default,
    description: APP_METADATA.description,
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ریکار — نرم‌افزار حسابداری ابری',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: APP_METADATA.title.default,
    description: APP_METADATA.description,
    images: ['/og-image.png'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        {/* جلوگیری از flash تم — قبل از hydration تم را اعمال می‌کنیم */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('rekar-theme');
                  var theme = stored || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
                  document.documentElement.setAttribute('data-theme', theme);
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="antialiased">
        <ThemeProvider>
          <ServiceWorkerRegister />
          <GlobalButtonShortcuts />
          <FormKeyboardNavigation />
          <NumericInputGuard />
          <ConfirmDialogHost />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
