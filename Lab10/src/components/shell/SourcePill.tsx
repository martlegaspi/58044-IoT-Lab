"use client";

import { useStation } from "@/components/station/StationProvider";

/** Says plainly whether the numbers are measured (Live) or generated (Demo). */
export function SourcePill() {
  const { meta } = useStation();
  if (!meta) return null;
  const demo = meta.source === "demo";
  return (
    <span title={demo ? "Generated demo data. Nothing on screen was measured." : "Readings from your Firebase database."}
      className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium ${demo ? "border-warn/40 bg-warn/10 text-warn" : "border-ok/30 bg-ok/10 text-ok"}`}>
      <span aria-hidden className={`size-1.5 rounded-full ${demo ? "bg-warn" : "bg-ok motion-safe:animate-pulse"}`} />
      {demo ? "Demo" : "Live"}
    </span>
  );
}
