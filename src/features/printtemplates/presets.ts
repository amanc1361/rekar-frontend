import { z } from 'zod';
import type { BottomBlock, Paper, TemplateConfig } from './types';

const BOTTOM: BottomBlock[] = [
  { id: 'words', visible: true }, { id: 'meta', visible: true }, { id: 'description', visible: true }, { id: 'balance', visible: false },
  { id: 'bank', visible: false, text: '' }, { id: 'terms', visible: false, text: '' }, { id: 'thanks', visible: false, text: '' },
];

/** پیکربندی پایه = همان ظاهر رسمی فعلی (پیش‌فرض‌ها دقیقاً مثل چاپ کنونی) */
export function baseConfig(): TemplateConfig {
  return {
    version: 1,
    theme: { accent: '#111111', headBg: '#e8ebef', fontScale: 1, grid: 'full', zebra: true, variant: 'standard' },
    header: { showLogo: true, showCompanyName: true, title: '' },
    parties: { visible: true, showBuyer: true, showSeller: false, layout: 'side', fields: { code: true, nationalId: true, economicCode: true, phone: true, postalCode: true, address: true } },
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

export function taxOfficialConfig(): TemplateConfig {
  const c = baseConfig();
  c.theme = { accent: '#111111', headBg: '#d9d9d9', fontScale: .9, grid: 'full', zebra: false, variant: 'tax-official' };
  c.header = { showLogo: true, showCompanyName: true, title: 'صورتحساب فروش کالا و خدمات' };
  c.parties = { ...c.parties, showBuyer: true, showSeller: true, layout: 'stack' };
  c.items = { ...c.items, carry: false, fillRows: false, totalRow: true };
  c.bottom = c.bottom.map((b) => ({ ...b, visible: b.id === 'words' || b.id === 'description' }));
  c.signatures.labels = ['مهر و امضای خریدار', 'مهر و امضای فروشنده'];
  return c;
}

export const PRESETS: Preset[] = [
  {
    key: 'official', name: 'رسمی', description: 'کادر مستقل خریدار و فروشنده، جدول با خطوط کامل و امضاها — فروشنده در شروع پنهان است',
    papers: ['a4', 'a5'], build: baseConfig,
  },
  {
    key: 'tax-official', name: 'فاکتور رسمی دارایی', description: 'A4 افقی با مشخصات کامل فروشنده و خریدار، جدول رسمی و محل مهر و امضا',
    papers: ['a4'],
    build: taxOfficialConfig,
  },
  {
    key: 'modern', name: 'مدرن', description: 'رنگ سازمانی، جدول با خطوط افقی، ظاهر سبک و امروزی',
    papers: ['a4', 'a5'],
    build: () => {
      const c = baseConfig();
      c.theme = { accent: '#1d4ed8', headBg: '#dbe7ff', fontScale: 1, grid: 'rows', zebra: true, variant: 'standard' };
      c.items.fillRows = false;
      return c;
    },
  },
  {
    key: 'minimal', name: 'ساده', description: 'فقط اطلاعات ضروری: نام طرف حساب، اقلام، جمع‌ها — مناسب فروش خرد',
    papers: ['a4', 'a5'],
    build: () => {
      const c = baseConfig();
      c.theme = { accent: '#111111', headBg: '#f1f3f5', fontScale: 1.05, grid: 'rows', zebra: false, variant: 'standard' };
      c.parties.fields = { code: false, nationalId: false, economicCode: false, phone: true, postalCode: false, address: false };
      c.items.fillRows = false;
      c.bottom = c.bottom.map((b) => ({ ...b, visible: b.id === 'words' }));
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
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const text = z.string().max(20000);
const image = z.string().max(1 << 20).refine((v) => !v || /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(v));

/** Malformed legacy data is repaired field by field before it reaches the renderer. */
export function normalizeConfig(raw: unknown): TemplateConfig {
  const b = baseConfig();
  const defaultTheme = { ...b.theme, variant: b.theme.variant ?? 'standard' } as const;
  const schema = z.object({
    version: z.literal(1).catch(1),
    theme: z.object({ accent: color.catch(b.theme.accent), headBg: color.catch(b.theme.headBg), fontScale: z.number().min(.85).max(1.25).catch(1), grid: z.enum(['full', 'rows']).catch('full'), zebra: z.boolean().catch(true), variant: z.enum(['standard', 'tax-official']).catch('standard') }).catch(defaultTheme),
    header: z.object({ showLogo: z.boolean().catch(true), showCompanyName: z.boolean().catch(true), title: text.catch('') }).catch(b.header),
    parties: z.object({
      visible: z.boolean().catch(true), showBuyer: z.boolean().catch(true), showSeller: z.boolean().catch(false), layout: z.enum(['side', 'stack']).catch('side'),
      fields: z.object({ code: z.boolean().catch(true), nationalId: z.boolean().catch(true), economicCode: z.boolean().catch(true), phone: z.boolean().catch(true), postalCode: z.boolean().catch(true), address: z.boolean().catch(true) }).catch(b.parties.fields),
    }).catch(b.parties),
    topText: z.object({ visible: z.boolean().catch(false), text: text.catch('') }).catch(b.topText),
    items: z.object({
      columns: z.array(z.unknown()).max(64).catch([]).transform((cols) => cols.flatMap((col) => {
        const r = z.object({ key: z.string().min(1).max(100), label: z.string().max(100).catch(''), visible: z.boolean().catch(true), width: z.number().min(2).max(60).catch(10) }).safeParse(col);
        return r.success ? [r.data] : [];
      })),
      carry: z.boolean().catch(true), fillRows: z.boolean().catch(true), totalRow: z.boolean().catch(true),
    }).catch(b.items),
    bottom: z.array(z.unknown()).max(7).catch([]).transform((blocks) => {
      const known: BottomBlock[] = [];
      for (const block of blocks) {
        const r = z.object({ id: z.enum(['words', 'meta', 'description', 'balance', 'bank', 'terms', 'thanks']), visible: z.boolean().catch(true), text: text.optional().catch('') }).safeParse(block);
        if (r.success && !known.some((x) => x.id === r.data.id)) known.push(r.data);
      }
      for (const block of b.bottom) if (!known.some((x) => x.id === block.id)) known.push(block);
      return known;
    }),
    totals: z.object({ visible: z.boolean().catch(true), hidden: z.array(z.string().max(100)).max(64).catch([]) }).catch(b.totals),
    signatures: z.object({ visible: z.boolean().catch(true), labels: z.array(z.string().min(1).max(100)).max(12).catch([]), stamp: image.catch(''), signature: image.catch('') }).catch(b.signatures),
    footerNote: text.catch(''),
    custom: z.object({ position: z.enum(['top', 'bottom', 'hidden']).catch('top') }).catch(b.custom),
    receipt: z.object({ showLogo: z.boolean().catch(true), headerText: text.catch(''), footerText: text.catch(''), showDiscount: z.boolean().catch(true), showParty: z.boolean().catch(true), showWords: z.boolean().catch(true) }).catch(b.receipt),
  }).catch(b);
  return schema.parse(raw);
}

/** Stable IDs also recognize templates saved with the old Persian column headings. */
export function syncColumns(cfg: TemplateConfig, docColumns: { key?: string; header: string; width: number }[]) {
  const aliases: Record<string, string> = {
    'ردیف': 'line', 'کد': 'code', 'شرح کالا / خدمات': 'description', 'مقدار': 'quantity', 'مقدار برگشتی': 'quantity',
    'واحد': 'unit', 'فی': 'price', 'مبلغ': 'gross', 'تخفیف': 'discount', 'مالیات و عوارض': 'vat', 'جمع کل': 'total',
  };
  const known: TemplateConfig['items']['columns'] = [];
  for (const c of cfg.items.columns) {
    const d = docColumns.find((d) => (d.key ?? d.header) === c.key || d.header === c.key || (d.key && d.key === aliases[c.key]));
    if (!d && isVariantColumnKey(c.key)) {
      if (!known.some((x) => x.key === c.key)) known.push({ ...c });
      continue;
    }
    if (!d || known.some((x) => x.key === (d.key ?? d.header))) continue;
    const wasDefaultLabel = c.label === c.key;
    known.push({ ...c, key: d.key ?? d.header, label: wasDefaultLabel ? d.header : c.label });
  }
  for (const d of docColumns) if (!known.some((c) => c.key === (d.key ?? d.header))) known.push({ key: d.key ?? d.header, label: d.header, visible: true, width: d.width });
  return known;
}

/** Earlier return previews used invoice labels for these same totals. */
export function isTotalHidden(hidden: string[], label: string): boolean {
  const aliases: Record<string, string> = {
    'جمع کالا و خدمات': 'gross', 'جمع اقلام برگشتی': 'gross',
    'مبلغ نهایی فاکتور': 'final', 'جمع فاکتور': 'final', 'مبلغ نهایی برگشت': 'final',
  };
  const key = (v: string) => aliases[v] ?? v;
  return hidden.some((v) => key(v) === key(label));
}

export const variantColumnKey = (attributeId: string) => `variant:${attributeId}`;
export const isVariantColumnKey = (key: string) => /^variant:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
