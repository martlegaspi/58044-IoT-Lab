"use client";

import { Clock3 } from "lucide-react";
import { MISSED_CYCLES_FOR_STALE } from "@/config";
import { useStation } from "@/components/station/StationProvider";
import { InfoTip } from "@/components/ui/InfoTip";
import { useReadingAge } from "@/hooks/useReadingAge";
import { formatAge, formatDateTime } from "@/lib/format";

/** "Updated 45 s ago", computed from the reading's own ts. Turns red once stale. */
export function AgeReadout({ nodeId }: { nodeId: string }) {
  const { readings, meta } = useStation();
  const { age, stale, staleAfterS } = useReadingAge(nodeId);
  const reading = readings[nodeId];
  const interval = meta?.settings.publishIntervalS ?? 60;
  const nearing = age !== null && !stale && age > interval * 1.5;
  const tone = stale ? "border-alarm/50 bg-alarm/10 text-alarm" : nearing ? "border-warn/40 text-warn" : "border-line text-fg-muted";

  return (
    <div className="flex items-center gap-1">
      <span className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs ${tone}`} aria-live="off">
        <Clock3 className="size-3.5" aria-hidden />
        {age === null ? (reading === null ? "No reading yet" : "Waiting…") : <span className="num">{formatAge(age)}</span>}
        {stale && <span className="font-medium">· stale</span>}
      </span>
      <InfoTip label="About reading age" align="right">
        Age is measured from the timestamp the node put in the reading{reading ? ` (${formatDateTime(reading.ts)})` : ""}, not from when this page
        last refreshed, so a page that refreshes happily can still show old data. After <strong className="text-fg">{staleAfterS} s</strong>{" "}
        the reading counts as stale and the page goes grey. The default is {MISSED_CYCLES_FOR_STALE} missed publish cycles ({MISSED_CYCLES_FOR_STALE} ×{" "}
        {interval} s): one lost LoRa packet is normal, three in a row means the node or its link has stopped.
      </InfoTip>
    </div>
  );
}
