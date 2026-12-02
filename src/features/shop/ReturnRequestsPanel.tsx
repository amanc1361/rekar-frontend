"use client";

import {requestRefundAction} from "./growth-actions";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Alert, Badge, Card, CardContent } from "@/components/ui";
import type { BadgeVariant } from "@/components/ui/Badge";
import { returnRequestsAction, reviewReturnRequestAction, type StorefrontReturnRequest } from "./actions";

const statuses = [
  { value: "pending", label: "در انتظار" },
  { value: "processing", label: "در حال اجرا" },
  { value: "approved", label: "تأییدشده" },
  { value: "rejected", label: "ردشده" },
  { value: "", label: "همه" },
] as const;

const statusView: Record<StorefrontReturnRequest["status"], { label: string; variant: BadgeVariant }> = {
  pending: { label: "در انتظار بررسی", variant: "warning" },
  processing: { label: "در حال اجرای مرجوعی", variant: "info" },
  approved: { label: "تأییدشده", variant: "success" },
  rejected: { label: "ردشده", variant: "danger" },
};

export function ReturnRequestsPanel({ tenantId }: { tenantId: string }) {
  const [filter, setFilter] = useState("pending");
  const [rows, setRows] = useState<StorefrontReturnRequest[] | null>(null);
  const [error, setError] = useState("");
  const [refundReferences,setRefundReferences]=useState<Record<string,string>>({});
  const [note, setNote] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");

  const load = useCallback(() => {
    setRows(null);
    setError("");
    returnRequestsAction(tenantId, filter).then((result) => result.status === "success" ? setRows(result.data) : setError(result.message));
  }, [tenantId, filter]);
  useEffect(() => { void load(); }, [load]);

  const review = async (id: string, approve: boolean) => {
    setBusy(id);
    setError("");
    const result = await reviewReturnRequestAction(tenantId, id, approve, note[id] || "");
    if (result.status === "error") setError(result.message);
    else await load();
    setBusy("");
  };

  return (
    <section className="mt-8 space-y-3">
      <div><h2 className="text-lg font-bold">درخواست‌های مرجوعی مشتریان</h2><p className="text-sm text-[var(--text-secondary)]">تأیید درخواست، برگشت از فروش و اصلاح موجودی و حسابداری را اجرا می‌کند؛ بازپرداخت وجه جداگانه تأیید می‌شود.</p></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="فیلتر وضعیت مرجوعی">
        {statuses.map((item) => <button key={item.value} type="button" onClick={() => setFilter(item.value)} aria-pressed={filter === item.value} className={`rounded-md border px-3 py-2 text-sm ${filter === item.value ? "border-[var(--color-brand-500)] bg-[var(--color-brand-50)] text-[var(--color-brand-700)]" : "border-[var(--border-secondary)]"}`}>{item.label}</button>)}
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <Card><CardContent className="space-y-3 p-4">
        {rows === null ? <p>در حال بارگذاری…</p> : rows.length === 0 ? <p className="text-sm text-[var(--text-tertiary)]">درخواستی با این وضعیت وجود ندارد.</p> : rows.map((row) => {
          const view = statusView[row.status];
          return <article className="rounded-lg border border-[var(--border-secondary)] p-4" key={row.id}>
            <div className="flex flex-wrap items-center justify-between gap-2"><Link className="font-semibold hover:underline" href={`/tenants/${tenantId}/storefront/orders/${row.order_id}`}>سفارش #{row.order_number.toLocaleString("fa-IR")}</Link><Badge size="sm" variant={view.variant}>{view.label}</Badge></div>
            <p className="mt-2 text-xs text-[var(--text-tertiary)]">ثبت درخواست: {new Date(row.created_at).toLocaleString("fa-IR")}</p>
            <p className="my-3 text-sm">{row.reason}</p>{row.lines && row.lines.length>0 && <p className="text-sm">{row.lines.length.toLocaleString("fa-IR")} قلم انتخاب‌شده برای مرجوعی</p>}
 {row.status==="approved" && row.return_id && Number(row.refund_amount || 0)>0 && !row.refund_id && <div className="space-y-2"><p>در انتظار بازپرداخت واقعی: {Number(row.refund_amount).toLocaleString("fa-IR")} ریال</p><input aria-label="شماره پیگیری بازپرداخت" placeholder="شماره پیگیری بازپرداخت بانکی" value={refundReferences[row.id] || ""} onChange={event=>setRefundReferences({...refundReferences,[row.id]:event.target.value})}/><button type="button" disabled={busy===row.id} onClick={async()=>{if(!window.confirm("تأیید می‌کنید وجه این مرجوعی واقعاً به مشتری بازپرداخت شده است؟"))return;setBusy(row.id);const r=await requestRefundAction(tenantId,row.id,refundReferences[row.id] || "");if(r.status==="error")setError(r.message);else await load();setBusy("");}}>تأیید بازپرداخت این مرجوعی</button></div>}
            {row.status === "pending" ? <>
              <textarea className="w-full rounded-md border border-[var(--border-secondary)] bg-[var(--bg-primary)] p-2 text-sm" placeholder="یادداشت پاسخ به مشتری" value={note[row.id] || ""} onChange={(event) => setNote((current) => ({ ...current, [row.id]: event.target.value }))} />
              <div className="mt-3 flex flex-wrap gap-2"><button className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" disabled={busy === row.id} onClick={() => review(row.id, true)}>تأیید و اجرای مرجوعی</button><button className="rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" disabled={busy === row.id} onClick={() => review(row.id, false)}>رد درخواست</button></div>
            </> : <div className="rounded-md bg-[var(--bg-secondary)] p-3 text-sm"><p>{row.admin_note || "بدون یادداشت پاسخ"}</p>{row.reviewed_at && <p className="mt-1 text-xs text-[var(--text-tertiary)]">زمان بررسی: {new Date(row.reviewed_at).toLocaleString("fa-IR")}</p>}</div>}
          </article>;
        })}
      </CardContent></Card>
    </section>
  );
}
