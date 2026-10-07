import Link from 'next/link';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { AssetForm } from '@/features/fixedassets/components/AssetForm';
import { loadBase } from '@/features/fixedassets/server/load';

export const metadata = { title: 'دارایی جدید' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const base = await loadBase(tenantId);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-1 mt-1 text-2xl font-bold">کارت دارایی جدید</h1>
      <p className="mb-5 text-sm text-[var(--text-tertiary)]">پس از ثبت کارت، تحصیل (خرید، آورده، بلاعوض…) یا افتتاحیه را از روی کارت ثبت کنید.</p>
      {base.categories.length === 0 ? (
        <Alert variant="warning">ابتدا <Link className="underline" href={`/tenants/${tenantId}/fixed-assets/categories`}>گروه دارایی</Link> تعریف کنید.</Alert>
      ) : <AssetForm tenantId={tenantId} categories={base.categories} locations={base.locations} custodians={base.custodians} />}
    </TenantModulePageContainer>
  );
}
