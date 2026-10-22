import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useFinancialDraft, financialStorageKey } from './useFinancialDraft';
import { voucherSchema } from './finance';
import { ids } from './catalog.fixtures';
const mocks = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn(), send: vi.fn(), load: vi.fn(), save: vi.fn(), complete: vi.fn(), remove: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }) }));
vi.mock('./financial-actions', () => ({
  loadFinancialDraftAction: mocks.load, saveFinancialDraftAction: mocks.save,
  completeFinancialDraftAction: mocks.complete, deleteFinancialDraftAction: mocks.remove,
}));
const key = financialStorageKey('tenant-a', 'user-a', 'receipt');
const input = { date: '2026-10-21', partyId: ids.product, description: 'original', lines: [{ method: 'cash' as const, accountId: ids.warehouse, amount: '100', reference: '' }] };
function Harness({ amount = '100', tenantId = 'tenant-a' }: { amount?: string; tenantId?: string }) {
  const state = useFinancialDraft({ tenantId, userId: 'user-a', operation: 'receipt', schema: voucherSchema, send: mocks.send,
    destination: (result: { id: string }) => `/retail/${tenantId}/receipts/${result.id}` });
  return <><button onClick={() => void state.start({ ...input, lines: [{ ...input.lines[0], amount }] }, 'original summary')}>start</button>
    <button onClick={state.retry}>retry</button><button onClick={state.newDocument}>new</button><p>{state.ready ? 'ready' : 'blocked'}</p>
    <p>{state.locked ? 'locked' : 'editable'}</p><p>{state.record?.input.clientRequestId}</p><p>{state.record?.summary}</p><p>{state.error}</p></>;
}
beforeEach(() => {
  vi.resetAllMocks(); sessionStorage.clear();
  mocks.load.mockResolvedValue({ status: 'success', data: { draft: null } });
  mocks.save.mockImplementation((_tenant: string, operation: string, payload: typeof input & { clientRequestId: string }, summary: string) => Promise.resolve({ status: 'success', data: {
    operation, client_request_id: payload.clientRequestId, payload, summary, status: 'pending', updated_at: '2026-10-22T00:00:00Z',
  } }));
  mocks.complete.mockImplementation((_tenant: string, operation: string, request: string, href: string) => Promise.resolve({ status: 'success', data: {
    operation, client_request_id: request, payload: { ...input, clientRequestId: request }, summary: 'original summary', status: 'completed', success_href: href, updated_at: '2026-10-22T00:00:00Z',
  } }));
  mocks.remove.mockResolvedValue({ status: 'success' });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('saves the request before sending and blocks a concurrent second submit', async () => {
  let finish!: (value: unknown) => void; mocks.send.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  render(<Harness />); await screen.findByText('ready');
  fireEvent.click(screen.getByText('start')); fireEvent.click(screen.getByText('start'));
  await waitFor(() => expect(mocks.send).toHaveBeenCalledTimes(1));
  expect(JSON.parse(sessionStorage.getItem(key)!).input).toEqual(mocks.send.mock.calls[0][0]);
  await act(async () => finish({ status: 'success', data: { id: ids.type } }));
  expect(mocks.push).toHaveBeenCalledWith(`/retail/tenant-a/receipts/${ids.type}`);
});
it('recovers the exact immutable request after remount even if the current form amounts change', async () => {
  mocks.send.mockRejectedValueOnce(new Error('response lost')).mockResolvedValueOnce({ status: 'success', data: { id: ids.type } });
  const first = render(<Harness />); await screen.findByText('ready'); fireEvent.click(screen.getByText('start'));
  await screen.findByText(/پاسخ ثبت مشخص نیست/); const sent = mocks.send.mock.calls[0][0]; first.unmount();
  render(<Harness amount="900" />); await screen.findByText('ready'); fireEvent.click(screen.getByText('start')); expect(mocks.send).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText('retry')); await waitFor(() => expect(mocks.push).toHaveBeenCalled());
  expect(mocks.send.mock.calls[1][0]).toEqual(sent);
});
it('keeps an already uncertain operation even if a later attempt receives a rejection', async () => {
  mocks.send.mockResolvedValueOnce({ status: 'error', message: 'lost', uncertain: true }).mockResolvedValueOnce({ status: 'error', message: 'permission changed', uncertain: false });
  render(<Harness />); await screen.findByText('ready'); fireEvent.click(screen.getByText('start')); await screen.findByText('lost');
  fireEvent.click(screen.getByText('retry')); await screen.findByText('permission changed');
  expect(sessionStorage.getItem(key)).not.toBeNull(); expect(screen.getByText('locked')).toBeTruthy();
});
it('allows edits and a new request after a definitive first rejection', async () => {
  mocks.send.mockResolvedValue({ status: 'error', message: 'invalid amount', uncertain: false });
  render(<Harness />); await screen.findByText('ready'); fireEvent.click(screen.getByText('start')); await screen.findByText('invalid amount');
  expect(sessionStorage.getItem(key)).toBeNull(); expect(screen.getByText('editable')).toBeTruthy();
  fireEvent.click(screen.getByText('start')); await waitFor(() => expect(mocks.send).toHaveBeenCalledTimes(2));
  expect(mocks.send.mock.calls[0][0].clientRequestId).not.toBe(mocks.send.mock.calls[1][0].clientRequestId);
});
it('continues safely when browser storage fails because the server copy is durable', async () => {
  mocks.send.mockResolvedValue({ status: 'success', data: { id: ids.type } });
  render(<Harness />); await screen.findByText('ready'); vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
  fireEvent.click(screen.getByText('start')); await waitFor(() => expect(mocks.send).toHaveBeenCalledTimes(1));
  expect(mocks.save).toHaveBeenCalledTimes(1); expect(mocks.complete).toHaveBeenCalledTimes(1);
});
it('keeps pending operations isolated by company, user and operation', () => {
  expect(key).not.toBe(financialStorageKey('tenant-b', 'user-a', 'receipt'));
  expect(key).not.toBe(financialStorageKey('tenant-a', 'user-b', 'receipt'));
  expect(key).not.toBe(financialStorageKey('tenant-a', 'user-a', 'payment'));
});
it('requires an explicit new-document action after a recovered successful operation', async () => {
  sessionStorage.setItem(key, JSON.stringify({ version: 1, input: { ...input, clientRequestId: ids.type }, summary: 'saved', successHref: `/retail/tenant-a/receipts/${ids.type}` }));
  render(<Harness />); await screen.findByText('ready'); fireEvent.click(screen.getByText('start')); expect(mocks.send).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('new'));
  await waitFor(() => expect(sessionStorage.getItem(key)).toBeNull());
  expect(screen.getByText('editable')).toBeTruthy();
});
it('does not carry a pending record into another company when props change', async () => {
  sessionStorage.setItem(key, JSON.stringify({ version: 1, input: { ...input, clientRequestId: ids.type }, summary: 'saved' }));
  const view = render(<Harness />); await screen.findByText('ready'); expect(screen.getByText('locked')).toBeTruthy();
  view.rerender(<Harness tenantId="tenant-b" />); await screen.findByText('editable');
  fireEvent.click(screen.getByText('retry')); expect(mocks.send).not.toHaveBeenCalled(); expect(sessionStorage.getItem(key)).not.toBeNull();
});
it('restores a pending operation from the server without browser storage', async () => {
  const request = ids.type;
  mocks.load.mockResolvedValue({ status: 'success', data: { draft: { operation: 'receipt', client_request_id: request,
    payload: { ...input, clientRequestId: request }, summary: 'server summary', status: 'pending', updated_at: '2026-10-22T00:00:00Z' } } });
  mocks.send.mockResolvedValue({ status: 'success', data: { id: ids.list } });
  render(<Harness />); await screen.findByText('server summary'); expect(screen.getByText('locked')).toBeTruthy();
  fireEvent.click(screen.getByText('retry')); await waitFor(() => expect(mocks.send).toHaveBeenCalledWith(expect.objectContaining({ clientRequestId: request })));
});
