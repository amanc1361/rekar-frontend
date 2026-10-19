'use client';

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useCart } from './cart';

export function CartBadge({ sub, base }: { sub: string; base: string }) {
  const { count } = useCart(sub);
  return (
    <Link href={`${base}/cart`} aria-label="سبد خرید" className="relative inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5">
      <ShoppingBag size={20} />
      {count > 0 && <span className="absolute -top-0.5 -end-0.5 min-w-5 rounded-full bg-rose-600 px-1 text-center text-[11px] font-bold leading-5 text-white">{count.toLocaleString('fa-IR')}</span>}
    </Link>
  );
}
