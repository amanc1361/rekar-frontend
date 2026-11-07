import { describe, expect, it } from 'vitest';
import { resolveStorefrontTemplate, STOREFRONT_TEMPLATE_OPTIONS } from './templates';

describe('storefront template registry', () => {
  it('keeps classic as the safe fallback', () => {
    expect(resolveStorefrontTemplate()).toMatchObject({ key: 'classic' });
    expect(resolveStorefrontTemplate('../../custom')).toMatchObject({ key: 'classic' });
  });

  it('contains the templates exposed in settings', () => {
    expect(STOREFRONT_TEMPLATE_OPTIONS.map((item) => item.key)).toEqual([
      'classic',
      'minimal',
      'showcase',
      'sonora',
      'stride',
      'raivaan',
      'taropood',
      'partov',
      'roshan',
      'chaarchob',
    ]);
  });

  it('keeps the supplied sample families visually distinct', () => {
    const dark = resolveStorefrontTemplate('partov', { schema_version: 1, key: 'partov', name: 'پرتو', description: '', version: 1, design: { layout: 'partov', density: 'spacious', radius: 'none', header: 'glass', card: 'bordered', image_ratio: 'portrait', accent_color: '#f0b74a' }, sections: [{ id: 'products', enabled: true, order: 1 }] });
    const warm = resolveStorefrontTemplate('chaarchob', { schema_version: 1, key: 'chaarchob', name: 'چارچوب', description: '', version: 1, design: { layout: 'chaarchob', density: 'spacious', radius: 'md', header: 'solid', card: 'flat', image_ratio: 'landscape', accent_color: '#81593d' }, sections: [{ id: 'products', enabled: true, order: 1 }] });
    expect(dark.shell).toContain('#100e0a');
    expect(warm.shell).toContain('#f7f4ee');
    expect(dark.hero).not.toBe(warm.hero);
  });

  it('resolves a validated imported package without evaluating code', () => {
    const template = resolveStorefrontTemplate('fashion-modern', {
      schema_version: 1, key: 'fashion-modern', name: 'مدرن', description: '', version: 1,
      design: { layout: 'showcase', density: 'spacious', radius: 'xl', header: 'solid', card: 'elevated', image_ratio: 'portrait', accent_color: '#c2410c' },
      sections: [{ id: 'products', enabled: true, order: 2 }, { id: 'search', enabled: true, order: 1 }],
    });
    expect(template).toMatchObject({ key: 'fashion-modern', imageRatio: 'aspect-[4/5]', sections: ['search', 'products'] });
  });
});
