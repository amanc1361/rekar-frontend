import type { MetadataRoute } from 'next';

/**
 * manifest — نصب پنل روی موبایل/دسکتاپ مثل اپ.
 * برای فروشگاه‌داری که با موبایل فاکتور می‌زند یا موجودی چک می‌کند.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ریکار — حسابداری و فروشگاه',
    short_name: 'ریکار',
    description: 'حسابداری، انبار، فروش و فروشگاه آنلاین',
    start_url: '/dashboard',
    display: 'standalone',
    orientation: 'any',
    dir: 'rtl',
    lang: 'fa',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
