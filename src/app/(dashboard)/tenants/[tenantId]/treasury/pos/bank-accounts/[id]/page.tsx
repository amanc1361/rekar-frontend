import { redirect } from 'next/navigation';

/** حساب بانکی صندوق فروشگاهی (سیستم قدیمی POS): مشخصات در فرم ویرایش؛ فهرست‌های تراکنش/صورتحساب/دسته‌چک قدیمی حذف شده‌اند */
export default async function Page({ params }: { params: Promise<{ tenantId: string; id: string }> }) {
  const { tenantId, id } = await params;
  redirect(`/tenants/${tenantId}/treasury/pos/bank-accounts/${id}/edit`);
}
