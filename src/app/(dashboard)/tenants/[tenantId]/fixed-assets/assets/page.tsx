import Link from 'next/link';
import { Plus } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert, Button } from '@/components/ui';
import { listAssetsAction } from '@/features/fixedassets/actions';
import { AssetsList } from '@/features/fixedassets/components/AssetsList';
import { loadBase } from '@/features/fixedassets/server/load';

export const metadata = { title: 'دارایی‌های ثابت' };

export default async function Page({ params, searchParams }: { params: Promise<{ tenantId: string }>; searchParams: Promise<Record<string, string>> }) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const query: Record<string, string> = { per_page: '50' };
  for (const k of ['q', 'category_id', 'location_id', 'custodian_id', 'status', 'page']) if (sp[k]) query[k] = sp[k];
  const [base, list] = await Promise.all([loadBase(tenantId), listAssetsAction(tenantId, query)]);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="mb-5 mt-1 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">دارایی‌های ثابت</h1>
          <p className="mt-1 text-sm text-[var(--text-tertiary)]">کارت دارایی‌ها، وضعیت و ارزش دفتری</p>
        </div>
        {base.can.create && <Link href={`/tenants/${tenantId}/fixed-assets/assets/new`}><Button iconStart={<Plus size={14} />}>دارایی جدید</Button></Link>}
      </div>
      {list.status === 'error' ? <Alert variant="danger">{list.message}</Alert> : (
        <AssetsList tenantId={tenantId} assets={list.data.data} meta={list.data.meta as never} categories={base.categories} locations={base.locations} showCosts={base.can.costs} />
      )}
    </TenantModulePageContainer>
  );
}
