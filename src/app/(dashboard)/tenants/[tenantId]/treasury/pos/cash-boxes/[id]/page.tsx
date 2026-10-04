import Link from 'next/link';
import { Edit, Wallet } from 'lucide-react';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Button, Badge, Alert } from '@/components/ui';
import { getCashBoxAction, listTransactionsAction } from '@/features/treasury/actions';
import { formatNumber } from '@/lib/utils';
import { treasuryMethodLabel, treasuryDirectionLabel } from '@/features/treasury/helpers';
import { Permitted } from '@/features/rbac/components/Permitted';

type Props = { params: Promise<{ tenantId: string; id: string }> };

export default async function CashBoxDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const [cbR, txR] = await Promise.all([
    getCashBoxAction(tenantId, id),
    listTransactionsAction(tenantId, { cash_box_id: id, per_page: 50 }),
  ]);

  if (cbR.status === 'error') {
    return (
      <TenantModulePageContainer>
      <div className="space-y-6">
        <div><h1 className="text-xl font-semibold">صندوق</h1></div>
        <Alert variant="danger">{cbR.message}</Alert>
      </div>
      </TenantModulePageContainer>
    );
  }

  const cb = cbR.data;
  const txs = txR.status === 'success' ? txR.data.data : [];

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <PageBackLink href={`/tenants/${tenantId}/treasury/pos/cash-boxes`}>← صندوق‌ها</PageBackLink>
          <h1 className="text-xl font-semibold">{cb.name}</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">صندوق — {cb.code}</p>
        </div>
        <Permitted permission="treasury:cash_box:update">
          <Link href={`/tenants/${tenantId}/treasury/pos/cash-boxes/${id}/edit`}>
          <Button variant="outline" iconStart={<Edit size={14} />}>ویرایش</Button>
        </Link>
        </Permitted>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card className="md:col-span-1">
          <CardContent className="p-4">
            <div className="text-xs text-[var(--text-tertiary)] mb-1">موجودی</div>
            <div className="text-2xl font-semibold tabular-nums text-emerald-600">
              {formatNumber(cb.balance ?? 0)}
              <span className="text-sm text-[var(--text-tertiary)] mx-1">{cb.currency_code}</span>
            </div>
            <div className="mt-3 flex gap-1 flex-wrap">
              {cb.is_default && <Badge variant="warning" size="sm">پیش‌فرض</Badge>}
              {cb.is_active ? <Badge variant="success" size="sm">فعال</Badge> : <Badge variant="default" size="sm">غیرفعال</Badge>}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardContent className="p-4 space-y-3 text-sm">
            <h3 className="font-semibold mb-2">اطلاعات</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">مسئول صندوق</div>
                <div>{cb.custodian_name || '—'}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">محل</div>
                <div>{cb.location || '—'}</div>
              </div>
              <div className="md:col-span-2">
                <div className="text-xs text-[var(--text-tertiary)]">توضیحات</div>
                <div>{cb.description || '—'}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b border-[var(--border-primary)] flex items-center justify-between">
            <h3 className="font-semibold text-sm">آخرین تراکنش‌ها</h3>
            <Link href={`/tenants/${tenantId}/treasury/transactions?cash_box_id=${id}`}>
              <Button variant="ghost" size="sm">مشاهده همه</Button>
            </Link>
          </div>
          {txs.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
              <Wallet size={28} className="mx-auto mb-2 opacity-40" />
              هنوز تراکنشی ثبت نشده
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-3 py-2 text-start">شماره</th>
                    <th className="px-3 py-2 text-start">تاریخ</th>
                    <th className="px-3 py-2 text-start">نوع</th>
                    <th className="px-3 py-2 text-start">روش</th>
                    <th className="px-3 py-2 text-end">مبلغ</th>
                    <th className="px-3 py-2 text-start">شرح</th>
                  </tr>
                </thead>
                <tbody>
                  {txs.map((t) => (
                    <tr key={t.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]">
                      <td className="px-3 py-2 font-mono text-xs">#{t.transaction_number}</td>
                      <td className="px-3 py-2 text-xs">{t.transaction_date}</td>
                      <td className="px-3 py-2">
                        <Badge variant={t.direction === 'in' ? 'success' : 'danger'} size="sm">
                          {treasuryDirectionLabel(t.direction)}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 text-xs">{treasuryMethodLabel(t.method)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        <span className={t.direction === 'in' ? 'text-[var(--success)]' : 'text-[var(--danger)]'}>
                          {formatNumber(t.amount)}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-xs text-[var(--text-secondary)]">{t.description || '—'}</td>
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
