'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { AlertTriangle, HelpCircle, Trash2, X } from 'lucide-react';
import { Button } from './Button';

type ConfirmOptions = {
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

type Confirmation = {
  id: number;
  message: string;
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
};

let activeConfirmation: Confirmation | null = null;
let nextId = 0;
const queue: Confirmation[] = [];
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return activeConfirmation;
}

function showNextConfirmation() {
  activeConfirmation = queue.shift() ?? null;
  emitChange();
}

export function confirmAction(message: string, options: ConfirmOptions = {}) {
  return new Promise<boolean>((resolve) => {
    const confirmation = { id: ++nextId, message, options, resolve };
    if (activeConfirmation) {
      queue.push(confirmation);
      return;
    }
    activeConfirmation = confirmation;
    emitChange();
  });
}

export function ConfirmDialogHost() {
  const confirmation = useSyncExternalStore(subscribe, getSnapshot, () => null);

  const close = (confirmed: boolean) => {
    if (!activeConfirmation) return;
    const { resolve } = activeConfirmation;
    activeConfirmation = null;
    resolve(confirmed);
    showNextConfirmation();
  };

  useEffect(() => {
    if (!confirmation) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmation]);

  if (!confirmation) return null;

  const isDanger =
    confirmation.options.danger ??
    /(حذف|پاک|لغو|غیرفعال|خارج می‌شود|غیرقابل بازگشت)/.test(confirmation.message);
  const Icon = isDanger ? Trash2 : HelpCircle;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close(false);
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`confirmation-title-${confirmation.id}`}
        aria-describedby={`confirmation-message-${confirmation.id}`}
        className="w-full max-w-md overflow-hidden rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-4">
          <h2
            id={`confirmation-title-${confirmation.id}`}
            className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]"
          >
            <Icon size={19} className={isDanger ? 'text-[var(--danger)]' : 'text-[var(--color-brand-500)]'} />
            {confirmation.options.title ?? (isDanger ? 'تأیید عملیات' : 'آیا مطمئن هستید؟')}
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            iconStart={<X size={16} />}
            onClick={() => close(false)}
            aria-label="بستن"
          >
            بستن
          </Button>
        </div>

        <div className="p-5">
          <div
            id={`confirmation-message-${confirmation.id}`}
            className="flex items-start gap-3 text-sm leading-7 text-[var(--text-secondary)]"
          >
            <AlertTriangle
              size={17}
              className={`mt-1 shrink-0 ${isDanger ? 'text-[var(--danger)]' : 'text-[var(--warning)]'}`}
            />
            <p className="whitespace-pre-line">{confirmation.message}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-primary)] px-5 py-4">
          <Button type="button" variant="ghost" onClick={() => close(false)}>
            {confirmation.options.cancelLabel ?? 'انصراف'}
          </Button>
          <Button
            type="button"
            variant={isDanger ? 'danger' : 'primary'}
            onClick={() => close(true)}
            autoFocus
          >
            {confirmation.options.confirmLabel ?? (isDanger ? 'تأیید و ادامه' : 'تأیید')}
          </Button>
        </div>
      </div>
    </div>
  );
}
