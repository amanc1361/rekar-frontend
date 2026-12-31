import Link from 'next/link';

type Search = { state?: string; payment_id?: string; trackId?: string; kind?: string };

export default async function PaymentResult({ searchParams }: { searchParams: Promise<Search> }) {
  const { state, payment_id: paymentId, trackId, kind } = await searchParams;
  const verified = state === 'verified';
  const retry = paymentId && /^[0-9a-f-]{36}$/i.test(paymentId) && trackId && /^\d+$/.test(trackId)
    ? `/api/v1/public/subscription/zibal/callback/${kind === 'modules' ? 'modules' : 'plan'}/${paymentId}?trackId=${trackId}`
    : null;

  return (
    <main dir="rtl" className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-5 p-6 text-center">
      <h1 className="text-2xl font-bold">{verified ? 'پرداخت تأیید شد' : 'وضعیت پرداخت هنوز قطعی نیست'}</h1>
      <p className="text-sm text-[var(--text-secondary)]">
        {verified
          ? 'سرور رکار وضعیت پرداخت را از زیبال بررسی و خرید را ثبت کرد.'
          : 'اگر مبلغ از حساب شما کسر شده، دوباره پرداخت نکنید. می‌توانید بررسی همین تراکنش را تکرار کنید.'}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {!verified && retry && <a className="rounded-md bg-[var(--bg-elevated)] px-4 py-2" href={retry}>بررسی دوباره همین پرداخت</a>}
        <Link className="rounded-md bg-[var(--bg-elevated)] px-4 py-2" href="/dashboard">ورود به پیشخوان</Link>
      </div>
    </main>
  );
}
