'use client';

// سبد خرید فروشگاه (مرورگر، جدا برای هر فروشگاه)

import { useCallback, useEffect, useState } from 'react';

export type CartLine = { variant_id: string; product_id: string; title: string; variant: string; price: number; qty: number; max: number; image: string };
const key = (sub: string) => `rekar.cart.${sub}`;

function read(sub: string): CartLine[] {
  try { return JSON.parse(localStorage.getItem(key(sub)) || '[]'); } catch { return []; }
}

export function useCart(sub: string) {
  const [ready,setReady]=useState(false);
  const [lines, setLines] = useState<CartLine[]>([]);
  useEffect(() => {
    setLines(read(sub));setReady(true);
    const on = (e: StorageEvent) => { if (e.key === key(sub)) setLines(read(sub)); };
    const local = () => setLines(read(sub));
    window.addEventListener('storage', on); window.addEventListener('rekar-cart', local);
    return () => { window.removeEventListener('storage', on); window.removeEventListener('rekar-cart', local); };
  }, [sub]);
  const save = useCallback((next: CartLine[]) => {
    try { localStorage.setItem(key(sub), JSON.stringify(next)); } catch { /* */ }
    setLines(next); window.dispatchEvent(new Event('rekar-cart'));
  }, [sub]);
  const add = useCallback((l: CartLine) => {
    const cur = read(sub);
    const i = cur.findIndex((x) => x.variant_id === l.variant_id);
    if (i >= 0) cur[i] = { ...cur[i], qty: Math.min(cur[i].qty + l.qty, l.max), max: l.max, price: l.price };
    else cur.push({ ...l, qty: Math.min(l.qty, l.max) });
    save(cur);
  }, [sub, save]);
  const setQty = useCallback((variant: string, qty: number) => save(read(sub).map((x) => (x.variant_id === variant ? { ...x, qty: Math.max(1, Math.min(qty, x.max)) } : x))), [sub, save]);
  const remove = useCallback((variant: string) => save(read(sub).filter((x) => x.variant_id !== variant)), [sub, save]);
  const clear = useCallback(() => save([]), [save]);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.qty * l.price, 0);
  return { lines, ready, replace:save, add, setQty, remove, clear, count, subtotal };
}

export { fa } from './format';
