'use client';

import { useEffect } from 'react';

/**
 * ادعای میان‌بر محلی — هماهنگی میان‌بر سراسری با فرم‌ها.
 *
 * GlobalButtonShortcuts روی document گوش می‌دهد و هندلرهای محلی فرم‌ها
 * روی window؛ در مسیر حباب رویداد، document قبل از window است، پس میان‌بر
 * سراسری (مثلاً F4 = کلیک روی دکمه‌ی «حذف») پیش از میان‌بر محلی فرم
 * (مثلاً F4 = تراز خودکار سند، F4 = مشتری در صندوق) اجرا می‌شد و ردیف
 * حذف می‌کرد.
 *
 * هر کامپوننتی که برای کلیدی میان‌بر محلی دارد، آن کلید را اینجا «ادعا»
 * می‌کند؛ میان‌بر سراسری برای کلید ادعاشده هیچ کاری نمی‌کند و فقط
 * هندلر محلی اجرا می‌شود. ادعا با unmount آزاد می‌شود و چند ادعای
 * هم‌زمان روی یک کلید با شمارنده پشتیبانی می‌شود.
 *
 * کلیدها همان event.key هستند ('F2'، 'F4'، 'F6'، 'Escape' و…).
 * برای ذخیره با Ctrl+S / ⌘S کلید ویژه‌ی 'Control+S' به کار می‌رود.
 */

const claims = new Map<string, number>();

export function claimLocalShortcuts(keys: readonly string[]): () => void {
  for (const key of keys) claims.set(key, (claims.get(key) ?? 0) + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    for (const key of keys) {
      const next = (claims.get(key) ?? 0) - 1;
      if (next <= 0) claims.delete(key);
      else claims.set(key, next);
    }
  };
}

export function isLocallyClaimed(key: string): boolean {
  return (claims.get(key) ?? 0) > 0;
}

/** تا وقتی کامپوننت mount است، کلیدهای داده‌شده از میان‌بر سراسری گرفته می‌شوند. */
export function useClaimLocalShortcuts(keys: readonly string[]): void {
  const signature = keys.join(' ');
  useEffect(() => {
    if (!signature) return;
    return claimLocalShortcuts(signature.split(' '));
  }, [signature]);
}
