'use client';

import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { useState, useTransition, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FileText, ArrowRight, Save, Plus, Trash2, Info, ClipboardPaste, Upload } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { parseJalaliInput, jalaliToIso } from '@/lib/utils/jalali';
import { createBankStatementAction } from '@/features/accounting/actions';
import type {
  BankAccount, BankTransactionInput, CreateStatementRequest,
} from '@/features/accounting/api';

type Props = {
  tenantId: string;
  bankAccounts: BankAccount[];
  defaultBankAccountId?: string;
};

type EditableTx = BankTransactionInput & { _key: string };

const newTx = (): EditableTx => ({
  _key: crypto.randomUUID(),
  transaction_date: new Date().toISOString().slice(0, 10),
  debit_amount: '0',
  credit_amount: '0',
  description: '',
  reference_number: '',
  counterparty: '',
});

export function NewStatementClient({
  tenantId, bankAccounts, defaultBankAccountId,
}: Props) {
  const router = useRouter();

  const [bankAccountId, setBankAccountId] = useState(
    defaultBankAccountId || bankAccounts[0]?.id || '',
  );
  const [periodStart, setPeriodStart] = useState(() => {
    const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10);
  });
  const [periodEnd, setPeriodEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [openingBalance, setOpeningBalance] = useState('0');
  const [closingBalance, setClosingBalance] = useState('0');
  const [notes, setNotes] = useState('');
  const [transactions, setTransactions] = useState<EditableTx[]>([newTx()]);
  const [showCsvPaste, setShowCsvPaste] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvError, setCsvError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [success, setSuccess] = useState<{ id: string; count: number } | null>(null);

  const selectedAccount = bankAccounts.find((a) => a.id === bankAccountId);

  // محاسبه مجموع
  const totals = useMemo(() => {
    let debit = 0, credit = 0;
    transactions.forEach((t) => {
      debit += parseFloat(t.debit_amount) || 0;
      credit += parseFloat(t.credit_amount) || 0;
    });
    return { debit, credit, net: credit - debit };
  }, [transactions]);

  // مانده محاسبه‌شده
  const calculatedClosing = useMemo(() => {
    return (parseFloat(openingBalance) || 0) + totals.net;
  }, [openingBalance, totals]);

  const updateTx = (key: string, field: keyof BankTransactionInput, value: string) => {
    setTransactions((cur) =>
      cur.map((t) => (t._key === key ? { ...t, [field]: value } : t)),
    );
  };

  const addRow = () => {
    setTransactions((cur) => [...cur, newTx()]);
  };

  const removeRow = (key: string) => {
    setTransactions((cur) => (cur.length === 1 ? cur : cur.filter((t) => t._key !== key)));
  };

  // نرمال‌سازی تاریخ: شمسی یا میلادی → ISO میلادی
  const normalizeDate = (raw: string): string | null => {
    let s = (raw || '').trim().replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
    if (!s) return null;
    // فرمت با / یا - یا .
    const m = s.match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/);
    if (!m) return null;
    const year = parseInt(m[1], 10);
    // شمسی (سال < ۱۵۰۰) → تبدیل به میلادی
    if (year < 1500) {
      const jd = parseJalaliInput(`${m[1]}/${m[2].padStart(2, '0')}/${m[3].padStart(2, '0')}`);
      if (!jd) return null;
      return jalaliToIso(jd);
    }
    // میلادی
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  };

  const cleanNumber = (s: string) =>
    (s || '').replace(/[,،\s﷼ریال]/g, '').replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))) || '0';

  // تبدیل آرایه‌ی ردیف‌ها (هر ردیف آرایه‌ای از ستون) به تراکنش
  const rowsToTx = (rows: string[][]): { txs: EditableTx[]; error: string | null } => {
    const parsed: EditableTx[] = [];
    for (let i = 0; i < rows.length; i++) {
      const cols = rows[i].map((c) => String(c ?? '').trim());
      if (cols.every((c) => c === '')) continue;
      // header
      if (i === 0 && (cols[0].toLowerCase().includes('date') || cols[0].includes('تاریخ'))) continue;
      if (cols.length < 4) {
        return { txs: [], error: `ردیف ${toFa(i + 1)}: حداقل ۴ ستون لازم است (تاریخ، شرح، بدهکار، بستانکار)` };
      }
      const iso = normalizeDate(cols[0]);
      if (!iso) {
        return { txs: [], error: `ردیف ${toFa(i + 1)}: تاریخ نامعتبر «${cols[0]}»` };
      }
      parsed.push({
        _key: crypto.randomUUID(),
        transaction_date: iso,
        description: cols[1] || '',
        debit_amount: cleanNumber(cols[2]),
        credit_amount: cleanNumber(cols[3]),
        reference_number: cols[4] || '',
        counterparty: cols[5] || '',
      });
    }
    if (parsed.length === 0) return { txs: [], error: 'هیچ ردیف معتبری یافت نشد' };
    return { txs: parsed, error: null };
  };

  // CSV/متن چسبانده‌شده — حالا شمسی هم پشتیبانی می‌شود
  const handleCsvParse = () => {
    setCsvError(null);
    if (!csvText.trim()) {
      setCsvError('متن خالی است');
      return;
    }
    const lines = csvText.split('\n').map((l) => l.trim()).filter(Boolean);
    const rows = lines.map((line) => line.split(line.includes('\t') ? '\t' : ',').map((c) => c.trim()));
    const { txs, error } = rowsToTx(rows);
    if (error) { setCsvError(error); return; }
    setTransactions(txs);
    setShowCsvPaste(false);
    setCsvText('');
  };

  // آپلود فایل Excel/CSV — خواندن مستقیم با SheetJS
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const XLSX = await import('xlsx');
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, defval: '' });
      const { txs, error } = rowsToTx(rows.map((r) => (Array.isArray(r) ? r.map(String) : [])));
      if (error) { setFileError(error); return; }
      setTransactions(txs);
    } catch {
      setFileError('خطا در خواندن فایل. مطمئن شوید فایل Excel یا CSV معتبر است.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = () => {
    if (!bankAccountId) { setError('انتخاب حساب بانکی الزامی است'); return; }
    if (!periodStart || !periodEnd) { setError('بازه تاریخ الزامی است'); return; }
    if (transactions.length === 0) { setError('حداقل یک تراکنش لازم است'); return; }

    // validation per row
    for (let i = 0; i < transactions.length; i++) {
      const t = transactions[i];
      const d = parseFloat(t.debit_amount) || 0;
      const c = parseFloat(t.credit_amount) || 0;
      if (d === 0 && c === 0) {
        setError(`ردیف ${i + 1}: مبلغ بدهکار یا بستانکار الزامی است`);
        return;
      }
      if (d > 0 && c > 0) {
        setError(`ردیف ${i + 1}: نمی‌توان همزمان بدهکار و بستانکار داشت`);
        return;
      }
      if (t.transaction_date < periodStart || t.transaction_date > periodEnd) {
        setError(`ردیف ${i + 1}: تاریخ خارج از بازه صورتحساب است`);
        return;
      }
    }

    setError(null);
    const req: CreateStatementRequest = {
      bank_account_id: bankAccountId,
      period_start: periodStart,
      period_end: periodEnd,
      opening_balance: openingBalance,
      closing_balance: closingBalance,
      source: 'manual',
      notes,
      transactions: transactions.map(({ _key, ...t }) => t),
    };

    startTransition(async () => {
      const r = await createBankStatementAction(tenantId, req);
      if (r.status === 'error') { setError(r.message); return; }
      setSuccess({ id: r.data.id, count: transactions.length });
    });
  };

  if (success) {
    return (
      <div className="space-y-4 mt-1 max-w-2xl mx-auto">
        <Card>
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-[var(--success-bg,#dcfce7)] flex items-center justify-center">
              <FileText size={28} className="text-[var(--success,#15803d)]" />
            </div>
            <h2 className="text-xl font-bold mb-2">صورتحساب با موفقیت ثبت شد</h2>
            <p className="text-sm text-[var(--text-secondary)] mb-6">
              {toFa(success.count)} تراکنش بارگذاری شد. حالا می‌توانید آن‌ها را با دفاتر تطبیق دهید.
            </p>
            <div className="flex items-center justify-center gap-2">
              <Link href={`/tenants/${tenantId}/accounting/bank-statements/${success.id}`}>
                <Button variant="primary">شروع تطبیق</Button>
              </Link>
              <Link href={`/tenants/${tenantId}/accounting/bank-accounts/${bankAccountId}`}>
                <Button variant="ghost">بازگشت به حساب</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            بارگذاری صورتحساب بانک
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            تراکنش‌های صورتحساب را به صورت دستی یا با چسباندن CSV ثبت کنید
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/accounting/bank-accounts${bankAccountId ? '/' + bankAccountId : ''}`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
        </Link>
      </div>

      {/* اطلاعات صورتحساب */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="font-semibold text-sm">اطلاعات صورتحساب</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                حساب بانکی <span className="text-[var(--danger)]">*</span>
              </label>
              <select
                value={bankAccountId} onChange={(e) => setBankAccountId(e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              >
                {bankAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.bank_name} — {a.account_number}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                از تاریخ <span className="text-[var(--danger)]">*</span>
              </label>
              <JalaliDateInput value={periodStart}
                onChange={(value) => setPeriodStart(value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                تا تاریخ <span className="text-[var(--danger)]">*</span>
              </label>
              <JalaliDateInput value={periodEnd}
                onChange={(value) => setPeriodEnd(value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">مانده افتتاحیه</label>
              <input
                type="text" value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">
                مانده اختتامیه <span className="text-[var(--text-tertiary)]">(طبق بانک)</span>
              </label>
              <input
                type="text" value={closingBalance}
                onChange={(e) => setClosingBalance(e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
              {Math.abs(calculatedClosing - (parseFloat(closingBalance) || 0)) > 1 && (
                <p className="text-xs text-[var(--warning)] mt-1">
                  ⚠ محاسبه شده: {formatNumber(calculatedClosing)} (افتتاحیه ± تراکنش‌ها)
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">یادداشت</label>
              <input
                type="text" value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* تراکنش‌ها */}
      <Card>
        <CardContent className="p-0">
          <div className="px-4 py-3 border-b border-[var(--border-primary)] flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <FileText size={16} />
              تراکنش‌ها
              <Badge variant="default">{toFa(transactions.length)}</Badge>
            </h3>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <Button
                variant="ghost" size="sm"
                iconStart={<Upload size={12} />}
                onClick={() => fileInputRef.current?.click()}
                disabled={pending}
              >
                آپلود Excel/CSV
              </Button>
              <Button
                variant="ghost" size="sm"
                iconStart={<ClipboardPaste size={12} />}
                onClick={() => setShowCsvPaste(!showCsvPaste)}
                disabled={pending}
              >
                چسباندن متن
              </Button>
              <Button
                variant="ghost" size="sm" iconStart={<Plus size={12} />}
                onClick={addRow} disabled={pending}
              >
                ردیف جدید
              </Button>
            </div>
          </div>

          {fileError && (
            <div className="px-4 py-2 border-b border-[var(--border-primary)]">
              <Alert variant="danger">{fileError}</Alert>
            </div>
          )}

          {showCsvPaste && (
            <div className="p-4 border-b border-[var(--border-primary)] bg-[var(--bg-secondary)]/30">
              <div className="flex items-start gap-2 mb-2 text-xs">
                <Info size={13} className="mt-0.5 shrink-0 text-[var(--text-tertiary)]" />
                <div className="text-[var(--text-secondary)]">
                  فرمت هر خط: <code className="bg-[var(--bg-primary)] px-1 rounded">تاریخ,توضیحات,بدهکار,بستانکار,شماره_پیگیری,طرف_معامله</code><br />
                  تاریخ: شمسی (<code>۱۴۰۴/۰۳/۱۵</code>) یا میلادی (<code>YYYY-MM-DD</code>). جداکننده: کاما یا Tab.
                </div>
              </div>
              <textarea
                value={csvText} onChange={(e) => setCsvText(e.target.value)}
                rows={6}
                placeholder="2026-05-15,پرداخت اجاره,5000000,0,REF123,..."
                className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm font-mono resize-none"
              />
              {csvError && <Alert variant="danger" className="mt-2">{csvError}</Alert>}
              <div className="flex items-center justify-end gap-2 mt-2">
                <Button variant="ghost" size="sm" onClick={() => setShowCsvPaste(false)}>انصراف</Button>
                <Button variant="primary" size="sm" onClick={handleCsvParse}>تجزیه و جایگزینی</Button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-2 py-2 text-center w-8">#</th>
                  <th className="px-2 py-2 text-start w-32">تاریخ</th>
                  <th className="px-2 py-2 text-start">شرح</th>
                  <th className="px-2 py-2 text-end w-32">بدهکار (برداشت)</th>
                  <th className="px-2 py-2 text-end w-32">بستانکار (واریز)</th>
                  <th className="px-2 py-2 text-start w-28">شماره پیگیری</th>
                  <th className="px-2 py-2 w-8"></th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t, i) => (
                  <tr key={t._key} className="border-t border-[var(--border-primary)]">
                    <td className="px-2 py-1.5 text-center text-xs text-[var(--text-tertiary)]">
                      {toFa(i + 1)}
                    </td>
                    <td className="px-2 py-1.5">
                      <JalaliDateInput value={t.transaction_date}
                        onChange={(value) => updateTx(t._key, 'transaction_date', value)}
                        disabled={pending}
                        className="w-full h-8 px-2 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] text-xs"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text" value={t.description || ''}
                        onChange={(e) => updateTx(t._key, 'description', e.target.value)}
                        disabled={pending}
                        placeholder="توضیحات"
                        className="w-full h-8 px-2 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] text-xs"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text" value={t.debit_amount}
                        onChange={(e) => updateTx(t._key, 'debit_amount', e.target.value)}
                        disabled={pending}
                        className="w-full h-8 px-2 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] text-xs tabular-nums text-end"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text" value={t.credit_amount}
                        onChange={(e) => updateTx(t._key, 'credit_amount', e.target.value)}
                        disabled={pending}
                        className="w-full h-8 px-2 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] text-xs tabular-nums text-end"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text" value={t.reference_number || ''}
                        onChange={(e) => updateTx(t._key, 'reference_number', e.target.value)}
                        disabled={pending}
                        className="w-full h-8 px-2 rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] text-xs font-mono"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <button
                        type="button" title="حذف"
                        onClick={() => removeRow(t._key)}
                        disabled={pending || transactions.length === 1}
                        className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)] disabled:opacity-30"
                      >
                        <Trash2 size={11} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-[var(--bg-secondary)] font-semibold">
                <tr>
                  <td colSpan={3} className="px-4 py-2.5">جمع</td>
                  <td className="px-2 py-2.5 text-end tabular-nums">{formatNumber(totals.debit)}</td>
                  <td className="px-2 py-2.5 text-end tabular-nums">{formatNumber(totals.credit)}</td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex items-center justify-end gap-2 sticky bottom-4">
        <Button
          variant="primary" onClick={handleSubmit} loading={pending}
          iconStart={<Save size={14} />}
        >
          ثبت صورتحساب و تراکنش‌ها
        </Button>
      </div>
    </div>
  );
}
