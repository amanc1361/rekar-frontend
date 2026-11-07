import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { WebhookSettings } from './WebhookSettings';

const mocks = vi.hoisted(() => ({ create: vi.fn(), remove: vi.fn(), deliveries: vi.fn(), retry: vi.fn() }));
vi.mock('./actions', () => ({
  createWebhookEndpointAction: mocks.create,
  deleteWebhookEndpointAction: mocks.remove,
  webhookDeliveriesAction: mocks.deliveries,
  retryWebhookDeliveryAction: mocks.retry,
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

it('creates a signed webhook and shows its signing secret once', async () => {
  mocks.create.mockResolvedValue({ status: 'success', data: {
    id: 'hook-a', name: 'سایت اصلی', url: 'https://shop.example.com/api/rekar/webhook',
    events: ['product.updated', 'product.deleted', 'store.updated', 'shipping.updated', 'order.created', 'order.updated'],
    signing_secret: 'whsec_example', is_active: true, last_success_at: null, last_failure_at: null,
    consecutive_failures: 0, created_at: '2026-11-06T00:00:00Z',
  } });
  render(<WebhookSettings tenantId="tenant-a" initial={[]} />);
  fireEvent.change(screen.getByLabelText('نام مقصد'), { target: { value: 'سایت اصلی' } });
  fireEvent.change(screen.getByLabelText('نشانی HTTPS مقصد'), { target: { value: 'https://shop.example.com/api/rekar/webhook' } });
  fireEvent.click(screen.getByRole('button', { name: 'ساخت webhook' }));
  await waitFor(() => expect(mocks.create).toHaveBeenCalledWith('tenant-a', expect.objectContaining({
    name: 'سایت اصلی', url: 'https://shop.example.com/api/rekar/webhook',
  })));
  expect(await screen.findByText('whsec_example')).toBeTruthy();
  expect(screen.getByText('Signing secret فقط همین یک‌بار نمایش داده می‌شود.')).toBeTruthy();
});
