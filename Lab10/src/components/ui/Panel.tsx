interface PanelProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  id?: string;
  className?: string;
  children: React.ReactNode;
}

/** The standard dark card. Header and footer are optional so panels don't all look alike. */
export function Panel({ title, subtitle, actions, footer, id, className = "", children }: PanelProps) {
  return (
    <section id={id} className={`scroll-mt-36 rounded-[var(--radius-card)] border border-line bg-ink-900 ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4.5">
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-medium tracking-tight">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-fg-subtle">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className="px-5 pt-3 pb-5">{children}</div>
      {footer && <footer className="border-t border-line px-5 py-3 text-sm text-fg-subtle">{footer}</footer>}
    </section>
  );
}
