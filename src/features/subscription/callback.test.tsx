import { afterEach, expect, it, vi } from 'vitest';
import CallbackPage from '@/app/(dashboard)/tenants/[tenantId]/subscription/callback/page';
const mocks = vi.hoisted(() => ({ verify: vi.fn(), modules: vi.fn(), redirect: vi.fn((url: string) => { throw new Error(url); }) }));
vi.mock('./actions', () => ({ verifyPaymentAction: mocks.verify, verifyModulePurchaseAction: mocks.modules }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect, useRouter: () => ({}) }));
vi.mock('@/components/layout', () => ({ TenantModulePageContainer: ({ children }: { children: React.ReactNode }) => children }));
afterEach(() => vi.clearAllMocks());

it('uses Zibal trackId and success for plan callbacks, rather than payment status', async () => {
  mocks.verify.mockResolvedValue({ status: 'error', message: 'test response' });
  await CallbackPage({ params: Promise.resolve({ tenantId: 'company' }), searchParams: Promise.resolve({ payment_id: 'payment', trackId: '123456789', success: '1', status: '2' }) });
  expect(mocks.verify).toHaveBeenCalledWith('company', 'payment', '123456789', '1');
});

it('forwards a cancelled Zibal callback without claiming success', async () => {
  mocks.verify.mockResolvedValue({ status: 'error', message: 'cancelled' });
  await CallbackPage({ params: Promise.resolve({ tenantId: 'company' }), searchParams: Promise.resolve({ payment_id: 'payment', trackId: '123456789', success: '0' }) });
  expect(mocks.verify).toHaveBeenCalledWith('company', 'payment', '123456789', '0');
});

it('verifies a Zibal module payment and returns to the activated modules', async () => {
  mocks.modules.mockResolvedValue({ status: 'success', data: { activated: true } });
  await expect(CallbackPage({ params: Promise.resolve({ tenantId: 'company' }), searchParams: Promise.resolve({ payment_id: 'payment', kind: 'modules', trackId: '123456789', success: '1' }) })).rejects.toThrow('/tenants/company/subscription/modules?activated=1');
  expect(mocks.modules).toHaveBeenCalledWith('company', 'payment', '123456789');
});

it('preserves Zarinpal and Parsian callback parameter handling', async () => {
  mocks.verify.mockResolvedValue({ status: 'error', message: 'test response' });
  await CallbackPage({ params: Promise.resolve({ tenantId: 'company' }), searchParams: Promise.resolve({ payment_id: 'payment', Authority: 'authority', Status: 'OK' }) });
  expect(mocks.verify).toHaveBeenLastCalledWith('company', 'payment', 'authority', 'OK');
  await CallbackPage({ params: Promise.resolve({ tenantId: 'company' }), searchParams: Promise.resolve({ payment_id: 'payment', Token: '1234', Status: '0' }) });
  expect(mocks.verify).toHaveBeenLastCalledWith('company', 'payment', '1234', '0');
});
