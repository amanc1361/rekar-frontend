import Link from 'next/link';
import { FileBarChart } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert, Card, CardContent } from '@/components/ui';
import { reportCatalogAction } from '@/features/fixedassets/actions';

export const metadata = { title: 'گزارش‌های دارایی ثابت' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const r = await reportCatalogAction(tenantId);
  const groups = r.status === 'success' ? [...new Set(r.data.map((x) => x.group))] : [];
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-5 mt-1 text-2xl font-bold">گزارش‌های دارایی ثابت</h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => (
            <Card key={g}><CardContent className="p-5">
              <h2 className="mb-3 font-semibold">{g}</h2>
              <ul className="space-y-1.5 text-sm">{r.data.filter((x) => x.group === g).map((x) => (
                <li key={x.name}><Link className="flex items-center gap-2 hover:underline" href={`/tenants/${tenantId}/fixed-assets/reports/${x.name}`}>
                  <FileBarChart size={14} className="text-[var(--text-tertiary)]" />{x.title}</Link></li>))}
              </ul>
            </CardContent></Card>
          ))}
        </div>
      )}
    </TenantModulePageContainer>
  );
}
