import Link from 'next/link';
import { RouteBreadcrumbs } from '@/components/layout';
import { Alert, Button } from '@/components/ui';
import { getAccountTreeAction } from '@/features/accounting/actions';
import { AccountingPageContainer } from '@/features/accounting/components/AccountingPageContainer';
import { CreateAccountWizard } from './CreateAccountWizard';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'افزودن حساب جدید' };

export default async function NewAccountPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await getAccountTreeAction(tenantId);

  return (
    <AccountingPageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">
        افزودن حساب جدید
      </h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        ساختار استاندارد: گروه ← کل ← معین ← تفصیلی. نوع سرفصل (کل یا معین) را
        انتخاب کنید؛ کد و نوع حساب خودکار تعیین می‌شود.
      </p>

      {result.status === 'error' ? (
        <Alert variant="danger">{result.message}</Alert>
      ) : result.data.length === 0 ? (
        <Alert variant="info">
          <div className="space-y-3">
            <p>
              هنوز کدینگ حسابی تعریف نشده است. ابتدا کدینگ پیش‌فرض استاندارد
              (۲۳۰ سرفصل مطابق الگوی رایج ایران) را بارگذاری کنید، سپس
              معین‌های اختصاصی خود را بسازید.
            </p>
            <Link href={`/tenants/${tenantId}/accounting/coa`}>
              <Button variant="primary" size="sm">رفتن به کدینگ حساب‌ها</Button>
            </Link>
          </div>
        </Alert>
      ) : (
        <CreateAccountWizard tenantId={tenantId} tree={result.data} />
      )}
    </AccountingPageContainer>
  );
}
