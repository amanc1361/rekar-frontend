'use client';

import { useState, useTransition } from 'react';
import { LogOut } from 'lucide-react';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { leaveTenantAction } from '../actions/membership';

/** خروج از شرکت (عضو غیرمالک): عضو دارای سابقه غیرفعال می‌شود و تاریخچه‌اش می‌ماند؛ مالک باخبر می‌شود */
export function LeaveTenantButton({ tenantId, tenantName }: { tenantId: string; tenantName: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const leave = async () => {
    if (!await confirmAction(`از شرکت «${tenantName}» خارج می‌شوید؟ دسترسی شما به این شرکت قطع می‌شود و برای بازگشت، مدیر باید دوباره دعوتتان کند.`)) return;
    setError(null);
    start(async () => {
      const r = await leaveTenantAction(tenantId);
      if (r.status === 'error') setError(r.message);
    });
  };
  return (
    <div className="flex items-center gap-2">
      {error && <span className="text-xs text-[var(--danger)]">{error}</span>}
      <button type="button" onClick={leave} disabled={pending}
        className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--danger)] disabled:opacity-50">
        <LogOut size={13} /> {pending ? 'در حال خروج…' : 'خروج از شرکت'}
      </button>
    </div>
  );
}
