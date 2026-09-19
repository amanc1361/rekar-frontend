import { redirect } from 'next/navigation';

// قیمت‌گذاری حالا تب اول صفحه‌ی ماژول‌هاست. این مسیر برای لینک‌های
// قدیمی نگه داشته شده.
export default function BillingRedirect() {
  redirect('/platform-admin/modules?tab=pricing');
}
