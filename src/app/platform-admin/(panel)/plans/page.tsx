import { redirect } from 'next/navigation';

// مدل فروش ماژولی است، نه بسته‌ای. صفحه‌ی پلن‌ها حذف شد و مسیرش به
// قیمت‌گذاری ماژول‌ها هدایت می‌شود تا لینک‌های قدیمی نشکنند.
export default function PlansRedirect() {
  redirect('/platform-admin/billing');
}
