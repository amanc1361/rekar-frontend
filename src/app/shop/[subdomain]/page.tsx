import Link from 'next/link';
import { Search } from 'lucide-react';
import { shopCatalog } from '@/features/shopfront/api';
import { fa } from '@/features/shopfront/format';
import { shopBase } from '@/features/shopfront/base';

export default async function ShopHome({ params, searchParams }: { params: Promise<{ subdomain: string }>; searchParams: Promise<{ q?: string; page?: string }> }) {
  const { subdomain } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const [r, base] = await Promise.all([shopCatalog(subdomain, sp.q ?? '', page), shopBase(subdomain)]);
  const pages = r.status === 'success' ? Math.ceil(r.data.total / 24) : 0;
  const link = (p: number) => `${base || ''}?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), page: String(p) })}`;
  return (
    <div className="space-y-6">
      <form className="flex items-center gap-2 rounded-2xl border border-neutral-200 bg-white px-4" action={base || '/'}>
        <Search size={18} className="text-neutral-400" />
        <input name="q" defaultValue={sp.q} placeholder="جست‌وجوی محصول…" aria-label="جست‌وجوی محصول" className="h-12 flex-1 bg-transparent outline-none" />
      </form>
      {r.status === 'error' ? <p className="text-rose-600">{r.message}</p> : r.data.items.length === 0 ? <p className="py-16 text-center text-neutral-500">محصولی یافت نشد</p> : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {r.data.items.map((p) => {
            const out = Number(p.available) <= 0;
            return (
              <li key={p.id}>
                <Link href={`${base}/products/${p.id}`} className="group block overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                  <div className="relative aspect-square bg-neutral-100">
                    {p.image ? <img src={p.image} alt={p.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-sm text-neutral-400">بدون تصویر</div>}
                    {out && <span className="absolute top-2 start-2 rounded-full bg-neutral-900/80 px-2 py-0.5 text-xs text-white">ناموجود</span>}
                  </div>
                  <div className="p-3">
                    <h2 className="line-clamp-2 text-sm font-medium">{p.title}</h2>
                    <div className="mt-2 text-sm font-bold">{p.min_price ? <>{p.variants > 1 && <span className="text-xs font-normal text-neutral-500">از </span>}{fa(p.min_price)} <span className="text-xs font-normal text-neutral-500">ریال</span></> : <span className="font-normal text-neutral-400">—</span>}</div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {pages > 1 && (
        <nav className="flex justify-center gap-2" aria-label="صفحه‌ها">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link key={p} href={link(p)} aria-current={p === page ? 'page' : undefined} className={`h-9 min-w-9 rounded-lg px-3 text-center leading-9 ${p === page ? 'bg-neutral-900 text-white' : 'bg-white'}`}>{p.toLocaleString('fa-IR')}</Link>
          ))}
        </nav>
      )}
    </div>
  );
}
