'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { Plus, CreditCard, Edit2, Trash2, Star, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Switch } from './Switch';
import { PaymentGatewayDialog } from './PaymentGatewayDialog';
import {
  upsertPaymentGatewayAction,
  deletePaymentGatewayAction,
  setDefaultPaymentGatewayAction,
} from '../actions';
import { PAYMENT_PROVIDER_LABELS } from '../helpers';
import type {
  PaymentGatewayResponse,
  UpsertPaymentGatewayRequest,
} from '@/types/api';

type Props = {
  tenantId: string;
  initial: PaymentGatewayResponse[];
};

export function PaymentGatewaysManager({ tenantId, initial }: Props) {
  const [gateways, setGateways] = useState(initial);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [, startTransition] = useTransition();
  const [message, setMessage] = useState<
    | { type: 'success'; text: string }
    | { type: 'error'; text: string }
    | null
  >(null);

  const editingGateway = editingId
    ? gateways.find(g => g.id === editingId) ?? null
    : null;

  const handleSubmit = (input: UpsertPaymentGatewayRequest) => {
    setMessage(null);
    startTransition(async () => {
      const result = await upsertPaymentGatewayAction(tenantId, input);
      if (result.status === 'success') {
        // به‌روزرسانی local state
        const existed = gateways.find(g => g.id === result.data.id);
        if (existed) {
          setGateways(gateways.map(g => (g.id === result.data.id ? result.data : g)));
        } else {
          setGateways([...gateways, result.data]);
        }
        setEditingId(null);
        setCreating(false);
        setMessage({ type: 'success', text: 'درگاه پرداخت با موفقیت ذخیره شد.' });
      } else {
        setMessage({ type: 'error', text: result.message });
      }
    });
  };

  const handleDelete = async (id: string, providerName: string) => {
    if (!await confirmAction(`از حذف درگاه "${providerName}" مطمئن هستید؟`)) return;
    setMessage(null);
    startTransition(async () => {
      const result = await deletePaymentGatewayAction(tenantId, id);
      if (result.status === 'success') {
        setGateways(gateways.filter(g => g.id !== id));
        setMessage({ type: 'success', text: 'درگاه حذف شد.' });
      } else {
        setMessage({ type: 'error', text: result.message });
      }
    });
  };

  const handleSetDefault = (id: string) => {
    setMessage(null);
    startTransition(async () => {
      const result = await setDefaultPaymentGatewayAction(tenantId, id);
      if (result.status === 'success') {
        setGateways(
          gateways.map(g => ({ ...g, is_default: g.id === id })),
        );
        setMessage({ type: 'success', text: 'درگاه پیش‌فرض تنظیم شد.' });
      } else {
        setMessage({ type: 'error', text: result.message });
      }
    });
  };

  return (
    <div className="space-y-4">
      {message && (
        <Alert variant={message.type === 'success' ? 'success' : 'danger'}>
          <div className="flex items-start gap-2">
            {message.type === 'success' ? (
              <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" />
            ) : (
              <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        </Alert>
      )}

      {/* Header with Add button */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">درگاه‌های پرداخت</h2>
          <p className="text-sm text-[var(--text-tertiary)] mt-0.5">
            تنظیمات درگاه برای پرداخت آنلاین در فروشگاه
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={() => setCreating(true)}
          iconStart={<Plus size={16} />}
        >
          افزودن درگاه
        </Button>
      </div>

      {/* Gateways list */}
      {gateways.length === 0 ? (
        <EmptyState onAdd={() => setCreating(true)} />
      ) : (
        <div className="space-y-3">
          {gateways.map(gw => (
            <GatewayCard
              key={gw.id}
              gateway={gw}
              onEdit={() => setEditingId(gw.id)}
              onDelete={() => handleDelete(gw.id, PAYMENT_PROVIDER_LABELS[gw.provider]?.name ?? gw.provider)}
              onSetDefault={() => handleSetDefault(gw.id)}
            />
          ))}
        </div>
      )}

      {/* Edit/Create dialog */}
      {(creating || editingGateway) && (
        <PaymentGatewayDialog
          existing={editingGateway}
          onClose={() => {
            setCreating(false);
            setEditingId(null);
          }}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <Card>
      <CardContent className="py-12 text-center">
        <div
          className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
          style={{ background: 'var(--bg-secondary)' }}
        >
          <CreditCard size={26} className="text-[var(--text-muted)]" strokeWidth={1.5} />
        </div>
        <p className="text-sm text-[var(--text-secondary)] mb-1">
          هنوز درگاه پرداختی تنظیم نکرده‌اید
        </p>
        <p className="text-xs text-[var(--text-tertiary)] mb-5">
          برای فعال‌سازی پرداخت آنلاین، اطلاعات درگاه را وارد کنید
        </p>
        <Button variant="primary" size="md" onClick={onAdd} iconStart={<Plus size={14} />}>
          افزودن اولین درگاه
        </Button>
      </CardContent>
    </Card>
  );
}

// ─── Gateway card ─────────────────────────────────────────────────

function GatewayCard({
  gateway, onEdit, onDelete, onSetDefault,
}: {
  gateway: PaymentGatewayResponse;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
}) {
  const info = PAYMENT_PROVIDER_LABELS[gateway.provider] ?? { name: gateway.provider };

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          {/* Logo + name + tags */}
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{
                background: 'var(--color-brand-50)',
                color: 'var(--color-brand-700)',
              }}
            >
              <CreditCard size={22} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-[15px] text-[var(--text-primary)]">
                  {info.name}
                </h3>
                {gateway.is_default && (
                  <Badge variant="success" size="sm" dot>
                    پیش‌فرض
                  </Badge>
                )}
                {gateway.is_sandbox && (
                  <Badge variant="warning" size="sm">
                    آزمایشی
                  </Badge>
                )}
                {!gateway.is_enabled && (
                  <Badge variant="default" size="sm">
                    غیرفعال
                  </Badge>
                )}
              </div>
              <div className="mt-1 space-y-0.5 text-xs text-[var(--text-tertiary)]">
                <div>
                  Merchant ID:
                  <span className="font-mono ms-1.5 tabular" dir="ltr">
                    {gateway.merchant_id_masked}
                  </span>
                </div>
                {gateway.has_api_key && (
                  <div>API Key: <span className="font-mono ms-1.5">●●●●●●●●</span></div>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            {!gateway.is_default && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onSetDefault}
                iconStart={<Star size={14} />}
              >
                پیش‌فرض کن
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onEdit}
              iconStart={<Edit2 size={14} />}
            >
              ویرایش
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onDelete}
              iconStart={<Trash2 size={14} />}
              className="text-[var(--danger)]"
            >
              حذف
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
