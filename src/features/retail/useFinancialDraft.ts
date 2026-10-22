'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { FinancialResult } from './finance';
import {
  completeFinancialDraftAction, deleteFinancialDraftAction, loadFinancialDraftAction, saveFinancialDraftAction,
  type FinancialOperation, type PersistedFinancialDraft,
} from './financial-actions';

export type FinancialRecord<T> = { version: 1; input: T; summary: string; uncertain: boolean; successHref?: string };
type Parser<T> = { safeParse: (value: unknown) => { success: true; data: T } | { success: false; error: { issues: { message: string }[] } } };
export const financialStorageKey = (tenantId: string, userId: string, operation: string) => `rekar.retail.finance.v1.${tenantId}.${userId}.${operation}`;

/** One immutable operation per user/company/type, persisted on the server before submission. */
export function useFinancialDraft<T extends { clientRequestId: string }, R>({ tenantId, userId, operation, schema, send, destination }: {
  tenantId: string; userId: string; operation: FinancialOperation; schema: Parser<T>; send: (input: T) => Promise<FinancialResult<R>>; destination: (result: R) => string;
}) {
  const router = useRouter(); const storageKey = financialStorageKey(tenantId, userId, operation);
  const [record, setRecord] = useState<FinancialRecord<T> | null>(null); const current = useRef<FinancialRecord<T> | null>(null);
  const [ready, setReady] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const lock = useRef(false);

  const validHref = (href?: string) => !href || href.startsWith(`/retail/${tenantId}/`);
  const parseServer = (draft: PersistedFinancialDraft): FinancialRecord<T> | null => {
    const parsed = schema.safeParse(draft.payload);
    if (!parsed.success || typeof draft.summary !== 'string' || !validHref(draft.success_href)) return null;
    return { version: 1, input: parsed.data, summary: draft.summary, uncertain: draft.status !== 'completed', successHref: draft.success_href || undefined };
  };
  const parseLocal = (): FinancialRecord<T> | null => {
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const saved = JSON.parse(raw); const input = schema.safeParse(saved.input);
    if (saved.version !== 1 || !input.success || typeof saved.summary !== 'string' || !validHref(saved.successHref)) throw new Error('invalid saved operation');
    return { version: 1, input: input.data, summary: saved.summary, uncertain: !!saved.uncertain, successHref: saved.successHref };
  };
  const remember = (value: FinancialRecord<T>) => {
    sessionStorage.setItem(storageKey, JSON.stringify(value)); current.current = value; setRecord(value);
  };
  const forget = () => { sessionStorage.removeItem(storageKey); current.current = null; setRecord(null); };

  useEffect(() => {
    let active = true;
    current.current = null; setRecord(null); setReady(false); setError('');
    void (async () => {
      let local: FinancialRecord<T> | null = null;
      try { local = parseLocal(); }
      catch { if (active) setError('اطلاعات پیگیری ذخیره‌شده در مرورگر معتبر نیست. نسخه سرور بررسی می‌شود.'); }
      const loaded = await loadFinancialDraftAction(tenantId, operation);
      if (!active) return;
      if (loaded.status === 'error') {
        if (local) { current.current = local; setRecord(local); }
        setError('بازیابی رکورد پیگیری از سرور ممکن نشد. تا برقراری ارتباط، ثبت جدید انجام نمی‌شود.'); setReady(true); return;
      }
      if (loaded.data.draft) {
        const restored = parseServer(loaded.data.draft);
        if (!restored) { setError('رکورد پیگیری سرور نامعتبر است؛ با پشتیبانی تماس بگیرید.'); return; }
        try { remember(restored); } catch { current.current = restored; setRecord(restored); }
        setReady(true); return;
      }
      // Migrate a record created by the browser-only version without changing its request ID or payload.
      if (local) {
        const saved = await saveFinancialDraftAction(tenantId, operation, local.input, local.summary);
        if (!active) return;
        if (saved.status === 'error') { current.current = local; setRecord(local); setError(saved.message); setReady(true); return; }
        let restored = parseServer(saved.data);
        if (!restored) { setError('رکورد پیگیری سرور نامعتبر است.'); return; }
        if (local.successHref) {
          const completed = await completeFinancialDraftAction(tenantId, operation, local.input.clientRequestId, local.successHref);
          if (completed.status === 'success') restored = parseServer(completed.data) ?? restored;
        }
        try { remember(restored); } catch { current.current = restored; setRecord(restored); }
      }
      setReady(true);
    })();
    return () => { active = false; };
  }, [storageKey, tenantId, operation, schema]);

  const ensureDurable = async (value: FinancialRecord<T>) => {
    const saved = await saveFinancialDraftAction(tenantId, operation, value.input, value.summary);
    if (saved.status === 'error') { setError(saved.message); return null; }
    const durable = parseServer(saved.data);
    if (!durable) { setError('رکورد پیگیری سرور نامعتبر است.'); return null; }
    const exact = saved.data.client_request_id === value.input.clientRequestId;
    const retained = exact ? { ...durable, uncertain: value.uncertain } : { ...durable, uncertain: true };
    try { remember(retained); } catch { current.current = retained; setRecord(retained); }
    return retained;
  };

  const execute = async (value: FinancialRecord<T>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const durable = await ensureDurable(value);
      if (!durable) return;
      const result = await send(durable.input);
      if (result.status === 'error') {
        setError(result.message);
        if (result.uncertain || durable.uncertain) {
          const retained = { ...durable, uncertain: true }; current.current = retained; setRecord(retained);
          try { sessionStorage.setItem(storageKey, JSON.stringify(retained)); } catch { /* server remains authoritative */ }
        } else {
          const removed = await deleteFinancialDraftAction(tenantId, operation, durable.input.clientRequestId);
          if (removed.status === 'error') setError(`${result.message} — ${removed.message}`); else forget();
        }
        return;
      }
      const href = destination(result.data); const done = { ...durable, uncertain: false, successHref: href };
      current.current = done; setRecord(done);
      try { sessionStorage.setItem(storageKey, JSON.stringify(done)); } catch { /* server completion is attempted below */ }
      const marked = await completeFinancialDraftAction(tenantId, operation, durable.input.clientRequestId, href);
      if (marked.status === 'error') setError('مدرک ثبت شد، اما ثبت نتیجه در رکورد پیگیری کامل نشد. در مراجعه بعدی همان درخواست را پیگیری کنید.');
      router.push(href); router.refresh();
    } catch {
      const retained = { ...value, uncertain: true }; current.current = retained; setRecord(retained);
      try { sessionStorage.setItem(storageKey, JSON.stringify(retained)); } catch { /* server copy is authoritative */ }
      setError('پاسخ ثبت مشخص نیست. برای پیگیری، همان درخواست قبلی را دوباره بررسی کنید.');
    } finally { lock.current = false; setBusy(false); }
  };

  const start = async (input: Omit<T, 'clientRequestId'>, summary: string) => {
    if (!ready || current.current || lock.current) return;
    const parsed = schema.safeParse({ ...input, clientRequestId: crypto.randomUUID() });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    const value: FinancialRecord<T> = { version: 1, input: parsed.data, summary, uncertain: false };
    try { remember(value); } catch { current.current = value; setRecord(value); }
    await execute(value);
  };
  const retry = () => { if (current.current && !current.current.successHref) void execute(current.current); };
  const newDocument = async () => {
    const value = current.current;
    if (!value?.successHref || busy || lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const marked = await completeFinancialDraftAction(tenantId, operation, value.input.clientRequestId, value.successHref);
      if (marked.status === 'error') { setError(marked.message); return; }
      const removed = await deleteFinancialDraftAction(tenantId, operation, value.input.clientRequestId);
      if (removed.status === 'error') { setError(removed.message); return; }
      forget();
    } finally { lock.current = false; setBusy(false); }
  };
  return { ready, busy, error, record, start, retry, newDocument, locked: !ready || busy || !!record };
}
