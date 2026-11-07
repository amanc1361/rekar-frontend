"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Download, Upload, X } from "lucide-react";
import { Alert, Badge, Button, Card, CardContent } from "@/components/ui";
import {
  exportStorefrontBundleAction,
  importStorefrontBundleAction,
  previewStorefrontBundleAction,
  type StorefrontBundle,
  type StorefrontBundlePreview,
  type StorefrontBundlePreviewItem,
} from "./actions";

const actionView: Record<
  StorefrontBundlePreviewItem["action"],
  { label: string; variant: "success" | "info" | "default" | "danger" }
> = {
  create: { label: "جدید", variant: "success" },
  update: { label: "به‌روزرسانی", variant: "info" },
  unchanged: { label: "بدون تغییر", variant: "default" },
  conflict: { label: "تعارض", variant: "danger" },
};

const kindLabel: Record<StorefrontBundlePreviewItem["kind"], string> = {
  template: "قالب",
  page: "صفحه",
  module: "ماژول",
};

export function BundleManager({ tenantId }: { tenantId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [pendingBundle, setPendingBundle] = useState<StorefrontBundle | null>(
    null,
  );
  const [pendingArchive, setPendingArchive] = useState<File | null>(null);
  const [preview, setPreview] = useState<StorefrontBundlePreview | null>(null);

  const download = async () => {
    setBusy("export");
    setMessage(null);
    const result = await exportStorefrontBundleAction(tenantId);
    setBusy("");
    if (result.status === "error")
      return setMessage({ ok: false, text: result.message });
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(result.data, null, 2)], {
        type: "application/json",
      }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `rekar-storefront-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage({ ok: true, text: "بسته فروشگاه آماده و دانلود شد." });
  };

  const clearPreview = () => {
    setPendingBundle(null);
    setPendingArchive(null);
    setPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const archiveRequest = async <T,>(file: File, mode: "preview" | "import") => {
    const response = await fetch(
      `/api/storefront/bundle/archive?tenantId=${encodeURIComponent(tenantId)}&mode=${mode}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/zip" },
        body: file,
      },
    );
    const payload = (await response.json().catch(() => null)) as {
      data?: T;
      error?: { message?: string } | string;
    } | null;
    if (!response.ok || !payload?.data) {
      const error = payload?.error;
      throw new Error(
        typeof error === "string"
          ? error
          : error?.message || "بررسی بسته کامل فروشگاه ناموفق بود.",
      );
    }
    return payload.data;
  };

  const previewFile = async (file?: File) => {
    if (!file) return;
    if (inputRef.current) inputRef.current.value = "";
    const isArchive = file.name.toLowerCase().endsWith(".zip");
    const maxSize = isArchive ? 64 * 1024 * 1024 : 512 * 1024;
    if (file.size > maxSize) {
      setMessage({
        ok: false,
        text: isArchive
          ? "حجم بسته کامل فروشگاه حداکثر ۶۴ مگابایت است."
          : "حجم بسته فروشگاه حداکثر ۵۱۲ کیلوبایت است.",
      });
      return;
    }
    setBusy("preview");
    setMessage(null);
    setPendingBundle(null);
    setPendingArchive(null);
    setPreview(null);
    try {
      if (isArchive) {
        const result = await archiveRequest<StorefrontBundlePreview>(
          file,
          "preview",
        );
        setPendingArchive(file);
        setPreview(result);
      } else {
        const bundle = JSON.parse(await file.text()) as StorefrontBundle;
        const result = await previewStorefrontBundleAction(tenantId, bundle);
        if (result.status === "error") {
          setMessage({ ok: false, text: result.message });
        } else {
          setPendingBundle(bundle);
          setPreview(result.data);
        }
      }
    } catch (error) {
      setMessage({
        ok: false,
        text:
          error instanceof Error
            ? error.message
            : "فایل انتخاب‌شده معتبر نیست.",
      });
    } finally {
      setBusy("");
    }
  };

  const confirmImport = async () => {
    if ((!pendingBundle && !pendingArchive) || !preview?.safe_to_import) return;
    setBusy("import");
    setMessage(null);
    let data;
    try {
      if (pendingArchive) {
        data = await archiveRequest<{
          templates: number;
          pages: number;
          modules: number;
          media?: number;
        }>(pendingArchive, "import");
      } else if (pendingBundle) {
        const result = await importStorefrontBundleAction(
          tenantId,
          pendingBundle,
        );
        if (result.status === "error") throw new Error(result.message);
        data = result.data;
      }
    } catch (error) {
      setBusy("");
      setMessage({
        ok: false,
        text: error instanceof Error ? error.message : "ورود بسته ناموفق بود.",
      });
      return;
    }
    setBusy("");
    if (!data) return;
    setMessage({
      ok: true,
      text: `${data.templates.toLocaleString("fa-IR")} قالب، ${data.pages.toLocaleString("fa-IR")} صفحه، ${data.modules.toLocaleString("fa-IR")} ماژول${data.media ? ` و ${data.media.toLocaleString("fa-IR")} تصویر` : ""} به‌صورت پیش‌نویس وارد شد.`,
    });
    clearPreview();
    router.refresh();
  };

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Archive
              size={20}
              className="mt-0.5 text-[var(--color-brand-600)]"
            />
            <div>
              <h2 className="font-semibold">بسته یکپارچه فروشگاه</h2>
              <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                انتقال قالب‌های سفارشی، صفحات و ماژول‌ها؛ بدون کالا، موجودی،
                سفارش یا اسناد حسابداری.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              iconStart={<Download size={14} />}
              loading={busy === "export"}
              onClick={download}
            >
              خروجی بسته
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              iconStart={<Archive size={14} />}
              onClick={() => {
                const anchor = document.createElement("a");
                anchor.href = `/api/storefront/bundle/archive?tenantId=${encodeURIComponent(tenantId)}`;
                anchor.click();
              }}
            >
              خروجی کامل با تصاویر
            </Button>
            <Button
              type="button"
              size="sm"
              iconStart={<Upload size={14} />}
              loading={busy === "preview"}
              onClick={() => inputRef.current?.click()}
            >
              ورود بسته
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept="application/json,application/zip,.json,.zip"
              className="hidden"
              onChange={(event) => void previewFile(event.target.files?.[0])}
            />
          </div>
        </div>
        <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
          ورود بسته اتمیک است و همه اجزا را فقط به‌صورت پیش‌نویس غیرفعال ذخیره
          می‌کند. انتشار هر بخش همچنان باید جداگانه تأیید شود.
        </p>
        {preview && (
          <div className="space-y-3 rounded-xl border border-[var(--border-primary)] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">پیش‌نمایش تغییرات</h3>
                <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                  {preview.creates.toLocaleString("fa-IR")} جدید،{" "}
                  {preview.updates.toLocaleString("fa-IR")} به‌روزرسانی،{" "}
                  {preview.unchanged.toLocaleString("fa-IR")} بدون تغییر و{" "}
                  {preview.conflicts.toLocaleString("fa-IR")} تعارض
                  {(preview.media_creates > 0 ||
                    preview.media_unchanged > 0) && (
                    <>
                      {" "}
                      — {preview.media_creates.toLocaleString("fa-IR")} تصویر
                      جدید و {preview.media_unchanged.toLocaleString("fa-IR")}{" "}
                      تصویر موجود
                    </>
                  )}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                iconStart={<X size={14} />}
                onClick={clearPreview}
              >
                بستن
              </Button>
            </div>
            <div className="max-h-72 divide-y divide-[var(--border-primary)] overflow-auto rounded-lg border border-[var(--border-primary)]">
              {preview.items.map((item) => (
                <div
                  key={`${item.kind}:${item.key}`}
                  className="flex flex-wrap items-center justify-between gap-3 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[var(--text-tertiary)]">
                        {kindLabel[item.kind]}
                      </span>
                      <strong className="truncate text-sm">{item.name}</strong>
                      {item.has_local_draft && (
                        <Badge variant="warning">دارای پیش‌نویس محلی</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-[var(--text-tertiary)]">
                      {item.key}
                      {item.incoming_version !== undefined && (
                        <>
                          {" "}
                          — نسخه بسته{" "}
                          {item.incoming_version.toLocaleString("fa-IR")}
                          {item.current_version !== undefined &&
                            `، نسخه فعلی ${item.current_version.toLocaleString("fa-IR")}`}
                        </>
                      )}
                    </p>
                    {item.reason && (
                      <p className="mt-1 text-[var(--danger)]">{item.reason}</p>
                    )}
                  </div>
                  <Badge variant={actionView[item.action].variant}>
                    {actionView[item.action].label}
                  </Badge>
                </div>
              ))}
            </div>
            {!preview.safe_to_import && (
              <Alert variant="danger">
                تا زمانی که تعارض‌های نسخه رفع نشوند این بسته قابل ورود نیست.
              </Alert>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={clearPreview}>
                انصراف
              </Button>
              <Button
                type="button"
                loading={busy === "import"}
                disabled={!preview.safe_to_import}
                onClick={() => void confirmImport()}
              >
                تأیید و ورود به‌صورت پیش‌نویس
              </Button>
            </div>
          </div>
        )}
        {message && (
          <Alert variant={message.ok ? "success" : "danger"}>
            {message.text}
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
