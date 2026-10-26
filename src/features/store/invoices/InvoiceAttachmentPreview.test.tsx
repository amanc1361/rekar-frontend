import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { InvoiceAttachmentPreview } from './InvoiceAttachmentPreview';
const pdf = vi.hoisted(() => ({ getDocument: vi.fn(), getPage: vi.fn(), destroy: vi.fn(), worker: { workerSrc: '' } }));
vi.mock('pdfjs-dist', () => ({ getDocument: pdf.getDocument, GlobalWorkerOptions: pdf.worker }));
const props = { kind: 'sale' as const, tenantId: 'tenant', invoice: { id: 'invoice', attachment_name: 'invoice.pdf' }, onClose: vi.fn() };
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: vi.fn(function (this: HTMLDialogElement) { this.setAttribute('open', ''); }) });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: vi.fn() });
  vi.stubGlobal('fetch', vi.fn());
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:test'), revokeObjectURL: vi.fn() }));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.clearAllMocks(); });
it('shows image attachments in a dialog and releases their object URLs', async () => {
  vi.mocked(fetch).mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png' } }));
  const { unmount } = render(<InvoiceAttachmentPreview {...props} invoice={{ id: 'invoice', attachment_name: 'scan.png' }} />);
  expect((await screen.findByRole('img')).getAttribute('src')).toBe('blob:test');
  expect(fetch).toHaveBeenCalledWith('/api/store/invoices/sale/invoice/attachment?tenantId=tenant', expect.objectContaining({ cache: 'no-store' }));
  fireEvent.click(screen.getByRole('button', { name: 'بستن پیش‌نمایش پیوست' })); expect(props.onClose).toHaveBeenCalled();
  unmount(); expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test');
});
it('shows access failures without rendering a file', async () => {
  vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ error: 'اجازه مشاهده ندارید' }), { status: 403 }));
  render(<InvoiceAttachmentPreview {...props} />); await screen.findByText('اجازه مشاهده ندارید'); expect(screen.queryByRole('img')).toBeNull();
});
it('renders only the selected PDF page to canvas with evaluation disabled', async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as CanvasRenderingContext2D);
  pdf.getPage.mockResolvedValue({ getViewport: ({ scale }: { scale: number }) => ({ width: 600 * scale, height: 800 * scale }), render: () => ({ promise: Promise.resolve(), cancel: vi.fn() }), cleanup: vi.fn() });
  pdf.getDocument.mockReturnValue({ promise: Promise.resolve({ numPages: 2, getPage: pdf.getPage }), destroy: pdf.destroy });
  vi.mocked(fetch).mockResolvedValue(new Response('%PDF-1.4\n%%EOF', { headers: { 'content-type': 'application/pdf' } }));
  render(<InvoiceAttachmentPreview {...props} />);
  await waitFor(() => expect(pdf.getPage).toHaveBeenCalledWith(1));
  expect(pdf.getDocument).toHaveBeenCalledWith(expect.objectContaining({ isEvalSupported: false, useWorkerFetch: false }));
  fireEvent.click(screen.getByRole('button', { name: 'صفحه بعد' })); await waitFor(() => expect(pdf.getPage).toHaveBeenCalledWith(2));
  expect(document.querySelector('iframe,embed,object')).toBeNull();
});
it('keeps Word and Excel files download-only', async () => {
  vi.mocked(fetch).mockResolvedValue(new Response('office', { headers: { 'content-type': 'application/octet-stream' } }));
  render(<InvoiceAttachmentPreview {...props} />); await screen.findByText(/این نوع فایل پیش‌نمایش ندارد/);
  expect(screen.getByRole('link', { name: 'دانلود' }).getAttribute('download')).toBe('invoice.pdf');
});

it('bounds both PDF canvas dimensions even for extremely narrow and tall pages', async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as CanvasRenderingContext2D);
  pdf.getPage.mockResolvedValue({ getViewport: ({ scale }: { scale: number }) => ({ width: 0.00001 * scale, height: 1e12 * scale }), render: () => ({ promise: Promise.resolve(), cancel: vi.fn() }), cleanup: vi.fn() });
  pdf.getDocument.mockReturnValue({ promise: Promise.resolve({ numPages: 1, getPage: pdf.getPage }), destroy: pdf.destroy });
  vi.mocked(fetch).mockResolvedValue(new Response('%PDF-1.4\n%%EOF', { headers: { 'content-type': 'application/pdf' } }));
  render(<InvoiceAttachmentPreview {...props} />);
  await waitFor(() => expect((document.querySelector('canvas') as HTMLCanvasElement).height).toBe(2000));
  expect((document.querySelector('canvas') as HTMLCanvasElement).width).toBeLessThanOrEqual(1400);
  expect(pdf.getDocument).toHaveBeenCalledWith(expect.objectContaining({ maxImageSize: 16_000_000 }));
});

it('previews files up to 400 KiB and rejects files beyond that limit', async () => {
  vi.mocked(fetch).mockResolvedValueOnce(new Response(new Uint8Array(400 * 1024), { headers: { 'content-type': 'image/png' } }));
  const first = render(<InvoiceAttachmentPreview {...props} />);
  expect(await screen.findByRole('img')).toBeTruthy();
  first.unmount();
  vi.mocked(fetch).mockResolvedValueOnce(new Response(new Uint8Array(400 * 1024 + 1), { headers: { 'content-type': 'image/png' } }));
  render(<InvoiceAttachmentPreview {...props} />);
  await screen.findByText('حجم پیوست بیش از حد مجاز است');
  expect(screen.queryByRole('img')).toBeNull();
});
