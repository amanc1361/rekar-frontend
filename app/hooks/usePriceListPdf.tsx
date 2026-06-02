"use client";

/**
 * usePriceListPdf
 * ---------------
 * هوک سطح‌بالا برای تولید PDF لیست قیمت.
 *
 * چرخهٔ کار:
 *  1. کاربر دکمه را می‌زند → generate() صدا زده می‌شود.
 *  2. تمپلیت PriceListTemplate به‌صورت off-screen در یک container ساخته
 *     می‌شود (createRoot از react-dom/client).
 *  3. منتظر می‌مانیم تصاویر لود شوند، سپس از روی container یک canvas
 *     می‌گیریم و PDF می‌سازیم.
 *  4. فایل دانلود می‌شود و container از DOM حذف می‌شود.
 *
 * مزیت این روش نسبت به Portal:
 *  - نیاز به اضافه کردن JSX اضافه به درختِ صفحه نیست.
 *  - وضعیت loading به‌صورت تمیز ارائه می‌شود.
 *  - هیچ هوک یا state داخلی template نداریم، پس رندر sync و قابل‌اعتماد است.
 */

import { useCallback, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { toast } from "react-toastify";

import PriceListTemplate, {
  type PriceListTemplateProps,
} from "@/app/components/pdf/PriceListTemplate";
import {
  downloadPdfBlob,
  generatePdfFromNode,
  type GeneratePdfOptions,
} from "@/app/utils/pdf/generatePdf";
import { formatJalaliNumeric } from "@/app/utils/jalaliFormat";

export type UsePriceListPdfOptions = {
  /** اگر بدید، به‌جای فقط دانلود، Blob نهایی هم برگشت داده می‌شود. */
  onGenerated?: (blob: Blob, filename: string) => void;
  /** تنظیمات تولید PDF (scale, quality, …) — همان GeneratePdfOptions. */
  pdfOptions?: GeneratePdfOptions;
};

export type GenerateArgs = PriceListTemplateProps & {
  /** اگر بدید، نام فایل را تعیین می‌کند. در غیر این صورت بر اساس نام شاپ + تاریخ. */
  filename?: string;
};

export function usePriceListPdf(opts: UsePriceListPdfOptions = {}) {
  const [isGenerating, setIsGenerating] = useState(false);

  const generate = useCallback(
    async (args: GenerateArgs) => {
      if (isGenerating) return;
      setIsGenerating(true);

      // ساخت container off-screen
      const container = document.createElement("div");
      container.setAttribute("data-pdf-container", "");
      container.style.position = "fixed";
      container.style.top = "0";
      container.style.left = "-99999px"; // خارج از دید
      container.style.zIndex = "-1";
      container.style.pointerEvents = "none";
      // اطمینان از RTL در محیط رندر
      container.setAttribute("dir", "rtl");
      container.setAttribute("lang", "fa");
      document.body.appendChild(container);

      let root: Root | null = null;
      let toastId: any = null;

      try {
        toastId = toast.loading("در حال آماده‌سازی PDF...");

        // رندر تمپلیت در container
        root = createRoot(container);
        const { filename, ...templateProps } = args;
        root.render(<PriceListTemplate {...templateProps} />);

        // یک تیک به React بدهیم تا commit کند
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        );

        // ساخت نام پیش‌فرض فایل
        const safeName =
          (args.shopInfo?.shopName || "shop")
            .replace(/[\\/:*?"<>|\s]+/g, "_")
            .slice(0, 40) || "shop";
        const dateTag = formatJalaliNumeric(new Date().toISOString())
          .replace(/\//g, "-")
          // تبدیل ارقام فارسی به انگلیسی برای نام فایل
          .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));

        const finalFilename = filename || `price-list_${safeName}_${dateTag}`;

        // تولید PDF
        const { blob, filename: usedName } = await generatePdfFromNode(
          container,
          {
            filename: finalFilename,
            ...opts.pdfOptions,
          }
        );

        // دانلود
        if (opts.onGenerated) {
          opts.onGenerated(blob, usedName);
        } else {
          downloadPdfBlob(blob, usedName);
        }

        toast.update(toastId, {
          render: "PDF با موفقیت ساخته شد",
          type: "success",
          isLoading: false,
          autoClose: 2500,
        });
      } catch (e: any) {
        console.error("[usePriceListPdf] failed:", e);
        const msg =
          e?.message?.includes("tainted") || e?.name === "SecurityError"
            ? "تصاویر اجازهٔ CORS ندارند. لطفاً تنظیمات S3 را بررسی کنید."
            : "ساخت PDF با خطا مواجه شد";
        if (toastId) {
          toast.update(toastId, {
            render: msg,
            type: "error",
            isLoading: false,
            autoClose: 4000,
          });
        } else {
          toast.error(msg);
        }
      } finally {
        // پاک‌سازی DOM
        try {
          root?.unmount();
        } catch {
          // ignore
        }
        try {
          if (container.parentNode) container.parentNode.removeChild(container);
        } catch {
          // ignore
        }
        setIsGenerating(false);
      }
    },
    [isGenerating, opts]
  );

  return { generate, isGenerating };
}
