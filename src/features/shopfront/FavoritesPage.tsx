"use client";
import Link from "next/link";
import { useFavorites } from "./favorites";
import { fa } from "./format";
export function FavoritesPage({ sub, base }: { sub: string; base: string }) {
  const { products, toggle } = useFavorites(sub);
  return <section><h1 className="text-2xl font-bold mb-6">علاقه‌مندی‌های من</h1>{!products.length && <p>هنوز کالایی به علاقه‌مندی‌ها اضافه نکرده‌اید.</p>}<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{products.map(product => <article key={product.id} className="rounded-xl border p-4"><Link href={`${base}/products/${product.id}`}>{product.image && <img src={product.image} alt="" className="w-full aspect-square object-cover" />}<h2>{product.title}</h2><p>{fa(product.min_price || 0)} ریال</p></Link><button type="button" onClick={() => toggle(product)}>حذف از علاقه‌مندی‌ها</button></article>)}</div></section>;
}
