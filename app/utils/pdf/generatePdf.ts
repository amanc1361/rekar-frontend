"use client";

/**
 * generatePriceListPdf
 * --------------------
 * این تابع یک نود DOM رندرشده‌ی تمپلیت لیست قیمت می‌گیرد و آن را به یک
 * فایل PDF چندصفحه‌ای A4 تبدیل می‌کند.
 *
 * استراتژی:
 *  1. نود را با html2canvas-pro به یک canvas بزرگ تبدیل می‌کنیم. علت
 *     استفاده از html2canvas-pro (به جای html2canvas) پشتیبانی از CSS مدرن
 *     مثل oklch/color-mix است که Tailwind v4 و بعضی استایل‌های جدید
 *     استفاده می‌کنند.
 *  2. canvas را در ارتفاع‌های مشخص (مساوی ارتفاع A4 پس از مقیاس) برش
 *     می‌زنیم و هر برش را به‌عنوان یک صفحه به PDF اضافه می‌کنیم.
 *
 * نکات مهم برای تصاویر CDN:
 *  - تصاویر باید CORS مجاز باشند (سرور S3 باید `Access-Control-Allow-Origin`
 *    بدهد). در غیر این صورت canvas را «tainted» می‌کند و نمی‌توان از آن
 *    PNG/JPEG استخراج کرد.
 *  - برای آرام‌تر شدن کار، ابتدا تمام تصاویر داخل نود را پیش‌بارگذاری
 *    می‌کنیم تا html2canvas دچار «empty image» نشود.
 */

import jsPDF from "jspdf";
import html2canvas from "html2canvas-pro";

export type GeneratePdfOptions = {
  /**
   * نام فایل خروجی (بدون پسوند). اگر ندهید، با timestamp ساخته می‌شود.
   */
  filename?: string;
  /**
   * نسبت رزولوشن (DPI). پیش‌فرض 2 → خروجی واضح برای پرینت.
   * مقادیر بالاتر کیفیت بهتر اما حجم بزرگ‌تر می‌دهند.
   */
  scale?: number;
  /**
   * حاشیه‌ی PDF (به میلی‌متر). پیش‌فرض 0 (خود تمپلیت padding دارد).
   */
  margin?: number;
  /**
   * فرمت تصویر داخل PDF. JPEG حجم کمتر، PNG کیفیت بهتر. پیش‌فرض JPEG.
   */
  imageType?: "jpeg" | "png";
  /**
   * کیفیت JPEG (0..1). پیش‌فرض 0.92.
   */
  imageQuality?: number;
};

/**
 * منتظر می‌ماند تا تمام تصاویر <img> داخل نود کاملاً لود شوند یا خطا بدهند.
 * بدون این، html2canvas ممکن است با تصاویر نیمه‌بارگذاری‌شده canvas بگیرد.
 */
async function waitForImages(node: HTMLElement, timeoutMs = 15000): Promise<void> {
  const imgs = Array.from(node.querySelectorAll("img"));
  if (imgs.length === 0) return;

  const promises = imgs.map(
    (img) =>
      new Promise<void>((resolve) => {
        // اگر تصویر کاملاً لود شده، رد شو
        if (img.complete && img.naturalWidth > 0) return resolve();

        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          resolve();
        };

        const t = setTimeout(finish, timeoutMs);
        img.addEventListener(
          "load",
          () => {
            clearTimeout(t);
            finish();
          },
          { once: true }
        );
        img.addEventListener(
          "error",
          () => {
            clearTimeout(t);
            finish();
          },
          { once: true }
        );

        // اطمینان از CORS برای تصاویر CDN
        if (!img.crossOrigin) img.crossOrigin = "anonymous";
      })
  );

  await Promise.all(promises);
}

/**
 * منتظر می‌ماند تا فونت‌های صفحه (به‌ویژه فونت فارسی) کاملاً لود شوند.
 * بدون این، html2canvas ممکن است متن فارسی را با فونت fallback رندر کند که
 * باعث جداشدن/درهم‌ریختگی حروف می‌شود.
 */
async function waitForFonts(timeoutMs = 8000): Promise<void> {
  try {
    const fontsApi = (document as any).fonts;
    if (!fontsApi) return;

    // تلاش برای لود صریح خانواده‌های فونت رایج پروژه (در صورت در دسترس بودن API)
    const families = [
      "1rem Vazirmatn",
      "1rem Vazir",
      "bold 1rem Vazirmatn",
    ];
    try {
      await Promise.all(
        families.map((f) =>
          typeof fontsApi.load === "function" ? fontsApi.load(f) : Promise.resolve()
        )
      );
    } catch {
      // ignore
    }

    await Promise.race([
      fontsApi.ready,
      new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  } catch {
    // اگر API فونت در دسترس نبود، بی‌صدا رد می‌شویم
  }
}

/**
 * ایجاد PDF از یک نود DOM (تمپلیت رندرشده).
 */
export async function generatePdfFromNode(
  node: HTMLElement,
  options: GeneratePdfOptions = {}
): Promise<{ blob: Blob; filename: string }> {
  const {
    filename = `price-list-${Date.now()}`,
    scale = 2,
    margin = 0,
    imageType = "jpeg",
    imageQuality = 0.92,
  } = options;

  // 1) منتظر بمانیم تا تصاویر کامل شوند
  await waitForImages(node);

  // 1.5) منتظر بمانیم تا فونت فارسی کاملاً لود شود.
  // علت درهم‌ریختگی/جداشدن حروف فارسی در PDF این است که html2canvas قبل از
  // آماده‌شدن فونت کپچر می‌گیرد و به فونت fallback (که حروف فارسی را نمی‌چسباند)
  // می‌افتد. با صبرکردن برای document.fonts این مشکل رفع می‌شود.
  await waitForFonts();

  // 2) canvas گرفتن از نود
  const canvas = await html2canvas(node, {
    scale,
    useCORS: true,
    allowTaint: false,
    backgroundColor: "#ffffff",
    logging: false,
    windowWidth: node.scrollWidth,
    windowHeight: node.scrollHeight,
  });

  // 3) ابعاد A4 در میلی‌متر
  const A4_W_MM = 210;
  const A4_H_MM = 297;
  const usableW = A4_W_MM - margin * 2;
  const usableH = A4_H_MM - margin * 2;

  // 4) محاسبهٔ ارتفاع برشی هر صفحه از روی canvas
  const pxPerMm = canvas.width / usableW;
  const pageHeightPx = Math.floor(usableH * pxPerMm);
  const totalHeightPx = canvas.height;
  const pageCount = Math.max(1, Math.ceil(totalHeightPx / pageHeightPx));

  // 5) ساخت PDF و افزودن صفحات
  const pdf = new jsPDF({
    unit: "mm",
    format: "a4",
    orientation: "portrait",
    compress: true,
  });

  for (let p = 0; p < pageCount; p++) {
    if (p > 0) pdf.addPage();

    // برش canvas برای صفحهٔ فعلی
    const sliceCanvas = document.createElement("canvas");
    sliceCanvas.width = canvas.width;
    sliceCanvas.height = Math.min(pageHeightPx, totalHeightPx - p * pageHeightPx);

    const ctx = sliceCanvas.getContext("2d");
    if (!ctx) throw new Error("Cannot get 2D context for slice canvas");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);

    ctx.drawImage(
      canvas,
      0, // sx
      p * pageHeightPx, // sy
      canvas.width, // sWidth
      sliceCanvas.height, // sHeight
      0, // dx
      0, // dy
      sliceCanvas.width, // dWidth
      sliceCanvas.height // dHeight
    );

    const sliceMime =
      imageType === "png" ? "image/png" : "image/jpeg";
    const dataUrl = sliceCanvas.toDataURL(sliceMime, imageQuality);

    const sliceHeightMm = sliceCanvas.height / pxPerMm;
    pdf.addImage(
      dataUrl,
      imageType.toUpperCase() as "JPEG" | "PNG",
      margin,
      margin,
      usableW,
      sliceHeightMm,
      undefined,
      "FAST"
    );

    // افزودن شمارهٔ صفحه (به‌صورت ساده پایین صفحه)
    pdf.setFontSize(8);
    pdf.setTextColor(120, 120, 120);
    pdf.text(
      `${p + 1} / ${pageCount}`,
      A4_W_MM / 2,
      A4_H_MM - 5,
      { align: "center" }
    );
  }

  const blob = pdf.output("blob");
  const finalName = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;

  return { blob, filename: finalName };
}

/**
 * Helper: download یا open کردن PDF تولیدشده.
 */
export function downloadPdfBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // به مرورگر کمی فرصت بده برای شروع دانلود قبل از revoke
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
