import Link from 'next/link';
import { Store, ArrowLeft } from 'lucide-react';
import { Alert } from '@/components/ui';
import { listMyTenantsAction } from '@/features/tenant/actions';
import { requireVerifiedUser } from '@/lib/auth/session';
import { retailPilotEnabled } from '@/features/retail/access';

export default async function Page({ searchParams }: { searchParams: Promise<{ unavailable?: string }> }) {
  await requireVerifiedUser();
  const [result, query] = await Promise.all([listMyTenantsAction(), searchParams]);
  const tenants = result.status === 'success' ? result.data.filter((item) => item.tenant.is_active && retailPilotEnabled(item.tenant.id, process.env.REKAR_RETAIL_TENANT_IDS)) : [];
  return <main className="mx-auto max-w-4xl px-5 py-12">
    <div className="mb-8 flex items-center gap-3"><Store size={32} className="text-emerald-700" /><div><h1 className="text-2xl font-bold">ریکار فروشگاهی</h1><p className="mt-1 text-sm text-[var(--text-secondary)]">فروشگاه خود را برای شروع کار انتخاب کنید.</p></div></div>
    {query.unavailable && <div className="mb-5"><Alert variant="warning">دسترسی یا اشتراک لازم برای این فروشگاه فعال نیست. با مدیر شرکت تماس بگیرید.</Alert></div>}
    {result.status === 'error' ? <Alert variant="danger">{result.message}</Alert> : tenants.length === 0 ?
      <Alert variant="info">محیط فروشگاهی هنوز برای فروشگاه‌های شما فعال نشده است. فعال‌سازی این مرحله توسط پشتیبانی انجام می‌شود.</Alert> :
      <div className="grid gap-4 sm:grid-cols-2">{tenants.map(({ tenant }) => <Link key={tenant.id} href={`/retail/${tenant.id}`} className="flex items-center justify-between rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-6 hover:border-emerald-600">
        <span className="font-bold">{tenant.name}</span><ArrowLeft size={20} /></Link>)}</div>}
    <Link href="/tenants" className="mt-8 inline-block text-sm text-[var(--text-secondary)] underline">ورود به محیط کامل ریکار</Link>
  </main>;
}
