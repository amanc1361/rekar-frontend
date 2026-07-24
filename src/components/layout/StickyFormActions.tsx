import type { MouseEventHandler, ReactNode } from 'react';
import { Button, type ButtonVariant } from '@/components/ui';
import { cn } from '@/lib/utils';

type StickyFormActionsProps = {
  primaryLabel: ReactNode;
  pendingLabel?: ReactNode;
  primaryIcon?: ReactNode;
  primaryType?: 'button' | 'submit';
  primaryVariant?: ButtonVariant;
  onPrimaryClick?: MouseEventHandler<HTMLButtonElement>;
  primaryDisabled?: boolean;
  secondaryLabel?: ReactNode;
  secondaryIcon?: ReactNode;
  onSecondaryClick?: MouseEventHandler<HTMLButtonElement>;
  secondaryDisabled?: boolean;
  leadingAction?: ReactNode;
  pending?: boolean;
  className?: string;
};

export function StickyFormActions({
  primaryLabel,
  pendingLabel,
  primaryIcon,
  primaryType = 'submit',
  primaryVariant = 'primary',
  onPrimaryClick,
  primaryDisabled = false,
  secondaryLabel,
  secondaryIcon,
  onSecondaryClick,
  secondaryDisabled = false,
  leadingAction,
  pending = false,
  className,
}: StickyFormActionsProps) {
  return (
    <div
      className={cn(
        'sticky bottom-3 z-20 mt-6 rounded-xl border border-[var(--border-primary)]',
        'bg-[color-mix(in_oklch,var(--bg-elevated)_92%,transparent)] p-3 shadow-lg backdrop-blur-xl',
        'pb-[max(0.75rem,env(safe-area-inset-bottom))]',
        className
      )}
      aria-busy={pending}
    >
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        {leadingAction && <div className="flex min-h-10 items-center">{leadingAction}</div>}
        <div className="flex w-full flex-col-reverse gap-2 sm:ms-auto sm:w-auto sm:flex-row">
          {secondaryLabel && (
            <Button
              type="button"
              variant="ghost"
              iconStart={secondaryIcon}
              onClick={onSecondaryClick}
              disabled={pending || secondaryDisabled}
              className="w-full sm:w-auto"
            >
              {secondaryLabel}
            </Button>
          )}
          <Button
            type={primaryType}
            variant={primaryVariant}
            iconStart={primaryIcon}
            onClick={onPrimaryClick}
            loading={pending}
            disabled={primaryDisabled}
            className="w-full sm:min-w-32 sm:w-auto"
          >
            {pending ? (pendingLabel ?? primaryLabel) : primaryLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
