'use client';

import type { ReactNode } from 'react';
import { ArrowRight, Printer } from 'lucide-react';
import { Button } from '@/components/ui';

/** صفحه‌ی مسیر چاپ: نوار ابزار (چاپ دوباره، بازگشت)؛ چاپ خود سند با قالب واحد */
export function PrintPreviewShell({ title, onPrint, children }: { title: string; onPrint: () => void; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6">
      <div className="flex items-center justify-between rounded-lg border border-[var(--border-primary)] p-4">
        <div className="font-semibold">{title}</div>
        <div className="flex gap-2">
          <Button variant="outline" iconStart={<ArrowRight size={14} />} onClick={() => window.history.back()}>بازگشت</Button>
          <Button variant="primary" iconStart={<Printer size={14} />} onClick={onPrint}>چاپ</Button>
        </div>
      </div>
      <p className="text-sm text-[var(--text-secondary)]">پنجره‌ی چاپ به‌طور خودکار باز می‌شود؛ برای چاپ دوباره دکمه‌ی «چاپ» را بزنید.</p>
      {children}
    </div>
  );
}
