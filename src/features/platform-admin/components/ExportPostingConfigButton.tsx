'use client';

import { useState, useTransition } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui';
import { exportPostingConfigAction } from '../posting/actions';

/** دانلود فایل JSON تعریف‌ها (برای تبدیل به داده‌ی پایه‌ی سیستم) */
export function ExportPostingConfigButton() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const download = () => start(async () => {
    setError(null);
    const r = await exportPostingConfigAction();
    if (r.status === 'error') return setError(r.message);
    const url = URL.createObjectURL(new Blob([r.data], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'rekar-posting-config.json' });
    a.click();
    URL.revokeObjectURL(url);
  });
  return (
    <div className="flex items-center gap-2">
      {error && <span className="text-xs text-[var(--danger)]">{error}</span>}
      <Button type="button" variant="secondary" size="sm" iconStart={<Download size={14} />} loading={pending} onClick={download}>خروجی تعریف‌ها</Button>
    </div>
  );
}
