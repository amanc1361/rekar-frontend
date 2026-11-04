import { shopInfo, shopShipping } from '@/features/shopfront/api';
import { Checkout } from '@/features/shopfront/Checkout';
import { shopBase } from '@/features/shopfront/base';
import type { Metadata } from 'next';
import { PRIVATE_ROBOTS } from '@/lib/seo';

export const metadata: Metadata = { title: 'تکمیل خرید', robots: PRIVATE_ROBOTS };

export default async function Page({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const [info, ship, base] = await Promise.all([shopInfo(subdomain), shopShipping(subdomain), shopBase(subdomain)]);
  if (info.status === 'error') return <p className="py-16 text-center">{info.message}</p>;
  return <><h1 className="mb-4 text-xl font-bold">تکمیل خرید</h1><Checkout sub={subdomain} base={base} info={info.data} shipping={ship.status === 'success' ? ship.data : []} /></>;
}
