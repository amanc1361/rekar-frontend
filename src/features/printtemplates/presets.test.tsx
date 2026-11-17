import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { baseConfig, normalizeConfig, syncColumns, PRESETS } from './presets';
import { sampleDoc } from './sample';
import { sheetProps, DocumentPreview } from '@/features/store/print/DocumentPrintSheets';

describe('print template compatibility and invoice wiring', () => {
  it.each([null, [], { bottom: [null] }, { header: { title: 12 } }, { items: { columns: [null] } }, { signatures: { labels: null, stamp: 'javascript:bad' } }])('renders malformed legacy configuration safely: %j', (raw) => {
    const cfg = normalizeConfig(raw);
    expect(() => renderToStaticMarkup(<DocumentPreview size="a4" company={null} doc={sampleDoc('sale', 4)} template={cfg} />)).not.toThrow();
    expect(cfg.signatures.stamp).not.toContain('javascript:');
  });
  it('retains all valid presets', () => {
    for (const preset of PRESETS) expect(normalizeConfig(preset.build())).toEqual(preset.build());
  });
  it('preserves saved quantity visibility, width and order across legacy headings', () => {
    const cfg = baseConfig();
    cfg.items.columns = [{ key: 'مقدار', label: 'تعداد سفارشی', visible: false, width: 13 }];
    const doc = sampleDoc('sale_return', 4);
    expect(doc.columns.find((c) => c.key === 'quantity')?.header).toBe('مقدار برگشتی');
    const synced = syncColumns(cfg, doc.columns);
    expect(synced[0]).toEqual({ key: 'quantity', label: 'تعداد سفارشی', visible: false, width: 13 });
    expect(sheetProps('a4', null, doc, cfg).columns.some((c) => c.key === 'quantity')).toBe(false);
    expect(doc.totals[0].k).toBe('جمع اقلام برگشتی');
  });
  it('keeps hidden return totals compatible with older invoice-based previews', () => {
    const cfg = baseConfig();
    cfg.totals.hidden = ['جمع کالا و خدمات', 'مبلغ نهایی فاکتور'];
    const props = sheetProps('a4', null, sampleDoc('sale_return', 4), cfg);
    const html = renderToStaticMarkup(<>{props.after}</>);
    expect(html).not.toContain('جمع اقلام برگشتی');
    expect(html).not.toContain('مبلغ نهایی برگشت');
  });
  it('uses sale settings in the actual sheet builder for both A4 and A5', () => {
    const cfg = baseConfig();
    cfg.header.title = 'فاکتور اختصاصی من';
    cfg.header.showLogo = false;
    cfg.items.columns = syncColumns(cfg, sampleDoc('sale', 1).columns).reverse();
    cfg.items.columns.find((c) => c.key === 'code')!.visible = false;
    cfg.totals.hidden = ['تخفیف'];
    for (const paper of ['a4', 'a5'] as const) {
      const p = sheetProps(paper, { name: 'شرکت', logo_url: '/logo.png' }, sampleDoc('sale', 1), cfg);
      expect(p.title).toBe(cfg.header.title);
      expect(p.paper).toBe(paper);
      expect(p.company?.logo).toBeNull();
      expect(p.columns[0].key).toBe('total');
      expect(p.columns.some((c) => c.key === 'code')).toBe(false);
    }
  });
  it('applies receipt appearance and visibility to the shared preview/print body', () => {
    const cfg = baseConfig();
    cfg.theme = { accent: '#b91c1c', headBg: '#fee2e2', fontScale: 1.25, grid: 'rows', zebra: true, variant: 'standard' };
    cfg.totals.visible = false;
    const html = renderToStaticMarkup(<DocumentPreview size="receipt" company={{ name: 'شرکت' }} doc={sampleDoc('sale', 4)} template={cfg} />);
    expect(html).toContain('font-size:11.25px');
    expect(html).toContain('1px dashed #b91c1c');
    expect(html).toContain('background:#fee2e2');
    expect(html).not.toContain('مبلغ نهایی فاکتور');
  });
});
