'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useRef, useCallback } from 'react';
import Image from 'next/image';
import { Upload, X, ImageIcon, AlertCircle, Check } from 'lucide-react';
import { Button } from '@/components/ui';
import { uploadProductImageApi } from '@/features/inventory/api';
import {
  getUploadCredentialsAction,
  deleteProductImageAction,
} from '@/features/inventory/actions';
import { cn } from '@/lib/utils';

type Props = {
  tenantId: string;
  productId: string;
  initialImageUrl?: string | null;
  onChange?: (url: string | null) => void;
};

const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export function ProductImageUpload({
  tenantId, productId, initialImageUrl, onChange,
}: Props) {
  const [imageUrl, setImageUrl] = useState<string | null>(initialImageUrl ?? null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('فقط فایل‌های JPG، PNG، WEBP یا GIF مجاز است');
      return;
    }
    if (file.size > MAX_SIZE) {
      setError('حجم فایل بیش از ۵ مگابایت');
      return;
    }

    setUploading(true);
    try {
      // 1. token را از server action بگیر
      const credR = await getUploadCredentialsAction();
      if (credR.status !== 'success') {
        setError(credR.message ?? 'خطا در احراز هویت');
        return;
      }
      // 2. مستقیماً از browser به API
      const result = await uploadProductImageApi(
        { accessToken: credR.data.accessToken, tenantId },
        productId,
        file,
      );
      setImageUrl(result.image_url);
      onChange?.(result.image_url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا در آپلود');
    } finally {
      setUploading(false);
    }
  }, [productId, tenantId, onChange]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
  };

  const handleDelete = async () => {
    if (!await confirmAction('عکس محصول حذف شود؟')) return;
    setError(null);
    setUploading(true);
    try {
      const r = await deleteProductImageAction(tenantId, productId);
      if (r.status === 'success') {
        setImageUrl(null);
        onChange?.(null);
      } else {
        setError(r.message);
      }
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium">عکس محصول</label>

      {imageUrl ? (
        <div className="relative inline-block">
          <div className="relative w-40 h-40 rounded-lg overflow-hidden border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt="محصول"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex gap-2 mt-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              iconStart={<Upload size={12} />}
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
            >
              تغییر عکس
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              iconStart={<X size={12} />}
              onClick={handleDelete}
              disabled={uploading}
            >
              حذف
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          disabled={uploading}
          className={cn(
            'w-full h-40 rounded-lg border-2 border-dashed transition-colors',
            'flex flex-col items-center justify-center gap-2',
            dragOver
              ? 'border-[var(--primary)] bg-[var(--primary)]/5'
              : 'border-[var(--border-primary)] hover:border-[var(--text-tertiary)]',
            uploading && 'opacity-50 cursor-wait',
          )}
        >
          {uploading ? (
            <>
              <div className="animate-pulse">
                <ImageIcon size={32} className="text-[var(--text-tertiary)]" />
              </div>
              <span className="text-sm text-[var(--text-tertiary)]">در حال آپلود...</span>
            </>
          ) : (
            <>
              <Upload size={32} className="text-[var(--text-tertiary)]" />
              <span className="text-sm font-medium">انتخاب یا کشیدن عکس</span>
              <span className="text-xs text-[var(--text-tertiary)]">
                JPG، PNG، WEBP — حداکثر ۵ مگابایت
              </span>
            </>
          )}
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        onChange={handleInputChange}
        className="hidden"
      />

      {error && (
        <div className="flex items-start gap-2 p-2 rounded-md bg-[var(--danger-bg,#fee)] text-[var(--danger,#b91c1c)] text-xs">
          <AlertCircle size={12} className="flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {imageUrl && !uploading && (
        <div className="flex items-center gap-1 text-xs text-[var(--success,#15803d)]">
          <Check size={12} />
          <span>عکس ذخیره شد و در PWA visitor نمایش داده می‌شود</span>
        </div>
      )}
    </div>
  );
}
