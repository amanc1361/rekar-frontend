import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui';

type FormSectionProps = {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function FormSection({
  title,
  description,
  actions,
  children,
  className,
}: FormSectionProps) {
  return (
    <Card className={className}>
      {(title || description || actions) && (
        <div className="flex items-start justify-between gap-4 p-6 pb-0">
          <div className="min-w-0">
            {title && (
              <h3 className="text-base font-semibold text-[var(--text-primary)] tracking-tight">
                {title}
              </h3>
            )}
            {description && (
              <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}
      <CardContent className={cn('space-y-4')}>{children}</CardContent>
    </Card>
  );
}
