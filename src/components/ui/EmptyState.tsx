import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center px-6 py-14',
        className
      )}
    >
      {Icon && (
        <div className="w-12 h-12 rounded-xl bg-[var(--bg-tertiary)] text-[var(--text-tertiary)] flex items-center justify-center mb-4">
          <Icon size={22} />
        </div>
      )}
      <h3 className="text-base font-semibold text-[var(--text-primary)] tracking-tight">
        {title}
      </h3>
      {description && (
        <p className="text-sm text-[var(--text-secondary)] mt-1.5 leading-relaxed max-w-sm">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
