'use client';

import { useEffect } from 'react';

/**
 * ServiceWorkerRegister — service worker را در اولین mount ثبت می‌کند
 *
 * فقط در production کار می‌کند (در dev mode، Next.js HMR را خراب می‌کند)
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator)) return;
    // فقط production
    if (process.env.NODE_ENV !== 'production') return;

    const register = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/visitor-sw.js', {
          scope: '/v/',
        });
        // log برای debugging
        // eslint-disable-next-line no-console
        console.info('[SW] registered, scope:', reg.scope);
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('[SW] registration failed:', e);
      }
    };

    // delay until window load
    if (document.readyState === 'complete') {
      void register();
    } else {
      window.addEventListener('load', register, { once: true });
    }
  }, []);

  return null;
}
