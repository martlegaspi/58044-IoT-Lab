"use client";

import { useId, useState } from "react";
import { Info } from "lucide-react";

/** Small "i" button; the note shows on hover, keyboard focus or tap. */
export function InfoTip({ label, children, align = "left" }: { label: string; children: React.ReactNode; align?: "left" | "right" }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span className="group relative inline-flex" onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-label={label} aria-describedby={id} aria-expanded={open}
        onClick={() => setOpen((o) => !o)} onBlur={() => setOpen(false)} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className="rounded-full p-1 text-fg-subtle transition-colors hover:text-fg">
        <Info className="size-3.5" aria-hidden />
      </button>
      <span id={id} role="tooltip"
        className={`pointer-events-none absolute top-full z-40 mt-1.5 w-72 max-w-[80vw] rounded-xl border border-line-strong bg-ink-800 p-3 text-left text-[13px] leading-relaxed font-normal text-fg-muted shadow-xl shadow-black/40 transition-opacity duration-150 ${align === "right" ? "right-0" : "left-0"} ${open ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
        {children}
      </span>
    </span>
  );
}
