import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { StorefrontLibraryManager } from './StorefrontLibraryManager';
import type { CatalogItem } from '@/features/platform-admin/storefront-library/types';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('@/features/platform-admin/storefront-library/actions', () => ({
  archiveCatalogPackageAction: vi.fn(),
  discardCatalogDraftAction: vi.fn(),
  listCatalogVersionsAction: vi.fn(),
  publishCatalogPackageAction: vi.fn(),
  restoreCatalogVersionAction: vi.fn(),
  saveCatalogPackageAction: vi.fn(),
}));
vi.mock('./CatalogPackageBuilder', () => ({ CatalogPackageBuilder: () => <div /> }));

afterEach(cleanup);

it('explains and disables archiving a central module required by published packages', () => {
  const module: CatalogItem = {
    id: 'module-1', status: 'published', category: 'marketing', tags: [], preview_image_url: '', gallery_image_urls: [],
    release_notes: '', min_engine_version: 1, required_module_keys: [], required_by: ['قالب «پوشاک»', 'ماژول «فیلتر»'],
    featured: false, has_draft: false,
    package: { schema_version: 1, key: 'catalog-banner', name: 'بنر مرکزی', version: 1 },
  };

  render(<StorefrontLibraryManager initial={{ templates: [], modules: [module] }} />);
  fireEvent.click(screen.getByRole('button', { name: 'ماژول‌ها' }));

  expect(screen.getByText('پیش‌نیاز قالب «پوشاک» و ماژول «فیلتر»')).toBeTruthy();
  const archive = screen.getByRole('button', { name: 'آرشیو' }) as HTMLButtonElement;
  expect(archive.disabled).toBe(true);
  expect(archive.getAttribute('title')).toBe('ابتدا قالب «پوشاک» و ماژول «فیلتر» را تغییر دهید یا آرشیو کنید');
});

it('shows the central marketplace audit trail with admin and package details', () => {
  render(<StorefrontLibraryManager initial={{ templates: [], modules: [], audit_events: [{
    id: 'audit-1', admin_id: 'admin-1', admin_name: 'مدیر پشتیبانی', action: 'published', item_kind: 'templates',
    item_id: 'template-1', package_key: 'fashion-modern', package_name: 'مدرن پوشاک', package_version: 3,
    details: {}, created_at: '2026-11-07T10:30:00Z',
  }] }} />);

  expect(screen.getByText('مدیر پشتیبانی')).toBeTruthy();
  expect(screen.getByText('نسخه را منتشر کرد')).toBeTruthy();
  expect(screen.getByText('«مدرن پوشاک»')).toBeTruthy();
  expect(screen.getByText('fashion-modern')).toBeTruthy();
});
