import type { PDFPageProxy } from 'pdfjs-dist';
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
export type SourceCell = { text: string; x: number; width: number; height: number };
export type ImportRow = {
  cells?: SourceCell[];
  lineTotal?: string;
  unitName?: string;
  supplierCode?: string;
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
// Explicit initial/isolated presentation forms can mark a joining break within a Persian word.
const startsUnjoined = new Set('ﭖﭘﭺﭼﮊﮎﮐﮒﮔﮤﯼﯾﺀﺁﺃﺅﺇﺉﺋﺍﺏﺑﺓﺕﺗﺙﺛﺝﺟﺡﺣﺥﺧﺩﺫﺭﺯﺱﺳﺵﺷﺹﺻﺽﺿﻁﻃﻅﻇﻉﻋﻍﻏﻑﻓﻕﻗﻙﻛﻝﻟﻡﻣﻥﻧﻩﻫﻭﻱﻳ');
const arabicFragment = /^[\p{Script=Arabic}\u200c]+$/u;
const ltrFragment = /^[a-zA-Z0-9/.,:٬٫_-]+$/;
const clean = (s: string) =>
  toEnglishDigits(s.normalize('NFKC'))
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200e\u200f]/g, '')
    .trim();
export function numeric(text: string) {
  const n = clean(text).replace(/٫/g, '.');
  return /^(?:\d+|\d{1,3}(?:[,٬]\d{3})+)(?:\.\d+)?$/.test(n) ? n.replace(/[,٬]/g, '') : '';
}
const headers = {
  name: /^(?:شرح(?: کالا| خدمات| کالا (?:(?:و|یا) )?خدمات)?|نام کالا|کالا|شرح محصول|نام محصول)$/,
  unitName: /^(?:واحد|واحد سنجش|واحد اندازه گیری)$/,
  supplierCode: /^(?:کد کالا|کد محصول|کد فروشنده)$/,
  quantity: /^(?:تعداد|مقدار|تعداد مقدار|مقدار تعداد)$/,
  price: /^(?:فی|(?:قیمت|بهای|مبلغ|نرخ) واحد)$/,
  vatAmount: /^(?:مبلغ مالیات|مالیات و عوارض|مالیات بر ارزش افزوده|مالیات|مبلغ ارزش افزوده)$/,
  lineTotal: /^(?:مبلغ ردیف|جمع ردیف|مبلغ کل|جمع کل)$/,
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
    const adjacent = previous && Math.abs(gap) < w.height * 0.12;
    const joinLTR =
      !words && adjacent && ltrFragment.test(clean(previous.text)) && ltrFragment.test(clean(w.text));
    if (
      joinLTR ||
      (previous &&
        Math.abs(gap) < w.height * (words ? 0.75 : 0.12) &&
        arabicFragment.test(w.text) &&
        arabicFragment.test(previous.text.replaceAll(' ', '')))
    ) {
      const right = previous.x + previous.width / 2;
      const softBreak =
        !words &&
        startsUnjoined.has(w.text[0]) &&
        /[بپتثجچحخسشصضطظعغفقکكگلمنهیيئ]$/.test(clean(previous.text));
      previous.text = joinLTR
        ? w.text + previous.text
        : previous.text + (words ? ' ' : softBreak ? '‌' : '') + w.text;
      previous.width = right - left;
      previous.x = (right + left) / 2;
    } else result.push({ ...w });
  }
  return result;
}
// Keep ambiguous numeric columns available for explicit mapping in the review.
function readUnlabelledRow(row: ImportRow, numbered: boolean, serialColumn?: number) {
  const cells = (row.cells ?? []).filter(
    (cell) => serialColumn === undefined || Math.abs(cell.x - serialColumn) > cell.height,
  );
  const names = cells.filter(
    (cell) => /[آ-یa-z]{2}/i.test(cell.text) && !/^(عدد|کیلوگرم|بسته|کارتن)$/.test(cell.text),
  );
  const letters = (cell: SourceCell) => cell.text.replace(/[^آ-یa-z]/gi, '').length;
  const candidate = names.sort((a, b) => letters(b) - letters(a))[0];
  if (!candidate) return;
  row.name = candidate.text;
  row.selected = numbered;
  row.warning = 'ستون‌های این ردیف را با تصویر مقایسه کنید.';
}

function recoverTable(rows: ImportRow[]) {
  const numbered = rows.flatMap((row, index) =>
    (row.cells ?? []).filter((c) => /^\d{1,4}$/.test(c.text)).map((c) => ({ index, c, n: Number(c.text) })),
  );
  const sequences = numbered
    .filter((first) => first.n === 1)
    .map((first) => {
      const members = [first];
      for (const next of numbered) {
        if (
          next.index > members.at(-1)!.index &&
          next.n === members.length + 1 &&
          Math.abs(next.c.x - first.c.x) <= first.c.height
        )
          members.push(next);
      }
      return members;
    })
    .sort((a, b) => b.length - a.length);
  const series = sequences[0];
  const hasSeries = series && series.length >= 2;
  for (const row of rows) {
    if (
      /شماره (?:اقتصادی|فاکتور|منحصر)|قابل پرداخت|کد پستی|نشانی|آدرس|مشخصات|جمع کل|جمع کالا|تاریخ|مالیات نمونه/.test(
        row.evidence,
      )
    )
      continue;
    const inSeries = hasSeries && series.some((item) => rows[item.index] === row);
    const cells = row.cells ?? [];
    if (inSeries || cells.filter((c) => numeric(c.text)).length >= 2)
      readUnlabelledRow(row, !!inSeries, hasSeries ? series[0].c.x : undefined);
  }
  const candidates = rows.filter((r) => r.name);
  return candidates.length ? candidates : rows;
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
  let foundTable = false;
  let supplier = '';
  let sellerX: number | undefined;
  let columns: { field?: Column; x: number }[] = [];
  for (const group of bands) {
    group.sort((a, b) => b.x - a.x);
    const band = pdfGlyphs ? joinGlyphs(group) : group;
    const line = clean(band.map((w) => w.text).join(' '));
    text.push(line);
    // Party blocks often share a baseline. Read the following line inside
    // the seller's block, using the gap between the two columns.
    const blocks: Word[][] = [];
    for (const w of band) {
      const block = blocks.at(-1),
        last = block?.at(-1);
      if (block && last && last.x - last.width / 2 - (w.x + w.width / 2) < w.height * 1.45) block.push(w);
      else blocks.push([w]);
    }
    const previousSellerX = sellerX;
    sellerX = undefined;
    for (const block of blocks) {
      const value = clean(block.map((w) => w.text).join(' '));
      const left = block.at(-1)!.x - block.at(-1)!.width / 2,
        right = block[0].x + block[0].width / 2;
      if (
        previousSellerX !== undefined &&
        !supplier &&
        previousSellerX >= left &&
        previousSellerX <= right &&
        !/فروشنده|شماره|نشانی/.test(value)
      )
        supplier = value;
      if (/^(?:مشخصات|اطلاعات) فروشنده$/.test(value)) sellerX = (left + right) / 2;
    }
    const anchors: typeof columns = [];
    for (let i = 0; i < band.length; i++) {
      let found = false;
      for (let size = Math.min(6, band.length - i); size > 0; size--) {
        const span = band.slice(i, i + size),
          label = clean(span.map((w) => w.text).join(' '))
            .replaceAll('‌', '')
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
          /^(?:ردیف|واحد|مبلغ ردیف|شناسه فرضی کالا|مبلغ کل|جمع کل|مبلغ|مالیات|ارزش افزوده|کد کالا|درصد مالیات|نرخ مالیات|درصد تخفیف)$/.test(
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
      if (!foundTable) rows.length = 0;
      foundTable = true;
      columns = anchors;
      continue;
    }
    if (
      /جمع کل|قابل پرداخت|جمع نهایی|جمع فاکتور|جمع مبلغ|جمع صفحه|جمع کالاها/.test(line.replaceAll('‌', ''))
    ) {
      columns = [];
      continue;
    }
    if (foundTable && !columns.length) continue;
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
    const cellGroups: Word[][] = [];
    for (const word of band) {
      const previous = cellGroups.at(-1)?.at(-1);
      const gap = previous ? previous.x - previous.width / 2 - (word.x + word.width / 2) : Infinity;
      const leadingNumber = previous === band[0] && /^\d{1,4}$/.test(clean(previous.text));
      if (previous && !leadingNumber && gap < word.height * 0.8) cellGroups.at(-1)!.push(word);
      else cellGroups.push([word]);
    }
    row.cells = cellGroups.map((group) => {
      const left = group.at(-1)!.x - group.at(-1)!.width / 2,
        right = group[0].x + group[0].width / 2;
      return {
        text: clean(group.map((w) => w.text).join(' ')),
        x: (left + right) / 2,
        width: right - left,
        height: group[0].height,
      };
    });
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
      if (row.evidence.includes('�'))
        row.warning = 'بخشی از متن این ردیف خوانا نیست؛ آن را با اصل سند مقایسه کنید.';
      row.selected = !!(row.name && row.quantity && row.price && !row.evidence.includes('�'));
    }
    rows.push(row);
  }
  return { rows: foundTable ? rows : recoverTable(rows), text, supplier };
}

export function purchaseHeader(text: string, seller?: string) {
  const field = (re: RegExp) => text.match(re)?.[1]?.trim() ?? '';
  const amount = (line: string) => {
    const amounts = line.match(/(?<![\d٬,.])[\d]+(?:[٬,]\d{3})*(?![\d٬,.]|\s*[%٪])/g) ?? [];
    return amounts.length === 1 ? numeric(amounts[0]) : '';
  };
  const lines = text.split('\n');
  const payable = [...lines].reverse().find((line) => /قابل پرداخت|جمع نهایی/.test(line)) ?? '';
  const tax =
    [...lines]
      .reverse()
      .find((line) => /مالیات/.test(line) && /(?:ریال|تومان)/.test(line) && !/شناسه|شماره/.test(line)) ?? '';
  const currency = field(/واحد پول[^\S\n]*[:：]?[^\S\n]*(ریال|تومان)/) || payable.match(/ریال|تومان/)?.[0];
  return {
    number: field(/شماره\s*(?:فاکتور|صورتحساب)\s*[:：]?\s*([\d/-]+)/),
    date: field(/تاریخ\s*(?:فاکتور|صدور)?\s*[:：]?\s*(1[34]\d{2}\/\d{1,2}\/\d{1,2})/),
    supplier: seller || field(/(?:نام فروشنده|فروشنده)\s*[:：]\s*([^\n:]{2,60})/),
    total: amount(payable),
    vat: amount(tax),
    currency: currency === 'ریال' ? 'rial' : currency === 'تومان' ? 'toman' : '',
  };
}

type FontLookup = Awaited<ReturnType<(typeof import('./purchasePdfFonts'))['embeddedPersianFonts']>>;
async function missingGlyphs(
  page: PDFPageProxy,
  ops: { setFont: number; showText: number },
  loadFonts: () => Promise<FontLookup>,
) {
  const operators = await page.getOperatorList();
  let current = '';
  const missing = new Map<string, Set<number>>();
  for (let i = 0; i < operators.fnArray.length; i++) {
    const args = operators.argsArray[i];
    if (operators.fnArray[i] === ops.setFont) current = args[0];
    if (operators.fnArray[i] !== ops.showText || !current || !page.commonObjs.has(current)) continue;
    const unicode = page.commonObjs.get(current).toUnicode?._map;
    if (!unicode) continue;
    for (const glyph of args[0]) {
      if (
        !glyph ||
        typeof glyph !== 'object' ||
        glyph.originalCharCode !== glyph.unicode?.codePointAt(0) ||
        unicode[glyph.originalCharCode] !== undefined
      )
        continue;
      if (!missing.has(current)) missing.set(current, new Set());
      missing.get(current)!.add(glyph.originalCharCode);
    }
  }
  const result = new Map<string, Map<string, string>>();
  if (!missing.size) return result;
  const fonts = await loadFonts().catch(() => undefined);
  for (const [id, codes] of missing) {
    const font = page.commonObjs.get(id);
    const valid = new Set(Object.values(font.toUnicode._map));
    const shaped = fonts?.(font.name);
    const replacements = new Map<string, string>();
    for (const gid of codes) {
      const fallback = String.fromCodePoint(gid);
      const value = shaped?.get(gid);
      if (!valid.has(fallback)) replacements.set(fallback, value || '�');
    }
    result.set(id, replacements);
  }
  return result;
}

export async function readPurchaseDocument(
  file: File,
  status: (s: string) => void,
): Promise<{ rows: ImportRow[]; text: string; supplier?: string }> {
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
      let fonts: Promise<FontLookup> | undefined;
      const task = pdf.getDocument({
        fontExtraProperties: true,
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
          const items = (await page.getTextContent({ disableNormalization: true })).items.filter(
            (item) => 'str' in item,
          );
          let replacements: Map<string, Map<string, string>> | undefined;
          if (items.some((item) => /\p{Script=Arabic}/u.test(item.str))) {
            try {
              replacements = await missingGlyphs(
                page,
                pdf.OPS,
                () =>
                  (fonts ??= import('./purchasePdfFonts').then(async (repair) =>
                    repair.embeddedPersianFonts(await file.arrayBuffer()),
                  )),
              );
            } catch {
              /* Unsupported font programs still have the rendered-page OCR path. */
            }
          }
          for (const item of items)
            if (item.str.trim()) {
              const [x, y] = base.convertToViewportPoint(item.transform[4], item.transform[5]);
              words.push({
                text: Array.from(item.str, (c) => replacements?.get(item.fontName)?.get(c) ?? c).join(''),
                x: x + item.width / 2,
                y: y - item.height / 2,
                height: item.height,
                width: item.width,
              });
            }
          const parsed = parsePage(words, i, true);
          const needsRepair = parsed.rows.some((row) => row.evidence.includes('�'));
          if (!needsRepair && parsed.rows.some((r) => r.selected && r.quantity && r.price))
            pages.push(parsed);
          else {
            const viewport = page.getViewport({
              scale: Math.min(3, 3000 / Math.max(base.width, base.height)),
            });
            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            await page.render({ canvasContext: canvas.getContext('2d')!, viewport }).promise;
            await ocr(canvas, i);
            const scanned = pages[pages.length - 1];
            const nativeCount = parsed.rows.filter((row) => row.selected).length;
            const scannedCount = scanned.rows.filter((row) => row.selected).length;
            if (
              nativeCount > scannedCount ||
              (scannedCount === 0 &&
                parsed.rows.length &&
                parsed.text.join('').length > scanned.text.join('').length)
            ) {
              pages[pages.length - 1] = parsed;
            }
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
    return {
      rows: pages.flatMap((p) => p.rows),
      text: pages.flatMap((p) => p.text).join('\n'),
      supplier: pages.find((p) => p.supplier)?.supplier,
    };
  } finally {
    await Promise.all([worker?.terminate(), digitWorker?.terminate()]);
  }
}
