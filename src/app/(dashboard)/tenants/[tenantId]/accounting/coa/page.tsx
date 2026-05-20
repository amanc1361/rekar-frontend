import Link from 'next/link';
import { Plus, Sparkles, AlertCircle } from 'lucide-react';
import { Button, Alert } from '@/components/ui';
import { getAccountTreeAction } from '@/features/accounting/actions';
import { CoaPageClient } from './CoaPageClient';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = {
  title: 'سرفصل های حسابداری',
};

export default async function CoaPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await getAccountTreeAction(tenantId);

  return (
    <div className="max-w-5xl mx-auto py-6 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link
            href={`/tenants/${tenantId}/accounting`}
            className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
          >
            ← حسابداری
          </Link>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1"> سرفصل های حسابداری</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            ساختار درختی سرفصل‌های حسابداری
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/accounting/coa/new`}>
          <Button variant="primary" size="sm" iconStart={<Plus size={14} />}>
            افزودن سرفصل
          </Button>
        </Link>
      </div>

      {result.status === 'error' ? (
        <Alert variant="danger" title="خطا">
          {result.message ?? 'مشکلی در دریافت داده‌ها رخ داد'}
        </Alert>
      ) : (
        <CoaPageClient tenantId={tenantId} initialTree={result.data} />
      )}
    </div>
  );
}
