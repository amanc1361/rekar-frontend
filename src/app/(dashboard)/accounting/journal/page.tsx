import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Alert } from '@/components/ui';
import { listMyTenantsAction } from '@/features/tenant/actions';

export const metadata = { title: 'اسناد حسابداری' };

// Compatibility for old dashboard links without a tenant prefix.
export default async function JournalEntryPoint({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [result, query] = await Promise.all([listMyTenantsAction(), searchParams]);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, item);
  }
  const suffix = params.size ? `?${params}` : '';
  const href = (tenantId: string) => `/tenants/${tenantId}/accounting/journal${suffix}`;
  if (result.status === 'error') return <Alert variant="danger">{result.message}</Alert>;
  if (result.data.length === 1) redirect(href(result.data[0].tenant.id));
  return (
    <section className="mx-auto max-w-xl space-y-4 p-6">
      <h1 className="text-xl font-semibold">اسناد حسابداری</h1>
      <p>شرکت موردنظر را انتخاب کنید.</p>
      {result.data.map(({ tenant }) => (
        <Link key={tenant.id} href={href(tenant.id)} className="block rounded-lg border border-[var(--border-primary)] p-4 hover:bg-[var(--bg-secondary)]">{tenant.name}</Link>
      ))}
      {result.data.length === 0 && <Link className="underline" href="/tenants">مشاهده شرکت‌ها</Link>}
    </section>
  );
}
