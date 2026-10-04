import Link from 'next/link';
import { Edit, Landmark, FileText, FileCheck } from 'lucide-react';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Button, Badge, Alert } from '@/components/ui';
import { getBankAction, listTransactionsAction, listStatementsAction, listChequeBooksAction } from '@/features/treasury/actions';
import { formatNumber } from '@/lib/utils';
import { bankAccountTypeLabel, treasuryMethodLabel, treasuryDirectionLabel } from '@/features/treasury/helpers';
import { Permitted } from '@/features/rbac/components/Permitted';

type Props = { params: Promise<{ tenantId: string; id: string }> };

export default async function BankDetailPage({ params }: Props) {
  const { tenantId, id } = await params;

  const [bR, txR, stmtR, booksR] = await Promise.all([
    getBankAction(tenantId, id),
    listTransactionsAction(tenantId, { bank_account_id: id, per_page: 30 }),
    listStatementsAction(tenantId, id),
    listChequeBooksAction(tenantId, id),
  ]);

  if (bR.status === 'error') {
    return (
      <TenantModulePageContainer>
      <div className="space-y-6">
        <div><h1 className="text-xl font-semibold">حساب بانکی</h1></div>
        <Alert variant="danger">{bR.message}</Alert>
      </div>
      </TenantModulePageContainer>
    );
  }

  const b = bR.data;
  const txs = txR.status === 'success' ? txR.data.data : [];
  const statements = stmtR.status === 'success' ? stmtR.data : [];
  const books = booksR.status === 'success' ? booksR.data : [];

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <PageBackLink href={`/tenants/${tenantId}/treasury/pos/bank-accounts`}>← حساب‌های بانکی</PageBackLink>
          <h1 className="text-xl font-semibold">{b.bank_name}</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">{b.name}</p>
        </div>
        <Permitted permission="treasury:bank:update">
          <Link href={`/tenants/${tenantId}/treasury/pos/bank-accounts/${id}/edit`}>
          <Button variant="outline" iconStart={<Edit size={14} />}>ویرایش</Button>
        </Link>
        </Permitted>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card className="md:col-span-1">
          <CardContent className="p-4">
            <div className="text-xs text-[var(--text-tertiary)] mb-1">موجودی</div>
            <div className="text-2xl font-semibold tabular-nums text-blue-600">
              {formatNumber(b.balance ?? 0)}
              <span className="text-sm text-[var(--text-tertiary)] mx-1">{b.currency_code}</span>
            </div>
            <div className="mt-3 flex gap-1 flex-wrap">
              <Badge variant="default" size="sm">{bankAccountTypeLabel(b.account_type)}</Badge>
              {b.is_default && <Badge variant="warning" size="sm">پیش‌فرض</Badge>}
              {b.is_active ? <Badge variant="success" size="sm">فعال</Badge> : <Badge variant="default" size="sm">غیرفعال</Badge>}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardContent className="p-4 space-y-3 text-sm">
            <h3 className="font-semibold mb-2">جزئیات حساب</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-[var(--text-tertiary)]">شماره حساب</div>
                <div className="font-mono tabular-nums text-sm" dir="ltr">{b.account_number}</div>
              </div>
              {b.iban && (
                <div>
                  <div className="text-[var(--text-tertiary)]">شبا</div>
                  <div className="font-mono tabular-nums text-sm" dir="ltr">{b.iban}</div>
                </div>
              )}
              {b.card_number && (
                <div>
                  <div className="text-[var(--text-tertiary)]">شماره کارت</div>
                  <div className="font-mono tabular-nums text-sm" dir="ltr">{b.card_number}</div>
                </div>
              )}
              {b.branch_name && (
                <div>
                  <div className="text-[var(--text-tertiary)]">شعبه</div>
                  <div>{b.branch_name} {b.branch_code && `(${b.branch_code})`}</div>
                </div>
              )}
              {b.holder_name && (
                <div>
                  <div className="text-[var(--text-tertiary)]">صاحب حساب</div>
                  <div>{b.holder_name}</div>
                </div>
              )}
              <div>
                <div className="text-[var(--text-tertiary)]">مانده اولیه</div>
                <div className="font-mono tabular-nums">{formatNumber(b.opening_balance)}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-0">
            <div className="p-4 border-b border-[var(--border-primary)] flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-2"><FileText size={14} />صورت‌حساب‌ها</h3>
              <Link href={`/tenants/${tenantId}/treasury/reconciliation/new?bank_account_id=${id}`}>
                <Button variant="ghost" size="sm">افزودن</Button>
              </Link>
            </div>
            {statements.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--text-tertiary)]">هنوز صورت‌حساب وارد نشده</div>
            ) : (
              <div className="divide-y divide-[var(--border-primary)]">
                {statements.slice(0, 5).map((s) => (
                  <Link key={s.id} href={`/tenants/${tenantId}/treasury/reconciliation/${s.id}`} className="block p-3 hover:bg-[var(--interactive-hover)]">
                    <div className="flex items-center justify-between text-sm">
                      <span>{s.period_start} تا {s.period_end}</span>
                      <span className="font-mono tabular-nums text-xs">{formatNumber(s.closing_balance)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            <div className="p-4 border-b border-[var(--border-primary)] flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-2"><FileCheck size={14} />دسته‌چک‌ها</h3>
            </div>
            {books.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--text-tertiary)]">دسته‌چکی ثبت نشده</div>
            ) : (
              <div className="divide-y divide-[var(--border-primary)]">
                {books.map((bk) => (
                  <div key={bk.id} className="p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span>سری {bk.series_number}</span>
                      <span className="text-xs text-[var(--text-tertiary)] font-mono" dir="ltr">{bk.start_number} - {bk.end_number}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b border-[var(--border-primary)] flex items-center justify-between">
            <h3 className="font-semibold text-sm">آخرین تراکنش‌ها</h3>
            <Link href={`/tenants/${tenantId}/treasury/transactions?bank_account_id=${id}`}>
              <Button variant="ghost" size="sm">مشاهده همه</Button>
            </Link>
          </div>
          {txs.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
              <Landmark size={28} className="mx-auto mb-2 opacity-40" />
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
