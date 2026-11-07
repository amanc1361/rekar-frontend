import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AccessManager } from './AccessManager';
import type { EffectiveModule } from '@/features/platform-admin/types';

const actions = vi.hoisted(() => ({ set: vi.fn(), clear: vi.fn(), get: vi.fn() }));
vi.mock('@/features/platform-admin/actions', () => ({ setTenantOverrideAction: actions.set, clearTenantOverrideAction: actions.clear, getTenantEntitlementsAction: actions.get }));
const module = (enabled: boolean): EffectiveModule => ({ code: 'SAL', name: 'فروش', enabled, source: 'override', features: [{ feature_code: 'sal.services', name: 'خدمات', enabled: false, source: 'override' }] });
beforeEach(() => { actions.set.mockResolvedValue({ status: 'success' }); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it('uses authoritative feature overrides after switching a module off and back on', async () => {
  actions.get.mockResolvedValueOnce({ status: 'success', data: [module(false)] }).mockResolvedValueOnce({ status: 'success', data: [module(true)] });
  render(<AccessManager tenantId="tenant-a" initial={[module(true)]} />);
  fireEvent.click(screen.getByRole('button', { name: 'زیرمجموعه‌ها' }));
  fireEvent.click(screen.getByRole('switch', { name: 'فروش' }));
  await waitFor(() => {
    expect(actions.get).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('switch', { name: 'فروش' }).getAttribute('aria-checked')).toBe('false');
    expect(screen.getByRole('switch', { name: 'فروش' }).hasAttribute('disabled')).toBe(false);
  }, { timeout: 5000 });
  fireEvent.click(screen.getByRole('switch', { name: 'فروش' }));
  await waitFor(() => expect(screen.getByRole('switch', { name: 'فروش' }).getAttribute('aria-checked')).toBe('true'), { timeout: 5000 });
  expect(screen.getByRole('switch', { name: 'خدمات' }).getAttribute('aria-checked')).toBe('false');
  expect(actions.set.mock.calls).toEqual([['tenant-a', 'SAL', false], ['tenant-a', 'SAL', true]]);
}, 15000);

it('updates switches when renewed subscription data arrives from the server page', () => {
  const { rerender } = render(<AccessManager tenantId="tenant-a" initial={[module(true)]} />);
  rerender(<AccessManager tenantId="tenant-a" initial={[module(false)]} />);
  expect(screen.getByRole('switch', { name: 'فروش' }).getAttribute('aria-checked')).toBe('false');
});
