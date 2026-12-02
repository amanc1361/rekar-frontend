import { cookies } from 'next/headers';
import { stopSupportAction } from './actions';
export async function SupportBanner({name}:{name?:string}) {
 if(!(await cookies()).has('rekar_support')) return null;
 return <div dir="rtl" role="status" className="sticky top-0 z-[90] flex flex-wrap items-center justify-between gap-2 border-b border-amber-400 bg-amber-100 px-5 py-3 text-sm text-amber-950">
 <span>حالت پشتیبانی{name?` — ${name}`:''}؛ عملیات روی اطلاعات واقعی انجام می‌شود. اعتبار نشست: ۳۰ دقیقه.</span>
 <form action={stopSupportAction}><button className="rounded border border-amber-700 px-3 py-1 font-bold">پایان پشتیبانی و بازگشت به ادمین</button></form></div>;
}
