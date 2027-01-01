'use client';

// اشتراک‌گذاری سند با مشتری: ساخت لینک امن، کپی، پیامک، اشتراک گوشی، شمار بازدید و ابطال

import { useEffect, useState, useTransition } from 'react';
import { Check, Copy, Download, Link2, MessageSquare, Share2, X } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import type { DocType } from '@/features/printtemplates/types';
import { createShareAction, getShareAction, revokeShareAction, sharePdfUrl, type DocShare } from './actions';
import { isShareExpired, shareExpiryText } from './expiry';

export function ShareButton({ tenantId, docType, docId, title, phone }: { tenantId: string; docType: DocType; docId: string; title: string; phone?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="secondary" size="sm" iconStart={<Share2 size={14} />} onClick={() => setOpen(true)}>اشتراک‌گذاری</Button>
      {open && <ShareDialog tenantId={tenantId} docType={docType} docId={docId} title={title} phone={phone} onClose={() => setOpen(false)} />}
    </>
  );
}

function ShareDialog({ tenantId, docType, docId, title, phone, onClose }: { tenantId: string; docType: DocType; docId: string; title: string; phone?: string; onClose: () => void }) {
  const [share, setShare] = useState<DocShare | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  useEffect(() => {
    getShareAction(tenantId, docType, docId).then((r) => (r.status === 'success' ? setShare(r.data) : (setError(r.message), setShare(null))));
  }, [tenantId, docType, docId]);
  const url = share ? `${window.location.origin}/s/${share.token}` : '';
  const [pdf, setPdf] = useState('');
  useEffect(() => { if (share) sharePdfUrl(share.token).then(setPdf); }, [share]);
  const text = `${title}\n${url}`;
  const create = () => start(async () => {
    setError(null);
    const r = await createShareAction(tenantId, docType, docId);
    if (r.status === 'error') return setError(r.message);
    setShare(r.data);
  });
  const revoke = async () => {
    if (!share || !(await confirmAction('لینک باطل شود؟ مشتری دیگر با این لینک سند را نمی‌بیند (می‌توانید لینک جدید بسازید).'))) return;
    start(async () => {
      const r = await revokeShareAction(tenantId, share.id);
      if (r.status === 'error') return setError(r.message);
      setShare(null);
    });
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { /* */ }
  };
  const mobile = (phone ?? '').replace(/[^\d+]/g, '');
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-20" role="dialog" aria-modal="true" aria-label="اشتراک‌گذاری سند">
      <div className="w-full max-w-lg rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-secondary)] px-5 py-3">
          <h2 className="text-sm font-semibold">اشتراک‌گذاری {title}</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="rounded p-1 hover:bg-[var(--interactive-hover)]"><X size={16} /></button>
        </div>
        <div className="space-y-4 p-5 text-sm">
          {error && <Alert variant="danger">{error}</Alert>}
          {share === undefined ? <p className="text-[var(--text-tertiary)]">در حال بارگذاری…</p> : share === null ? (
            <div className="space-y-3">
              <p>یک لینک امن بسازید تا مشتری بدون ورود به سیستم، سند را با قالب چاپ شما ببیند و آن را چاپ یا به‌صورت PDF ذخیره کند. تاریخ انقضای لینک پس از ساخت نمایش داده می‌شود.</p>
              <Button onClick={create} loading={pending} iconStart={<Link2 size={14} />}>ساخت لینک اشتراک</Button>
            </div>
          ) : isShareExpired(share) ? (
            <div className="space-y-3">
              <Alert variant="warning">{shareExpiryText(share)}</Alert>
              <div className="flex flex-wrap gap-2">
                <Button onClick={create} loading={pending} iconStart={<Link2 size={14} />}>ساخت لینک تازه</Button>
                <Button size="sm" variant="ghost" onClick={revoke} disabled={pending}>حذف لینک منقضی</Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <input readOnly value={url} dir="ltr" aria-label="لینک اشتراک" onFocus={(e) => e.target.select()}
                  className="h-9 min-w-0 flex-1 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-2 text-xs" />
                <Button size="sm" variant="outline" onClick={copy} iconStart={copied ? <Check size={14} /> : <Copy size={14} />}>{copied ? 'کپی شد' : 'کپی'}</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <a href={`sms:${mobile}?body=${encodeURIComponent(text)}`}><Button size="sm" variant="secondary" iconStart={<MessageSquare size={14} />}>پیامک{mobile ? ' به مشتری' : ''}</Button></a>
                {pdf && <a href={pdf} target="_blank" rel="noopener noreferrer"><Button size="sm" variant="secondary" iconStart={<Download size={14} />}>دانلود PDF</Button></a>}
                {typeof navigator !== 'undefined' && 'share' in navigator && (
                  <Button size="sm" variant="secondary" iconStart={<Share2 size={14} />} onClick={() => navigator.share({ title, text: title, url }).catch(() => undefined)}>اشتراک…</Button>
                )}
              </div>
              <p className="text-xs text-[var(--text-tertiary)]">
                بازدید: {share.view_count.toLocaleString('fa-IR')} بار{share.last_viewed_at ? ` — آخرین بازدید ${new Date(share.last_viewed_at).toLocaleString('fa-IR')}` : ''}.
                مانده‌ی حساب مشتری در صفحه‌ی عمومی نمایش داده نمی‌شود.
              </p>
              <p className="text-xs font-medium text-[var(--text-secondary)]">{shareExpiryText(share)}</p>
              <Button size="sm" variant="ghost" onClick={revoke} disabled={pending}>باطل کردن لینک</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
