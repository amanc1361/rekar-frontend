'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { Images, Upload, Star, Trash2, GripVertical, Loader2, Check, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui';
import {
  getUploadCredentialsAction, listGalleryImagesAction, deleteGalleryImageAction,
  setPrimaryGalleryImageAction, reorderGalleryImagesAction,
} from '@/features/inventory/actions';
import { uploadGalleryImageApi, type ProductImage } from '@/features/inventory/api';
import { MAX_PRODUCT_IMAGES, productImageSizeError } from '@/features/inventory/imageLimits';
import { cn, toFa } from '@/lib/utils';

type Props = { tenantId: string; productId: string };

/**
 * ProductGalleryPanel — گالری تصاویر محصول با بهینه‌سازی خودکار.
 * هر عکس هنگام آپلود سمت سرور به سه سایز (۲۰۰/۶۰۰/۱۶۰۰) تبدیل می‌شود؛ ورودی حداکثر
 * ۱۰۰ کیلوبایت و حداکثر ۴ عکس برای هر کالا (سرور هم همین را اعمال می‌کند).
 * drag & drop برای ترتیب، ستاره برای عکس اصلی. ریسپانسیو: ۲ تا ۶ ستون.
 */
export function ProductGalleryPanel({ tenantId, productId }: Props) {
  const [images, setImages] = useState<ProductImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<number>(0); // تعداد در حال آپلود
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listGalleryImagesAction(tenantId, productId).then((r) => {
      if (r.status === 'success') setImages(r.data);
      setLoading(false);
    });
  }, [tenantId, productId]);

  const uploadFiles = useCallback(async (files: FileList | File[]) => {
    const picked = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (!picked.length) { setError('فقط فایل تصویر مجاز است'); return; }
    const errors: string[] = [];
    let list = picked.filter((f) => {
      const e = productImageSizeError(f);
      if (e) errors.push(e);
      return !e;
    });
    const remaining = MAX_PRODUCT_IMAGES - images.length;
    if (list.length > remaining) {
      errors.push(remaining > 0
        ? `هر کالا حداکثر ${toFa(MAX_PRODUCT_IMAGES)} عکس دارد؛ فقط ${toFa(remaining)} عکس دیگر قابل افزودن است.`
        : `هر کالا حداکثر ${toFa(MAX_PRODUCT_IMAGES)} عکس دارد؛ برای افزودن، ابتدا یک عکس را حذف کنید.`);
      list = list.slice(0, Math.max(0, remaining));
    }
    setError(errors.length ? errors.join(' ') : null);
    if (!list.length) return;
    const cred = await getUploadCredentialsAction();
    if (cred.status !== 'success') { setError(cred.message); return; }
    setUploading(list.length);
    for (const f of list) {
      try {
        const img = await uploadGalleryImageApi({ accessToken: cred.data.accessToken, tenantId }, productId, f);
        setImages((p) => [...p, img]);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'خطا در آپلود');
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }, [tenantId, productId, images.length]);

  const remove = (id: string) => startTransition(async () => {
    const r = await deleteGalleryImageAction(tenantId, id);
    if (r.status === 'success') {
      setImages((p) => {
        const rest = p.filter((x) => x.id !== id);
        if (rest.length && !rest.some((x) => x.is_primary)) rest[0] = { ...rest[0], is_primary: true };
        return rest;
      });
    } else setError(r.message);
  });

  const makePrimary = (id: string) => startTransition(async () => {
    const r = await setPrimaryGalleryImageAction(tenantId, productId, id);
    if (r.status === 'success') setImages((p) => p.map((x) => ({ ...x, is_primary: x.id === id })));
    else setError(r.message);
  });

  const onDropReorder = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const from = images.findIndex((x) => x.id === dragId);
    const to = images.findIndex((x) => x.id === targetId);
    if (from < 0 || to < 0) return;
    const next = [...images];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setImages(next);
    setDragId(null);
    startTransition(async () => { await reorderGalleryImagesAction(tenantId, productId, next.map((x) => x.id)); });
  };

  return (
    <div className="mt-6 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--border-primary)] flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Images size={18} className="text-[var(--color-brand-600)]" />
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">گالری تصاویر</h2>
            <p className="text-xs text-[var(--text-tertiary)]">عکس‌ها خودکار بهینه می‌شوند (سه سایز) — برای سایت فروشگاه و فاکتور</p>
          </div>
        </div>
        <Button variant="secondary" size="sm" iconStart={<Upload size={14} />} onClick={() => inputRef.current?.click()}
          disabled={images.length + uploading >= MAX_PRODUCT_IMAGES}
          title={images.length >= MAX_PRODUCT_IMAGES ? `حداکثر ${toFa(MAX_PRODUCT_IMAGES)} عکس برای هر کالا` : undefined}>
          افزودن عکس
        </Button>
        <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files) uploadFiles(e.target.files); e.target.value = ''; }} />
      </div>

      <div
        className={cn('p-5 transition-colors', dragOver && 'bg-[var(--color-brand-500)]/5')}
        onDragOver={(e) => { e.preventDefault(); if (!dragId) setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); if (!dragId && e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files); }}
      >
        {error && (
          <p className="mb-3 text-sm text-[var(--danger)] flex items-center gap-1.5"><AlertCircle size={14} />{error}</p>
        )}

        {loading ? (
          <div className="py-10 text-center text-[var(--text-tertiary)]"><Loader2 size={20} className="mx-auto animate-spin" /></div>
        ) : images.length === 0 && uploading === 0 ? (
          <button type="button" onClick={() => inputRef.current?.click()}
            className="w-full rounded-lg border-2 border-dashed border-[var(--border-primary)] py-10 text-center hover:border-[var(--color-brand-600)] transition-colors">
            <Upload size={24} className="mx-auto mb-2 text-[var(--text-tertiary)]" />
            <p className="text-sm text-[var(--text-secondary)]">عکس‌ها را اینجا بکشید یا کلیک کنید</p>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">JPG، PNG، WebP — هر عکس حداکثر ۱۰۰ کیلوبایت — حداکثر {toFa(MAX_PRODUCT_IMAGES)} عکس</p>
          </button>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
            {images.map((img) => (
              <div
                key={img.id}
                draggable
                onDragStart={() => setDragId(img.id)}
                onDragEnd={() => setDragId(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); e.stopPropagation(); onDropReorder(img.id); }}
                className={cn(
                  'group relative aspect-square rounded-lg overflow-hidden border bg-[var(--bg-secondary)] cursor-grab active:cursor-grabbing',
                  img.is_primary ? 'border-[var(--color-brand-600)] ring-2 ring-[var(--color-brand-600)]/30' : 'border-[var(--border-primary)]',
                  dragId === img.id && 'opacity-50',
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.card_url} alt={img.alt_text || ''} className="w-full h-full object-cover" loading="lazy" draggable={false} />
                {img.is_primary && (
                  <span className="absolute top-1.5 start-1.5 inline-flex items-center gap-1 rounded-md bg-[var(--color-brand-600)] px-1.5 py-0.5 text-[10px] text-white">
                    <Star size={10} fill="currentColor" /> اصلی
                  </span>
                )}
                <span className="absolute top-1.5 end-1.5 text-white/80 opacity-0 group-hover:opacity-100 drop-shadow"><GripVertical size={14} /></span>
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/60 to-transparent p-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  {!img.is_primary ? (
                    <button type="button" onClick={() => makePrimary(img.id)} disabled={pending} title="عکس اصلی"
                      className="rounded-md bg-white/90 p-1.5 text-[var(--text-primary)] hover:bg-white"><Star size={13} /></button>
                  ) : <span />}
                  <button type="button" onClick={() => remove(img.id)} disabled={pending} title="حذف"
                    className="rounded-md bg-white/90 p-1.5 text-[var(--danger)] hover:bg-white"><Trash2 size={13} /></button>
                </div>
              </div>
            ))}
            {Array.from({ length: uploading }).map((_, i) => (
              <div key={`up-${i}`} className="aspect-square rounded-lg border border-dashed border-[var(--border-primary)] flex items-center justify-center bg-[var(--bg-secondary)]">
                <Loader2 size={18} className="animate-spin text-[var(--text-tertiary)]" />
              </div>
            ))}
            {images.length + uploading < MAX_PRODUCT_IMAGES && <button type="button" onClick={() => inputRef.current?.click()}
              className="aspect-square rounded-lg border-2 border-dashed border-[var(--border-primary)] flex flex-col items-center justify-center gap-1 text-[var(--text-tertiary)] hover:border-[var(--color-brand-600)] hover:text-[var(--color-brand-600)] transition-colors">
              <Upload size={18} /><span className="text-[11px]">افزودن</span>
            </button>}
          </div>
        )}

        {images.length > 0 && (
          <p className="mt-3 text-xs text-[var(--text-tertiary)] flex items-center gap-1">
            <Check size={12} className="text-[var(--success)]" />
            {toFa(images.length)} از {toFa(MAX_PRODUCT_IMAGES)} عکس (هر عکس حداکثر ۱۰۰ کیلوبایت) · برای تغییر ترتیب بکشید · عکس اصلی در لیست و فاکتور نمایش داده می‌شود
          </p>
        )}
      </div>
    </div>
  );
}
