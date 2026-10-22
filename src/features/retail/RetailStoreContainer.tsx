export function RetailStoreContainer({ children }: { children: React.ReactNode; wide?: boolean }) {
  return <div className="space-y-4 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-4 md:p-6">{children}</div>;
}
