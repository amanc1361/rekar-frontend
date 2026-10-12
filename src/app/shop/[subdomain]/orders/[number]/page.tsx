import { Suspense } from 'react';
import { OrderTrack } from '@/features/shopfront/OrderTrack';

export const metadata = { title: 'پیگیری سفارش' };

export default async function Page({ params }: { params: Promise<{ subdomain: string; number: string }> }) {
  const { subdomain, number } = await params;
  return <Suspense><OrderTrack sub={subdomain} number={number} /></Suspense>;
}
