'use client';

import { clearAllDrafts, clearDraftsForUser } from '@/lib/drafts/useFormDraft';
import { clearWorkspaceTabs } from '@/components/layout/WorkspaceTabs';
import { stopSupportAction } from './actions';

/**
 * پایان نشست پشتیبانی: پیش‌نویس‌های سندِ کاربر هدف از این دستگاه پاک می‌شود
 * تا روی دستگاه مشترک برای نفر بعدی نماند.
 */
export function SupportStopButton({ userId }: { userId?: string }) {
  return (
    <form
      action={stopSupportAction}
      onSubmit={() => { if (userId) clearDraftsForUser(userId); else clearAllDrafts(); clearWorkspaceTabs(); }}
    >
      <button className="rounded border border-amber-700 px-3 py-1 font-bold">
        پایان پشتیبانی و بازگشت به ادمین
      </button>
    </form>
  );
}
