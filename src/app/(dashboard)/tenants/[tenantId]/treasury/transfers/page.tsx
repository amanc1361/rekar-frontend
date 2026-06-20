import Link from 'next/link';
import { ArrowLeftRight, Printer } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { F2ShortcutLinkButton } from '@/components/keyboard/F2ShortcutLinkButton';
import { Card, CardContent, Badge, Alert } from '@/components/ui';
import { listTransfersAction } from '@/features/treasury/actions';
import { formatNumber } from '@/lib/utils';
import { treasuryMethodLabel, treasuryAccountTypeLabel } from '@/features/treasury/helpers';

type Props = { params: Promise<{ tenantId: string }> };

export default async function TransfersPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listTransfersAction(tenantId, { per_page: 100 });

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
      <div className="space-y-6">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-xl font-semibold mt-1">انتقال داخلی</h1>
        </div>
        <Alert variant="danger">{result.message}</Alert>
      </div>
      </TenantModulePageContainer>
    );
  }

  const items = result.data.data;

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-xl font-semibold">انتقال داخلی</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">انتقال بین صندوق‌ها و بانک‌ها</p>
        </div>
        <F2ShortcutLinkButton href={`/tenants/${tenantId}/treasury/transfers/new`}>
          انتقال جدید
        </F2ShortcutLinkButton>
      </div>

      <Card>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <div className="p-12 text-center">
              <ArrowLeftRight size={36} className="mx-auto mb-3 text-[var(--text-tertiary)] opacity-40" />
              <p className="text-sm text-[var(--text-tertiary)] mb-4">هنوز انتقالی ثبت نشده</p>
              <F2ShortcutLinkButton href={`/tenants/${tenantId}/treasury/transfers/new`}>
                ثبت اولین انتقال
              </F2ShortcutLinkButton>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-3 py-2 text-start">شماره</th>
                    <th className="px-3 py-2 text-start">تاریخ</th>
                    <th className="px-3 py-2 text-start">از</th>
                    <th className="px-3 py-2 text-start">به</th>
                    <th className="px-3 py-2 text-start">روش</th>
                    <th className="px-3 py-2 text-end">مبلغ</th>
                    <th className="px-3 py-2 text-end">کارمزد</th>
                    <th className="px-3 py-2 text-center">وضعیت</th>
                    <th className="px-3 py-2 text-center w-12"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((t) => (
                    <tr key={t.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]">
                      <td className="px-3 py-2 font-mono text-xs">#{t.transfer_number}</td>
                      <td className="px-3 py-2 text-xs">{t.transfer_date}</td>
                      <td className="px-3 py-2 text-xs">{treasuryAccountTypeLabel(t.from_type)}</td>
                      <td className="px-3 py-2 text-xs">{treasuryAccountTypeLabel(t.to_type)}</td>
                      <td className="px-3 py-2 text-xs">{treasuryMethodLabel(t.method)}</td>
                      <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(t.amount)}</td>
                      <td className="px-3 py-2 text-end tabular-nums text-xs text-[var(--text-tertiary)]">{Number(t.fee) > 0 ? formatNumber(t.fee) : '—'}</td>
                      <td className="px-3 py-2 text-center">
                        {t.is_voided ? <Badge variant="danger" size="sm">ابطال</Badge> : <Badge variant="success" size="sm">ثبت‌شده</Badge>}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <Link
                          href={`/tenants/${tenantId}/treasury/transfers/${t.id}/print`}
                          target="_blank"
                          className="inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                          title="چاپ فیش"
                        >
                          <Printer size={14} />
                        </Link>
                      </td>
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
