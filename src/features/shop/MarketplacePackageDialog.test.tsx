import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MarketplacePackageDialog } from './MarketplacePackageDialog';

const mocks = vi.hoisted(() => ({ versions: vi.fn() }));
vi.mock('./actions', async (original) => ({ ...(await original<typeof import('./actions')>()), marketplaceCatalogVersionsAction: mocks.versions }));

afterEach(() => { cleanup(); vi.clearAllMocks(); document.body.style.overflow = ''; });

it('shows the gallery, release notes and published marketplace history before activation', async () => {
  mocks.versions.mockResolvedValue({ status: 'success', data: [
    { id: 'v2', revision: 2, published_at: '2026-11-07T00:00:00Z', release_notes: 'نسخه دوم', package: { version: 2 } },
    { id: 'v1', revision: 1, published_at: '2026-11-06T00:00:00Z', release_notes: 'نسخه اولیه', package: { version: 1 } },
  ] });
  const activate = vi.fn();
  const installVersion = vi.fn();
  render(<MarketplacePackageDialog tenantId="tenant-1" kind="templates" item={{
    id: 'template-1', category: 'fashion', tags: ['ویژه'], preview_image_url: 'https://cdn.example/cover.jpg', gallery_image_urls: ['https://cdn.example/detail.jpg'], release_notes: 'بهبود صفحه محصول', published_at: '2026-11-07T00:00:00Z',
    package: { key: 'fashion-pro', name: 'قالب پوشاک', description: 'توضیح کامل قالب', version: 2 },
  }} preview={<div>پیش‌نمایش زنده قالب</div>} installedVersion={2} primaryLabel="فعال‌سازی قالب" onPrimary={activate} onInstallVersion={installVersion} onClose={vi.fn()} />);

  expect(screen.getByRole('dialog', { name: 'جزئیات قالب پوشاک' })).toBeTruthy();
  expect(screen.getAllByRole('img')).toHaveLength(2);
  expect(screen.getByText('بهبود صفحه محصول')).toBeTruthy();
  expect(screen.getByText('پیش‌نمایش زنده قالب')).toBeTruthy();
  expect(await screen.findByText('نسخه اولیه')).toBeTruthy();
  expect(screen.getByText('نسخه نصب‌شده')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'استفاده از این نسخه' }));
  expect(installVersion).toHaveBeenCalledWith('v1');
  fireEvent.click(screen.getByRole('button', { name: 'فعال‌سازی قالب' }));
  expect(activate).toHaveBeenCalledOnce();
});

it('explains missing requirements and blocks incompatible current and historical versions', async () => {
  mocks.versions.mockResolvedValue({ status: 'success', data: [
    { id: 'future', revision: 2, published_at: '2026-11-07T00:00:00Z', release_notes: '', min_engine_version: 2, required_module_keys: [], package: { version: 2 } },
  ] });
  const activate = vi.fn();
  const installVersion = vi.fn();
  render(<MarketplacePackageDialog tenantId="tenant-1" kind="templates" item={{
    id: 'template-1', min_engine_version: 1, required_module_keys: ['product-filter'], compatible: false,
    compatibility_message: 'ابتدا ماژول‌های پیش‌نیاز را فعال کنید', missing_dependencies: ['product-filter'],
    package: { key: 'fashion-pro', name: 'قالب پوشاک', description: '', version: 2 },
  }} preview={<div />} primaryLabel="فعال‌سازی قالب" primaryDisabled onPrimary={activate} onInstallVersion={installVersion} onClose={vi.fn()} />);

  expect(screen.getByText('این بسته اکنون قابل نصب نیست.')).toBeTruthy();
  expect(screen.getAllByText('product-filter').length).toBeGreaterThan(0);
  expect((screen.getByRole('button', { name: 'فعال‌سازی قالب' }) as HTMLButtonElement).disabled).toBe(true);
  expect(await screen.findByText('با نسخه فعلی موتور سازگار نیست.')).toBeTruthy();
  expect((screen.getByRole('button', { name: 'استفاده از این نسخه' }) as HTMLButtonElement).disabled).toBe(true);
});
