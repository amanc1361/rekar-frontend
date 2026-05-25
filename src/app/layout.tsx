import type { Metadata } from 'next';
import { APP_METADATA } from '@/constants/app';
import { ThemeProvider } from '@/components/layout/ThemeProvider';
import { FormKeyboardNavigation } from '@/components/keyboard/FormKeyboardNavigation';
import { GlobalButtonShortcuts } from '@/components/keyboard/GlobalButtonShortcuts';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: APP_METADATA.title.default,
    template: APP_METADATA.title.template,
  },
  description: APP_METADATA.description,
  icons: {
    icon: '/favicon.ico',
  },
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
          <GlobalButtonShortcuts />
          <FormKeyboardNavigation />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
