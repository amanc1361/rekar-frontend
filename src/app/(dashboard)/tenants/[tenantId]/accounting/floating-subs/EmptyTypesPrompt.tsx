'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { Alert, Button, Card, CardContent } from '@/components/ui';
import { seedDefaultAccountsAction } from '@/features/accounting/actions';

type Props = { tenantId: string };

export function EmptyTypesPrompt({ tenantId }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onSeed() {
    setError(null);
    startTransition(async () => {
      const r = await seedDefaultAccountsAction(tenantId);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.refresh();
    });
  }

  return (
    <Card>
      <CardContent className="p-8 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-[var(--bg-secondary)] flex items-center justify-center">
          <Sparkles size={20} className="text-[var(--brand-primary)]" />
        </div>
        <div>
          <h3 className="font-semibold text-base">شروع کار با داده‌های پیش‌فرض</h3>
          <p className="text-sm text-[var(--text-tertiary)] mt-2 max-w-md mx-auto">
            هنوز انواع تفصیلی شناور (مشتری، تأمین‌کننده، پروژه، ...) و سرفصل‌های پایه برای این شرکت
            ایجاد نشده‌اند. با یک کلیک، تمام موارد لازم برای شروع کار راه‌اندازی می‌شود.
          </p>
        </div>

        {error && <Alert variant="danger">{error}</Alert>}

        <Button onClick={onSeed} loading={pending} iconStart={<Sparkles size={14} />}>
          راه‌اندازی خودکار
        </Button>

        <p className="text-xs text-[var(--text-tertiary)]">
          شامل: ۶ نوع تفصیلی پایه + بیش از ۵۰ سرفصل حسابداری استاندارد
        </p>
      </CardContent>
    </Card>
  );
}
