import { CartView } from '@/features/shopfront/CartView';
import { shopBase } from '@/features/shopfront/base';
import type { Metadata } from 'next';
import { PRIVATE_ROBOTS } from '@/lib/seo';

export const metadata: Metadata = { title: 'سبد خرید', robots: PRIVATE_ROBOTS };

export default async function Page({ params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  return <><h1 className="mb-4 text-xl font-bold">سبد خرید</h1><CartView sub={subdomain} base={await shopBase(subdomain)} /></>;
}
