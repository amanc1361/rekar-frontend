'use client';
import { useEffect, useState } from 'react';
import { officialTaxUnitsAction, searchOfficialCatalogAction } from '@/features/tax/moadian/actions';
import type { OfficialTaxUnit } from '@/features/tax/moadian/types';

export function PurchaseTaxSuggestion({
  tenantId,
  code,
  existing,
  canSave,
  unit,
  name,
  confirmed,
  onConfirm,
}: {
  tenantId: string;
  code: string;
  existing: string | undefined;
  canSave: boolean;
  unit: string;
  name: string;
  confirmed: string;
  onConfirm: (unit: string) => void;
}) {
  const [title, setTitle] = useState(''),
    [units, setUnits] = useState<OfficialTaxUnit[]>([]),
    [chosen, setChosen] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (existing !== '' || !canSave) return;
    let current = true;
    void Promise.all([searchOfficialCatalogAction(tenantId, code, 5), officialTaxUnitsAction(tenantId)]).then(
      ([catalog, list]) => {
        if (!current) return;
        const exact = catalog.status === 'success' && catalog.data.items.find((item) => item.code === code);
        if (!exact || list.status !== 'success') {
          setMessage('شناسه یا واحد رسمی قابل تأیید نیست.');
          return;
        }
        setTitle(exact.description);
        setUnits(list.data.filter((u) => u.active));
      },
    );
    return () => {
      current = false;
    };
  }, [tenantId, code, existing, canSave]);
  return (
    <div className="my-2 space-y-2 text-xs">
      شناسه روی فاکتور <b dir="ltr">{code}</b>
      {existing === undefined ? (
        ' — اطلاعات شناسه ثبت‌شده در دسترس نیست'
      ) : existing ? (
        ' — شناسه فعلی کالا: ' + existing
      ) : (
        <>
          {title && (
            <>
              <p>{title}</p>
              <label>
                واحد رسمی برای «{unit}»{' '}
                <select
                  value={chosen}
                  onChange={(e) => {
                    setChosen(e.target.value);
                    onConfirm('');
                  }}
                >
                  <option value="">انتخاب کنید</option>
                  {units.map((u) => (
                    <option key={u.code} value={u.code}>
                      {u.name} — {u.code}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <input
                  type="checkbox"
                  checked={!!confirmed}
                  disabled={!chosen}
                  onChange={(e) => onConfirm(e.target.checked ? chosen : '')}
                />{' '}
                ثبت این شناسه برای «{name}»
              </label>
            </>
          )}
          {!canSave && <p>ثبت شناسه به دسترسی تنظیمات مودیان نیاز دارد.</p>}
          {message && <p>{message}</p>}
        </>
      )}
    </div>
  );
}
