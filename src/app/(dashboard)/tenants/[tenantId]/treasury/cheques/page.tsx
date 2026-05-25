import Link from 'next/link';
import { Plus, FileCheck } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Button, Alert, Badge } from '@/components/ui';
import { listChequesAction } from '@/features/treasury/actions';
import { formatNumber } from '@/lib/utils';
import { chequeDirectionLabel } from '@/features/treasury/helpers';
import { ChequeStatusBadge } from '@/features/treasury/components/ChequeStatusBadge';
import type { ChequeDirection } from '@/types/api';
import { Permitted } from '@/features/rbac/components/Permitted';

type Props = { params: Promise<{ tenantId: string }>; searchParams: Promise<Record<string, string>> };

export default async function ChequesPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const result = await listChequesAction(tenantId, {
    direction: sp.direction as ChequeDirection | undefined,
    per_page: 100,
  });

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
      <div className="space-y-6">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-xl font-semibold mt-1">چک‌ها</h1>
        </div>
        <Alert variant="danger">{result.message}</Alert>
      </div>
      </TenantModulePageContainer>
    );
  }

  const cheques = result.data.data;

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-xl font-semibold">چک‌ها</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">چک‌های دریافتی و صادره</p>
        </div>
        <Permitted permission="treasury:cheque:create">
          <Link href={`/tenants/${tenantId}/treasury/cheques/new`}>
          <Button variant="primary" iconStart={<Plus size={14} />}>ثبت چک</Button>
        </Link>
        </Permitted>
      </div>

      <div className="flex gap-2">
        <Link href={`/tenants/${tenantId}/treasury/cheques`}>
          <Button variant={!sp.direction ? 'primary' : 'ghost'} size="sm">همه</Button>
        </Link>
        <Link href={`/tenants/${tenantId}/treasury/cheques?direction=received`}>
          <Button variant={sp.direction === 'received' ? 'primary' : 'ghost'} size="sm">دریافتی</Button>
        </Link>
        <Link href={`/tenants/${tenantId}/treasury/cheques?direction=issued`}>
          <Button variant={sp.direction === 'issued' ? 'primary' : 'ghost'} size="sm">صادره</Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {cheques.length === 0 ? (
            <div className="p-12 text-center">
              <FileCheck size={36} className="mx-auto mb-3 text-[var(--text-tertiary)] opacity-40" />
              <p className="text-sm text-[var(--text-tertiary)] mb-4">هنوز چکی ثبت نشده</p>
              <Permitted permission="treasury:cheque:create">
          <Link href={`/tenants/${tenantId}/treasury/cheques/new`}>
                <Button variant="primary" iconStart={<Plus size={14} />}>ثبت اولین چک</Button>
              </Link>
        </Permitted>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-3 py-2 text-start">شماره چک</th>
                    <th className="px-3 py-2 text-start">نوع</th>
                    <th className="px-3 py-2 text-start">صاحب چک</th>
                    <th className="px-3 py-2 text-start">بانک</th>
                    <th className="px-3 py-2 text-start">سررسید</th>
                    <th className="px-3 py-2 text-end">مبلغ</th>
                    <th className="px-3 py-2 text-center">وضعیت</th>
                  </tr>
                </thead>
                <tbody>
                  {cheques.map((c) => (
                    <tr key={c.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]">
                      <td className="px-3 py-2">
                        <Link href={`/tenants/${tenantId}/treasury/cheques/${c.id}`} className="font-mono text-xs hover:underline" dir="ltr">
                          {c.cheque_number}
                        </Link>
                      </td>
                      <td className="px-3 py-2">
                        <Badge variant={c.direction === 'received' ? 'success' : 'info'} size="sm">
                          {chequeDirectionLabel(c.direction)}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 text-xs">{c.payer_name}</td>
                      <td className="px-3 py-2 text-xs">{c.bank_name}</td>
                      <td className="px-3 py-2 text-xs">{c.due_date}</td>
                      <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(c.amount)}</td>
                      <td className="px-3 py-2 text-center"><ChequeStatusBadge status={c.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
    </TenantModulePageContainer>
  );
}
