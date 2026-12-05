"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarRange } from "lucide-react";
import { MAX_RANGE_DAYS } from "@/config";
import { useStation } from "@/components/station/StationProvider";
import { formatDay } from "@/lib/format";
import { fromDateInput, PRESET_LABEL, toDateInput } from "@/lib/range";
import type { RangePreset } from "@/lib/types";

const PRESETS: ReadonlyArray<Exclude<RangePreset, "custom">> = ["daily", "weekly", "monthly"];

/** Daily / Weekly / Monthly / Custom — remembered separately for each node. */
export function RangePicker() {
  const { rangeSetting, setRangeSetting, resolveRange, node } = useStation();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function openCustom() {
    const r = resolveRange(Math.floor(Date.now() / 1000));
    setFrom(toDateInput(r.from));
    setTo(toDateInput(r.to));
    setError(null);
    setOpen(true);
  }

  function apply(e: React.FormEvent) {
    e.preventDefault();
    const f = fromDateInput(from, "start");
    const t = fromDateInput(to, "end");
    if (f === null || t === null) return setError("Pick both dates.");
    if (t <= f) return setError("The end date must be after the start date.");
    if (t - f > MAX_RANGE_DAYS * 86_400) return setError(`Keep the range under ${MAX_RANGE_DAYS} days.`);
    setRangeSetting({ preset: "custom", from: f, to: t });
    setOpen(false);
  }

  const custom = rangeSetting.preset === "custom" && rangeSetting.from !== undefined && rangeSetting.to !== undefined;
  const today = toDateInput(Math.floor(Date.now() / 1000));

  return (
    <div ref={boxRef} className="relative">
      <div role="radiogroup" aria-label={`Date range for ${node?.name ?? "node"}`} className="scroll-x flex items-center gap-1 rounded-xl border border-line bg-ink-900 p-1">
        {PRESETS.map((p) => {
          const on = rangeSetting.preset === p;
          return (
            <button key={p} type="button" role="radio" aria-checked={on} onClick={() => setRangeSetting({ preset: p })}
              className={`h-7 shrink-0 rounded-lg px-3 text-sm transition-colors ${on ? "bg-accent font-medium text-accent-ink" : "text-fg-muted hover:text-fg"}`}>
              {PRESET_LABEL[p]}
            </button>
          );
        })}
        <button type="button" role="radio" aria-checked={custom} aria-expanded={open} onClick={openCustom}
          className={`flex h-7 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm transition-colors ${custom ? "bg-accent font-medium text-accent-ink" : "text-fg-muted hover:text-fg"}`}>
          <CalendarRange className="size-3.5" aria-hidden />
          {custom ? <span className="num">{formatDay(rangeSetting.from ?? 0)} – {formatDay(rangeSetting.to ?? 0)}</span> : "Custom"}
        </button>
      </div>

      {open && (
        <form onSubmit={apply} aria-label="Custom range"
          className="absolute top-full right-0 z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-line-strong bg-ink-850 p-4 shadow-2xl shadow-black/50">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm text-fg-muted">
              From
              <input type="date" value={from} max={today} onChange={(e) => setFrom(e.target.value)} required
                className="num mt-1 h-10 w-full rounded-lg border border-line bg-ink-900 px-2 text-fg" />
            </label>
            <label className="text-sm text-fg-muted">
              To
              <input type="date" value={to} max={today} onChange={(e) => setTo(e.target.value)} required
                className="num mt-1 h-10 w-full rounded-lg border border-line bg-ink-900 px-2 text-fg" />
            </label>
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-crit">{error}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="h-9 rounded-lg px-3 text-sm text-fg-muted hover:text-fg">Cancel</button>
            <button type="submit" className="h-9 rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink hover:brightness-110">Apply</button>
          </div>
        </form>
      )}
    </div>
  );
}
