'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FileText, Image as ImageIcon, Loader2, Paperclip, Sheet, Trash2, Upload } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import {
  deleteJournalAttachmentAction,
  listJournalAttachmentsAction,
  type JournalAttachment,
} from '../actions/journal_attachments';

export const MAX_ATTACHMENT_BYTES = 500 * 1024;
const ALLOWED_EXT = ['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.xlsx', '.xls', '.docx', '.doc'];
const ACCEPT = ALLOWED_EXT.join(',');

const faDigits = (s: string | number) => String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
const kb = (bytes: number) => faDigits(Math.max(1, Math.round(bytes / 1024)));
const extOf = (name: string) => (name.match(/\.[^.]+$/)?.[0] ?? '').toLowerCase();

function FileIcon({ name }: { name: string }) {
  const e = extOf(name);
  if (['.jpg', '.jpeg', '.png', '.webp'].includes(e)) return <ImageIcon size={16} />;
  if (['.xlsx', '.xls'].includes(e)) return <Sheet size={16} />;
  return <FileText size={16} />;
}

/** بررسی سمت کاربر برای بازخورد فوری؛ سرور مرجع نهایی است */
function checkFiles(files: File[], usedBytes: number): { ok: File[]; error: string | null } {
  let used = usedBytes;
  const ok: File[] = [];
  for (const f of files) {
    if (!ALLOWED_EXT.includes(extOf(f.name))) {
      return { ok, error: `«${f.name}»: نوع فایل مجاز نیست (PDF، تصویر، Excel یا Word)` };
    }
    if (used + f.size > MAX_ATTACHMENT_BYTES) {
      return { ok, error: `«${f.name}» جا نمی‌شود — مجموع پیوست‌های سند حداکثر ۵۰۰ کیلوبایت است (باقی‌مانده: ${kb(MAX_ATTACHMENT_BYTES - used)} کیلوبایت)` };
    }
    used += f.size;
    ok.push(f);
  }
  return { ok, error: null };
}

/** آپلود یک فایل از پراکسی احرازشده */
export async function uploadJournalAttachment(tenantId: string, entryId: string, file: File): Promise<string | null> {
  const fd = new FormData();
  fd.append('file', file);
  try {
    const r = await fetch(`/api/accounting/journal/${entryId}/attachments?tenantId=${tenantId}`, { method: 'POST', body: fd });
    if (r.ok) return null;
    const j = await r.json().catch(() => null);
    return j?.error?.message ?? `بارگذاری «${file.name}» ناموفق بود`;
  } catch {
    return `بارگذاری «${file.name}» ناموفق بود`;
  }
}

function UsageBar({ used }: { used: number }) {
  const pct = Math.min(100, Math.round((used / MAX_ATTACHMENT_BYTES) * 100));
  return (
    <div className="flex items-center gap-3 text-xs text-[var(--text-tertiary)]">
      <div className="h-1.5 w-32 overflow-hidden rounded-full bg-[var(--bg-secondary)]">
        <div
          className="h-full rounded-full"
          style={{ width: `${pct}%`, background: pct >= 90 ? 'var(--warning)' : 'var(--color-brand-500)' }}
        />
      </div>
      <span className="tabular-nums">
        {kb(used)} از ۵۰۰ کیلوبایت
      </span>
    </div>
  );
}

type Props =
  | { tenantId: string; entryId: string; queued?: never; onQueuedChange?: never }
  | { tenantId: string; entryId: null; queued: File[]; onQueuedChange: (files: File[]) => void };

/**
 * JournalAttachments — پیوست‌های سند.
 *
 * سند موجود: فهرست از سرور، آپلود و حذف فوری (فقط پیش‌نویس و موقت).
 * سند تازه: فایل‌ها در صف می‌مانند و فرم بلافاصله بعد از ذخیره‌ی سند
 * آپلودشان می‌کند (uploadJournalAttachment).
 */
export function JournalAttachments(props: Props) {
  const { tenantId, entryId } = props;
  const [items, setItems] = useState<JournalAttachment[] | null>(entryId ? null : []);
  const [editable, setEditable] = useState(!entryId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    if (!entryId) return;
    const r = await listJournalAttachmentsAction(tenantId, entryId);
    if (r.status === 'success') {
      setItems(r.data.items);
      setEditable(r.data.editable);
    } else setError(r.message);
  }, [tenantId, entryId]);
  useEffect(() => {
    void load();
  }, [load]);

  const queued = props.entryId === null ? props.queued : [];
  const used = entryId ? (items ?? []).reduce((s, a) => s + a.size_bytes, 0) : queued.reduce((s, f) => s + f.size, 0);

  const pick = async (files: File[]) => {
    setError(null);
    const { ok, error: err } = checkFiles(files, used);
    if (err) setError(err);
    if (ok.length === 0) return;
    if (props.entryId === null) {
      props.onQueuedChange([...queued, ...ok]);
      return;
    }
    setBusy(true);
    for (const f of ok) {
      const e = await uploadJournalAttachment(tenantId, props.entryId, f);
      if (e) {
        setError(e);
        break;
      }
    }
    setBusy(false);
    await load();
  };

  const remove = async (a: JournalAttachment) => {
    if (!entryId) return;
    if (!(await confirmAction(`پیوست «${a.file_name}» حذف شود؟`, { danger: true, confirmLabel: 'حذف' }))) return;
    setBusy(true);
    const r = await deleteJournalAttachmentAction(tenantId, entryId, a.id);
    setBusy(false);
    if (r.status === 'error') setError(r.message);
    await load();
  };

  const rows: { key: string; name: string; size: number; href?: string; onRemove?: () => void }[] = entryId
    ? (items ?? []).map((a) => ({
        key: a.id,
        name: a.file_name,
        size: a.size_bytes,
        href: `/api/accounting/journal/${entryId}/attachments/${a.id}?tenantId=${tenantId}`,
        onRemove: editable ? () => void remove(a) : undefined,
      }))
    : queued.map((f, i) => ({
        key: `${f.name}-${i}`,
        name: f.name,
        size: f.size,
        onRemove: () => props.entryId === null && props.onQueuedChange(queued.filter((_, k) => k !== i)),
      }));

  return (
    <div className="space-y-3 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated,var(--bg-primary))] p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex items-center gap-1.5 text-sm font-medium text-[var(--text-primary)]">
          <Paperclip size={15} /> پیوست‌ها
        </span>
        <UsageBar used={used} />
        {editable && (
          <>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept={ACCEPT}
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = '';
                void pick(files);
              }}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="ms-auto"
              iconStart={busy ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              disabled={busy || used >= MAX_ATTACHMENT_BYTES}
              onClick={() => inputRef.current?.click()}
            >
              افزودن فایل
            </Button>
          </>
        )}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {items === null ? (
        <p className="text-sm text-[var(--text-tertiary)]">در حال بارگذاری…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-[var(--text-tertiary)]">
          {editable ? 'فایلی پیوست نشده — PDF، تصویر، Excel یا Word، مجموعاً تا ۵۰۰ کیلوبایت' : 'پیوستی ندارد'}
        </p>
      ) : (
        <div className="divide-y divide-[var(--border-primary)] rounded-lg border border-[var(--border-primary)]">
          {rows.map((r) => (
            <div key={r.key} className="flex items-center gap-3 px-3 py-2 text-sm">
              <span className="shrink-0 text-[var(--text-tertiary)]">
                <FileIcon name={r.name} />
              </span>
              {r.href ? (
                <a href={r.href} target="_blank" rel="noopener" className="min-w-0 flex-1 truncate hover:underline">
                  {r.name}
                </a>
              ) : (
                <span className="min-w-0 flex-1 truncate">{r.name}</span>
              )}
              <span className="shrink-0 text-xs tabular-nums text-[var(--text-tertiary)]">{kb(r.size)} KB</span>
              {r.href && (
                <a
                  href={r.href}
                  download={r.name}
                  aria-label={`دانلود ${r.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)]"
                >
                  <Download size={15} />
                </a>
              )}
              {r.onRemove && (
                <button
                  type="button"
                  onClick={r.onRemove}
                  disabled={busy}
                  aria-label={`حذف ${r.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--danger)]"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {!entryId && rows.length > 0 && (
        <p className="text-xs text-[var(--text-tertiary)]">پس از ذخیره‌ی سند بارگذاری می‌شوند.</p>
      )}
    </div>
  );
}
