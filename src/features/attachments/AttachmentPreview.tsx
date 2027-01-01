'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, X } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import {
  fetchAttachmentBlob,
  saveBlob,
  type AttachmentDownloadOptions,
} from './downloadAttachment';

type Props = AttachmentDownloadOptions & {
  downloadUrl: string;
  fileName: string;
  onClose: () => void;
};

/**
 * پیش‌نمایش تصویر پیوست با blob احرازشده.
 * پاسخ بک‌اند attachment است و با <img src> مستقیم نمایش داده نمی‌شود؛
 * فایل از route handler فرانت گرفته، object URL ساخته و هنگام بستن آزاد می‌شود.
 */
export function AttachmentPreview({ downloadUrl, fileName, tenantId, admin, onClose }: Props) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  useEffect(() => {
    let active = true;
    let objectUrl: string | undefined;
    void (async () => {
      try {
        const fetched = await fetchAttachmentBlob(downloadUrl, { tenantId, admin });
        if (!active) return;
        objectUrl = URL.createObjectURL(fetched.blob);
        setBlob(fetched.blob);
        setImageUrl(objectUrl);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'دریافت پیوست ناموفق بود');
      }
    })();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [downloadUrl, tenantId, admin]);

  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={onClose}
      className="m-auto max-h-[90vh] w-[min(70rem,95vw)] rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-0 text-[var(--text-primary)] shadow-2xl backdrop:bg-black/50"
    >
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-[var(--border-primary)] bg-[var(--bg-primary)] p-3">
        <h2 id={titleId} className="min-w-0 flex-1 truncate font-semibold">{fileName}</h2>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={!blob}
          onClick={() => blob && saveBlob(blob, fileName)}
          iconStart={<Download size={15} />}
        >
          دانلود
        </Button>
        <Button type="button" variant="ghost" size="sm" aria-label="بستن پیش‌نمایش پیوست" onClick={onClose}>
          <X size={18} />
        </Button>
      </div>
      <div className="p-4">
        {error ? (
          <Alert variant="danger">{error}</Alert>
        ) : !imageUrl ? (
          <p role="status">در حال دریافت پیوست…</p>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- تصویر blob احرازشده است و next/image نمی‌تواند آن را بهینه کند
          <img
            src={imageUrl}
            alt={fileName}
            className="mx-auto max-h-[75vh] max-w-full object-contain"
            onError={() => setError('تصویر قابل نمایش نیست؛ فایل را دانلود کنید')}
          />
        )}
      </div>
    </dialog>,
    document.body,
  );
}
