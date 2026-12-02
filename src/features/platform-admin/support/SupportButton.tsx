 'use client';
import { useState } from 'react';
import { startSupportAction } from './actions';
export function SupportButton({id,name,disabled}:{id:string;name:string;disabled?:boolean}) {
 const [open,setOpen]=useState(false);const [reason,setReason]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
 return <><button type="button" disabled={disabled} onClick={()=>setOpen(true)} className="whitespace-nowrap text-xs text-[var(--color-brand-600)] disabled:opacity-40">ورود پشتیبانی</button>
 {open && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="ورود پشتیبانی">
 <form className="w-full max-w-md space-y-4 rounded-xl bg-[var(--bg-primary)] p-6 text-sm" onSubmit={async e=>{e.preventDefault();if(busy)return;setBusy(true);try {const result=await startSupportAction(id,reason);if(result?.error)setError(result.error);}finally{setBusy(false);}}}>
 <h2 className="font-bold">ورود پشتیبانی به حساب {name}</h2>
 <p>نشست پشتیبانی ۳۰ دقیقه اعتبار دارد و ورود و خروج کاربر را تغییر نمی‌دهد. عملیات شما با دسترسی‌های همین کاربر روی اطلاعات واقعی انجام می‌شود.</p>
 <p>در تب‌های این مرورگر نیز حساب پشتیبانی فعال می‌شود. برای بررسی هم‌زمان چند حساب از پروفایل مرورگر جدا استفاده کنید.</p>
 <label className="block">دلیل ورود یا شماره تیکت<textarea autoFocus required minLength={5} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)} className="mt-2 w-full rounded border p-2" /></label>
 {error && <p role="alert" className="text-red-600">{error}</p>}
 <div className="flex gap-4"><button disabled={busy} type="submit">{busy?'در حال ورود…':'ورود به حساب'}</button><button type="button" disabled={busy} onClick={()=>setOpen(false)}>انصراف</button></div>
 </form></div>}</>;
}
