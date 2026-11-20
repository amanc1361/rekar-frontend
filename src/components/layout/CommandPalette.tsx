'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  Search, Users, Package, Truck, FileText, LayoutDashboard,
  Wallet, Receipt, BookOpen, Boxes, CornerDownLeft, Loader2,
  ArrowDownUp, FileCheck2, Landmark, ClipboardCheck, FileSpreadsheet,
  Calendar, BarChart3,
} from 'lucide-react';
import { useTenantShell } from './TenantShellContext';
import { globalSearchAction, type SearchHit } from '@/features/search/actions';
import { toEn } from '@/lib/utils';
import { GLOBAL_NAV_ITEMS, MODULE_ACCENTS } from '@/constants/app';

type Cmd = {
  id: string;
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  href: string;
  group: string;
};

// مقصدهای ناوبری ثابت (همیشه قابل جستجو) — کلیدواژه‌ها برای تطبیق بهتر
type Nav = Cmd & { keywords?: string };

function navCommands(tenantId: string): Nav[] {
  const b = `/tenants/${tenantId}`;
  return [
    { id: 'nav-dash', label: 'پیشخوان حسابداری', icon: <LayoutDashboard size={16} />, href: `${b}/accounting/dashboard`, group: 'رفتن به', keywords: 'dashboard آمار نمودار' },
    { id: 'nav-journal', label: 'اسناد حسابداری', icon: <BookOpen size={16} />, href: `${b}/accounting/journal`, group: 'رفتن به', keywords: 'سند روزنامه ثبت آرتیکل' },
    { id: 'nav-coa', label: 'دفتر حساب‌ها (کدینگ)', icon: <BookOpen size={16} />, href: `${b}/accounting/coa`, group: 'رفتن به', keywords: 'حساب کدینگ کل معین تفصیلی سرفصل' },
    { id: 'nav-acc-import', label: 'بارگذاری از Excel (حسابداری)', icon: <FileSpreadsheet size={16} />, href: `${b}/accounting/import`, group: 'رفتن به', keywords: 'بارگذاری اکسل سرفصل سند طرف‌حساب مهاجرت' },
    { id: 'nav-treasury', label: 'خزانه‌داری', icon: <Wallet size={16} />, href: `${b}/treasury`, group: 'رفتن به', keywords: 'صندوق بانک نقد' },
    { id: 'nav-tr-receipt', label: 'قبض دریافت جدید', icon: <ArrowDownUp size={16} />, href: `${b}/treasury/receipts/new`, group: 'رفتن به', keywords: 'دریافت وجه نقد کارتخوان حواله چک خزانه' },
    { id: 'nav-tr-payment', label: 'قبض پرداخت جدید', icon: <ArrowDownUp size={16} />, href: `${b}/treasury/payments/new`, group: 'رفتن به', keywords: 'پرداخت وجه بانک صندوق تنخواه چک خزانه' },
    { id: 'nav-tr-vouchers', label: 'مدیریت قبض‌ها', icon: <FileCheck2 size={16} />, href: `${b}/treasury/vouchers`, group: 'رفتن به', keywords: 'قبض دریافت پرداخت' },
    { id: 'nav-tr-accounts', label: 'حساب‌های نقدی', icon: <Landmark size={16} />, href: `${b}/treasury/accounts`, group: 'رفتن به', keywords: 'بانک صندوق تنخواه حساب' },
    { id: 'nav-cheques', label: 'چک‌ها', icon: <FileCheck2 size={16} />, href: `${b}/treasury/cheques`, group: 'رفتن به', keywords: 'چک دریافتی صادره وصول برگشت' },
    { id: 'nav-cheque-due', label: 'چک‌های سررسید', icon: <Calendar size={16} />, href: `${b}/treasury/reports/cheques-due`, group: 'رفتن به', keywords: 'چک سررسید تقویم پیامک' },
    { id: 'nav-transfers', label: 'انتقال وجه داخلی', icon: <ArrowDownUp size={16} />, href: `${b}/treasury/internal-transfers`, group: 'رفتن به', keywords: 'انتقال صندوق بانک تنخواه' },
    { id: 'nav-treas-recon', label: 'تطبیق بانکی', icon: <ClipboardCheck size={16} />, href: `${b}/treasury/reconciliation`, group: 'رفتن به', keywords: 'تطبیق صورت‌حساب مغایرت' },
    { id: 'nav-party-turnover', label: 'گزارش گردش حساب شخص', icon: <Users size={16} />, href: `${b}/treasury/reports/party-turnover`, group: 'رفتن به', keywords: 'گردش حساب شخص تفصیلی مانده طرف حساب' },
    { id: 'nav-sales', label: 'مدیریت فاکتورها', icon: <Receipt size={16} />, href: `${b}/store/invoices`, group: 'رفتن به', keywords: 'فروش خرید فاکتور صورتحساب' },
    { id: 'nav-parties', label: 'طرف حساب‌ها', icon: <Users size={16} />, href: `${b}/store/parties`, group: 'رفتن به', keywords: 'طرف حساب مشتری خریدار فروشنده تأمین‌کننده بازاریاب کارکن' },
    { id: 'nav-products', label: 'کالاها', icon: <Package size={16} />, href: `${b}/inventory/products`, group: 'رفتن به', keywords: 'کالا محصول جنس' },
    { id: 'nav-stock', label: 'موجودی انبار', icon: <Boxes size={16} />, href: `${b}/inventory/stock`, group: 'رفتن به', keywords: 'موجودی انبار' },
    { id: 'nav-inv-import', label: 'بارگذاری انبار (کالا، موجودی، رسید و حواله)', icon: <FileSpreadsheet size={16} />, href: `${b}/inventory/import`, group: 'رفتن به', keywords: 'بارگذاری اکسل کالا موجودی اولیه رسید حواله انبار' },
    { id: 'nav-count', label: 'انبارگردانی', icon: <Boxes size={16} />, href: `${b}/inventory/stock-counts`, group: 'رفتن به', keywords: 'انبارگردانی شمارش' },
    { id: 'nav-inv-reports', label: 'گزارش‌های انبار', icon: <BarChart3 size={16} />, href: `${b}/inventory/reports/kardex`, group: 'رفتن به', keywords: 'کاردکس گزارش انبار' },
  ];
}

// آیکن هر نوع نتیجه‌ی جستجو
function hitIcon(type: string): React.ReactNode {
  switch (type) {
    case 'party': return <Users size={16} />;
    case 'product': return <Package size={16} />;
    case 'account': return <BookOpen size={16} />;
    case 'sales_invoice': return <Receipt size={16} />;
    case 'purchase_invoice': return <Receipt size={16} />;
    case 'journal': return <FileText size={16} />;
    case 'cheque_received': case 'cheque_issued': return <FileCheck2 size={16} />;
    default: return <FileText size={16} />;
  }
}

// نام گروه فارسی + لینک هر نوع نتیجه
function hitMeta(tenantId: string, h: SearchHit): { group: string; href: string } {
  const b = `/tenants/${tenantId}`;
  switch (h.type) {
    case 'party': return { group: 'طرف حساب‌ها', href: `${b}/store/parties/${h.id}` };
    case 'product': return { group: 'کالاها', href: `${b}/inventory/products/${h.id}` };
    case 'account': return { group: 'حساب‌ها (کدینگ)', href: `${b}/accounting/coa` };
    case 'sales_invoice': return { group: 'فاکتورهای فروش', href: `${b}/store/invoices/sale/${h.id}` };
    case 'purchase_invoice': return { group: 'فاکتورهای خرید', href: `${b}/store/invoices/purchase/${h.id}` };
    case 'journal': return { group: 'اسناد حسابداری', href: `${b}/accounting/journal/${h.id}` };
    case 'cheque_received': return { group: 'چک‌ها', href: `${b}/treasury/cheques/received/${h.id}` };
    case 'cheque_issued': return { group: 'چک‌ها', href: `${b}/treasury/cheques/issued/${h.id}` };
    default: return { group: 'موارد دیگر', href: b };
  }
}

// عادی‌سازی برای تطبیق: ارقام فارسی→انگلیسی، حذف نیم‌فاصله و فاصله‌های اضافی
function normalize(s: string): string {
  return toEn(s)
    .replace(/\u200c/g, ' ')   // نیم‌فاصله → فاصله
    .replace(/\s+/g, ' ')
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک')
    .trim()
    .toLowerCase();
}

export function CommandPalette() {
  const { tenant } = useTenantShell();
  const tenantId = tenant?.id ?? '';

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Cmd[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reqIdRef = useRef(0);

  // باز/بسته با Ctrl+K یا Cmd+K
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyK' || e.key.toLowerCase() === 'k')) {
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

  // جستجوی سراسری (debounced) + فیلتر دستورهای ناوبری با تطبیق عادی‌سازی‌شده
  const runSearch = useCallback((q: string) => {
    const reqId = ++reqIdRef.current;
    const commands = new Map(navCommands(tenantId).map(cmd => [cmd.href, cmd]));
    const navs: Nav[] = tenantId ? (tenant?.shortcuts ?? []).map(link => {
      const known = commands.get(link.href);
      const Icon = MODULE_ACCENTS[link.accent].icon;
      return known ?? { id: link.href, href: link.href, label: link.label, icon: <Icon size={16} />, group: 'رفتن به' };
    }) : GLOBAL_NAV_ITEMS.map(item => ({
      id: item.href, href: item.href, label: item.label, icon: <item.icon size={16} />, group: 'رفتن به',
    }));
    const trimmed = q.trim();

    if (!trimmed) {
      setResults(navs);
      setLoading(false);
      return;
    }

    const nq = normalize(trimmed);
    const filteredNavs = navs.filter((c) => {
      const hay = normalize(c.label + ' ' + (c.keywords ?? ''));
      return hay.includes(nq);
    });

    if (!tenantId) { setResults(filteredNavs); setActive(0); setLoading(false); return; }
    setLoading(true);
    globalSearchAction(tenantId, trimmed).then((res) => {
      if (reqId !== reqIdRef.current) return; // نتیجه‌ی قدیمی را نادیده بگیر
      const out: Cmd[] = [...filteredNavs];
      if (res.status === 'success') {
        for (const h of res.data) {
          const meta = hitMeta(tenantId, h);
          out.push({
            id: `${h.type}-${h.id}`,
            label: h.title,
            sublabel: h.subtitle || undefined,
            icon: hitIcon(h.type),
            href: meta.href,
            group: meta.group,
          });
        }
      }
      setResults(out);
      setActive(0);
      setLoading(false);
    }).catch(() => {
      if (reqId !== reqIdRef.current) return;
      setResults(filteredNavs);
      setLoading(false);
    });
  }, [tenantId, tenant?.shortcuts]);

  useEffect(() => {
    if (!open) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSearch(query), 250);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, open, runSearch]);

  const listRef = useRef<HTMLDivElement>(null);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    if (e.key === 'Enter' && results[active]) { e.preventDefault(); listRef.current?.querySelectorAll<HTMLAnchorElement>('a')[active]?.click(); }
  }

  if (!open) return null;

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
        <div className="flex items-center gap-2 border-b border-[var(--border-primary)] px-4 py-2">
          <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 focus-within:border-[var(--color-brand-500)] focus-within:shadow-[0_0_0_1px_var(--color-brand-500),0_0_0_4px_var(--focus-ring)]">
            {loading ? <Loader2 size={18} className="shrink-0 animate-spin text-[var(--text-muted)]" /> : <Search size={18} className="shrink-0 text-[var(--text-muted)]" />}
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={tenantId ? "جستجوی کالا، فاکتور، حساب یا صفحه…" : "جستجوی صفحه…"}
              dir="rtl"
              style={{ outline: 'none', boxShadow: 'none' }}
              className="min-w-0 flex-1 bg-transparent text-start text-sm"
            />
          </div>
          <kbd className="text-[10px] px-1.5 py-0.5 rounded border border-[var(--border-primary)] text-[var(--text-muted)]">ESC</kbd>
        </div>

        <div ref={listRef} className="max-h-[55vh] overflow-y-auto py-2">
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
                  <Link
                    href={item.href}
                    key={item.id}
                    onMouseEnter={() => setActive(idx)}
                    onClick={() => setOpen(false)}
                    className={`w-full flex items-center gap-3 px-4 py-2 text-start text-sm ${
                      idx === active ? 'bg-[var(--bg-secondary)]' : ''
                    }`}
                  >
                    <span className="text-[var(--text-muted)]">{item.icon}</span>
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.sublabel && <span className="text-xs text-[var(--text-muted)] truncate">{item.sublabel}</span>}
                    {idx === active && <CornerDownLeft size={13} className="text-[var(--text-muted)]" />}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
