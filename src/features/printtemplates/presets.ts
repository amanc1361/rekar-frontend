import type { BottomBlock, Paper, TemplateConfig } from './types';

const BOTTOM: BottomBlock[] = [
  { id: 'words', visible: true }, { id: 'meta', visible: true }, { id: 'description', visible: true }, { id: 'balance', visible: true },
  { id: 'bank', visible: false, text: '' }, { id: 'terms', visible: false, text: '' }, { id: 'thanks', visible: true, text: '' },
];

/** پیکربندی پایه = همان ظاهر رسمی فعلی (پیش‌فرض‌ها دقیقاً مثل چاپ کنونی) */
export function baseConfig(): TemplateConfig {
  return {
    version: 1,
    theme: { accent: '#111111', headBg: '#e8ebef', fontScale: 1, grid: 'full', zebra: true },
    header: { showLogo: true, showCompanyName: true, title: '' },
    parties: { visible: true, layout: 'side', fields: { code: true, nationalId: true, economicCode: true, phone: true, postalCode: true, address: true } },
    topText: { visible: false, text: '' },
    items: { columns: [], carry: true, fillRows: true, totalRow: true },
    bottom: BOTTOM.map((b) => ({ ...b })),
    totals: { visible: true, hidden: [] },
    signatures: { visible: true, labels: [], stamp: '', signature: '' },
    footerNote: '',
    custom: { position: 'top' },
    receipt: { showLogo: true, headerText: '', footerText: '', showDiscount: true, showParty: true, showWords: true },
  };
}

export type Preset = { key: string; name: string; description: string; papers: Paper[]; build: () => TemplateConfig };

export const PRESETS: Preset[] = [
  {
    key: 'official', name: 'رسمی', description: 'کادر کامل فروشنده و خریدار، جدول با خطوط کامل، امضاها — مطابق صورتحساب رسمی',
    papers: ['a4', 'a5'], build: baseConfig,
  },
  {
    key: 'modern', name: 'مدرن', description: 'رنگ سازمانی، جدول با خطوط افقی، ظاهر سبک و امروزی',
    papers: ['a4', 'a5'],
    build: () => {
      const c = baseConfig();
      c.theme = { accent: '#1d4ed8', headBg: '#dbe7ff', fontScale: 1, grid: 'rows', zebra: true };
      c.items.fillRows = false;
      return c;
    },
  },
  {
    key: 'minimal', name: 'ساده', description: 'فقط اطلاعات ضروری: نام طرف حساب، اقلام، جمع‌ها — مناسب فروش خرد',
    papers: ['a4', 'a5'],
    build: () => {
      const c = baseConfig();
      c.theme = { accent: '#111111', headBg: '#f1f3f5', fontScale: 1.05, grid: 'rows', zebra: false };
      c.parties.fields = { code: false, nationalId: false, economicCode: false, phone: true, postalCode: false, address: false };
      c.items.fillRows = false;
      c.bottom = c.bottom.map((b) => ({ ...b, visible: b.id === 'words' || b.id === 'thanks' }));
      c.signatures.visible = false;
      return c;
    },
  },
  {
    key: 'receipt', name: 'فیش فروشگاهی', description: 'فیش ۸ سانتی برای فیش‌پرینتر: لوگو، اقلام، جمع و متن پایانی',
    papers: ['receipt'], build: baseConfig,
  },
];

/** تکمیل قالب ذخیره‌شده با مقادیر پیش‌فرض (افزوده شدن تنظیم جدید قالب‌های قدیمی را نمی‌شکند) */
export function normalizeConfig(raw: unknown): TemplateConfig {
  const b = baseConfig();
  const c = (raw && typeof raw === 'object' ? raw : {}) as Partial<TemplateConfig>;
  const bottom = Array.isArray(c.bottom) ? c.bottom.filter((x) => b.bottom.some((y) => y.id === x.id)) : [];
  for (const x of b.bottom) if (!bottom.some((y) => y.id === x.id)) bottom.push(x);
  return {
    version: 1,
    theme: { ...b.theme, ...(c.theme ?? {}) },
    header: { ...b.header, ...(c.header ?? {}) },
    parties: { ...b.parties, ...(c.parties ?? {}), fields: { ...b.parties.fields, ...(c.parties?.fields ?? {}) } },
    topText: { ...b.topText, ...(c.topText ?? {}) },
    items: { ...b.items, ...(c.items ?? {}), columns: Array.isArray(c.items?.columns) ? c.items!.columns : [] },
    bottom,
    totals: { ...b.totals, ...(c.totals ?? {}), hidden: Array.isArray(c.totals?.hidden) ? c.totals!.hidden : [] },
    signatures: { ...b.signatures, ...(c.signatures ?? {}), labels: Array.isArray(c.signatures?.labels) ? c.signatures!.labels : [] },
    footerNote: typeof c.footerNote === 'string' ? c.footerNote : '',
    custom: { ...b.custom, ...(c.custom ?? {}) },
    receipt: { ...b.receipt, ...(c.receipt ?? {}) },
  };
}

/** ستون‌های قالب هم‌گام با ستون‌های سند: ستون حذف‌شده کنار می‌رود، ستون جدید سند با نمایش در انتها می‌آید */
export function syncColumns(cfg: TemplateConfig, docColumns: { header: string; width: number }[]) {
  const known = cfg.items.columns.filter((c) => docColumns.some((d) => d.header === c.key));
  for (const d of docColumns) if (!known.some((c) => c.key === d.header)) known.push({ key: d.header, label: d.header, visible: true, width: d.width });
  return known;
}
