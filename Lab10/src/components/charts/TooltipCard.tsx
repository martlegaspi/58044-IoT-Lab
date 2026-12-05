/** Shared tooltip body: a title line and label/value rows in text inks. */
export function TooltipCard({ title, rows }: { title: string; rows: Array<{ label: string; value: string; swatch?: string; note?: string }> }) {
  return (
    <div className="min-w-40 rounded-xl border border-line-strong bg-ink-800/95 px-3 py-2.5 text-[13px] shadow-xl shadow-black/40 backdrop-blur">
      <p className="num mb-1.5 text-fg-subtle">{title}</p>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-fg-muted">
            {r.swatch && <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: r.swatch }} />}
            {r.label}
          </span>
          <span className="num text-fg">{r.value}</span>
        </div>
      ))}
      {rows.map((r) => r.note && <p key={`${r.label}-note`} className="mt-1 text-warn">{r.note}</p>)}
    </div>
  );
}
