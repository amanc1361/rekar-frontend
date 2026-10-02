import { redirect } from 'next/navigation';

// مشتریان و تأمین‌کنندگان در «طرف حساب‌ها»ی فروشگاه یکی شده‌اند
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  redirect(`/tenants/${tenantId}/store/parties`);
}
