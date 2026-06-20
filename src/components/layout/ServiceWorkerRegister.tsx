'use client';

import { useEffect } from 'react';

// ثبت Service Worker برای نصب‌پذیری PWA (فقط در production و مرورگرهای پشتیبان)
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      process.env.NODE_ENV !== 'production'
    ) {
      return;
    }
    const onLoad = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // ثبت ناموفق نباید چیزی را خراب کند؛ بی‌صدا رد می‌شویم
      });
    };
    window.addEventListener('load', onLoad);
    return () => window.removeEventListener('load', onLoad);
  }, []);

  return null;
}
