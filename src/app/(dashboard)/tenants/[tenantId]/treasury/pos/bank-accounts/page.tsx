import Link from 'next/link';
import { Plus, Landmark, Star } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Button, Badge, Alert } from '@/components/ui';
import { listBanksAction } from '@/features/treasury/actions';
import { formatNumber } from '@/lib/utils';
import { bankAccountTypeLabel } from '@/features/treasury/helpers';
import { Permitted } from '@/features/rbac/components/Permitted';

type Props = { params: Promise<{ tenantId: string }> };

export default async function BankAccountsPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listBanksAction(tenantId);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
      <div className="space-y-6">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-xl font-semibold mt-1">حساب‌های بانکی صندوق فروشگاهی (POS)</h1>
        </div>
        <Alert variant="danger">{result.message}</Alert>
      </div>
      </TenantModulePageContainer>
    );
  }

  const items = result.data;

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-xl font-semibold">حساب‌های بانکی صندوق فروشگاهی (POS)</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">مدیریت حساب‌های شرکت در بانک‌ها</p>
        </div>
        <Permitted permission="treasury:bank:create">
          <Link href={`/tenants/${tenantId}/treasury/pos/bank-accounts/new`}>
          <Button variant="primary" iconStart={<Plus size={14} />}>افزودن حساب</Button>
        </Link>
        </Permitted>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-16">
          <Landmark size={36} className="mx-auto mb-3 text-[var(--text-tertiary)] opacity-40" />
          <h3 className="font-semibold mb-1">هنوز حساب بانکی ندارید</h3>
          <p className="text-sm text-[var(--text-tertiary)] mb-4">برای مدیریت گردش بانکی، یک حساب اضافه کنید</p>
          <Permitted permission="treasury:bank:create">
          <Link href={`/tenants/${tenantId}/treasury/pos/bank-accounts/new`}>
            <Button variant="primary" iconStart={<Plus size={14} />}>افزودن حساب</Button>
          </Link>
        </Permitted>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((b) => (
            <Link key={b.id} href={`/tenants/${tenantId}/treasury/pos/bank-accounts/${b.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-md bg-[var(--bg-tertiary)] flex items-center justify-center text-[var(--text-primary)]">
                        <Landmark size={16} />
                      </div>
                      <div>
                        <div className="font-semibold text-sm">{b.bank_name}</div>
                        <div className="text-xs text-[var(--text-tertiary)]">{b.name}</div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant="default" size="sm">{bankAccountTypeLabel(b.account_type)}</Badge>
                      {b.is_default && <Badge variant="warning" size="sm"><Star size={10} className="me-1 inline" />پیش‌فرض</Badge>}
                      {!b.is_active && <Badge variant="default" size="sm">غیرفعال</Badge>}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <div className="text-xs text-[var(--text-tertiary)]">موجودی</div>
                      <div className="text-lg font-semibold tabular-nums text-blue-600">
                        {formatNumber(b.balance ?? 0)}
                        <span className="text-xs text-[var(--text-tertiary)] mx-1">{b.currency_code}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <div className="text-[var(--text-tertiary)]">شماره حساب</div>
                        <div className="font-mono tabular-nums" dir="ltr">{b.account_number}</div>
                      </div>
                      {b.iban && (
                        <div>
                          <div className="text-[var(--text-tertiary)]">شبا</div>
                          <div className="font-mono tabular-nums truncate" dir="ltr">{b.iban}</div>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
    </TenantModulePageContainer>
  );
}
