import Link from 'next/link';
import { AccountingPageContainer } from '@/features/accounting/components/AccountingPageContainer';
import { ImportWizard } from '@/features/imports/ImportWizard';

export const metadata = { title: 'ورود از اکسل' };

export default async function ImportPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  return (
    <AccountingPageContainer>
      <h1 className="mb-1 text-2xl font-bold text-[var(--text-primary)]">ورود از اکسل</h1>
      <p className="mb-6 text-sm text-[var(--text-muted)]">کدینگ حساب‌ها، تفصیلی‌ها و اسناد حسابداری — اول بررسی بدون ثبت، سپس ورود نهایی.</p>
      <p className="mb-4 text-sm"><Link className="text-[var(--brand-primary)] underline" href={`/tenants/${tenantId}/inventory/import`}>ورود کالاها، گروه‌ها و واحدها از اکسل</Link></p>
      <ImportWizard tenantId={tenantId} module="accounting" />
    </AccountingPageContainer>
  );
}
