import { beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from './route';
import { POST as supplement } from '../supplement/route';

const fetchMock = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', fetchMock);
});

it('rejects uploads without a platform-admin session', async () => {
  const request = new NextRequest('https://rekar.ir/api/platform-admin/tax-catalog/import', {
    method: 'POST',
    body: new FormData(),
  });
  const response = await POST(request);
  expect(response.status).toBe(401);
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each([['import', POST], ['supplement', supplement]] as const)('streams the ZIP to the protected %s endpoint', async (mode, upload) => {
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ success: true, data: { row_count: 2 } }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  }));
  const form = new FormData();
  form.set('file', new File(['zip'], 'official.zip', { type: 'application/zip' }));
  const request = new NextRequest('https://rekar.ir/api/platform-admin/tax-catalog/import', {
    method: 'POST',
    body: form,
    headers: { Cookie: 'pa_token=platform-token', 'Content-Type': 'multipart/form-data; boundary=vitest' },
  });
  const response = await upload(request);
  expect(response.status).toBe(200);
  expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining(`/platform-admin/tax-catalog/${mode}`), expect.objectContaining({
    method: 'POST',
    headers: expect.objectContaining({ Authorization: 'Bearer platform-token' }),
    body: request.body,
  }));
});
