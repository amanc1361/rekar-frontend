'use client';
import { useEffect, useState } from 'react';
import { Alert, Card, CardContent } from '@/components/ui';
import { outputSummaryAction } from '../actions';
import type { OutputSummary } from '../api/quality';
import { formatNumber } from '@/lib/utils';
export function OrderOutputSummary({ tenantId, orderId, revision }: { tenantId: string; orderId: string; revision?: string }) {
 const [data, setData] = useState<OutputSummary | null>(null), [error, setError] = useState<string | null>(null);
 useEffect(() => { let active = true; outputSummaryAction(tenantId, orderId).then(r => { if (!active) return; if (r.status === 'error') setError(r.message); else { setData(r.data); setError(null); } }); return () => { active = false; }; }, [tenantId, orderId, revision]);
 if (error) return <Alert variant="danger">{error}</Alert>; if (!data) return null;
 return <Card><CardContent className="space-y-3 p-4"><h2 className="font-semibold">خروجی‌های ثبت‌شده</h2><div className="grid grid-cols-2 gap-3 md:grid-cols-5">{([['سالم', data.healthy], ['معیوب', data.defective], ['قابل اصلاح', data.reworkable], ['غیرقابل اصلاح', data.irreparable], ['ضایعات', data.scrap]] as const).map(([name, value]) => <div key={name}><span className="text-sm text-[var(--text-tertiary)]">{name}</span><div className="text-lg font-semibold">{formatNumber(value)}</div></div>)}</div><p className="text-xs text-[var(--text-tertiary)]">قابل اصلاح و غیرقابل اصلاح زیرمجموعه معیوب‌اند. مقدار تولید در جمع پیشرفت، شامل سالم و معیوب دریافتی است؛ این بخش تفکیک آن را نشان می‌دهد.</p></CardContent></Card>;
}
