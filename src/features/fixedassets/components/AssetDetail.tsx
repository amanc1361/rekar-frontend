'use client';

// کارت دارایی: ارزش‌ها، مشخصات، تاریخچه‌ی کامل (با پیوند سند حسابداری)، انتقال‌ها، پیوست‌ها، چاپ کارت

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Download, Loader2, Paperclip, Pencil, Printer, Trash2, Upload } from 'lucide-react';
import { AttachmentPreview } from '@/features/attachments/AttachmentPreview';
import { downloadAttachment, isImageAttachment } from '@/features/attachments/downloadAttachment';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { openPrintSheet, SheetInfo } from '@/components/print/sheet/PrintSheet';
import { formatDate, toFa } from '@/lib/utils';
import { deleteAssetAction, deleteAttachmentAction, uploadAttachmentAction } from '../actions';
import type { Asset, AssetHistory, Attachment, Custodian, Location } from '../types';
import { ACQUISITION, ATTACHMENT_KIND, EVENT, METHOD, STATUS } from './labels';
import { AssetOperations } from './AssetOperations';
import { Info, NativeSelect, money } from './ui';

type Props = {
  tenantId: string; asset: Asset; history: AssetHistory; attachments: Attachment[]; locations: Location[]; custodians: Custodian[];
  can: Record<string, boolean>;
};

export function AssetDetail({ tenantId, asset, history, attachments, locations, custodians, can }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const base = `/tenants/${tenantId}/fixed-assets`;
  const st = STATUS[asset.status];

  const del = async () => {
    if (!await confirmAction(`کارت دارایی ${asset.asset_code} حذف شود؟`)) return;
    start(async () => {
      const r = await deleteAssetAction(tenantId, asset.id);
      if (r.status === 'error') return setError(r.message);
      router.push(`${base}/assets`);
    });
  };

  const print = () => openPrintSheet({
    title: `کارت دارایی ${asset.asset_code}`, orientation: 'portrait',
    info: <SheetInfo cols={3} items={[
      { k: 'کد', v: asset.asset_code }, { k: 'پلاک', v: asset.asset_tag ?? '—' }, { k: 'عنوان', v: asset.title },
      { k: 'گروه', v: asset.category_name }, { k: 'وضعیت', v: st.label }, { k: 'روش تحصیل', v: ACQUISITION[asset.acquisition_type] },
      { k: 'تاریخ تحصیل', v: asset.acquisition_date ? formatDate(asset.acquisition_date) : '—' },
      { k: 'تاریخ بهره‌برداری', v: asset.in_service_date ? formatDate(asset.in_service_date) : '—' },
      { k: 'عمر مفید / روش', v: `${toFa(asset.useful_life_months)} ماه — ${METHOD[asset.depreciation_method]}` },
      { k: 'محل', v: asset.location_name || '—' }, { k: 'تحویل‌گیرنده', v: asset.custodian_name || '—' }, { k: 'فروشنده', v: asset.supplier_name || '—' },
      ...(can.costs ? [{ k: 'بهای دفتری', v: money(asset.cost) }, { k: 'استهلاک انباشته', v: money(asset.accumulated_depreciation) },
        { k: 'کاهش ارزش', v: money(asset.accumulated_impairment) }, { k: 'مازاد تجدید ارزیابی', v: money(asset.revaluation_surplus) },
        { k: 'ارزش دفتری', v: money(asset.net_book_value) }] : []),
    ]} />,
    columns: [
      { key: 'd', header: 'تاریخ', width: 12, align: 'center', render: (e) => formatDate(e.event_date) },
      { key: 't', header: 'عملیات', width: 16, render: (e) => EVENT[e.event_type] ?? e.event_type },
      { key: 'c', header: 'تغییر بها', width: 14, align: 'num', render: (e) => money(e.cost_delta) },
      { key: 'a', header: 'استهلاک', width: 14, align: 'num', render: (e) => money(e.acc_dep_delta) },
      { key: 'b', header: 'ارزش دفتری پس از آن', width: 16, align: 'num', render: (e) => money(e.book_value_after) },
      { key: 'r', header: 'شرح', width: 28, wrap: true, render: (e) => [e.counterparty_name, e.reason || e.description].filter(Boolean).join(' — ') },
    ],
    rows: can.costs ? history.events : [], totalLabel: false,
  });

  return (
    <div className="space-y-5">
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">{asset.title}</h1>
            <Badge variant={st.variant} size="sm">{st.label}</Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-tertiary)] tabular-nums">{asset.asset_code}{asset.asset_tag ? ` • پلاک ${asset.asset_tag}` : ''} • {asset.category_name}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" onClick={print} iconStart={<Printer size={14} />}>چاپ کارت</Button>
          {can.edit && asset.status !== 'sold' && asset.status !== 'disposed' && (
            <Link href={`${base}/assets/${asset.id}/edit`}><Button size="sm" variant="outline" iconStart={<Pencil size={14} />}>ویرایش</Button></Link>
          )}
          {can.delete && !asset.has_financial_events && <Button size="sm" variant="ghost" onClick={del} loading={pending} iconStart={<Trash2 size={14} />}>حذف</Button>}
        </div>
      </div>

      <AssetOperations tenantId={tenantId} asset={asset} locations={locations} custodians={custodians} can={can} />

      {can.costs && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {[['بهای دفتری', asset.cost], ['استهلاک انباشته', asset.accumulated_depreciation], ['کاهش ارزش', asset.accumulated_impairment],
            ['مازاد تجدید ارزیابی', asset.revaluation_surplus], ['ارزش دفتری', asset.net_book_value]].map(([k, v]) => (
            <Card key={k}><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">{k}</p><p className="mt-1 text-lg font-semibold tabular-nums">{money(v)}</p></CardContent></Card>
          ))}
        </div>
      )}

      <Card><CardContent className="p-5">
        <Info items={[
          { k: 'روش تحصیل', v: asset.status === 'draft' ? 'هنوز ثبت نشده' : ACQUISITION[asset.acquisition_type] },
          { k: 'تاریخ تحصیل', v: asset.acquisition_date ? formatDate(asset.acquisition_date) : '' },
          { k: 'تاریخ بهره‌برداری', v: asset.in_service_date ? formatDate(asset.in_service_date) : '' },
          { k: 'مستهلک تا', v: asset.depreciated_through ? formatDate(asset.depreciated_through) : '' },
          { k: 'روش استهلاک', v: METHOD[asset.depreciation_method] }, { k: 'عمر مفید', v: `${toFa(asset.useful_life_months)} ماه` },
          ...(can.costs ? [{ k: 'ارزش اسقاط', v: money(asset.salvage_value) }] : []),
          { k: 'مرکز هزینه', v: asset.cost_center_name }, { k: 'محل استقرار', v: asset.location_name }, { k: 'تحویل‌گیرنده', v: asset.custodian_name },
          { k: 'فروشنده', v: asset.supplier_name }, { k: 'فاکتور فروشنده', v: asset.supplier_invoice_no },
          { k: 'شماره سریال', v: asset.serial_no }, { k: 'سازنده', v: asset.manufacturer }, { k: 'مدل', v: asset.model },
          { k: 'تاریخ واگذاری', v: asset.disposed_at ? formatDate(asset.disposed_at) : '' },
        ]} />
        {(asset.description || asset.notes) && <p className="mt-4 text-sm text-[var(--text-secondary)]">{[asset.description, asset.notes].filter(Boolean).join(' — ')}</p>}
      </CardContent></Card>

      {can.costs && (
        <Card><CardContent className="p-5">
          <h2 className="mb-3 font-semibold">تاریخچه‌ی مالی</h2>
          {history.events.length === 0 ? <p className="text-sm text-[var(--text-tertiary)]">هنوز رویداد مالی‌ای ثبت نشده است.</p> : (
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead className="text-xs text-[var(--text-tertiary)]"><tr>
                <th className="py-2 text-right font-medium">تاریخ</th><th className="text-right font-medium">عملیات</th>
                <th className="text-end font-medium">تغییر بها</th><th className="text-end font-medium">استهلاک</th><th className="text-end font-medium">کاهش ارزش</th>
                <th className="text-end font-medium">مبلغ/سود(زیان)</th><th className="text-end font-medium">ارزش دفتری</th><th className="text-right font-medium ps-3">شرح</th>
                <th className="text-right font-medium">سند</th>
              </tr></thead>
              <tbody>{history.events.map((e) => (
                <tr key={e.id} className="border-t border-[var(--border-secondary)]">
                  <td className="py-2 tabular-nums">{formatDate(e.event_date)}</td>
                  <td>{EVENT[e.event_type] ?? e.event_type}</td>
                  <td className="text-end tabular-nums">{money(e.cost_delta)}</td>
                  <td className="text-end tabular-nums">{money(e.acc_dep_delta)}</td>
                  <td className="text-end tabular-nums">{money(e.impairment_delta)}</td>
                  <td className="text-end tabular-nums">{Number(e.proceeds) ? `${money(e.proceeds)} / ${money(e.gain_loss)}` : Number(e.gain_loss) ? money(e.gain_loss) : ''}</td>
                  <td className="text-end tabular-nums">{money(e.book_value_after)}</td>
                  <td className="ps-3 text-xs text-[var(--text-secondary)]">{[e.counterparty_name, e.reason || e.description, e.reference_no].filter(Boolean).join(' — ')}</td>
                  <td>{e.journal_entry_id ? (
                    <Link className="text-xs hover:underline" href={`/tenants/${tenantId}/accounting/journal/${e.journal_entry_id}`}>
                      {e.journal_number ? toFa(e.journal_number) : 'سند'}{e.journal_status === 'final' ? ' (قطعی)' : ''}
                    </Link>) : ''}</td>
                </tr>))}
              </tbody>
            </table></div>
          )}
        </CardContent></Card>
      )}

      {history.transfers.length > 0 && (
        <Card><CardContent className="p-5">
          <h2 className="mb-3 font-semibold">انتقال‌ها</h2>
          <table className="w-full text-sm">
            <thead className="text-xs text-[var(--text-tertiary)]"><tr>
              <th className="py-2 text-right font-medium">تاریخ</th><th className="text-right font-medium">محل</th>
              <th className="text-right font-medium">تحویل‌گیرنده</th><th className="text-right font-medium">مرکز هزینه</th><th className="text-right font-medium">دلیل</th>
            </tr></thead>
            <tbody>{history.transfers.map((t) => (
              <tr key={t.id} className="border-t border-[var(--border-secondary)]">
                <td className="py-2 tabular-nums">{formatDate(t.transfer_date)}</td>
                <td>{t.from_location === t.to_location ? (t.to_location || '—') : `${t.from_location || '—'} ← ${t.to_location || '—'}`}</td>
                <td>{t.from_custodian === t.to_custodian ? (t.to_custodian || '—') : `${t.from_custodian || '—'} ← ${t.to_custodian || '—'}`}</td>
                <td>{t.from_cost_center === t.to_cost_center ? (t.to_cost_center || '—') : `${t.from_cost_center || '—'} ← ${t.to_cost_center || '—'}`}</td>
                <td className="text-xs text-[var(--text-secondary)]">{t.reason}</td>
              </tr>))}
            </tbody>
          </table>
        </CardContent></Card>
      )}

      <Attachments tenantId={tenantId} assetId={asset.id} items={attachments} canEdit={can.edit} />
    </div>
  );
}

function Attachments({ tenantId, assetId, items, canEdit }: { tenantId: string; assetId: string; items: Attachment[]; canEdit: boolean }) {
  const router = useRouter();
  const [kind, setKind] = useState('invoice');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const upload = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    const form = new FormData();
    form.append('file', file);
    form.append('kind', kind);
    start(async () => {
      const r = await uploadAttachmentAction(tenantId, assetId, form);
      if (r.status === 'error') return setError(r.message);
      router.refresh();
    });
  };
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [preview, setPreview] = useState<Attachment | null>(null);
  const download = async (a: Attachment) => {
    setError(null);
    setDownloadingId(a.id);
    try {
      await downloadAttachment(a.download_url ?? a.url, a.file_name, { tenantId });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'دریافت پیوست ناموفق بود');
    } finally {
      setDownloadingId(null);
    }
  };
  const openAttachment = (a: Attachment) => {
    if (isImageAttachment(a.content_type, a.file_name)) setPreview(a);
    else void download(a);
  };
  const remove = async (a: Attachment) => {
    if (!await confirmAction(`پیوست «${a.file_name}» حذف شود؟`)) return;
    start(async () => {
      const r = await deleteAttachmentAction(tenantId, assetId, a.id);
      if (r.status === 'error') return setError(r.message);
      router.refresh();
    });
  };
  return (
    <Card><CardContent className="space-y-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold"><Paperclip size={15} /> پیوست‌ها</h2>
        {canEdit && (
          <div className="flex items-center gap-2">
            <div className="w-40"><NativeSelect value={kind} onChange={setKind} ariaLabel="نوع پیوست">
              {Object.entries(ATTACHMENT_KIND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </NativeSelect></div>
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-primary)] px-3 py-2 text-xs hover:bg-[var(--interactive-hover)]">
              <Upload size={13} /> {pending ? 'در حال بارگذاری…' : 'افزودن فایل'}
              <input type="file" className="hidden" accept="application/pdf,image/*,.doc,.docx" onChange={(e) => upload(e.target.files?.[0])} />
            </label>
          </div>
        )}
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {items.length === 0 ? <p className="text-sm text-[var(--text-tertiary)]">پیوستی ندارد (فاکتور، گارانتی، تصویر، سند مالکیت، بیمه…)</p> : (
        <ul className="divide-y divide-[var(--border-secondary)] text-sm">
          {items.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-2 py-2">
              <button type="button" onClick={() => openAttachment(a)} disabled={downloadingId === a.id} className="min-w-0 truncate text-start hover:underline disabled:opacity-60">{a.file_name}</button>
              <span className="flex shrink-0 items-center gap-3 text-xs text-[var(--text-tertiary)]">
                {ATTACHMENT_KIND[a.kind] ?? a.kind} • {formatDate(a.created_at)}
                <button type="button" onClick={() => void download(a)} disabled={downloadingId === a.id} aria-label={`دانلود ${a.file_name}`} className="hover:text-[var(--text-primary)] disabled:opacity-60">
                  {downloadingId === a.id ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                </button>
                {canEdit && <button type="button" onClick={() => remove(a)} aria-label={`حذف ${a.file_name}`} className="hover:text-[var(--danger)]"><Trash2 size={13} /></button>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {preview && (
        <AttachmentPreview
          downloadUrl={preview.download_url ?? preview.url}
          fileName={preview.file_name}
          tenantId={tenantId}
          onClose={() => setPreview(null)}
        />
      )}
    </CardContent></Card>
  );
}
