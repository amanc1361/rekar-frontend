import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';

describe('retail route authentication alongside existing routes', () => {
  it.each(['/retail', '/retail/tenant-a/sales', '/dashboard', '/tenants/tenant-a', '/profile'])('redirects unauthenticated access to %s', async (path) => {
    const response = await proxy(new NextRequest(`http://localhost${path}`));
    const url = new URL(response.headers.get('location')!);
    expect(url.pathname).toBe('/login');
    expect(url.searchParams.get('next')).toBe(path);
  });
  it.each(['rekar_access', 'rekar_refresh'])('permits the server session check when %s exists', async (cookie) => {
    const response = await proxy(new NextRequest('http://localhost/retail', { headers: { cookie: `${cookie}=fixture` } }));
    expect(response.headers.get('location')).toBeNull();
  });
  it('keeps the public shop route public', async () => {
    expect((await proxy(new NextRequest('http://localhost/shop/sample'))).headers.get('location')).toBeNull();
  });
  it('rewrites only a custom domain resolved by the backend', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, data: { kind: 'storefront', subdomain: 'sample' } }), { status: 200 })));
    const response = await proxy(new NextRequest('https://shop.example.com/products/one'));
    expect(response.headers.get('x-middleware-rewrite')).toContain('/shop/sample/products/one');
    vi.unstubAllGlobals();
  });
  it.each(['/robots.txt', '/sitemap.xml'])('rewrites %s to the resolved storefront crawler file', async (path) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, data: { kind: 'storefront', subdomain: 'sample' } }), { status: 200 })));
    const response = await proxy(new NextRequest(`https://shop.example.com${path}`));
    expect(response.headers.get('x-middleware-rewrite')).toContain(`/shop/sample${path}`);
    vi.unstubAllGlobals();
  });
  it('rejects an unverified or unknown custom domain', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: false }), { status: 404 })));
    const response = await proxy(new NextRequest('https://unknown.example.com/'));
    expect(response.status).toBe(404);
    vi.unstubAllGlobals();
  });
});
