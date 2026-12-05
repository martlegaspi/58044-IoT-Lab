export function BrandMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="16" fill="var(--color-ink-800)" />
      <path d="M14 40c6 0 6-10 12-10s6 10 12 10 6-16 12-16" fill="none" stroke="var(--color-accent)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="50" cy="24" r="4.5" fill="var(--color-accent)" />
    </svg>
  );
}
