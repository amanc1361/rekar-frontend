import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { TaxCatalogManager } from './TaxCatalogManager';

vi.mock('./actions', () => ({ getTaxCatalogStatusAction: vi.fn().mockResolvedValue({ status: 'error' }) }));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it.each(['supplement', 'import'])('submits the selected ZIP using %s mode', async (mode) => {
  const send = vi.fn().mockResolvedValue(Response.json({ success: true, data: { row_count: 3 } }));
  vi.stubGlobal('fetch', send);
  const { container } = render(<TaxCatalogManager initial={{ current_rows: 10, codes: 8, last_import: null }} />);
  if (mode === 'import') fireEvent.change(screen.getByRole('combobox'), { target: { value: mode } });
  const file = new File(['zip'], 'catalog.zip', { type: 'application/zip' });
  fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
  fireEvent.click(screen.getByRole('button', { name: 'ورود کاتالوگ' }));
  await screen.findByText(/۳ ردیف/);
  expect(send).toHaveBeenCalledWith(`/api/platform-admin/tax-catalog/${mode}`, expect.objectContaining({ method: 'POST' }));
  expect(send.mock.calls[0][1].body.get('file')).toBe(file);
});
