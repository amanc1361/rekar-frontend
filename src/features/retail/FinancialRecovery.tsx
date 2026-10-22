'use client';
import Link from 'next/link';
import { Alert, Button } from '@/components/ui';

export function FinancialRecovery({ state }: { state: { error: string; busy: boolean; record: { summary: string; successHref?: string } | null; retry: () => void; newDocument: () => void } }) {
  return <div className="space-y-3">
    {state.error && <Alert variant="danger">{state.error}</Alert>}
    {state.record && <Alert variant={state.record.successHref ? 'success' : 'warning'}>
      <p>{state.record.successHref ? 'ثبت قبلی انجام شده است.' : 'یک درخواست ثبت در همین برگه نیاز به پیگیری دارد. اطلاعات آن تا مشخص شدن نتیجه حفظ می‌شود.'}</p>
      <p className="my-2 whitespace-pre-line leading-7">{state.record.summary}</p>
      {state.record.successHref ? <div className="flex flex-wrap items-center gap-4"><Link href={state.record.successHref} className="underline">مشاهده مدرک ثبت‌شده</Link><Button type="button" variant="outline" disabled={state.busy} onClick={state.newDocument}>شروع ثبت جدید</Button></div> :
        <Button type="button" loading={state.busy} onClick={state.retry}>پیگیری ثبت قبلی</Button>}
    </Alert>}
  </div>;
}
