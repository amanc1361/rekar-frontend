'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { todayIsoDate } from '@/lib/utils/jalali';
import { createVoucherAction, listChequesAction, updateVoucherAction } from '../core/actions';
import { METHOD_LABEL, METHODS, VOUCHER_LABEL, type Cheque, type ChequeInput, type Method, type PartyRef, type Voucher, type VoucherKind } from '../core/types';
import { AccountSelect, AmountInput, BalanceText, money, PartyPicker } from '../core/ui';

type Line = { key: number; method: Method; cash_account_id: string | null; amount: string; reference: string; line_date: string; description: string;
  cheque: ChequeInput; cheque_id: string | null };

const emptyCheque = (): ChequeInput => ({ cheque_number: '', sayad_id: '', issue_date: '', due_date: '', bank_name: '', branch_name: '', account_number: '', drawer_name: '', phone: '', description: '' });
let seq = 0;
const newLine = (method: Method): Line => ({ key: ++seq, method, cash_account_id: null, amount: '', reference: '', line_date: '', description: '', cheque: emptyCheque(), cheque_id: null });

/** فرم قبض دریافت/پرداخت چندروشی (اختیاری: طرف حساب و مبلغ پیش‌فرض، مثلاً از «ثبت و تسویه»ی فاکتور) */
export function VoucherForm({ tenantId, kind, initialPartyId, initialAmount, note, voucher }: {
  tenantId: string; kind: VoucherKind; initialPartyId?: string; initialAmount?: string; note?: string; voucher?: Voucher;
}) {
  const router = useRouter();
  const methods = Object.keys(METHODS[kind]) as Method[];
  const [party, setParty] = useState<PartyRef | null>(null);
  const [partyId, setPartyId] = useState<string | null>(voucher?.party_id ?? initialPartyId ?? null);
  const [date, setDate] = useState(voucher?.voucher_date.slice(0, 10) ?? todayIsoDate());
  const [description, setDescription] = useState(voucher?.description ?? note ?? '');
  const [lines, setLines] = useState<Line[]>(() => voucher?.lines?.length ? voucher.lines.map((l) => ({
    ...newLine(l.method), cash_account_id: l.cash_account_id, amount: l.amount, reference: l.reference,
    line_date: l.line_date?.slice(0, 10) ?? '', description: l.description, cheque_id: l.cheque_id,
    cheque: { cheque_number: l.cheque_number, sayad_id: l.sayad_id, issue_date: l.cheque_issue_date?.slice(0, 10) ?? '',
      due_date: l.cheque_due_date?.slice(0, 10) ?? '', bank_name: l.cheque_bank, branch_name: l.cheque_branch_name,
      account_number: l.cheque_account_number, drawer_name: l.cheque_drawer_name, phone: l.cheque_phone, description: l.cheque_description },
  })) : [{ ...newLine(methods[0]), amount: initialAmount ?? '' }]);
  const [onHand, setOnHand] = useState<Cheque[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [requestId] = useState(() => crypto.randomUUID());
  const [pending, start] = useTransition();

  useEffect(() => {
    if (kind !== 'payment') return;
    listChequesAction('received', tenantId, { page: 1, pageSize: 500, sort: 'due_date', dir: 'asc', filters: { 'status.in': 'on_hand' } })
      .then((r) => 'items' in r && setOnHand(r.items));
  }, [kind, tenantId]);

  const total = useMemo(() => lines.reduce((s, l) => s + (Number(l.amount) || 0), 0), [lines]);
  const set = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const setCheque = (key: number, patch: Partial<ChequeInput>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, cheque: { ...l.cheque, ...patch } } : l)));
  const spentIds = new Set(lines.filter((l) => l.method === 'cheque_spend' && l.cheque_id).map((l) => l.cheque_id));
  const balanceAfter = party ? Number(party.balance) + (kind === 'receipt' ? -total : total) : 0;

  const submit = () => start(async () => {
    setError(null);
    if (!partyId) return setError('طرف حساب را انتخاب کنید');
    const input = {
      client_request_id: voucher ? undefined : requestId, version: voucher?.version, voucher_date: date, party_id: partyId, description,
      allocations: voucher?.allocations?.map((a) => ({ invoice_id: a.invoice_id, amount: a.amount })),
      lines: lines.map((l) => ({
        method: l.method, amount: l.amount || '0', reference: l.reference, line_date: l.line_date, description: l.description,
        cash_account_id: METHODS[kind][l.method] ? l.cash_account_id : null,
        cheque: l.method === 'cheque_in' || l.method === 'cheque_out' ? l.cheque : undefined,
        cheque_id: l.method === 'cheque_spend' ? l.cheque_id : null,
      })),
    };
    const r = voucher ? await updateVoucherAction(kind, tenantId, voucher.id, input) : await createVoucherAction(kind, tenantId, input);
    if (r.status === 'error') return setError(r.message);
    router.push(`/tenants/${tenantId}/treasury/vouchers/${kind}/${r.data.id}`);
  });

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-lg border border-[var(--border-primary)] p-4 md:grid-cols-4">
        <FormField label="طرف حساب" htmlFor="v_party" required className="md:col-span-2">
          <PartyPicker id="v_party" tenantId={tenantId} value={partyId} onChange={(p) => { setParty(p); setPartyId(p?.id ?? null); }} />
        </FormField>
        <FormField label={`تاریخ ${VOUCHER_LABEL[kind]}`} htmlFor="v_date" required>
          <JalaliDateInput id="v_date" value={date} onChange={setDate} />
        </FormField>
        <FormField label="شرح" htmlFor="v_desc"><Input id="v_desc" value={description} onChange={(e) => setDescription(e.target.value)} /></FormField>
        {party && (
          <div className="flex flex-wrap gap-x-6 gap-y-1 rounded-md bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-secondary)] md:col-span-4">
            <span>کد: <b className="text-[var(--text-primary)]">{party.code}</b></span>
            {party.mobile && <span dir="ltr">{party.mobile}</span>}
            <span>مانده‌ی فعلی: <b><BalanceText value={party.balance} /></b></span>
            <span>مانده پس از این قبض: <b><BalanceText value={balanceAfter} /></b></span>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {lines.map((l, i) => {
          const accKind = METHODS[kind][l.method];
          const isCheque = l.method === 'cheque_in' || l.method === 'cheque_out';
          const originalLine = voucher?.lines?.[i];
          const originalSpent = originalLine?.method === 'cheque_spend' ? originalLine : null;
          return (
            <div key={l.key} className="rounded-lg border border-[var(--border-primary)] p-3">
              <div className="grid items-end gap-3 md:grid-cols-12">
                <FormField label={`ردیف ${(i + 1).toLocaleString('fa-IR')} — روش`} htmlFor={`m_${l.key}`} className="md:col-span-2">
                  <select id={`m_${l.key}`} value={l.method} onChange={(e) => set(l.key, { method: e.target.value as Method, cash_account_id: null, cheque_id: null })}
                    className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm">
                    {methods.map((m) => <option key={m} value={m}>{METHOD_LABEL[m]}</option>)}
                  </select>
                </FormField>
                {accKind && (
                  <FormField label={l.method === 'cheque_out' ? 'حساب بانکی صدور چک' : 'حساب'} htmlFor={`a_${l.key}`} className="md:col-span-3">
                    <AccountSelect id={`a_${l.key}`} tenantId={tenantId} kinds={[accKind]} showBalance={false} value={l.cash_account_id} onChange={(id) => set(l.key, { cash_account_id: id })} />
                  </FormField>
                )}
                {l.method === 'cheque_spend' && (
                  <FormField label="چک دریافتیِ نزد صندوق" htmlFor={`c_${l.key}`} className="md:col-span-5">
                    <select id={`c_${l.key}`} value={l.cheque_id ?? ''}
                      onChange={(e) => {
                        const selected = e.target.value;
                        if (originalSpent?.cheque_id === selected) {
                          set(l.key, { cheque_id: selected, amount: originalSpent.amount });
                          return;
                        }
                        const c = onHand.find((x) => x.id === selected);
                        set(l.key, { cheque_id: c?.id ?? null, amount: c ? String(Math.round(Number(c.amount))) : '' });
                      }}
                      className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm">
                      <option value="">{onHand.length ? 'انتخاب چک' : 'چکی نزد صندوق نیست'}</option>
                      {originalSpent?.cheque_id && !onHand.some((c) => c.id === originalSpent.cheque_id) &&
                        <option value={originalSpent.cheque_id}>{originalSpent.cheque_number} — چک این قبض — {money(originalSpent.amount)}</option>}
                      {onHand.filter((c) => c.party_id !== partyId && (c.id === l.cheque_id || !spentIds.has(c.id))).map((c) => (
                        <option key={c.id} value={c.id}>{c.cheque_number} — {c.party_name} — {money(c.amount)} — سررسید {new Date(c.due_date).toLocaleDateString('fa-IR')}</option>
                      ))}
                    </select>
                  </FormField>
                )}
                <FormField label="مبلغ (ریال)" htmlFor={`am_${l.key}`} className="md:col-span-2">
                  <AmountInput id={`am_${l.key}`} value={l.amount} disabled={l.method === 'cheque_spend'} onChange={(v) => set(l.key, { amount: v })} />
                </FormField>
                {!isCheque && l.method !== 'cheque_spend' && (<>
                  <FormField label="شماره پیگیری" htmlFor={`r_${l.key}`} className="md:col-span-2">
                    <Input id={`r_${l.key}`} dir="ltr" value={l.reference} onChange={(e) => set(l.key, { reference: e.target.value })} />
                  </FormField>
                  <FormField label="تاریخ (اختیاری)" htmlFor={`d_${l.key}`} className="md:col-span-2">
                    <JalaliDateInput id={`d_${l.key}`} value={l.line_date} onChange={(v) => set(l.key, { line_date: v })} />
                  </FormField>
                </>)}
                <div className="flex justify-end md:col-span-1">
                  {lines.length > 1 && (
                    <button type="button" aria-label="حذف ردیف" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
                      className="rounded p-2 text-[var(--danger)] hover:bg-[var(--bg-secondary)]"><Trash2 size={16} /></button>
                  )}
                </div>
              </div>
              {isCheque && (
                <div className="mt-3 grid gap-3 border-t border-dashed border-[var(--border-primary)] pt-3 md:grid-cols-6">
                  <FormField label="شماره چک" htmlFor={`cn_${l.key}`} required><Input id={`cn_${l.key}`} dir="ltr" value={l.cheque.cheque_number} onChange={(e) => setCheque(l.key, { cheque_number: e.target.value })} /></FormField>
                  <FormField label="شناسه‌ی صیادی" htmlFor={`cs_${l.key}`}><Input id={`cs_${l.key}`} dir="ltr" maxLength={16} value={l.cheque.sayad_id} onChange={(e) => setCheque(l.key, { sayad_id: e.target.value })} /></FormField>
                  <FormField label="سررسید" htmlFor={`cd_${l.key}`} required><JalaliDateInput id={`cd_${l.key}`} value={l.cheque.due_date} onChange={(v) => setCheque(l.key, { due_date: v })} /></FormField>
                  <FormField label="تاریخ صدور" htmlFor={`ci_${l.key}`}><JalaliDateInput id={`ci_${l.key}`} value={l.cheque.issue_date} onChange={(v) => setCheque(l.key, { issue_date: v })} /></FormField>
                  {l.method === 'cheque_in' && (<>
                    <FormField label="بانک" htmlFor={`cb_${l.key}`}><Input id={`cb_${l.key}`} value={l.cheque.bank_name} onChange={(e) => setCheque(l.key, { bank_name: e.target.value })} /></FormField>
                    <FormField label="شعبه" htmlFor={`cbr_${l.key}`}><Input id={`cbr_${l.key}`} value={l.cheque.branch_name} onChange={(e) => setCheque(l.key, { branch_name: e.target.value })} /></FormField>
                    <FormField label="شماره حساب" htmlFor={`ca_${l.key}`}><Input id={`ca_${l.key}`} dir="ltr" value={l.cheque.account_number} onChange={(e) => setCheque(l.key, { account_number: e.target.value })} /></FormField>
                    <FormField label="صاحب حساب / صادرکننده" htmlFor={`cw_${l.key}`}><Input id={`cw_${l.key}`} value={l.cheque.drawer_name} onChange={(e) => setCheque(l.key, { drawer_name: e.target.value })} /></FormField>
                    <FormField label="تلفن (یادآوری سررسید)" htmlFor={`cp_${l.key}`}><Input id={`cp_${l.key}`} dir="ltr" value={l.cheque.phone} onChange={(e) => setCheque(l.key, { phone: e.target.value })} /></FormField>
                  </>)}
                  <FormField label="توضیحات چک" htmlFor={`ct_${l.key}`} className="md:col-span-2"><Input id={`ct_${l.key}`} value={l.cheque.description} onChange={(e) => setCheque(l.key, { description: e.target.value })} /></FormField>
                </div>
              )}
            </div>
          );
        })}
        <div className="flex flex-wrap gap-2">
          {methods.map((m) => (
            <Button key={m} variant="outline" size="sm" iconStart={<Plus size={13} />} onClick={() => setLines((ls) => [...ls, newLine(m)])}>{METHOD_LABEL[m]}</Button>
          ))}
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-4 py-3">
        <div className="text-sm">جمع {VOUCHER_LABEL[kind]}: <b className="text-lg">{money(total)}</b> ریال</div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => router.back()} disabled={pending}>انصراف</Button>
          <Button variant="primary" onClick={submit} loading={pending} disabled={!partyId || total <= 0}>{voucher ? 'ذخیره تغییرات' : `ثبت ${VOUCHER_LABEL[kind]}`}</Button>
        </div>
      </div>
    </div>
  );
}
