"use client";

interface Props {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: React.ReactNode;
  disabled?: boolean;
  tone?: "accent" | "warn";
}

export function Switch({ checked, onChange, label, description, disabled, tone = "accent" }: Props) {
  return (
    <label className={`flex items-start justify-between gap-4 ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        {description && <span className="mt-0.5 block text-sm text-fg-muted">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" role="switch" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span aria-hidden
          className={`h-6 w-11 rounded-full border border-line-strong bg-ink-700 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent ${tone === "warn" ? "peer-checked:bg-warn peer-checked:border-warn" : "peer-checked:bg-accent peer-checked:border-accent"}`} />
        <span aria-hidden className="pointer-events-none absolute top-1 left-1 size-4 rounded-full bg-fg transition-transform duration-200 peer-checked:translate-x-5 peer-checked:bg-ink-950" />
      </span>
    </label>
  );
}
