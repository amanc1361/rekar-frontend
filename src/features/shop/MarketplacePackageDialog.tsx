'use client';

import { type ReactNode, useEffect, useState } from 'react';
import { CalendarDays, History, Images, Puzzle, X } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { marketplaceCatalogVersionsAction, type MarketplaceCatalogVersion } from './actions';

type PackageDetails = {
  id: string;
  package: { key: string; name: string; description: string; version: number };
  category?: string;
  tags?: string[];
  preview_image_url?: string;
  gallery_image_urls?: string[];
  release_notes?: string;
  min_engine_version?: number;
  max_engine_version?: number;
  required_module_keys?: string[];
  compatible?: boolean;
  compatibility_message?: string;
  missing_dependencies?: string[];
  published_at?: string;
  featured?: boolean;
};

const STOREFRONT_ENGINE_VERSION = 1;
const engineCompatible = (item: { min_engine_version?: number; max_engine_version?: number }) => {
  const minimum = item.min_engine_version ?? 1;
  return minimum <= STOREFRONT_ENGINE_VERSION && (item.max_engine_version == null || STOREFRONT_ENGINE_VERSION <= item.max_engine_version);
};

export function MarketplacePackageDialog({ tenantId, kind, item, preview, installedVersion, installingVersion, primaryLabel, primaryDisabled, primaryLoading, onPrimary, onInstallVersion, onClose }: {
  tenantId: string;
  kind: 'templates' | 'modules';
  item: PackageDetails;
  preview: ReactNode;
  installedVersion?: number;
  installingVersion?: string;
  primaryLabel: string;
  primaryDisabled?: boolean;
  primaryLoading?: boolean;
  onPrimary: () => void;
  onInstallVersion?: (versionId: string) => void;
  onClose: () => void;
}) {
  const [versions, setVersions] = useState<MarketplaceCatalogVersion[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const images = Array.from(new Set([item.preview_image_url, ...(item.gallery_image_urls ?? [])].filter(Boolean))) as string[];

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    void marketplaceCatalogVersionsAction(tenantId, kind, item.id).then((result) => {
      if (result.status === 'error') setError(result.message);
      else setVersions(result.data);
      setLoading(false);
    });
    return () => { document.body.style.overflow = previous; };
  }, [item.id, kind, tenantId]);

  return <div className="fixed inset-0 z-[80] overflow-y-auto bg-black/55 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label={`جزئیات ${item.package.name}`}>
    <div className="mx-auto min-h-full max-w-6xl overflow-hidden rounded-2xl bg-[var(--bg-primary)] shadow-2xl">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[var(--border-primary)] bg-[var(--bg-primary)]/95 px-5 py-4 backdrop-blur">
        <div><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold">{item.package.name}</h2>{item.featured && <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-800">پیشنهاد ویژه</span>}</div><p className="mt-1 font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{item.package.key} · v{item.package.version}</p></div>
        <Button type="button" variant="ghost" aria-label="بستن جزئیات" onClick={onClose}><X size={20} /></Button>
      </header>
      <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,.75fr)]">
        <main className="space-y-5">
          {images.length > 0 && <section className="space-y-3"><div className="flex items-center gap-2 font-semibold"><Images size={18} /> تصاویر بسته</div><div className="grid gap-3 sm:grid-cols-2">{images.map((url, index) => <img key={url} src={url} alt={`${item.package.name} - تصویر ${index + 1}`} className={`${index === 0 ? 'sm:col-span-2 sm:h-80' : 'h-48'} w-full rounded-xl border border-[var(--border-primary)] object-cover`} />)}</div></section>}
          <section className="space-y-3"><h3 className="font-semibold">پیش‌نمایش زنده</h3><div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 sm:p-6">{preview}</div></section>
        </main>
        <aside className="space-y-5">
          {item.compatible === false && <Alert variant="danger"><strong className="block">این بسته اکنون قابل نصب نیست.</strong><span>{item.compatibility_message || 'پیش‌نیازهای بسته فراهم نیست.'}</span>{(item.missing_dependencies?.length ?? 0) > 0 && <span className="mt-1 block font-mono text-xs" dir="ltr">{item.missing_dependencies?.join(', ')}</span>}</Alert>}
          <section><h3 className="font-semibold">درباره بسته</h3><p className="mt-2 whitespace-pre-line text-sm leading-7 text-[var(--text-secondary)]">{item.package.description || 'توضیحی برای این بسته ثبت نشده است.'}</p><div className="mt-3 flex flex-wrap gap-1.5"><span className="rounded-full bg-[var(--bg-secondary)] px-2.5 py-1 text-xs">{item.category || 'general'}</span>{(item.tags ?? []).map((tag) => <span key={tag} className="rounded-full border border-[var(--border-primary)] px-2.5 py-1 text-xs">{tag}</span>)}</div></section>
          <section className="rounded-xl border border-[var(--border-primary)] p-4"><h3 className="flex items-center gap-2 font-semibold"><Puzzle size={17} /> سازگاری و پیش‌نیازها</h3><dl className="mt-3 space-y-2 text-xs text-[var(--text-secondary)]"><div className="flex justify-between gap-3"><dt>موتور فعلی</dt><dd>نسخه {STOREFRONT_ENGINE_VERSION.toLocaleString('fa-IR')}</dd></div><div className="flex justify-between gap-3"><dt>محدوده پشتیبانی</dt><dd dir="ltr">v{item.min_engine_version ?? 1} تا {item.max_engine_version ? `v${item.max_engine_version}` : 'بدون سقف'}</dd></div></dl><div className="mt-3 flex flex-wrap gap-1.5">{(item.required_module_keys?.length ?? 0) === 0 ? <span className="text-xs text-[var(--text-tertiary)]">بدون ماژول پیش‌نیاز</span> : item.required_module_keys?.map((key) => <span key={key} className="rounded-full bg-[var(--bg-secondary)] px-2 py-1 font-mono text-[10px]" dir="ltr">{key}</span>)}</div></section>
          <section className="rounded-xl border border-[var(--border-primary)] p-4"><h3 className="font-semibold">تغییرات نسخه جاری</h3><p className="mt-2 whitespace-pre-line text-sm leading-6 text-[var(--text-secondary)]">{item.release_notes || 'برای این نسخه یادداشت تغییری ثبت نشده است.'}</p>{item.published_at && <p className="mt-3 flex items-center gap-1.5 text-xs text-[var(--text-tertiary)]"><CalendarDays size={14} /> انتشار: {new Date(item.published_at).toLocaleDateString('fa-IR')}</p>}</section>
          <section className="space-y-3"><h3 className="flex items-center gap-2 font-semibold"><History size={17} /> تاریخچه انتشار</h3>{loading && <p className="text-xs text-[var(--text-tertiary)]">در حال دریافت نسخه‌ها…</p>}{error && <Alert variant="danger">{error}</Alert>}{!loading && !error && versions.length === 0 && <p className="text-xs text-[var(--text-tertiary)]">هنوز تاریخچه‌ای ثبت نشده است.</p>}{versions.map((version) => { const versionCompatible = engineCompatible(version); return <div key={version.id} className="rounded-lg bg-[var(--bg-secondary)] p-3 text-xs"><div className="flex items-center justify-between gap-2"><strong>نسخه {version.package.version}</strong><span>{new Date(version.published_at).toLocaleDateString('fa-IR')}</span></div><p className="mt-1 text-[10px] text-[var(--text-tertiary)]" dir="ltr">engine v{version.min_engine_version ?? 1}–{version.max_engine_version ?? '∞'}{(version.required_module_keys?.length ?? 0) > 0 ? ` · requires: ${version.required_module_keys?.join(', ')}` : ''}</p>{!versionCompatible && <p className="mt-2 text-rose-700">با نسخه فعلی موتور سازگار نیست.</p>}{version.release_notes && <p className="mt-2 whitespace-pre-line leading-5 text-[var(--text-secondary)]">{version.release_notes}</p>}{onInstallVersion && <div className="mt-2 flex justify-end">{installedVersion === version.package.version ? <span className="rounded-full bg-emerald-100 px-2 py-1 text-emerald-800">نسخه نصب‌شده</span> : <Button type="button" size="sm" variant="ghost" disabled={!versionCompatible} title={!versionCompatible ? 'این نسخه با موتور فعلی سازگار نیست' : undefined} loading={installingVersion === version.id} onClick={() => onInstallVersion(version.id)}>استفاده از این نسخه</Button>}</div>}</div>; })}</section>
        </aside>
      </div>
      <footer className="sticky bottom-0 flex justify-end gap-2 border-t border-[var(--border-primary)] bg-[var(--bg-primary)]/95 px-5 py-4 backdrop-blur"><Button type="button" variant="secondary" onClick={onClose}>بستن</Button><Button type="button" disabled={primaryDisabled} title={primaryDisabled ? item.compatibility_message : undefined} loading={primaryLoading} onClick={onPrimary}>{primaryLabel}</Button></footer>
    </div>
  </div>;
}
