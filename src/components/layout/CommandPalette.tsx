'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search, Users, Package, Truck, FileText, LayoutDashboard,
  Wallet, Receipt, BookOpen, Boxes, CornerDownLeft, Loader2,
} from 'lucide-react';
import { useTenantShell } from './TenantShellContext';
import { searchCustomersAction } from '@/features/sales/actions';
import { searchSuppliersAction } from '@/features/purchases/actions';
import { searchProductsAction } from '@/features/inventory/actions';

type Cmd = {
  id: string;
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  href: string;
  group: string;
};

// مقصدهای ناوبری ثابت (همیشه قابل جستجو)
function navCommands(tenantId: string): Cmd[] {
  const b = `/tenants/${tenantId}`;
  return [
    { id: 'nav-dash', label: 'داشبورد حسابداری', icon: <LayoutDashboard size={16} />, href: `${b}/accounting/dashboard`, group: 'رفتن به' },
    { id: 'nav-journal', label: 'اسناد حسابداری', icon: <BookOpen size={16} />, href: `${b}/accounting/journal`, group: 'رفتن به' },
    { id: 'nav-coa', label: 'دفتر حساب‌ها (کدینگ)', icon: <BookOpen size={16} />, href: `${b}/accounting/coa`, group: 'رفتن به' },
    { id: 'nav-cheques', label: 'چک‌ها', icon: <Wallet size={16} />, href: `${b}/treasury/cheques`, group: 'رفتن به' },
    { id: 'nav-cheque-cal', label: 'تقویم چک', icon: <Wallet size={16} />, href: `${b}/treasury/cheques/calendar`, group: 'رفتن به' },
    { id: 'nav-sales', label: 'فاکتورهای فروش', icon: <Receipt size={16} />, href: `${b}/sales/documents`, group: 'رفتن به' },
    { id: 'nav-customers', label: 'مشتریان', icon: <Users size={16} />, href: `${b}/sales/customers`, group: 'رفتن به' },
    { id: 'nav-suppliers', label: 'تأمین‌کنندگان', icon: <Truck size={16} />, href: `${b}/purchases/suppliers`, group: 'رفتن به' },
    { id: 'nav-products', label: 'کالاها', icon: <Package size={16} />, href: `${b}/inventory/products`, group: 'رفتن به' },
    { id: 'nav-stock', label: 'موجودی انبار', icon: <Boxes size={16} />, href: `${b}/inventory/stock`, group: 'رفتن به' },
    { id: 'nav-count', label: 'انبارگردانی', icon: <Boxes size={16} />, href: `${b}/inventory/stock-counts`, group: 'رفتن به' },
    { id: 'nav-recon', label: 'مغایرت‌گیری بانکی', icon: <Wallet size={16} />, href: `${b}/accounting/bank-statements`, group: 'رفتن به' },
  ];
}

export function CommandPalette() {
  const router = useRouter();
  const { tenant } = useTenantShell();
  const tenantId = tenant?.id ?? '';

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Cmd[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // باز/بسته با Ctrl+K یا Cmd+K
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === 'Escape') setOpen(false);
    }
    function onOpenEvent() { setOpen(true); }
    document.addEventListener('keydown', onKey);
    window.addEventListener('rekar:open-search', onOpenEvent);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('rekar:open-search', onOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  // جستجوی موجودیت‌ها (debounced) + فیلتر دستورهای ناوبری
  const runSearch = useCallback((q: string) => {
    const navs = navCommands(tenantId);
    const trimmed = q.trim();

    if (!trimmed) {
      setResults(navs);
      setLoading(false);
      return;
    }

    const filteredNavs = navs.filter((c) => c.label.includes(trimmed));

    setLoading(true);
    Promise.all([
      searchCustomersAction(tenantId, trimmed),
      searchSuppliersAction(tenantId, trimmed),
      searchProductsAction(tenantId, trimmed),
    ]).then(([cust, sup, prod]) => {
      const out: Cmd[] = [...filteredNavs];
      if (cust.status === 'success') {
        cust.data.slice(0, 5).forEach((c) => out.push({
          id: `cust-${c.id}`, label: c.name, sublabel: c.phone || c.code,
          icon: <Users size={16} />, href: `/tenants/${tenantId}/sales/customers/${c.id}`, group: 'مشتریان',
        }));
      }
      if (sup.status === 'success') {
        sup.data.slice(0, 5).forEach((s) => out.push({
          id: `sup-${s.id}`, label: s.name, sublabel: s.phone || s.code,
          icon: <Truck size={16} />, href: `/tenants/${tenantId}/purchases/suppliers/${s.id}`, group: 'تأمین‌کنندگان',
        }));
      }
      if (prod.status === 'success') {
        prod.data.slice(0, 5).forEach((p) => out.push({
          id: `prod-${p.id}`, label: p.name, sublabel: p.code || p.sku,
          icon: <Package size={16} />, href: `/tenants/${tenantId}/inventory/products/${p.id}`, group: 'کالاها',
        }));
      }
      setResults(out);
      setActive(0);
      setLoading(false);
    }).catch(() => {
      setResults(filteredNavs);
      setLoading(false);
    });
  }, [tenantId]);

  useEffect(() => {
    if (!open) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSearch(query), 250);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, open, runSearch]);

  function go(cmd: Cmd) {
    setOpen(false);
    router.push(cmd.href);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    if (e.key === 'Enter' && results[active]) { e.preventDefault(); go(results[active]); }
  }

  if (!open || !tenantId) return null;

  // گروه‌بندی نتایج
  const groups: { name: string; items: Cmd[] }[] = [];
  for (const r of results) {
    let g = groups.find((x) => x.name === r.group);
    if (!g) { g = { name: r.group, items: [] }; groups.push(g); }
    g.items.push(r);
  }
  let flatIndex = -1;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[12vh] bg-black/40 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl mx-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 border-b border-[var(--border-primary)]">
          {loading ? <Loader2 size={18} className="animate-spin text-[var(--text-muted)]" /> : <Search size={18} className="text-[var(--text-muted)]" />}
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="جستجوی مشتری، کالا، تأمین‌کننده یا رفتن به صفحه..."
            className="flex-1 py-3.5 bg-transparent outline-none text-sm"
          />
          <kbd className="text-[10px] px-1.5 py-0.5 rounded border border-[var(--border-primary)] text-[var(--text-muted)]">ESC</kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto py-2">
          {results.length === 0 && !loading && (
            <p className="px-4 py-8 text-center text-sm text-[var(--text-muted)]">نتیجه‌ای یافت نشد</p>
          )}
          {groups.map((g) => (
            <div key={g.name} className="mb-1">
              <div className="px-4 py-1 text-[11px] font-medium text-[var(--text-muted)]">{g.name}</div>
              {g.items.map((item) => {
                flatIndex += 1;
                const idx = flatIndex;
                return (
                  <button
                    key={item.id}
                    onMouseEnter={() => setActive(idx)}
                    onClick={() => go(item)}
                    className={`w-full flex items-center gap-3 px-4 py-2 text-start text-sm ${
                      idx === active ? 'bg-[var(--bg-secondary)]' : ''
                    }`}
                  >
                    <span className="text-[var(--text-muted)]">{item.icon}</span>
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.sublabel && <span className="text-xs text-[var(--text-muted)] truncate">{item.sublabel}</span>}
                    {idx === active && <CornerDownLeft size={13} className="text-[var(--text-muted)]" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
