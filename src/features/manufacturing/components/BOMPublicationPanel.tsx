'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Badge, Button, Input } from '@/components/ui';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';
import { publishBOMAction, reviseBOMAction } from '../actions';
import type { BillOfMaterials } from '../types';

export function BOMPublicationPanel({ tenantId, bom }: { tenantId: string; bom: BillOfMaterials }) {
  const { can } = usePermissions();
  const router = useRouter();
  const [revision, setRevision] = useState(false);
  const [code, setCode] = useState('');
  const [version, setVersion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, transition] = useTransition();
  function publish() {
    setError(null);
    transition(async () => {
      const r = await publishBOMAction(tenantId, bom.id);
      if (r.status === 'error') setError(r.message);
      else router.refresh();
    });
  }
  function createRevision() {
    if (!code.trim() || !version.trim()) { setError('کد و شماره نسخه جدید را وارد کنید'); return; }
    setError(null);
    transition(async () => {
      const r = await reviseBOMAction(tenantId, bom.id, code.trim(), version.trim());
      if (r.status === 'error') setError(r.message);
      else router.push(`/tenants/${tenantId}/manufacturing/boms/${r.data.id}`);
    });
  }
  return <div className="space-y-3 rounded-xl border border-[var(--border-secondary)] p-4 mb-5">
    <div className="flex gap-2 flex-wrap items-center">
      <Badge variant={bom.published_at ? 'success' : 'default'}>{bom.published_at ? 'نسخه منتشرشده' : 'نسخه قابل ویرایش'}</Badge>
      {!bom.published_at && can('prd:bom:publish') && <Button size="sm" loading={pending} onClick={publish}>انتشار نسخه</Button>}
      {can('prd:bom:create') && <Button size="sm" variant="outline" onClick={() => setRevision((v) => !v)}>ساخت نسخه جدید</Button>}
    </div>
    <p className="text-xs text-[var(--text-tertiary)]">پس از انتشار، تغییر فرمول با نسخه جدید انجام می‌شود. دستور تأییدشده نسخه ثابت خود را نگه می‌دارد.</p>
    {revision && <div className="flex flex-col sm:flex-row gap-2">
      <Input aria-label="کد نسخه جدید" placeholder="کد یکتای نسخه جدید" value={code} onChange={(e) => setCode(e.target.value)} maxLength={50} />
      <Input aria-label="شماره نسخه جدید" placeholder="شماره نسخه" value={version} onChange={(e) => setVersion(e.target.value)} maxLength={20} />
      <Button size="sm" loading={pending} onClick={createRevision}>ایجاد نسخه</Button>
    </div>}
    {error && <Alert variant="danger">{error}</Alert>}
  </div>;
}
