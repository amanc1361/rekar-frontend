'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, ClipboardList, FileArchive, FileJson, History, PackagePlus, Pencil, RotateCcw, Rocket, Trash2, Upload } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import {
  archiveCatalogPackageAction,
  discardCatalogDraftAction,
  listCatalogVersionsAction,
  publishCatalogPackageAction,
  restoreCatalogVersionAction,
  saveCatalogPackageAction,
} from '@/features/platform-admin/storefront-library/actions';
import type { CatalogItem, CatalogVersion, StorefrontCatalog } from '@/features/platform-admin/storefront-library/types';
import { CatalogPackageBuilder } from './CatalogPackageBuilder';

type Kind = 'templates' | 'modules';
type ArchiveItem = { kind: Kind; key: string; name: string; description?: string; version: number; referenced_media: number };
type ArchivePreview = { templates: ArchiveItem[]; modules: ArchiveItem[]; media: number };
const statusLabel = { draft: 'پیش‌نویس', published: 'منتشرشده', archived: 'آرشیوشده' } as const;
const auditActionLabel = {
  draft_saved: 'پیش‌نویس را ذخیره کرد',
  archive_imported: 'بسته ZIP را وارد کرد',
  published: 'نسخه را منتشر کرد',
  archived: 'بسته را آرشیو کرد',
  draft_discarded: 'پیش‌نویس را حذف کرد',
  version_restored: 'نسخه تاریخی را بازیابی کرد',
} as const;

export function StorefrontLibraryManager({ initial }: { initial: StorefrontCatalog }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const archiveRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<Kind>('templates');
  const [packageJSON, setPackageJSON] = useState('');
  const [category, setCategory] = useState('general');
  const [tags, setTags] = useState('');
  const [preview, setPreview] = useState('');
  const [gallery, setGallery] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [minEngineVersion, setMinEngineVersion] = useState('1');
  const [maxEngineVersion, setMaxEngineVersion] = useState('');
  const [requiredModules, setRequiredModules] = useState('');
  const [featured, setFeatured] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [archiveFile, setArchiveFile] = useState<File | null>(null);
  const [archivePreview, setArchivePreview] = useState<ArchivePreview | null>(null);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [pending, start] = useTransition();
  const items = kind === 'templates' ? initial.templates : initial.modules;

  const run = (work: () => Promise<{ status: 'success'; data: unknown } | { status: 'error'; message: string }>, success: string) => {
    setMessage(null);
    start(async () => {
      const result = await work();
      if (result.status === 'error') setMessage({ ok: false, text: result.message });
      else {
        setMessage({ ok: true, text: success });
        router.refresh();
      }
    });
  };

  const save = () => {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(packageJSON) as Record<string, unknown>;
    } catch {
      setMessage({ ok: false, text: 'فایل یا متن JSON معتبر نیست.' });
      return;
    }
    run(() => saveCatalogPackageAction(kind, {
      package: parsed,
      category: category.trim() || 'general',
      tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      preview_image_url: preview.trim(),
      gallery_image_urls: gallery.split(/[\n,]/).map((url) => url.trim()).filter(Boolean),
      release_notes: releaseNotes.trim(),
      min_engine_version: Math.max(1, Number(minEngineVersion) || 1),
      max_engine_version: maxEngineVersion.trim() ? Math.max(1, Number(maxEngineVersion) || 1) : undefined,
      required_module_keys: requiredModules.split(',').map((key) => key.trim()).filter(Boolean),
      featured,
    }), 'پیش‌نویس بسته در کتابخانه ذخیره شد.');
  };

  const edit = (item: CatalogItem) => {
    setPackageJSON(JSON.stringify({ ...item.package, version: item.has_draft ? item.package.version : item.package.version + 1 }, null, 2));
    setCategory(item.category || 'general');
    setTags(item.tags.join(', '));
    setPreview(item.preview_image_url);
    setGallery((item.gallery_image_urls ?? []).join('\n'));
    setReleaseNotes(item.release_notes ?? '');
    setMinEngineVersion(String(item.min_engine_version || 1));
    setMaxEngineVersion(item.max_engine_version ? String(item.max_engine_version) : '');
    setRequiredModules((item.required_module_keys ?? []).join(', '));
    setFeatured(item.featured);
    setMessage({ ok: true, text: `بسته «${item.package.name}» برای ویرایش بارگذاری شد.` });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const loadFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 256 * 1024) {
      setMessage({ ok: false, text: 'حجم فایل JSON بیش از حد مجاز است.' });
      return;
    }
    setPackageJSON(await file.text());
  };

  const archiveRequest = async <T,>(mode: 'preview' | 'import', file: File, item?: ArchiveItem): Promise<T> => {
    const params = new URLSearchParams({ mode });
    if (item) {
      params.set('kind', item.kind);
      params.set('key', item.key);
      params.set('category', category.trim() || 'general');
      params.set('tags', tags);
      params.set('preview_image_url', preview.trim());
      params.set('gallery_image_urls', gallery.split(/[\n,]/).map((url) => url.trim()).filter(Boolean).join(','));
      params.set('release_notes', releaseNotes.trim());
      params.set('min_engine_version', minEngineVersion || '1');
      params.set('max_engine_version', maxEngineVersion);
      params.set('required_module_keys', requiredModules);
      params.set('featured', String(featured));
    }
    const response = await fetch(`/api/platform-admin/storefront-library/archive?${params}`, { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: file });
    const payload = await response.json().catch(() => null) as { success?: boolean; data?: T; error?: { message?: string } } | null;
    if (!response.ok || !payload?.success) throw new Error(payload?.error?.message ?? 'خواندن بسته ZIP ناموفق بود.');
    return payload.data as T;
  };

  const loadArchive = async (file?: File) => {
    if (!file) return;
    if (file.size === 0 || file.size > 64 * 1024 * 1024) {
      setMessage({ ok: false, text: 'حجم بسته ZIP باید حداکثر ۶۴ مگابایت باشد.' });
      return;
    }
    setArchiveLoading(true); setMessage(null); setArchivePreview(null); setArchiveFile(file);
    try {
      const result = await archiveRequest<ArchivePreview>('preview', file);
      setArchivePreview(result);
      setMessage({ ok: true, text: 'بسته بررسی شد؛ یک قالب یا ماژول را برای ورود به پیش‌نویس انتخاب کنید.' });
    } catch (error) {
      setArchiveFile(null);
      setMessage({ ok: false, text: error instanceof Error ? error.message : 'خواندن بسته ZIP ناموفق بود.' });
    } finally { setArchiveLoading(false); }
  };

  const importArchiveItem = async (item: ArchiveItem) => {
    if (!archiveFile) return;
    setArchiveLoading(true); setMessage(null);
    try {
      await archiveRequest('import', archiveFile, item);
      setKind(item.kind); setArchivePreview(null); setArchiveFile(null);
      setMessage({ ok: true, text: `«${item.name}» به‌صورت پیش‌نویس وارد شد؛ پس از بازبینی آن را منتشر کنید.` });
      router.refresh();
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : 'ورود بسته ناموفق بود.' });
    } finally { setArchiveLoading(false); }
  };

  return <div className="space-y-5">
    {message && <Alert variant={message.ok ? 'success' : 'danger'}>{message.text}</Alert>}
    <div className="flex gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-2">
      {(['templates', 'modules'] as Kind[]).map((value) => <button key={value} type="button" onClick={() => { setKind(value); setPackageJSON(''); setMessage(null); }} className={`rounded-md px-4 py-2 text-sm ${kind === value ? 'bg-[var(--brand-primary)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'}`}>{value === 'templates' ? 'قالب‌ها' : 'ماژول‌ها'}</button>)}
    </div>

    <section className="space-y-4 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><div className="flex items-center gap-2 font-semibold"><FileArchive size={18} /> ورود بسته قابل‌حمل Rekar</div><p className="mt-1 text-sm text-[var(--text-secondary)]">همان ZIP خروجی فروشگاه را بررسی کنید و فقط قالب یا ماژول موردنظر را وارد کتابخانه مرکزی کنید.</p></div>
        <Button type="button" variant="secondary" loading={archiveLoading} onClick={() => archiveRef.current?.click()}><Upload size={16} /> انتخاب ZIP</Button>
      </div>
      <input ref={archiveRef} type="file" accept="application/zip,.zip" className="hidden" onChange={(event) => void loadArchive(event.target.files?.[0])} />
      {archivePreview && <div className="space-y-3 border-t border-[var(--border-primary)] pt-4">
        <p className="text-xs text-[var(--text-tertiary)]">{archiveFile?.name} · {archivePreview.media.toLocaleString('fa-IR')} تصویر داخل بسته</p>
        {archivePreview.templates.length + archivePreview.modules.length === 0 && <Alert variant="danger">این بسته قالب یا ماژولی برای ورود به Marketplace ندارد.</Alert>}
        {[...archivePreview.templates, ...archivePreview.modules].map((item) => <div key={`${item.kind}-${item.key}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[var(--bg-secondary)] p-3">
          <div><div className="font-medium">{item.name}</div><div className="mt-1 font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{item.key} · v{item.version}</div>{item.description && <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.description}</p>}<p className="mt-1 text-xs text-[var(--text-tertiary)]">{item.kind === 'templates' ? 'قالب' : 'ماژول'} · {item.referenced_media.toLocaleString('fa-IR')} تصویر استفاده‌شده</p></div>
          <Button type="button" size="sm" loading={archiveLoading} onClick={() => void importArchiveItem(item)}>ورود به پیش‌نویس</Button>
        </div>)}
      </div>}
    </section>

    <section className="space-y-4 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
      <div className="flex items-center gap-2 font-semibold"><PackagePlus size={18} /> ساخت یا به‌روزرسانی بصری پیش‌نویس</div>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="دسته‌بندی" hint="کلید انگلیسی مانند fashion یا food"><Input dir="ltr" value={category} onChange={(event) => setCategory(event.target.value)} /></FormField>
        <FormField label="برچسب‌ها" hint="با ویرگول جدا کنید"><Input value={tags} onChange={(event) => setTags(event.target.value)} /></FormField>
        <FormField label="تصویر پیش‌نمایش" hint="نشانی HTTPS یا مسیر داخلی"><Input dir="ltr" value={preview} onChange={(event) => setPreview(event.target.value)} /></FormField>
        <FormField label="گالری تصاویر" hint="حداکثر ۶ نشانی؛ هر نشانی در یک خط"><textarea dir="ltr" rows={3} value={gallery} onChange={(event) => setGallery(event.target.value)} className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] p-3 text-sm" /></FormField>
        <FormField label="توضیحات این نسخه" hint="تغییرات مهم نسخه برای کاربران Marketplace"><textarea rows={3} value={releaseNotes} onChange={(event) => setReleaseNotes(event.target.value)} className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-input)] p-3 text-sm" /></FormField>
        <FormField label="حداقل نسخه موتور" hint="نسخه فعلی موتور فروشگاه ۱ است"><Input type="number" min={1} max={100} value={minEngineVersion} onChange={(event) => setMinEngineVersion(event.target.value)} /></FormField>
        <FormField label="حداکثر نسخه موتور" hint="خالی یعنی بدون محدودیت"><Input type="number" min={1} max={100} value={maxEngineVersion} onChange={(event) => setMaxEngineVersion(event.target.value)} /></FormField>
        <FormField label="ماژول‌های پیش‌نیاز" hint="کلید ماژول‌ها را با ویرگول جدا کنید"><Input dir="ltr" value={requiredModules} onChange={(event) => setRequiredModules(event.target.value)} /></FormField>
        <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} /> نمایش به‌عنوان پیشنهاد ویژه</label>
      </div>
      <CatalogPackageBuilder kind={kind} value={packageJSON} onChange={setPackageJSON} />
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(event) => void loadFile(event.target.files?.[0])} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="secondary" onClick={() => fileRef.current?.click()}><FileJson size={16} /> انتخاب فایل JSON</Button>
        <Button type="button" loading={pending} onClick={save}>ذخیره پیش‌نویس</Button>
      </div>
    </section>

    <section className="space-y-3">
      <h2 className="font-semibold">بسته‌های موجود ({items.length})</h2>
      {items.length === 0 && <div className="rounded-lg border border-dashed border-[var(--border-primary)] p-8 text-center text-sm text-[var(--text-tertiary)]">هنوز بسته‌ای در این بخش ثبت نشده است.</div>}
      {items.map((item) => <CatalogCard key={item.id} item={item} kind={kind} pending={pending}
        onPublish={() => run(() => publishCatalogPackageAction(kind, item.id), 'نسخه جدید منتشر شد و اکنون در کتابخانه فروشگاه‌ها قابل انتخاب است.')}
        onArchive={() => run(() => archiveCatalogPackageAction(kind, item.id), 'بسته آرشیو شد؛ نصب‌های قبلی بدون تغییر باقی می‌مانند.')}
        onDiscard={() => run(() => discardCatalogDraftAction(kind, item.id), 'پیش‌نویس کنار گذاشته شد.')}
        onRestore={(versionId) => run(() => restoreCatalogVersionAction(kind, item.id, versionId), 'نسخه انتخاب‌شده با شماره نسخه جدید به پیش‌نویس بازگردانده شد.')}
        onEdit={() => edit(item)}
      />)}
    </section>

    <section className="space-y-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-5">
      <div className="flex items-center gap-2 font-semibold"><ClipboardList size={18} /> تاریخچه فعالیت کتابخانه</div>
      {(initial.audit_events?.length ?? 0) === 0 && <p className="text-sm text-[var(--text-tertiary)]">هنوز فعالیت مدیریتی ثبت نشده است.</p>}
      <div className="divide-y divide-[var(--border-primary)]">
        {(initial.audit_events ?? []).map((event) => <div key={event.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
          <div><span className="font-medium">{event.admin_name}</span> <span className="text-[var(--text-secondary)]">{auditActionLabel[event.action]}</span> <span className="font-medium">«{event.package_name}»</span><span className="mr-1 text-xs text-[var(--text-tertiary)]">({event.item_kind === 'templates' ? 'قالب' : 'ماژول'}، نسخه {event.package_version.toLocaleString('fa-IR')})</span></div>
          <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]"><span className="font-mono" dir="ltr">{event.package_key}</span><time dateTime={event.created_at}>{new Date(event.created_at).toLocaleString('fa-IR')}</time></div>
        </div>)}
      </div>
    </section>
  </div>;
}

function CatalogCard({ item, kind, pending, onPublish, onArchive, onDiscard, onRestore, onEdit }: { item: CatalogItem; kind: Kind; pending: boolean; onPublish: () => void; onArchive: () => void; onDiscard: () => void; onRestore: (versionId: string) => void; onEdit: () => void }) {
  const [versions, setVersions] = useState<CatalogVersion[] | null>(null);
  const [historyError, setHistoryError] = useState('');
  const loadVersions = async () => {
    if (versions !== null) { setVersions(null); return; }
    setHistoryError('');
    const result = await listCatalogVersionsAction(kind, item.id);
    if (result.status === 'error') setHistoryError(result.message);
    else setVersions(result.data);
  };
  return <article className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-1 gap-3">
        {item.preview_image_url && <img src={item.preview_image_url} alt={`پیش‌نمایش ${item.package.name}`} className="h-20 w-28 shrink-0 rounded-lg border border-[var(--border-primary)] object-cover" />}
        <div>
        <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{item.package.name}</h3><span className="rounded-full bg-[var(--bg-secondary)] px-2 py-0.5 text-xs">{statusLabel[item.status]}</span>{item.has_draft && <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs text-amber-700">دارای پیش‌نویس جدید</span>}</div>
        <div className="mt-1 font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{item.package.key} · v{item.package.version} · {item.category}</div>
        <div className="mt-1 text-xs text-[var(--text-tertiary)]"><span dir="ltr">engine v{item.min_engine_version || 1}–{item.max_engine_version || '∞'}</span>{item.required_module_keys.length > 0 && <span className="mr-2 font-mono" dir="ltr">requires: {item.required_module_keys.join(', ')}</span>}</div>
        {item.package.description && <p className="mt-2 text-sm text-[var(--text-secondary)]">{item.package.description}</p>}
        {item.tags.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{item.tags.map((tag) => <span key={tag} className="rounded bg-[var(--bg-secondary)] px-2 py-1 text-xs">{tag}</span>)}</div>}
        {(item.required_by?.length ?? 0) > 0 && <p className="mt-2 text-xs text-violet-700">پیش‌نیاز {item.required_by?.join(' و ')}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {!item.protected && <Button type="button" size="sm" variant="outline" disabled={pending} onClick={onEdit}><Pencil size={15} /> ویرایش بصری</Button>}
        {item.has_draft && <Button type="button" size="sm" loading={pending} onClick={onPublish}><Rocket size={15} /> انتشار</Button>}
        {item.has_draft && <Button type="button" size="sm" variant="secondary" disabled={pending} onClick={onDiscard}><Trash2 size={15} /> حذف پیش‌نویس</Button>}
        {item.status !== 'archived' && !item.protected && <Button type="button" size="sm" variant="secondary" disabled={pending || (item.required_by?.length ?? 0) > 0} title={(item.required_by?.length ?? 0) > 0 ? `ابتدا ${item.required_by?.join(' و ')} را تغییر دهید یا آرشیو کنید` : undefined} onClick={onArchive}><Archive size={15} /> آرشیو</Button>}
        <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => void loadVersions()}><History size={15} /> تاریخچه</Button>
      </div>
    </div>
    {historyError && <p className="mt-3 text-xs text-[var(--brand-danger)]">{historyError}</p>}
    {versions && <div className="mt-4 space-y-2 border-t border-[var(--border-primary)] pt-3">
      {versions.length === 0 ? <p className="text-xs text-[var(--text-tertiary)]">هنوز نسخه منتشرشده‌ای وجود ندارد.</p> : versions.map((version) => <div key={version.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[var(--bg-secondary)] px-3 py-2 text-xs">
        <span>بازبینی {version.revision} · نسخه بسته {version.package.version} · {new Date(version.published_at).toLocaleDateString('fa-IR')} · <span dir="ltr">engine v{version.min_engine_version || 1}–{version.max_engine_version || '∞'}</span>{version.required_module_keys.length > 0 && <span className="mr-1 font-mono" dir="ltr">requires: {version.required_module_keys.join(', ')}</span>}</span>
        <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => onRestore(version.id)}><RotateCcw size={14} /> بازگردانی به پیش‌نویس</Button>
      </div>)}
    </div>}
  </article>;
}
