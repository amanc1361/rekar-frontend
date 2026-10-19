import { redirect } from 'next/navigation';

// تعریف سرفصل حالا داخل فضای کاری سرفصل‌هاست (زیر گروه یا کل والد).
// این مسیر برای لینک‌های قدیمی نگه داشته شده.
export default async function NewAccountRedirect({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  redirect(`/tenants/${tenantId}/accounting/coa`);
}
