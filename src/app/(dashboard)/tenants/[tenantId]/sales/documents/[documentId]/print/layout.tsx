/**
 * Print layout — minimal, no sidebar, optimized for printing
 */
export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[var(--bg-primary)]">{children}</div>;
}
