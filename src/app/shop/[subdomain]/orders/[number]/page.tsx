import { Suspense } from 'react';
import { OrderTrack } from '@/features/shopfront/OrderTrack';
import type { Metadata } from 'next';
import { PRIVATE_ROBOTS } from '@/lib/seo';

export const metadata: Metadata = { title: 'پیگیری سفارش', robots: PRIVATE_ROBOTS };

export default async function Page({ params }: { params: Promise<{ subdomain: string; number: string }> }) {
  const { subdomain, number } = await params;
  return <Suspense><OrderTrack sub={subdomain} number={number} /></Suspense>;
}
