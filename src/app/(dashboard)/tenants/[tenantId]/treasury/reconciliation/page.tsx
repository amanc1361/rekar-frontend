import Link from 'next/link';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, Button } from '@/components/ui';
import { Plus, Landmark, ScrollText } from 'lucide-react';
import { listBanksAction } from '@/features/treasury/actions';
import { Permitted } from '@/features/rbac/components/Permitted';

type Params = { tenantId: string };

export default async function ReconciliationHomePage({ params }: { params: Promise<Params> }) {
  const { tenantId } = await params;
  const banksResult = await listBanksAction(tenantId, true);
  const banks = banksResult.status === 'success' ? banksResult.data : [];

  return (
    <TenantModulePageContainer>
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <PageBackLink href={`/tenants/${tenantId}/treasury`}>← خزانه‌داری</PageBackLink>
          <h1 className="text-2xl font-bold">تطبیق صورتحساب بانکی</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            مقایسه صورتحساب‌های بانکی با تراکنش‌های ثبت‌شده
          </p>
        </div>
        <Permitted permission="treasury:reconcile:create">
          <Link href={`/tenants/${tenantId}/treasury/reconciliation/new`}>
          <Button iconStart={<Plus size={16} />}>وارد کردن صورتحساب جدید</Button>
        </Link>
        </Permitted>
      </div>

      {banks.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Landmark size={40} className="mx-auto text-[var(--text-muted)] mb-3" />
            <p className="text-[var(--text-muted)]">
              ابتدا یک حساب بانکی ایجاد کنید.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {banks.map((b) => (
            <Link
              key={b.id}
              href={`/tenants/${tenantId}/treasury/reconciliation?bank=${b.id}`}
            >
              <Card className="hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <Landmark size={18} className="text-[var(--brand-primary)]" />
                    <h3 className="font-semibold">{b.name}</h3>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]" dir="ltr">{b.account_number}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">{b.bank_name}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Card>
        <CardContent className="p-5">
          <div className="flex items-start gap-3">
            <ScrollText size={18} className="text-[var(--text-muted)] flex-shrink-0 mt-0.5" />
            <div className="text-sm text-[var(--text-muted)] space-y-1">
              <p>یک حساب بانکی را انتخاب کنید تا صورتحساب‌های آن نمایش داده شود.</p>
              <p>برای وارد کردن صورتحساب جدید، روی دکمه «وارد کردن صورتحساب جدید» کلیک کنید.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
    </TenantModulePageContainer>
  );
}
