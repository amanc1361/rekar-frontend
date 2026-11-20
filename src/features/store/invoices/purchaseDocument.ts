import { toEnglishDigits } from '@/lib/utils/jalali';

export type Word = {
  text: string;
  x: number;
  y: number;
  height: number;
  width: number;
  confidence?: number;
  secondReading?: string;
};
export type ImportRow = {
  name: string;
  quantity: string;
  price: string;
  discount: string;
  vatAmount?: string;
  taxCode: string;
  evidence: string;
  warning?: string;
  page: number;
  selected: boolean;
};
const clean = (s: string) =>
  toEnglishDigits(s.normalize('NFKC'))
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200e\u200f]/g, '')
    .trim();
export function numeric(text: string) {
  const n = clean(text).replace(/٫/g, '.');
  return /^(?:\d+|\d{1,3}(?:[,٬]\d{3})+)(?:\.\d+)?$/.test(n) ? n.replace(/[,٬]/g, '') : '';
}
const headers = {
  name: /^(?:شرح(?: کالا| خدمات| کالا (?:(?:و|یا) )?خدمات)?|نام کالا|کالا|شرح محصول|نام محصول)$/,
  quantity: /^(?:تعداد|مقدار|تعداد مقدار|مقدار تعداد)$/,
  price: /^(?:فی|(?:قیمت|بهای|مبلغ|نرخ) واحد)$/,
  vatAmount: /^(?:مبلغ مالیات|مالیات و عوارض|مالیات بر ارزش افزوده|مالیات|مبلغ ارزش افزوده)$/,
  discount: /^(?:مبلغ تخفیف|تخفیف)$/,
  taxCode: /^(?:شناسه (?:کالا(?: (?:و |یا )?(?:خدمت|خدمات))?|خدمت|مالیاتی)|کد مالیاتی)$/,
};
type Column = keyof typeof headers;
// Some PDF producers emit one positioned glyph per fragment. Join touching
// Persian fragments before interpreting headings or matching product names.
function joinGlyphs(band: Word[], words = false) {
  const result: Word[] = [];
  for (const w of band) {
    const previous = result.at(-1);
    const left = w.x - w.width / 2;
    const gap = previous ? previous.x - previous.width / 2 - (w.x + w.width / 2) : Infinity;
    if (
      previous &&
      Math.abs(gap) < w.height * (words ? 0.75 : 0.12) &&
      /^[\p{Script=Arabic}]+$/u.test(w.text) &&
      /^[\p{Script=Arabic}]+$/u.test(previous.text.replaceAll(' ', ''))
    ) {
      const right = previous.x + previous.width / 2;
      previous.text += (words ? ' ' : '') + w.text;
      previous.width = right - left;
      previous.x = (right + left) / 2;
    } else result.push({ ...w });
  }
  return result;
}
export function parsePage(words: Word[], page: number, pdfGlyphs = false) {
  const bands: Word[][] = [];
  for (const w of words.filter((w) => w.text.trim()).sort((a, b) => a.y - b.y)) {
    const band = bands.at(-1);
    if (band && Math.abs(w.y - band[0].y) <= Math.max(2, Math.min(w.height, band[0].height) * 0.55))
      band.push(w);
    else bands.push([w]);
  }
  const rows: ImportRow[] = [],
    text: string[] = [];
  let columns: { field?: Column; x: number }[] = [];
  for (const group of bands) {
    group.sort((a, b) => b.x - a.x);
    const band = pdfGlyphs ? joinGlyphs(group) : group;
    const line = clean(band.map((w) => w.text).join(' '));
    text.push(line);
    const anchors: typeof columns = [];
    for (let i = 0; i < band.length; i++) {
      let found = false;
      for (let size = Math.min(6, band.length - i); size > 0; size--) {
        const span = band.slice(i, i + size),
          label = clean(span.map((w) => w.text).join(' '))
            .replace(/\s*[(（](?:ریال|تومان)[)）]$/, '')
            .replace(/\s*[/／]\s*/g, ' ')
            .trim();
        if (
          span.some((w, j) => j > 0 && span[j - 1].x - span[j - 1].width / 2 - (w.x + w.width / 2) > w.height)
        )
          continue;
        const field = (Object.keys(headers) as Column[]).find((k) => headers[k].test(label));
        if (
          field ||
          /^(?:ردیف|واحد|مبلغ کل|جمع کل|مبلغ|مالیات|ارزش افزوده|کد کالا|درصد مالیات|نرخ مالیات|درصد تخفیف)$/.test(
            label,
          )
        ) {
          anchors.push({ field, x: (span[0].x + span.at(-1)!.x) / 2 });
          i += size - 1;
          found = true;
          break;
        }
      }
      if (!found) anchors.push({ x: band[i].x });
    }
    if (anchors.some((a) => a.field === 'quantity') && anchors.some((a) => a.field === 'price')) {
      columns = anchors;
      continue;
    }
    if (/جمع کل|قابل پرداخت|جمع نهایی|جمع فاکتور|جمع مبلغ|جمع صفحه/.test(line)) {
      columns = [];
      continue;
    }
    if (!/\d/.test(line) || !/[آ-یa-z]/i.test(line)) continue;
    const row: ImportRow = {
      name: '',
      quantity: '',
      price: '',
      discount: '',
      taxCode: '',
      evidence: line,
      page,
      selected: false,
    };
    if (columns.length) {
      for (const w of joinGlyphs(band, true)) {
        const anchor = columns.reduce((best, a) => (Math.abs(a.x - w.x) < Math.abs(best.x - w.x) ? a : best));
        if (!anchor.field) continue;
        // A multi-line heading may leave an unlabelled numeric column between
        // two recognised ones. Avoid assigning its amount to a distant field.
        if (anchor.field !== 'name' && Math.abs(w.x - anchor.x) > Math.max(w.width / 2, 2.2 * w.height))
          continue;
        let value = clean(w.text);
        if (anchor.field === 'taxCode' && w.secondReading && value !== w.secondReading) {
          row.warning = 'دو خوانش شناسه متفاوت است؛ هر ۱۳ رقم را با تصویر مقایسه کنید.';
          value = /^\d{13}$/.test(value) ? '' : w.secondReading;
        }
        if (w.confidence !== undefined && w.confidence < 65 && !row.warning)
          row.warning = 'یک یا چند خانه با اطمینان پایین خوانده شده‌اند.';
        row[anchor.field] = [row[anchor.field], value].filter(Boolean).join(' ');
      }
      row.quantity = numeric(row.quantity);
      row.price = numeric(row.price);
      row.discount = numeric(row.discount);
      if (row.vatAmount) row.vatAmount = numeric(row.vatAmount);
      row.taxCode = /^\d{13}$/.test(row.taxCode) ? row.taxCode : '';
      row.selected = !!(row.name && row.quantity && row.price);
    }
    rows.push(row);
  }
  return { rows, text };
}

export async function readPurchaseDocument(file: File, status: (s: string) => void) {
  let worker: import('tesseract.js').Worker | undefined;
  let digitWorker: import('tesseract.js').Worker | undefined;
  const pages: ReturnType<typeof parsePage>[] = [];
  const ocr = async (image: File | HTMLCanvasElement, page: number) => {
    status('خواندن تصویر صفحه ' + page);
    const { createWorker, OEM } = await import('tesseract.js');
    const paths = {
      workerPath: '/invoice-ocr-v1/worker.min.js',
      corePath: '/invoice-ocr-v1',
      langPath: '/invoice-ocr-v1',
    };
    worker ??= await createWorker(['fas'], OEM.LSTM_ONLY, paths);
    const { data } = await worker.recognize(image, { rotateAuto: true }, { blocks: true });
    const words: Word[] = (data.blocks ?? []).flatMap((b) =>
      b.paragraphs.flatMap((p) =>
        p.lines.flatMap((l) =>
          l.words.map((w) => ({
            text: w.text,
            confidence: w.confidence,
            x: (w.bbox.x0 + w.bbox.x1) / 2,
            y: (w.bbox.y0 + w.bbox.y1) / 2,
            height: w.bbox.y1 - w.bbox.y0,
            width: w.bbox.x1 - w.bbox.x0,
          })),
        ),
      ),
    );
    // Cross-read long numeric tokens in their original positions. Never match
    // by text alone: adjacent invoice rows can contain very similar codes.
    const longNumbers = words.filter((w) => /^\d{6,16}$/.test(clean(w.text)));
    if (longNumbers.length && !data.rotateRadians) {
      digitWorker ??= await createWorker(['eng'], OEM.LSTM_ONLY, paths);
      await digitWorker.setParameters({ tessedit_char_whitelist: '0123456789' });
      const second = await digitWorker.recognize(image, {}, { blocks: true });
      const digits = (second.data.blocks ?? []).flatMap((b) =>
        b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)),
      );
      for (const original of longNumbers) {
        const matches = digits.filter(
          (w) =>
            /^\d{10,15}$/.test(w.text) &&
            Math.abs((w.bbox.y0 + w.bbox.y1) / 2 - original.y) < original.height * 0.5 &&
            Math.abs((w.bbox.x0 + w.bbox.x1) / 2 - original.x) < original.width * 0.15,
        );
        if (matches.length === 1) original.secondReading = matches[0].text;
      }
    }
    pages.push(parsePage(words, page));
  };
  try {
    if (/\.pdf$/i.test(file.name)) {
      const pdf = await import('pdfjs-dist');
      pdf.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.min.mjs',
        import.meta.url,
      ).toString();
      const task = pdf.getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
        isEvalSupported: false,
        maxImageSize: 16_000_000,
      });
      try {
        const doc = await task.promise;
        if (doc.numPages > 30) throw new Error('فایل را به بخش‌های حداکثر ۳۰ صفحه‌ای تقسیم کنید.');
        for (let i = 1; i <= doc.numPages; i++) {
          status('خواندن صفحه ' + i + ' از ' + doc.numPages);
          const page = await doc.getPage(i),
            base = page.getViewport({ scale: 1 });
          const words: Word[] = [];
          for (const item of (await page.getTextContent()).items)
            if ('str' in item && item.str.trim()) {
              const [x, y] = base.convertToViewportPoint(item.transform[4], item.transform[5]);
              words.push({
                text: item.str,
                x: x + item.width / 2,
                y: y - item.height / 2,
                height: item.height,
                width: item.width,
              });
            }
          const parsed = parsePage(words, i, true);
          if (parsed.rows.some((r) => r.selected)) pages.push(parsed);
          else {
            const viewport = page.getViewport({
              scale: Math.min(3, 3000 / Math.max(base.width, base.height)),
            });
            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            await page.render({ canvasContext: canvas.getContext('2d')!, viewport }).promise;
            await ocr(canvas, i);
            if (
              parsed.rows.length &&
              !pages.at(-1)?.rows.some((r) => r.selected) &&
              parsed.text.join('').length > pages.at(-1)!.text.join('').length
            )
              pages[pages.length - 1] = parsed;
            canvas.width = canvas.height = 0;
          }
          page.cleanup();
        }
      } finally {
        await task.destroy();
      }
    } else {
      const image = await createImageBitmap(file);
      const pixels = image.width * image.height;
      image.close();
      if (pixels > 16_000_000) throw new Error('تصویر باید حداکثر ۱۶ مگاپیکسل باشد.');
      await ocr(file, 1);
    }
    return { rows: pages.flatMap((p) => p.rows), text: pages.flatMap((p) => p.text).join('\n') };
  } finally {
    await Promise.all([worker?.terminate(), digitWorker?.terminate()]);
  }
}
