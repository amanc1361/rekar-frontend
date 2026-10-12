import Link from 'next/link';
import { shopBase } from '@/features/shopfront/base';
import { shopInfo } from '@/features/shopfront/api';
import { CartBadge } from '@/features/shopfront/ui';


export async function generateMetadata({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const r = await shopInfo(subdomain);
  return { title: r.status === 'success' ? r.data.name || 'فروشگاه' : 'فروشگاه' };
}

export default async function ShopLayout({ children, params }: { children: React.ReactNode; params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const [info, base] = await Promise.all([shopInfo(subdomain), shopBase(subdomain)]);
  if (info.status === 'error') {
    return <div dir="rtl" className="flex min-h-screen items-center justify-center p-6 text-center"><div><h1 className="text-xl font-bold">فروشگاه در دسترس نیست</h1><p className="mt-2 text-neutral-500">{info.message}</p></div></div>;
  }
  return (
    <div dir="rtl" className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <Link href={base || '/'} className="text-lg font-bold">{info.data.name || 'فروشگاه'}</Link>
          <div className="ms-auto"><CartBadge sub={subdomain} base={base} /></div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <footer className="border-t border-neutral-200 py-6 text-center text-xs text-neutral-400">قدرت‌گرفته از ریکار</footer>
    </div>
  );
}
