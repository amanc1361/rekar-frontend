import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';

describe('retail route authentication alongside existing routes', () => {
  it.each(['/retail', '/retail/tenant-a/sales', '/dashboard', '/tenants/tenant-a', '/profile'])('redirects unauthenticated access to %s', (path) => {
    const response = proxy(new NextRequest(`http://localhost${path}`));
    const url = new URL(response.headers.get('location')!);
    expect(url.pathname).toBe('/login');
    expect(url.searchParams.get('next')).toBe(path);
  });
  it.each(['rekar_access', 'rekar_refresh'])('permits the server session check when %s exists', (cookie) => {
    const response = proxy(new NextRequest('http://localhost/retail', { headers: { cookie: `${cookie}=fixture` } }));
    expect(response.headers.get('location')).toBeNull();
  });
  it('keeps the public shop route public', () => {
    expect(proxy(new NextRequest('http://localhost/shop/sample')).headers.get('location')).toBeNull();
  });
});
