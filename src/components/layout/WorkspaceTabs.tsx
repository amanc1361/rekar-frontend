'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { X } from 'lucide-react';
import Link from 'next/link';
import { listDrafts } from '@/lib/drafts/useFormDraft';
import { useTenantShell } from './TenantShellContext';
import { labelsBySection, rootLabels } from './RouteBreadcrumbs';

/**
 * WorkspaceTabs — نوار کارهای باز، مثل پنجره‌های داخلی سپیدار.
 *
 * مدل: هر صفحه‌ی متمایز یک تب است. رفتن به صفحه‌ای که تبش باز است، همان
 * تب را فعال می‌کند؛ صفحه‌ی تازه، تب تازه می‌سازد. پس هر بخشی که کاربر از
 * منو باز می‌کند «پنجره‌ی خودش» را دارد، و جابه‌جایی بین آن‌ها یک کلیک است.
 *
 * هر تب فقط یک آدرس است، نه یک صفحه‌ی زنده در حافظه — سبک می‌ماند، با
 * دکمه‌ی Back سازگار است، و با کلیک وسط یا Ctrl+کلیک در تب مرورگر باز
 * می‌شود. آنچه کار را حفظ می‌کند پیش‌نویس خودکار فرم‌هاست (useFormDraft)،
 * پس بستن یا ترک یک تب هیچ داده‌ای را از بین نمی‌برد.
 *
 * ذخیره در sessionStorage: هر پنجره‌ی مرورگر تب‌های خودش را دارد و با
 * بارگذاری دوباره‌ی صفحه حفظ می‌شود، ولی دو پنجره‌ی مرورگر روی هم اثر
 * نمی‌گذارند.
 */

type Tab = {
  /** مسیر + query — کلید یکتا */
  href: string;
  title: string;
  openedAt: number;
};

const MAX_TABS = 12;
const TITLE_SUFFIX = ' | ریکار';
const ID_LIKE = /^[0-9a-f-]{16,}$|^\d+$/i;

// رنگ ماژول هر تب — همان رنگ‌هایی که منو و هاب ماژول‌ها دارند
const MODULE_COLOR: Record<string, string> = {
  accounting: 'accounting', inventory: 'inventory', sales: 'sales', purchases: 'purchases',
  store: 'sales', tax: 'tax', treasury: 'treasury', manufacturing: 'manufacturing', payroll: 'payroll',
  'fixed-assets': 'fixed-assets', storefront: 'storefront', ticketing: 'ticketing',
  settings: 'management', members: 'management', roles: 'management',
  'permission-matrix': 'management', 'activity-log': 'management', notifications: 'management',
  subscription: 'management',
};

/** رنگ ماژولِ یک آدرس داخل شرکت؛ پیشخوان و بقیه رنگ اصلی برند */
function tabColor(href: string): string {
  const seg = href.split('?')[0].split('/').filter(Boolean)[2] ?? '';
  return `var(--module-${MODULE_COLOR[seg] ?? 'home'})`;
}

const storageKey = (tenantId: string) => `rekar:tabs:v1:${tenantId}`;

/** خروج کاربر: تب‌های کاری (آدرس سندهای باز) روی دستگاه مشترک نماند. */
export function clearWorkspaceTabs() {
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const key = window.sessionStorage.key(i);
      if (key?.startsWith('rekar:tabs:v1:')) keys.push(key);
    }
    keys.forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    /* */
  }
}

function loadTabs(tenantId: string): Tab[] {
  try {
    const raw = window.sessionStorage.getItem(storageKey(tenantId));
    const list = raw ? (JSON.parse(raw) as Tab[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveTabs(tenantId: string, tabs: Tab[]) {
  try {
    window.sessionStorage.setItem(storageKey(tenantId), JSON.stringify(tabs));
  } catch {
    /* */
  }
}

/** عنوان پشتیبان از روی مسیر، برای صفحاتی که metadata ندارند */
function fallbackTitle(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean); // tenants, {id}, section, ...
  const rest = parts.slice(2);
  if (rest.length === 0) return 'پیشخوان';
  const section = rest[0];
  const named = [...rest].reverse().find((seg) => !ID_LIKE.test(seg)) ?? section;
  return (
    labelsBySection[section]?.[named] ??
    rootLabels[named] ??
    labelsBySection[section]?.[section] ??
    rootLabels[section] ??
    named
  );
}

function cleanTitle(raw: string): string {
  const t = raw.endsWith(TITLE_SUFFIX) ? raw.slice(0, -TITLE_SUFFIX.length) : raw;
  return t.startsWith('ریکار') ? '' : t.trim();
}

export function WorkspaceTabs() {
  const pathname = usePathname() ?? '';
  const search = useSearchParams();
  const router = useRouter();
  const { userId } = useTenantShell();

  const tenantMatch = pathname.match(/^\/tenants\/([^/]+)/);
  const tenantId = tenantMatch && tenantMatch[1] !== 'new' ? tenantMatch[1] : null;
  const qs = search?.toString();
  const currentHref = qs ? `${pathname}?${qs}` : pathname;

  const [tabs, setTabs] = useState<Tab[]>([]);
  const [draftHrefs, setDraftHrefs] = useState<Set<string>>(new Set());
  const loadedFor = useRef<string | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  // ── بارگذاری تب‌های همین شرکت ─────────────────────────────────
  useEffect(() => {
    if (!tenantId || loadedFor.current === tenantId) return;
    loadedFor.current = tenantId;
    setTabs(loadTabs(tenantId));
  }, [tenantId]);

  // ── صفحه‌ی فعلی: تبش را فعال کن یا بساز ───────────────────────
  useEffect(() => {
    if (!tenantId || loadedFor.current !== tenantId) return;
    setTabs((prev) => {
      if (prev.some((t) => t.href === currentHref)) return prev;
      const next: Tab = { href: currentHref, title: fallbackTitle(pathname), openedAt: Date.now() };
      let list = [...prev, next];
      // سقف تب‌ها: قدیمی‌ترینِ بدون پیش‌نویس بسته می‌شود
      while (list.length > MAX_TABS) {
        const drafts = new Set(listDrafts(tenantId, userId).map((d) => d.href));
        const victim = list.find((t) => t.href !== currentHref && !drafts.has(t.href)) ?? list[0];
        list = list.filter((t) => t !== victim);
      }
      saveTabs(tenantId, list);
      return list;
    });
  }, [currentHref, pathname, tenantId, userId]);

  // ── عنوان واقعی صفحه، وقتی Next آن را تنظیم کرد ────────────────
  useEffect(() => {
    if (!tenantId) return;
    const apply = () => {
      const title = cleanTitle(document.title);
      if (!title) return;
      setTabs((prev) => {
        const i = prev.findIndex((t) => t.href === currentHref);
        if (i < 0 || prev[i].title === title) return prev;
        const list = prev.map((t, k) => (k === i ? { ...t, title } : t));
        saveTabs(tenantId, list);
        return list;
      });
    };
    apply();
    const el = document.querySelector('title');
    if (!el) return;
    const obs = new MutationObserver(apply);
    obs.observe(el, { childList: true, characterData: true, subtree: true });
    return () => obs.disconnect();
  }, [currentHref, tenantId]);

  // ── نشان «کار نیمه‌تمام» از روی پیش‌نویس‌ها ─────────────────────
  useEffect(() => {
    if (!tenantId) return;
    const refresh = () => setDraftHrefs(new Set(listDrafts(tenantId, userId).map((d) => d.href)));
    refresh();
    window.addEventListener('rekar:drafts-changed', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('rekar:drafts-changed', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [tenantId, userId]);

  const close = useCallback(
    (href: string) => {
      if (!tenantId) return;
      const i = tabs.findIndex((t) => t.href === href);
      const list = tabs.filter((t) => t.href !== href);
      setTabs(list);
      saveTabs(tenantId, list);
      // بستن تب فعال: به همسایه برو (همان رفتار مرورگر)
      if (href === currentHref) {
        const neighbor = list[i] ?? list[i - 1];
        router.push(neighbor ? neighbor.href : `/tenants/${tenantId}`);
      }
    },
    [tabs, tenantId, currentHref, router],
  );

  const closeOthers = useCallback(() => {
    if (!tenantId) return;
    setTabs((prev) => {
      const list = prev.filter((t) => t.href === currentHref);
      saveTabs(tenantId, list);
      return list;
    });
  }, [tenantId, currentHref]);

  // ── میانبرهای صفحه‌کلید ─────────────────────────────────────────
  // Alt+1..9 رفتن به تب n · Alt+W بستن تب فعلی
  // (Ctrl+عدد و Ctrl+W مال خود مرورگرند و نباید گرفته شوند.)
  useEffect(() => {
    if (!tenantId) return;
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      if (/^[1-9]$/.test(e.key)) {
        const tab = tabs[Number(e.key) - 1];
        if (tab) {
          e.preventDefault();
          router.push(tab.href);
        }
      } else if (e.key.toLowerCase() === 'w' || e.key === 'ص') {
        e.preventDefault();
        close(currentHref);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tabs, tenantId, router, close, currentHref]);

  // تب فعال همیشه در دید باشد
  useEffect(() => {
    stripRef.current
      ?.querySelector<HTMLElement>('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [currentHref, tabs.length]);

  const visible = useMemo(() => tabs, [tabs]);

  // یک تب تنها ارزش نمایش ندارد — نوار فقط وقتی لازم است ظاهر می‌شود
  if (!tenantId || visible.length < 2) return null;

  return (
    <div
      className="flex items-end gap-1 border-b border-[var(--border-primary)] bg-[var(--bg-secondary)] px-2 pt-1.5"
      role="tablist"
      aria-label="کارهای باز"
    >
      <div ref={stripRef} className="flex min-w-0 flex-1 items-end gap-0.5 overflow-x-auto [scrollbar-width:none]">
        {visible.map((t, i) => {
          const active = t.href === currentHref;
          const dirty = draftHrefs.has(t.href) || draftHrefs.has(t.href.split('?')[0]);
          return (
            <div
              key={t.href}
              data-active={active}
              onAuxClick={(e) => {
                // کلیک وسط روی تب = بستن (رفتار آشنای مرورگرها)
                if (e.button === 1) {
                  e.preventDefault();
                  close(t.href);
                }
              }}
              // رنگ کم‌رنگ ماژول: تب فعال کمی پررنگ‌تر با خط رنگی بالا، بقیه
              // ملایم — هم زیباتر، هم با یک نگاه معلوم است هر تب مال کدام بخش است.
              style={{
                ['--tab-c' as string]: tabColor(t.href),
                background: active
                  ? 'color-mix(in srgb, var(--tab-c) 14%, var(--bg-primary))'
                  : 'color-mix(in srgb, var(--tab-c) 7%, transparent)',
                borderTopColor: active ? 'var(--tab-c)' : undefined,
                // لبه‌ی پایین تب فعال هم‌رنگ خودش تا به محتوای زیرش «وصل» بماند
                borderBottomColor: active ? 'color-mix(in srgb, var(--tab-c) 14%, var(--bg-primary))' : undefined,
              }}
              className={[
                'group relative flex max-w-[13rem] shrink-0 items-center gap-1.5 rounded-t-lg border ps-1 pe-2 text-[13px] transition-[background-color,color] duration-150',
                active
                  ? '-mb-px border-t-2 border-[var(--border-primary)] font-medium text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:[filter:saturate(1.6)]',
              ].join(' ')}
            >
              <Link href={t.href} role="tab" aria-selected={active}
                title={`${t.title}${i < 9 ? ` — Alt+${i + 1}` : ''}${dirty ? ' — کار نیمه‌تمام' : ''}`}
                className="min-w-0 truncate px-2 py-1.5">{t.title}</Link>
              {dirty && (
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--warning)]"
                  aria-label="کار نیمه‌تمام"
                />
              )}
              <button
                type="button"
                aria-label={`بستن ${t.title}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  close(t.href);
                }}
                className={[
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded text-[var(--text-tertiary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]',
                  active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100',
                ].join(' ')}
              >
                <X size={12} />
              </button>
            </div>
          );
        })}
      </div>

      {visible.length > 2 && (
        <button
          type="button"
          onClick={closeOthers}
          className="mb-1.5 shrink-0 rounded-md px-2 py-1 text-[11px] text-[var(--text-tertiary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-secondary)]"
          title="بستن همه‌ی تب‌ها به‌جز تب فعلی — کارهای نیمه‌تمام حفظ می‌شوند"
        >
          بستن بقیه
        </button>
      )}
    </div>
  );
}
