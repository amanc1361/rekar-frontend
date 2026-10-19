import { redirect } from 'next/navigation';

// ویرایش سرفصل حالا در پنل کنار درخت انجام می‌شود.
// این مسیر برای لینک‌های قدیمی نگه داشته شده.
export default async function EditAccountRedirect({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  redirect(`/tenants/${tenantId}/accounting/coa`);
}
