'use client';

import { useEffect, useRef, useState } from 'react';
import { Paperclip, Upload, Trash2, FileText, Loader2, ExternalLink } from 'lucide-react';
import { getUploadCredentialsAction } from '@/features/inventory/actions';
import { uploadLineAttachmentApi, type LineAttachment } from '@/features/inventory/api';
import { listAttachmentsAction, deleteAttachmentAction } from '@/features/sales/actions';
import { cn, toFa } from '@/lib/utils';
import type { SalesDocLine } from '@/types/api';

type Props = { tenantId: string; documentId: string; lines: SalesDocLine[]; productNames: Record<string, string>; canEdit: boolean };

const fmtSize = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);

/**
 * LineAttachments — پیوست فایل طرح/مشخصات به هر ردیف فاکتور (بنر، سفارش تولیدی).
 * فایل‌ها به storage (S3/MinIO) می‌روند؛ PDF، AI، PSD، ZIP، تصویر.
 */
export function LineAttachments({ tenantId, documentId, lines, productNames, canEdit }: Props) {
  const [items, setItems] = useState<LineAttachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyLine, setBusyLine] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    listAttachmentsAction(tenantId, documentId).then((r) => { if (r.status === 'success') setItems(r.data); setLoading(false); });
  }, [tenantId, documentId]);

  const upload = async (lineId: string, files: FileList) => {
    setError(null);
    const cred = await getUploadCredentialsAction();
    if (cred.status !== 'success') { setError(cred.message); return; }
    setBusyLine(lineId);
    for (const f of Array.from(files)) {
      try {
        const a = await uploadLineAttachmentApi({ accessToken: cred.data.accessToken, tenantId }, documentId, lineId, f);
        setItems((p) => [...p, a]);
      } catch (e) { setError(e instanceof Error ? e.message : 'خطا در آپلود'); }
    }
    setBusyLine(null);
  };

  const remove = async (id: string) => {
    const r = await deleteAttachmentAction(tenantId, id);
    if (r.status === 'success') setItems((p) => p.filter((x) => x.id !== id));
    else setError(r.message);
  };

  const byLine = (lineId: string) => items.filter((a) => a.line_id === lineId);
  if (loading) return null;
  if (!canEdit && items.length === 0) return null;

  return (
    <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-5">
      <div className="flex items-center gap-2 mb-1">
        <Paperclip size={16} className="text-[var(--color-brand-600)]" />
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">پیوست‌ها</h3>
        {items.length > 0 && <span className="text-xs text-[var(--text-tertiary)]">({toFa(items.length)} فایل)</span>}
      </div>
      <p className="text-xs text-[var(--text-tertiary)] mb-4">فایل طرح مشتری یا مشخصات سفارش برای هر ردیف — PDF، AI، PSD، ZIP، تصویر (تا ۵۰ مگابایت)</p>
      {error && <p className="mb-3 text-sm text-[var(--danger)]">{error}</p>}

      <ul className="space-y-3">
        {lines.map((l) => {
          const atts = byLine(l.id);
          if (!canEdit && atts.length === 0) return null;
          return (
            <li key={l.id} className="rounded-lg border border-[var(--border-primary)] p-3">
              <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                <span className="text-sm text-[var(--text-primary)]">
                  <span className="text-[var(--text-tertiary)] text-xs me-1">ردیف {toFa(l.line_no)}:</span>
                  {productNames[l.product_id] ?? l.product_id.slice(0, 8)}
                  {l.options_summary && <span className="text-xs text-[var(--text-tertiary)]"> — {l.options_summary}</span>}
                </span>
                {canEdit && (
                  <>
                    <button type="button" onClick={() => inputs.current[l.id]?.click()} disabled={busyLine === l.id}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-primary)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--color-brand-600)] hover:text-[var(--color-brand-600)] disabled:opacity-60">
                      {busyLine === l.id ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />} افزودن فایل
                    </button>
                    <input ref={(el) => { inputs.current[l.id] = el; }} type="file" multiple className="hidden"
                      accept="image/*,.pdf,.ai,.psd,.eps,.cdr,.zip"
                      onChange={(e) => { if (e.target.files?.length) upload(l.id, e.target.files); e.target.value = ''; }} />
                  </>
                )}
              </div>
              {atts.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {atts.map((a) => {
                    const isImg = a.content_type.startsWith('image/');
                    return (
                      <li key={a.id} className={cn('group flex items-center gap-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] ps-2 pe-1 py-1 text-xs', isImg && 'ps-1')}>
                        {isImg ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={a.file_url} alt="" className="w-8 h-8 rounded object-cover" />
                        ) : <FileText size={14} className="text-[var(--text-tertiary)]" />}
                        <a href={a.file_url} target="_blank" rel="noreferrer" className="text-[var(--text-primary)] hover:text-[var(--color-brand-600)] max-w-[12rem] truncate" title={a.file_name}>
                          {a.file_name}
                        </a>
                        <span className="text-[var(--text-tertiary)]">{fmtSize(a.size_bytes)}</span>
                        <a href={a.file_url} target="_blank" rel="noreferrer" className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]" aria-label="باز کردن"><ExternalLink size={12} /></a>
                        {canEdit && (
                          <button type="button" onClick={() => remove(a.id)} className="p-1 text-[var(--danger)] hover:opacity-70" aria-label="حذف"><Trash2 size={12} /></button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {atts.length === 0 && canEdit && <p className="text-[11px] text-[var(--text-tertiary)]">بدون پیوست</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
