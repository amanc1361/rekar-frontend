import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { TemplateEditor } from './TemplateEditor';
import { baseConfig, normalizeConfig, syncColumns, variantColumnKey } from './presets';
import { sampleDoc } from './sample';
import { sheetProps, type PrintCompany, type PrintDoc, type PrintSize } from '@/features/store/print/DocumentPrintSheets';
import type { PrintTemplate, TemplateConfig } from './types';

const ids = { color: '11111111-1111-4111-8111-111111111111', size: '22222222-2222-4222-8222-222222222222' };
const mocks = vi.hoisted(() => ({ save: vi.fn(), list: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('next/link', () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));
vi.mock('@/features/store/workspace', () => ({ useStorePath: () => (s: string) => `/store/${s}` }));
vi.mock('./actions', () => ({ updateTemplateAction: mocks.save, setDefaultTemplateAction: vi.fn(), listVariantAttributesAction: mocks.list }));
vi.mock('@/features/customfields/actions', () => ({ listFieldDefsAction: async () => ({ status: 'success', data: [] }), getFieldValuesAction: async () => ({ status: 'success', data: {} }) }));
vi.mock('@/features/store/print/DocumentPrintSheets', async (original) => {
  const actual = await original<typeof import('@/features/store/print/DocumentPrintSheets')>();
  return { ...actual, DocumentPreview: ({ size, company, doc, template }: { size: PrintSize; company: PrintCompany | null; doc: PrintDoc<unknown>; template: TemplateConfig }) => {
    const p = actual.sheetProps(size, company, doc, template);
    return <table><thead><tr>{p.columns.map((c) => <th key={c.key}>{c.header}</th>)}</tr></thead><tbody>{doc.rows.map((r, i) => <tr key={i}>{p.columns.map((c) => <td key={c.key}>{c.render(r, i)}</td>)}</tr>)}</tbody></table>;
  } };
});
const template: PrintTemplate = { id: 'template', name: 'فروش', doc_type: 'sale', paper: 'a4', config: baseConfig(), is_default: true, updated_at: '' };
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  mocks.list.mockResolvedValue({ status: 'success', data: [{ id: ids.color, name: 'رنگ', sample_values: ['آبی', 'قرمز'] }, { id: ids.size, name: 'سایز', sample_values: ['XL', 'L'] }] });
  mocks.save.mockImplementation(async (_t, _id, input) => ({ status: 'success', data: { ...template, ...input } }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('adds, renames, resizes, saves and reloads separate variant columns in the editor', async () => {
  const view = render(<TemplateEditor tenantId="tenant" template={template} company={null} real={null} canEdit />);
  const select = await screen.findByLabelText('ویژگی گونه برای ستون چاپ');
  fireEvent.change(select, { target: { value: ids.color } });
  fireEvent.click(screen.getByRole('button', { name: 'افزودن ستون' }));
  await screen.findByRole('columnheader', { name: 'رنگ' });
  expect(screen.getAllByRole('cell', { name: 'آبی' })).toHaveLength(2);
  const key = variantColumnKey(ids.color);
  fireEvent.change(screen.getByLabelText(`برچسب ستون ${key}`), { target: { value: 'رنگ انتخابی' } });
  fireEvent.change(screen.getByLabelText(`پهنای ستون ${key}`), { target: { value: '12' } });
  fireEvent.click(screen.getByRole('button', { name: 'افزودن ستون' }));
  await screen.findByRole('columnheader', { name: 'سایز' });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.save).toHaveBeenCalled());
  const input = mocks.save.mock.calls[0][2];
  expect(input.config.items.columns.find((c: { key: string }) => c.key === key)).toMatchObject({ label: 'رنگ انتخابی', width: 12, visible: true });
  view.unmount();
  render(<TemplateEditor tenantId="tenant" template={{ ...template, config: input.config }} company={null} real={null} canEdit />);
  await screen.findByRole('columnheader', { name: 'رنگ انتخابی' });
  fireEvent.click(screen.getByRole('button', { name: 'حذف ستون رنگ انتخابی' }));
  await waitFor(() => expect(screen.queryByRole('columnheader', { name: 'رنگ انتخابی' })).toBeNull());
}, 15000);

it('prints snapshot values in separate reordered columns, with blank cells for missing attributes', () => {
  const doc = sampleDoc('sale', 4);
  doc.rows[0].variant_attributes = [{ attribute_id: ids.color, attribute_name: 'رنگ', value_id: 'blue', value: 'آبی' }];
  const cfg = baseConfig();
  cfg.items.columns = [
    { key: variantColumnKey(ids.size), label: 'سایز', visible: true, width: 9 },
    { key: variantColumnKey(ids.color), label: 'رنگ انتخابی', visible: true, width: 12 },
    ...syncColumns(cfg, doc.columns),
  ];
  const saved = normalizeConfig(JSON.parse(JSON.stringify(cfg)));
  const props = sheetProps('a5', null, doc, saved);
  expect(props.columns.slice(0, 2).map((c) => c.header)).toEqual(['سایز', 'رنگ انتخابی']);
  expect(props.columns[0].render(doc.rows[0], 0)).toBe('');
  expect(props.columns[1].render(doc.rows[0], 0)).toBe('آبی');
  expect(props.columns[1].render(doc.rows[1], 1)).toBe('');
  expect(props.columns[1].carry).toBeUndefined();
  expect(syncColumns(saved, sampleDoc('sale_return', 4).columns).slice(0, 2)).toEqual(saved.items.columns.slice(0, 2));
  const html = renderToStaticMarkup(<table><tbody><tr>{props.columns.map((c) => <td key={c.key}>{c.render(doc.rows[0], 0)}</td>)}</tr></tbody></table>);
  expect(html).toContain('<td>آبی</td>');
});

it('keeps old templates unchanged until a variant column is explicitly added', () => {
  const doc = sampleDoc('sale', 4);
  const props = sheetProps('a4', null, doc, baseConfig());
  expect(props.columns).toHaveLength(doc.columns.length);
  expect(props.columns.some((c) => c.key.startsWith('variant:'))).toBe(false);
});
