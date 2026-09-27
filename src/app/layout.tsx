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
  // favicon.ico و آیکن‌های ریشه‌ی public در revert «add otp» ناخواسته حذف
  // شده بودند؛ تب مرورگر آیکن پیش‌فرض نشان می‌داد.
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
      { url: '/icons/rekar-icon-light-32.png', type: 'image/png', sizes: '32x32' },
      { url: '/icons/rekar-icon-light-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: '/icons/apple-touch-icon.png',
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
