"use client";

import { useRef, useState } from "react";
import { Check, ImagePlus, Pencil, Trash2, Upload } from "lucide-react";
import { Alert, Button, Input } from "@/components/ui";
import {
  deleteStorefrontMediaAction,
  updateStorefrontMediaAltAction,
  uploadStorefrontMediaAction,
  type StorefrontMedia,
} from "./actions";

type Props = {
  tenantId: string;
  initial: StorefrontMedia[];
  canSelect?: boolean;
  onSelect?: (media: StorefrontMedia) => void;
};

export function MediaLibrary({
  tenantId,
  initial,
  canSelect,
  onSelect,
}: Props) {
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState("");
  const [editing, setEditing] = useState<StorefrontMedia | null>(null);
  const [alt, setAlt] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const inputRef = useRef<HTMLInputElement>(null);

  const upload = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage({ ok: false, text: "فقط فایل تصویر قابل بارگذاری است." });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setMessage({ ok: false, text: "حجم تصویر حداکثر ۱۵ مگابایت است." });
      return;
    }
    const body = new FormData();
    body.set("image", file);
    setBusy("upload");
    setMessage(null);
    const result = await uploadStorefrontMediaAction(tenantId, body);
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    setItems((current) => [result.data, ...current]);
    setMessage({ ok: true, text: "تصویر به کتابخانه رسانه اضافه شد." });
  };

  const saveAlt = async () => {
    if (!editing) return;
    setBusy(editing.id);
    const result = await updateStorefrontMediaAltAction(
      tenantId,
      editing.id,
      alt,
    );
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    setItems((current) =>
      current.map((item) => (item.id === result.data.id ? result.data : item)),
    );
    setEditing(null);
    setMessage({ ok: true, text: "متن جایگزین تصویر ذخیره شد." });
  };

  const remove = async (item: StorefrontMedia) => {
    setBusy(item.id);
    setMessage(null);
    const result = await deleteStorefrontMediaAction(tenantId, item.id);
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    setItems((current) => current.filter((media) => media.id !== item.id));
    setMessage({ ok: true, text: "تصویر از کتابخانه حذف شد." });
  };

  return (
    <div className="space-y-4 rounded-xl border border-[var(--border-secondary)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ImagePlus size={18} className="text-[var(--color-brand-600)]" />
          <div>
            <h3 className="text-sm font-semibold">کتابخانه رسانه</h3>
            <p className="text-xs text-[var(--text-tertiary)]">
              تصاویر به‌صورت خودکار برای بندانگشتی، کارت و نمایش بزرگ بهینه
              می‌شوند.
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          iconStart={<Upload size={14} />}
          loading={busy === "upload"}
          onClick={() => inputRef.current?.click()}
        >
          بارگذاری تصویر
        </Button>
        <input
          ref={inputRef}
          className="hidden"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(event) => {
            void upload(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      {message && (
        <Alert variant={message.ok ? "success" : "danger"}>
          {message.text}
        </Alert>
      )}
      {canSelect && (
        <p className="text-xs text-amber-700">
          یک بلوک تصویر انتخاب شده است؛ تصویر موردنظر را با دکمه «استفاده در
          صفحه» انتخاب کنید.
        </p>
      )}
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border-secondary)] py-8 text-center text-xs text-[var(--text-tertiary)]">
          هنوز تصویری بارگذاری نشده است.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((item) => (
            <div
              key={item.id}
              className="overflow-hidden rounded-lg border border-[var(--border-secondary)] bg-[var(--bg-secondary)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.card_url}
                alt={item.alt_text}
                className="aspect-square w-full object-cover"
              />
              <div className="space-y-2 p-2">
                <p className="truncate text-[11px]" title={item.original_name}>
                  {item.alt_text || item.original_name}
                </p>
                {canSelect && (
                  <Button
                    type="button"
                    size="sm"
                    className="w-full"
                    iconStart={<Check size={12} />}
                    onClick={() => onSelect?.(item)}
                  >
                    استفاده در صفحه
                  </Button>
                )}
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`ویرایش توضیح ${item.original_name}`}
                    onClick={() => {
                      setEditing(item);
                      setAlt(item.alt_text);
                    }}
                  >
                    <Pencil size={13} />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`حذف ${item.original_name}`}
                    loading={busy === item.id}
                    onClick={() => remove(item)}
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {editing && (
        <div className="flex flex-wrap items-end gap-2 rounded-lg bg-[var(--bg-secondary)] p-3">
          <label className="min-w-60 flex-1 space-y-1 text-xs">
            <span>متن جایگزین برای دسترس‌پذیری و SEO</span>
            <Input
              aria-label="متن جایگزین تصویر"
              value={alt}
              maxLength={300}
              onChange={(event) => setAlt(event.target.value)}
            />
          </label>
          <Button
            type="button"
            size="sm"
            loading={busy === editing.id}
            onClick={saveAlt}
          >
            ذخیره
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setEditing(null)}
          >
            انصراف
          </Button>
        </div>
      )}
    </div>
  );
}
