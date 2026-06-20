import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listSettlementsAction, listDevicesAction } from '@/features/pos/actions';
import { Alert, Button, Badge, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import Link from 'next/link';
import {
  CheckCircle2, Plus, ArrowRight, AlertTriangle, FileText,
} from 'lucide-react';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ device_id?: string; from?: string; to?: string }>;
};

export const metadata = { title: 'تسویه‌های POS' };

export default async function SettlementsPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const [stR, devicesR] = await Promise.all([
    listSettlementsAction(tenantId, {
      device_id: sp.device_id,
      from: sp.from, to: sp.to,
      limit: 100,
    }),
    listDevicesAction(tenantId),
  ]);

  if (stR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{stR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const items = stR.data.items;
  const total = stR.data.total;
  const devices = devicesR.status === 'success' ? devicesR.data : [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-center justify-between flex-wrap gap-3 mt-1 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            تسویه‌های POS
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            مجموع: {toFa(total)} تسویه — تطبیق تراکنش POS با واریز بانک
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PrintButton filename="pos-settlements" />
          <Link href={`/tenants/${tenantId}/treasury/pos`}>
            <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
          </Link>
          <Link href={`/tenants/${tenantId}/treasury/pos/settlements/new`}>
            <Button variant="primary" iconStart={<Plus size={14} />}>تسویه جدید</Button>
          </Link>
        </div>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <CheckCircle2 size={36} className="mx-auto text-[var(--text-tertiary)] mb-3 opacity-50" />
            <h3 className="font-semibold mb-1">تسویه‌ای ثبت نشده</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              تراکنش‌های POS را با واریزی‌های بانکی تطبیق دهید
            </p>
            <Link href={`/tenants/${tenantId}/treasury/pos/settlements/new`}>
              <Button variant="primary" iconStart={<Plus size={14} />}>اولین تسویه</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="p-2 text-start">تاریخ تسویه</th>
                    <th className="p-2 text-start">دستگاه</th>
                    <th className="p-2 text-start">حساب بانکی</th>
                    <th className="p-2 text-end">جمع کل</th>
                    <th className="p-2 text-end">کارمزد</th>
                    <th className="p-2 text-end">خالص</th>
                    <th className="p-2 text-end">تعداد</th>
                    <th className="p-2 text-start">وضعیت</th>
                    <th className="p-2 text-start">سند</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((s) => (
                    <tr key={s.id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--bg-secondary)]/30">
                      <td className="p-2 text-xs tabular-nums" dir="ltr">
                        {formatIsoJalali(s.settlement_date)}
                      </td>
                      <td className="p-2 text-xs">{s.device_name || '—'}</td>
                      <td className="p-2 text-xs">{s.bank_account_name}</td>
                      <td className="p-2 text-end tabular-nums">{formatNumber(s.gross_amount)}</td>
                      <td className="p-2 text-end tabular-nums text-[var(--warning)]">
                        {Number(s.fee_amount) > 0 ? formatNumber(s.fee_amount) : '—'}
                      </td>
                      <td className="p-2 text-end tabular-nums font-medium text-[var(--success)]">
                        {formatNumber(s.net_amount)}
                      </td>
                      <td className="p-2 text-end tabular-nums text-xs">{toFa(s.transaction_count)}</td>
                      <td className="p-2">
                        {s.status === 'matched' ? (
                          <Badge variant="success" size="sm">
                            <span className="inline-flex items-center gap-1">
                              <CheckCircle2 size={9} />
                              تطبیق
                            </span>
                          </Badge>
                        ) : (
                          <Badge variant="warning" size="sm">
                            <span className="inline-flex items-center gap-1">
                              <AlertTriangle size={9} />
                              اختلاف
                            </span>
                          </Badge>
                        )}
                      </td>
                      <td className="p-2">
                        {s.document_number > 0 && (
                          <Link
                            href={`/tenants/${tenantId}/accounting/journal/${s.journal_entry_id}`}
                            className="text-xs text-[var(--accent,#3b82f6)] hover:underline inline-flex items-center gap-0.5"
                          >
                            <FileText size={10} />
                            {toFa(s.document_number)}
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </TenantModulePageContainer>
  );
}
