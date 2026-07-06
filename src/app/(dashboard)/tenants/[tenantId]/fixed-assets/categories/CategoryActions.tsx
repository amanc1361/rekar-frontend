'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Plus, X, Save } from 'lucide-react';
import { Alert, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { seedDefaultCategoriesAction, createCategoryAction } from '@/features/fixedassets/actions';
import type { DepreciationMethod } from '@/features/fixedassets/types';

const METHOD_OPTIONS: { value: DepreciationMethod; label: string }[] = [
  { value: 'straight_line',       label: 'خطی' },
  { value: 'declining',           label: 'نزولی' },
  { value: 'units_of_production', label: 'واحد تولید' },
];

type Props = {
  tenantId: string;
  hasItems: boolean;
};

export function CategoryActions({ tenantId, hasItems }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [showForm, setShowForm] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [costAcc, setCostAcc] = useState('');
  const [accDepAcc, setAccDepAcc] = useState('');
  const [depExpAcc, setDepExpAcc] = useState('');
  const [life, setLife] = useState('5');
  const [method, setMethod] = useState<DepreciationMethod>('straight_line');
  const [salvage, setSalvage] = useState('0');
  const [error, setError] = useState<string | null>(null);

  async function onSeed() {
    if (!await confirmAction('۶ گروه پیش‌فرض (ساختمان، ماشین‌آلات، اثاثیه، وسایل نقلیه، ابزار، تجهیزات کامپیوتری) ایجاد می‌شوند. ادامه می‌دهید؟')) return;
    startTransition(async () => {
      const r = await seedDefaultCategoriesAction(tenantId);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      alert(`${r.data.created} گروه پیش‌فرض ایجاد شد`);
      router.refresh();
    });
  }

  function onCreate() {
    setError(null);
    if (!code.trim() || !name.trim()) {
      setError('کد و نام گروه الزامی است');
      return;
    }
    const l = parseInt(life);
    if (!l || l < 1) {
      setError('عمر مفید نامعتبر است');
      return;
    }
    startTransition(async () => {
      const r = await createCategoryAction(tenantId, {
        code: code.trim(),
        name: name.trim(),
        cost_account_code: costAcc.trim() || undefined,
        accumulated_dep_account_code: accDepAcc.trim() || undefined,
        dep_expense_account_code: depExpAcc.trim() || undefined,
        default_useful_life_years: l,
        default_dep_method: method,
        default_salvage_percent: salvage || '0',
        is_active: true,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setShowForm(false);
      setCode(''); setName(''); setCostAcc(''); setAccDepAcc(''); setDepExpAcc('');
      setLife('5'); setMethod('straight_line'); setSalvage('0');
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2 flex-wrap">
        {!hasItems && (
          <Button variant="outline" onClick={onSeed} loading={pending} iconStart={<Sparkles size={14} />}>
            بارگذاری پیش‌فرض‌ها
          </Button>
        )}
        <Button onClick={() => setShowForm((s) => !s)} iconStart={<Plus size={14} />}>
          گروه جدید
        </Button>
      </div>

      {showForm && (
        <Card className="w-full md:w-[520px]">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">گروه دارایی جدید</h3>
              <button onClick={() => setShowForm(false)} className="p-1 rounded hover:bg-[var(--interactive-hover)]">
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="کد گروه" required>
                <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="CAT-X" />
              </FormField>
              <FormField label="نام گروه" required>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </FormField>
              <FormField label="کد سرفصل بهای تمام‌شده" hint="مثلاً 1114">
                <Input value={costAcc} onChange={(e) => setCostAcc(e.target.value)} dir="ltr" />
              </FormField>
              <FormField label="کد سرفصل استهلاک انباشته" hint="مثلاً 1124">
                <Input value={accDepAcc} onChange={(e) => setAccDepAcc(e.target.value)} dir="ltr" />
              </FormField>
              <FormField label="کد سرفصل هزینه استهلاک" hint="مثلاً 5142">
                <Input value={depExpAcc} onChange={(e) => setDepExpAcc(e.target.value)} dir="ltr" />
              </FormField>
              <FormField label="عمر مفید پیش‌فرض (سال)" required>
                <Input type="number" value={life} onChange={(e) => setLife(e.target.value)} dir="ltr" min={1} max={100} />
              </FormField>
              <FormField label="روش استهلاک پیش‌فرض">
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as DepreciationMethod)}
                  className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm"
                >
                  {METHOD_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="ارزش اسقاط (٪)" hint="درصدی از بهای تمام‌شده">
                <Input type="number" value={salvage} onChange={(e) => setSalvage(e.target.value)} dir="ltr" min={0} max={99} step="0.5" />
              </FormField>
            </div>
            {error && <Alert variant="danger">{error}</Alert>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setShowForm(false)} disabled={pending}>انصراف</Button>
              <Button size="sm" onClick={onCreate} loading={pending} iconStart={<Save size={13} />}>
                ذخیره
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
