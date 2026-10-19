import { shopProduct } from '@/features/shopfront/api';
import { ProductView } from '@/features/shopfront/ProductView';
import { shopBase } from '@/features/shopfront/base';

export default async function Page({ params }: { params: Promise<{ subdomain: string; id: string }> }) {
  const { subdomain, id } = await params;
  const [r, base] = await Promise.all([shopProduct(subdomain, id), shopBase(subdomain)]);
  if (r.status === 'error') return <p className="py-16 text-center text-neutral-500">{r.message}</p>;
  return <ProductView sub={subdomain} base={base} p={r.data} />;
}
