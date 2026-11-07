import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StorefrontModules } from './StorefrontModules';

describe('StorefrontModules', () => {
  it('renders only the requested slot and escapes package text', () => {
    const html = renderToStaticMarkup(<StorefrontModules slot="before_catalog" modules={[
      { schema_version: 1, key: 'notice', name: 'notice', description: '', version: 1, slot: 'before_catalog', kind: 'announcement', config: { text: '<script>alert(1)</script>', link: '/', background_color: '#111111', text_color: '#ffffff' } },
      { schema_version: 1, key: 'contact', name: 'contact', description: '', version: 1, slot: 'floating', kind: 'contact', config: { label: 'تماس', url: 'tel:02100000000', icon: 'phone' } },
    ]} />);
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('tel:02100000000');
  });
});
