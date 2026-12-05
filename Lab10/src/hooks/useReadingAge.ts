"use client";

import { useNow } from "@/components/station/NowProvider";
import { useStation } from "@/components/station/StationProvider";
import { DEFAULT_STALE_AFTER_S } from "@/config";

/** Age of a node's current reading, computed from its own ts (corrected for clock skew). */
export function useReadingAge(nodeId: string | undefined): { age: number | null; stale: boolean; staleAfterS: number } {
  const now = useNow();
  const { readings, meta, skewS } = useStation();
  const staleAfterS = meta?.settings.staleAfterS ?? DEFAULT_STALE_AFTER_S;
  const reading = nodeId ? readings[nodeId] : undefined;
  if (!reading) return { age: null, stale: reading === null, staleAfterS };
  const age = Math.max(0, now - skewS - reading.ts);
  return { age, stale: age > staleAfterS, staleAfterS };
}
