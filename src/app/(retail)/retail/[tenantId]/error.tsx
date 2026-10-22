'use client';
import { Alert, Button } from '@/components/ui';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="mx-auto max-w-xl space-y-4 py-10"><Alert variant="danger">بارگذاری فروشگاه ممکن نشد. اتصال و دسترسی خود را بررسی کنید و دوباره تلاش کنید.</Alert><Button onClick={reset}>تلاش دوباره</Button></div>;
}
